import mongoose, { HydratedDocument, mongo, Types } from "mongoose"
import { CommentRepository, PostRepository, UserRepository } from "../../common/repository"
import { CacheSerivce, cahceservice, CloudService, notificationService, NotificationService } from "../../common/service"
import { postService, PostService } from "../post/post.service"
import { CreateCommentDto, deleteSpecificCommentDto, getPostCommentsDto, getSpecificCommentDto, ReactDto, UpdateCommentDto } from "./comment.dto"
import { BadRequestException, ForbiddenRequestException, NotFoundRequestException } from "../../common/exception"
import { toObjectId } from "../../common/utlis"
import { HUser } from "../../DB/models"
import { CommentStatusEnum } from "../../common/enum"
import { IComment, IUser } from "../../common/interface"
import { randomUUID } from "node:crypto"
import { notificationModuleService, NotificationModuleService } from "../notification/notification.service"
import { NotificationTypeEnum } from "../../common/enum/notification.enum"

export class CommentService{
      private userRepo:UserRepository
    private cahceservice:CacheSerivce
    private commentrepo:CommentRepository
        private postService:PostService
        private cloudService: CloudService;
        private notificationModuleService: NotificationModuleService;


    constructor(){
        this.cahceservice=cahceservice
        this.userRepo=new UserRepository()
        this.commentrepo=new CommentRepository()
        this.postService=postService
        this.cloudService = new CloudService();
    this.notificationModuleService = notificationModuleService;

    }

    
async createComment(  // main comment or reply on comment
    user: HydratedDocument<IUser>,
    postId: mongoose.Types.ObjectId,
    data: CreateCommentDto,
    files: Express.Multer.File[] = []
): Promise<HydratedDocument<IComment>> {

    const userId = user._id;

    const {
        content,
        mentions,
        replyCommentId
    } = data;

    // Check post if found
    const post = await this.postService.getSinglePost({
        postId,
        userId
    });

    // Check if comments are allowed
    if (!post.allowComments) {
        throw new ForbiddenRequestException(
            "you cant write a comment"
        );
    }

    // Check parent comment if this is a reply
    let parentComment: HydratedDocument<IComment> | null | undefined = null;

    if (replyCommentId) {
        parentComment = await this.commentrepo.findOne({
            filter: {
                _id: replyCommentId,
                postId
            }
        });

        if (!parentComment) {
            throw new NotFoundRequestException(
                "parent comment not found"
            );
        }
    }

    // Check mentioned users
    if (mentions?.length) {
        const mentionedUsers = await this.userRepo.find({
            filter: {
                _id: { $in: mentions }
            }
        });

        if (mentionedUsers.length !== mentions.length) {
            throw new BadRequestException(
                "one or more mentioned users do not exist"
            );
        }
    }

    const folderId = randomUUID();

    let attachments: string[] = [];

    if (files.length) {
        attachments = await this.cloudService.uploadAssets({
            files,
            folder: `user/${userId}/comment/${folderId}`
        });
    }

    const comment = await this.commentrepo.create({
        data: {
            folderId,
            content,
            attachments,
            createdBy: userId,
            postId,
            mentions,
            replyCommentId
        }
    });

    await comment.populate("parentComment");

    // Send COMMENT notification to post owner
    await this.notificationModuleService.createNotification({
        senderId: userId,
        recipientIds: [
            post.createdBy as mongoose.Types.ObjectId
        ],
        type: NotificationTypeEnum.COMMENT,
        targetId: comment._id,
        title: "New Comment",
        body: replyCommentId
            ? `${user.username} replied to a comment on your post`
            : `${user.username} commented on your post`
    });

    // Send REPLY notification to parent comment owner
    if (parentComment) {
        await this.notificationModuleService.createNotification({
            senderId: userId,
            recipientIds: [parentComment.createdBy],
            type: NotificationTypeEnum.REPLY,
            targetId: comment._id,
            title: "New Reply",
            body: `${user.username} replied to your comment`
        });
    }

    // Send MENTION notifications to mentioned users
    if (mentions?.length) {
        await this.notificationModuleService.createNotification({
            senderId: userId,
            recipientIds: mentions.map(
                (mentionedUserId) =>
                    new mongoose.Types.ObjectId(mentionedUserId)
            ),
            type: NotificationTypeEnum.MENTION,
            targetId: comment._id,
            title: "New Mention",
            body: `${user.username} mentioned you in a comment`
        });
    }

    return comment;
}



