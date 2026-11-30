
import mongoose, { HydratedDocument, Types } from "mongoose";
import type { Express } from "express";
import { FollowRepository, PostRepository, UserRepository } from "../../common/repository";
import {
    CloudService,
    notificationService,
    NotificationService
} from "../../common/service";
import { IPgaginate, IUser } from "../../common/interface";
import {
    CreatePostDto,
    getAllPostsDto,
    getPostsDto,
    ReactDto,
    UpdatePostDto
} from "./post.dto";
import {
    BadRequestException,
    ForbiddenRequestException,
    NotFoundRequestException
} from "../../common/exception";
import { PostStatusEnum } from "../../common/enum";
import { createOTP } from "../../common/utlis";
import { Filter } from "firebase-admin/firestore";
import { IPost } from "../../common/interface/post.interface";
import { PrivacyEnum } from "../../common/enum/reaction.enum";
import { HPost } from "../../DB/models";
import { notificationModuleService, NotificationModuleService } from "../notification/notification.service";
import { NotificationTypeEnum } from "../../common/enum/notification.enum";

export class PostService {
     private userRepo: UserRepository;
 private postrepo: PostRepository;
private cloudService: CloudService;
private notificationService: NotificationService;
private followrepo:FollowRepository
private notificationModuleService: NotificationModuleService;

    constructor() {
    this.postrepo = new PostRepository();
    this.cloudService = new CloudService();
    this.userRepo = new UserRepository();
    this.notificationService = notificationService;
     this.followrepo=new FollowRepository()
     this.notificationModuleService = notificationModuleService;
}

async getSinglePost({postId,userId}:{postId:mongoose.Types.ObjectId,userId:mongoose.Types.ObjectId}){

    const post =await this.postrepo.findOne({
        filter:{
            _id:postId ,
            ...await this.getPrivacy(userId)
        }
    })
    if(!post){
        throw new NotFoundRequestException("invalid post")
    }
    return post
}
async createPost(
    account: HydratedDocument<IUser>,
    data: CreatePostDto,
    files: Express.Multer.File[] = []
) {
    const {
        content,
        allowComments,
        privacy,
        mentions,
        allowShare
    } = data;

    if (!content && files.length === 0) {
        throw new BadRequestException(
            "Post must contain content or attachments"
        );
    }

    // Check if mentioned users exist
    if (mentions?.length) {
        const users = await this.userRepo.find({
            filter: {
                _id: { $in: mentions }
            }
        });

        if (users.length !== mentions.length) {
            throw new BadRequestException(
                "One or more mentioned users do not exist"
            );
        }
    }

    const folderId = createOTP();

    let attachments: string[] = [];

    if (files.length > 0) {
        attachments = await this.cloudService.uploadAssets({
            files,
            folder: `user/${account._id.toString()}/post/${folderId}`
        });
    }

    // Create Post
    const post = await this.postrepo.create({
        data: {
            folderId,
            content,
            attachments,
            createdBy: account._id,
            allowComments,
            privacy,
            mentions,
            allowShare
        }
    });

    // Send notification to mentioned users
if (mentions?.length) {
    await notificationModuleService.createNotification({
        senderId: account._id,
        recipientIds: mentions.map(
    (userId) => new mongoose.Types.ObjectId(userId)
),
        type: NotificationTypeEnum.MENTION,
        targetId: post._id,
        title: "New Mention",
        body: `${account.username ?? `${account.firstName} ${account.LastName}`} mentioned you in a post`
    });
}

    return post;
}


async getPosts(
    userId: mongoose.Types.ObjectId,
    queryObject: getPostsDto
): Promise<IPgaginate<IPost>> {
    const { page, limit, search } = queryObject;

    const filter: mongoose.QueryFilter<IPost> = {
    createdBy: userId
};

    if (search?.trim()) {
        filter.content = {
            $regex: search.trim(),
            $options: "i"
        };
    }

    const posts = await this.postrepo.paginate({
        filter,
        options: {
            sort: { createdAt: -1 }
        },
        page,
        size: limit
    });

    return posts;
}


    async getPostAboutMe(
        userId: mongoose.Types.ObjectId,
        postId: mongoose.Types.ObjectId
    ) {
        const post = await this.postrepo.findOne({
            filter: {
                createdBy: userId,
                _id: postId
            }
        });

        if (!post) {
            throw new NotFoundRequestException("this post is not found");
        }

        return post;
    }

