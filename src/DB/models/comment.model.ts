
import mongoose, { HydratedDocument } from "mongoose";
import { IComment } from "../../common/interface";
import { CommentStatusEnum } from "../../common/enum";
import { EmojiEnum } from "../../common/enum/reaction.enum";
import { IReaction } from "../../common/interface/post.interface";
import { ReactionSchema } from "./post.model";



const CommentSchema = new mongoose.Schema<IComment>({
    folderId: {
        type: String,
        required: true
    },
    content: {
        type: String,
        trim: true,
        minLength: 1,
        maxLength: 2000
    },
    attachments: {
        type: [String],
        default: []
    },
    reactions: {
        type: [ReactionSchema],
        default: []
    },
    mentions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    postId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Post",
        required: true
    },
    replyCommentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Comment"
    },
    status: {
        type: Number,
        enum: CommentStatusEnum,
        default: CommentStatusEnum.ACTIVE
    },
    changeStatusAt: {
        type: Date
    }
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    validateBeforeSave: true,
    autoIndex: true,
    toJSON: {
        virtuals: true
    },
    toObject: {
        virtuals: true
    }
});

// At least content or one attachment is required
CommentSchema.pre("validate", function () {
    const hasContent = !!this.content?.trim();
    const hasAttachments = this.attachments?.length > 0;

    if (!hasContent && !hasAttachments) {
        this.invalidate(
            "content",
            "Comment must contain content or at least one attachment"
        );
    }
});

// Indexes
CommentSchema.index({ postId: 1, createdAt: -1 });
CommentSchema.index({ createdBy: 1, createdAt: -1 });
CommentSchema.index({ replyCommentId: 1, createdAt: -1 });

// Find Hooks
CommentSchema.pre(["findOne", "find", "countDocuments"], function () {
    const query = this.getFilter();

    if (query.paranoid != false) {
        this.setQuery({
            ...query,
            status: { $ne: CommentStatusEnum.ARCHIVE }
        });
    }
});

// Update Hooks
CommentSchema.pre(["updateOne", "updateMany", "findOneAndUpdate"], function () {
    const query = this.getFilter();
    const updateData = this.getUpdate() as mongoose.UpdateQuery<IComment>;

    const status = updateData.$set?.status ?? updateData.status;

    if (status === CommentStatusEnum.ARCHIVE) {
        this.setQuery({
            ...query,
            status: { $ne: CommentStatusEnum.ARCHIVE }
        });
    }

    if (status === undefined && query.paranoid === true) {
        this.setQuery({
            ...query,
            status: { $ne: CommentStatusEnum.ARCHIVE }
        });
    }

    if (status !== undefined) {
        this.setUpdate({
            ...updateData,
            $set: {
                ...updateData.$set,
                changeStatusAt: new Date()
            }
        });
    }
});

// Delete Hooks
CommentSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
    const query = this.getFilter();
    const force = query.force;

    delete query.force;

    if (!force) {
        this.setQuery({
            ...query,
            status: { $eq: CommentStatusEnum.ARCHIVE }
        });
    } else {
        this.setQuery(query);
    }
});


CommentSchema.virtual("parentComment", {
    ref: "Comment",
    localField: "replyCommentId",
    foreignField: "_id",
    justOne: true
});
export const CommentModel =
    mongoose.models.Comment || mongoose.model<IComment>("Comment", CommentSchema);

export type HComment = HydratedDocument<IComment>;