    async getComments(
    userId: mongoose.Types.ObjectId,
    postId: mongoose.Types.ObjectId
) {
    
    await this.postService.getSinglePost({ postId, userId });

    // Get main comments
    const comments = await this.commentrepo.find({
        filter: {
            postId,
            replyCommentId: null
        },
        options: {
            sort: { createdAt: -1 }
        }
    });

    // If no main comments
    if (!comments.length) {
        return [];
    }

    // Get main comments IDs
    const commentIds = comments.map((comment) => comment._id);

    // Get replies
    const replies = await this.commentrepo.find({
        filter: {
            postId,
            replyCommentId: { $in: commentIds }
        },
        options: {
            sort: { createdAt: 1 }
        }
    });

    // Attach replies to their main comments
    const commentsWithReplies = comments.map((comment) => {
        const commentReplies = replies.filter(
            (reply) =>
                reply.replyCommentId?.toString() === comment._id.toString()
        );

        return {
            ...comment.toObject(),
            replies: commentReplies
        };
    });

    return commentsWithReplies;
}



async updateComment(
    userId: mongoose.Types.ObjectId,
    commentId: mongoose.Types.ObjectId,
    data: UpdateCommentDto
): Promise<HydratedDocument<IComment>> {

    // Find comment
    const comment = await this.commentrepo.findOne({
        filter: { _id: commentId }
    });

    if (!comment) {
        throw new NotFoundRequestException("comment not found");
    }

    // Check comment owner
    if (comment.createdBy.toString() !== userId.toString()) {
        throw new ForbiddenRequestException(
            "you are not allowed to update this comment"
        );
    }

    // Update comment content
    const updatedComment = await this.commentrepo.findOneAndUpdate({
        filter: {
            _id: commentId,
            createdBy: userId,
            status: { $ne: CommentStatusEnum.ARCHIVE }
        },
        update: {
            $set: {
                content: data.content
            }
        },
        options: {
            new: true,
            runValidators: true
        }
    });

    if (!updatedComment) {
        throw new NotFoundRequestException("comment not found");
    }

    return updatedComment;
}




async softDeleteComment(
    userId: mongoose.Types.ObjectId,
    commentId: mongoose.Types.ObjectId
): Promise<string> {

    const comment = await this.commentrepo.findOne({
        filter: {
            _id: commentId
        }
    });

    if (!comment) {
        throw new NotFoundRequestException("comment not found");
    }

    // 2. Find post
    const post = await this.postService.getSinglePost({postId:new mongoose.Types.ObjectId(comment.postId.toString()),userId})

   

    
    const isCommentOwner =
        comment.createdBy.toString() === userId.toString();

    const isPostOwner =
        post.createdBy.toString() === userId.toString();

    if (!isCommentOwner && !isPostOwner) {
        throw new ForbiddenRequestException(
            "you are not allowed to delete this comment"
        );
    }

    
    const deletedComment = await this.commentrepo.findOneAndUpdate({
        filter: {
            _id: commentId,
            status: { $ne: CommentStatusEnum.ARCHIVE }
        },
        update: {
            $set: {
                status: CommentStatusEnum.ARCHIVE
            }
        }
    });

    if (!deletedComment) {
        throw new NotFoundRequestException("comment not found");
    }
    await this.notificationModuleService.deleteNotificationsByTarget({
    targetId: commentId
});

    // Cascade 
    if (!comment.replyCommentId) {
        await this.commentrepo.updateMany({
            filter: {
                replyCommentId: commentId,
                status: { $ne: CommentStatusEnum.ARCHIVE }
            },
            update: {
                $set: {
                    status: CommentStatusEnum.ARCHIVE
                }
            }
        });
    }

    return "comment deleted";
}



async hardDeleteComment(
    userId: mongoose.Types.ObjectId,
    commentId: mongoose.Types.ObjectId
): Promise<string> {


    const comment = await this.commentrepo.findOne({
        filter: {
            _id: commentId
        }
    });

    if (!comment) {
        throw new NotFoundRequestException("comment not found");
    }

  
    const post = await this.postService.getSinglePost({postId:new mongoose.Types.ObjectId(comment.postId.toString()),userId})

   

 
    const isCommentOwner =
        comment.createdBy.toString() === userId.toString();

    const isPostOwner =
        post.createdBy.toString() === userId.toString();

    if (!isCommentOwner && !isPostOwner) {
        throw new ForbiddenRequestException(
            "you are not allowed to delete this comment"
        );
    }

  
    const deletedComment = await this.commentrepo.findOneAndDelete({
        filter: {
            _id: commentId,
            force: true
        }
    });

    if (!deletedComment) {
        throw new NotFoundRequestException("comment not found");
    }
    await this.notificationModuleService.deleteNotificationsByTarget({
    targetId: commentId
});

    // Cascade 
    if (!comment.replyCommentId) {
        await this.commentrepo.deleteMany({
            filter: {
                replyCommentId: commentId,
                force: true
            }
        });
    }

    return "comment deleted permanently";
}

async getSpecificComment(
    userId: mongoose.Types.ObjectId,
    params: getSpecificCommentDto
) {
    const { commentId } = params;

    
    const comment = await this.commentrepo.findOne({
        filter: {
            _id: toObjectId(commentId)
        }
    });

    if (!comment) {
        throw new NotFoundRequestException("this comment is not found");
    }

    
    await this.postService.getSinglePost({
        postId: new mongoose.Types.ObjectId(comment.postId.toString()),
        userId
    });

    return comment;
}




async react(
    user: HydratedDocument<IUser>,
    { commentId }: ReactDto["params"],
    { emoji }: ReactDto["body"]
): Promise<IComment> {

    const comment = await this.commentrepo.findOne({
        filter: {
            _id: commentId,
            status: CommentStatusEnum.ACTIVE
        }
    });

    if (!comment) {
        throw new NotFoundRequestException("fail to find this comment");
    }

   await this.postService.getSinglePost({
    postId: comment.postId as Types.ObjectId,
    userId: user._id
});
const existingReaction = comment.reactions?.find(
    (reaction) =>
        (reaction.createdBy as Types.ObjectId).toString() === user._id.toString()
);

const shouldSendNotification =
    (!existingReaction || existingReaction.emoji !== emoji) &&
    comment.createdBy.toString() !== user._id.toString();


    const updatedComment = await this.commentrepo.findOneAndUpdate({
        filter: {
            _id: commentId,
            status: CommentStatusEnum.ACTIVE
        },
        update: [
            {
                $set: {
                    reactions: {
                        $let: {
                            vars: {
                                userReactions: {
                                    $filter: {
                                        input: "$reactions",
                                        as: "item",
                                        cond: {
                                            $eq: ["$$item.createdBy", user._id]
                                        }
                                    }
                                }
                            },
                            in: {
                                $cond: [
                                    {
                                        $gt: [
                                            { $size: "$$userReactions" },
                                            0
                                        ]
                                    },
                                    {
                                        $cond: [
                                            {
                                                $eq: [
                                                    { $first: "$$userReactions.emoji" },
                                                    emoji
                                                ]
                                            },
                                            {
                                                $filter: {
                                                    input: "$reactions",
                                                    as: "item",
                                                    cond: {
                                                        $ne: ["$$item.createdBy", user._id]
                                                    }
                                                }
                                            },
                                            {
                                                $map: {
                                                    input: "$reactions",
                                                    as: "item",
                                                    in: {
                                                        $cond: [
                                                            {
                                                                $eq: [
                                                                    "$$item.createdBy",
                                                                    user._id
                                                                ]
                                                            },
                                                            {
                                                                $mergeObjects: [
                                                                    "$$item",
                                                                    {
                                                                        emoji,
                                                                        updatedAt: "$$NOW"
                                                                    }
                                                                ]
                                                            },
                                                            "$$item"
                                                        ]
                                                    }
                                                }
                                            }
                                        ]
                                    },
                                    {
                                        $concatArrays: [
                                            "$reactions",
                                            [
                                                {
                                                    createdBy: user._id,
                                                    emoji,
                                                    createdAt: "$$NOW",
                                                    updatedAt: "$$NOW"
                                                }
                                            ]
                                        ]
                                    }
                                ]
                            }
                        }
                    }
                }
            }
        ]
    });

    if (!updatedComment) {
        throw new NotFoundRequestException("fail to find this comment");
    }

    if (shouldSendNotification) {
    await this.notificationModuleService.createNotification({
        senderId: user._id,
        recipientIds: [comment.createdBy],
        type: NotificationTypeEnum.REACTION,
        targetId: comment._id,
        title: "New Reaction",
        body: `${user.username} reacted to your comment`
    });
}

    return updatedComment.toJSON();
}




}


export const commentService=new CommentService()