   async getPost(
    userId: mongoose.Types.ObjectId,
    postId: mongoose.Types.ObjectId
) {
    const post = await this.postrepo.findOne({
        filter: {
            _id: postId
        }
    });

    if (!post) {
        throw new NotFoundRequestException("this post is not found");
    }

    const isOwner = post.createdBy.toString() === userId.toString();

    if (isOwner) {
        return post;
    }

    switch (post.privacy) {
        case PrivacyEnum.PUBLIC:
            return post;

        case PrivacyEnum.FRIENDS: {
            const ownerId = new mongoose.Types.ObjectId(
    post.createdBy.toString()
);

const [following, followedBy] = await Promise.all([
    this.followrepo.findOne({
        filter: {
            follower: userId,
            following: ownerId
        }
    }),

    this.followrepo.findOne({
        filter: {
            follower: ownerId,
            following: userId
        }
    })
]);

            if (!following || !followedBy) {
                throw new ForbiddenRequestException(
                    "you are not allowed to view this post"
                );
            }

            return post;
        }

        case PrivacyEnum.ONLY_ME:
            throw new ForbiddenRequestException(
                "you are not allowed to view this post"
            );

        default:
            throw new ForbiddenRequestException(
                "you are not allowed to view this post"
            );
    }
}


async updatePost(
    account: HydratedDocument<IUser>,
    postId: mongoose.Types.ObjectId,
    data: UpdatePostDto,
    files: Express.Multer.File[] = []
) {
    const {
        removeAttachments = [],
        ...updateData
    } = data;

    const hasBodyData = Object.values(updateData).some(
        (value) => value !== undefined
    );

    if (
        !hasBodyData &&
        files.length === 0 &&
        removeAttachments.length === 0
    ) {
        throw new BadRequestException(
            "At least one field or attachment is required"
        );
    }

    // Check if post exists and belongs to the current user
    const oldPost = await this.postrepo.findOne({
        filter: {
            createdBy: account._id,
            _id: postId
        }
    });

    if (!oldPost) {
        throw new NotFoundRequestException(
            "this post is not found"
        );
    }

    // Check if mentioned users exist
    if (updateData.mentions !== undefined && updateData.mentions.length > 0) {
        const users = await this.userRepo.find({
            filter: {
                _id: { $in: updateData.mentions }
            }
        });

        if (users.length !== updateData.mentions.length) {
            throw new BadRequestException(
                "One or more mentioned users do not exist"
            );
        }
    }

    // Upload new attachments
    let uploadedAttachments: string[] = [];

    if (files.length > 0) {
        uploadedAttachments = await this.cloudService.uploadAssets({
            files,
            folder: `user/${account._id.toString()}/post/${postId.toString()}`
        });
    }

    // Prepare fields to update
    const updateFields: Record<string, any> = {
        ...updateData
    };

    const finalAttachments = {
        $setUnion: [
            {
                $setDifference: [
                    { $ifNull: ["$attachments", []] },
                    removeAttachments
                ]
            },
            uploadedAttachments
        ]
    };

    // Final content after update
    const finalContent = {
        $ifNull: [
            updateData.content !== undefined
                ? updateData.content
                : "$content",
            ""
        ]
    };

    const result = await this.postrepo.updateOne({
        filter: {
            _id: postId,
            createdBy: account._id,

            $expr: {
                $and: [
                    {
                        $lte: [
                            { $size: finalAttachments },
                            5
                        ]
                    },

                    {
                        $or: [
                            {
                                $gt: [
                                    { $strLenCP: finalContent },
                                    0
                                ]
                            },
                            {
                                $gt: [
                                    { $size: finalAttachments },
                                    0
                                ]
                            }
                        ]
                    }
                ]
            }
        },

        update: [
            {
                $set: {
                    ...updateFields,
                    attachments: finalAttachments
                }
            }
        ]
    });

    if (result.matchedCount === 0) {
        const postExists = await this.postrepo.findOne({
            filter: {
                _id: postId,
                createdBy: account._id
            }
        });

        if (!postExists) {
            throw new NotFoundRequestException(
                "this post is not found"
            );
        }

        throw new BadRequestException(
            "Post must contain content or attachments and cannot exceed 5 attachments"
        );
    }

    // Get updated post
    const post = await this.postrepo.findOne({
        filter: {
            _id: postId,
            createdBy: account._id
        }
    });

    // Send notification to newly mentioned users only
if (updateData.mentions !== undefined && updateData.mentions.length > 0) {

    const oldMentions = (oldPost.mentions ?? []).map(
        (userId) => userId.toString()
    );

    const newMentions = updateData.mentions.filter(
        (userId) => !oldMentions.includes(userId.toString())
    );

    if (newMentions.length > 0) {
        await this.notificationModuleService.createNotification({
            senderId: account._id,
            recipientIds: newMentions.map(
                (userId) => new mongoose.Types.ObjectId(userId)
            ),
            type: NotificationTypeEnum.MENTION,
            targetId: postId,
            title: "New Mention",
            body: `${account.username ?? `${account.firstName} ${account.LastName}`} mentioned you in a post`
        });
    }
}

    return post;
}




    async softDeletePost(
        userId: mongoose.Types.ObjectId,
        postId: mongoose.Types.ObjectId
    ) {
        const deletedPost = await this.postrepo.findOneAndUpdate({
            filter: {
                createdBy: userId,
                _id: postId
            },
            update: {
                $set: {
                    status: PostStatusEnum.ARCHIVE
                }
            },
            options: {
                returnDocument: "after"
            }
        });

        if (!deletedPost) {
            throw new NotFoundRequestException("this post is not found");
        }

        return deletedPost;
    }

    async hardDeletePost(
        userId: mongoose.Types.ObjectId,
        postId: mongoose.Types.ObjectId
    ) {
        const deletedPost = await this.postrepo.findOneAndDelete({
            filter: {
                createdBy: userId,
                _id: postId,
                force: true
            }
        });

        if (!deletedPost) {
            throw new NotFoundRequestException("this post is not found");
        }

        return deletedPost;
    }



    async getPrivacy(
    userId: mongoose.Types.ObjectId
): Promise<mongoose.QueryFilter<IPost>> {

    const [following, followedBy] = await Promise.all([
        this.followrepo.find({
            filter: {
                follower: userId
            }
        }),

        this.followrepo.find({
            filter: {
                following: userId
            }
        })
    ]);

    const followingIds = new Set(
        following.map((follow) => follow.following.toString())
    );

    const mutualFriendsIds = followedBy
        .filter((follow) => followingIds.has(follow.follower.toString()))
        .map((follow) => follow.follower);

    return {
    $or: [
        {
            createdBy: userId
        },
        {
            privacy: PrivacyEnum.PUBLIC
        },
        {
            privacy: PrivacyEnum.FRIENDS,
            createdBy: {
                $in: mutualFriendsIds
            }
        }
    ]
};
}
async getAllPosts(
    userId: mongoose.Types.ObjectId,
    queryObject: getAllPostsDto
): Promise<IPgaginate<IPost>> {

    const { page, limit, search } = queryObject;

    const filter = await this.getPrivacy(userId);

    if (search?.trim()) {
        filter.content = {
            $regex: search.trim(),
            $options: "i"
        };
    }

    const posts = await this.postrepo.paginate({
        filter,
        options: {
            sort: {
                createdAt: -1
            },
            populate:{
                path:"comments"
            }
        },
        page,
        size: limit
    });

    return posts;
}

async react(
    user: HydratedDocument<IUser>,
    { postId }: ReactDto["params"],
    { emoji }: ReactDto["body"]
): Promise<IPost> {
    const privacyCondition = await this.getPrivacy(user._id);

    // Get the post before updating its reactions
    const existingPost = await this.postrepo.findOne({
        filter: {
            _id: postId,
            ...privacyCondition
        }
    });

    if (!existingPost) {
        throw new NotFoundRequestException("fail to find this post");
    }

    // Check whether the user already has a reaction
    const existingReaction = existingPost.reactions.find(
        (reaction) =>
            (reaction.createdBy as Types.ObjectId).toString() ===
            user._id.toString()
    );

    const shouldSendNotification =
        (!existingReaction || existingReaction.emoji !== emoji) &&
        existingPost.createdBy.toString() !== user._id.toString();

    const post = await this.postrepo.findOneAndUpdate({
        filter: {
            _id: postId,
            ...privacyCondition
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
                                                        $ne: [
                                                            "$$item.createdBy",
                                                            user._id
                                                        ]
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

    if (!post) {
        throw new NotFoundRequestException("fail to find this post");
    }

    if (shouldSendNotification) {
        await this.notificationModuleService.createNotification({
            senderId: user._id,
            recipientIds: [existingPost.createdBy as Types.ObjectId],
            type: NotificationTypeEnum.REACTION,
            targetId: post._id,
            title: "New Reaction",
            body: `${user.username} reacted to your post`
        });
    }

    return post.toJSON();
}


async sharePost(
    user: HydratedDocument<IUser>,
    postId: mongoose.Types.ObjectId,
    data: {
        content?: string;
        privacy: PrivacyEnum;
    }
) {
    const originalPost = await this.getSinglePost({
        postId,
        userId: user._id
    });

    if (!originalPost.allowShare) {
        throw new ForbiddenRequestException(
            "you are not allowed to share this post"
        );
    }

    const sharedPost = await this.postrepo.create({
        data: {
            folderId: createOTP(),
            createdBy: user._id,
            content: data.content,
            attachments: [],
            allowComments: true,
            allowShare: true,
            privacy: data.privacy,
            sharedPostId: originalPost._id,
            mentions: [],
            reactions: [],
            sharedBy: []
        }
    });

    await this.postrepo.updateOne({
        filter: {
            _id: originalPost._id
        },
        update: {
            $addToSet: {
                sharedBy: user._id
            }
        }
    });

    await this.notificationModuleService.createNotification({
        senderId: user._id,
        recipientIds: [originalPost.createdBy as Types.ObjectId],
        type: NotificationTypeEnum.SHARE,
        targetId: sharedPost._id,
        title: "New Share",
        body: "Someone shared your post"
    });

    return sharedPost;
}










}

export const postService = new PostService();




















