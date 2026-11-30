
import mongoose, { HydratedDocument } from "mongoose";
import { IPost, IReaction } from "../../common/interface/post.interface";
import { PostStatusEnum } from "../../common/enum";
import { EmojiEnum, PrivacyEnum } from "../../common/enum/reaction.enum";

export const ReactionSchema = new mongoose.Schema<IReaction>({
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    emoji: {
        type: Number,
        enum: EmojiEnum,
        default: EmojiEnum.LIKE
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

const PostSchema = new mongoose.Schema<IPost>({
    folderId:{type:String,required:true},
    sharedBy: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],
    sharedPostId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Post"
},
    mentions: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }],
    allowShare: {
        type: Boolean,
        default: true
    },
    content: {
        type: String,
        trim: true,
        minLength: 1,
        maxLength: 5000
    },
    privacy: {
        type: Number,
        enum: PrivacyEnum,
        default: PrivacyEnum.PUBLIC
    },
    attachments: {
        type: [String],
        default: []
    },
    reactions: {
        type: [ReactionSchema],
        default: []
    },
    createdBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    allowComments: {
        type: Boolean,
        default: true
    },
    status: {
        type: Number,
        enum: PostStatusEnum,
        default: PostStatusEnum.ACTIVE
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

PostSchema.index({ createdBy: 1, createdAt: -1 });

PostSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
    const query = this.getFilter();
    const force = query.force;

    delete query.force;

    if (!force) {
        this.setQuery({
            ...query,
            status: { $eq: PostStatusEnum.ARCHIVE }
        });
    } else {
        this.setQuery(query);
    }
});

PostSchema.pre(["updateOne", "updateMany", "findOneAndUpdate"], function () {
    const query = this.getFilter();
    const updateData = this.getUpdate() as any;

    const status = updateData.$set?.status ?? updateData.status;

    if (status === PostStatusEnum.ARCHIVE) {
        this.setQuery({
            ...query,
            status: { $ne: PostStatusEnum.ARCHIVE }
        });
    }

    if (status === undefined && query.paranoid === true) {
        this.setQuery({
            ...query,
            status: { $ne: PostStatusEnum.ARCHIVE }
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

PostSchema.pre(["findOne", "find", "countDocuments"], function () {
    const query = this.getFilter();

    if (query.paranoid != false) {
        this.setQuery({
            ...query,
            status: { $ne: PostStatusEnum.ARCHIVE }
        });
    }
});

PostSchema.virtual("comments", {
    ref: "Comment",
    localField: "_id",
    foreignField: "postId",
    justOne: true
});

export const PostModel = mongoose.models.Post || mongoose.model<IPost>("Post", PostSchema);

export type HPost = HydratedDocument<IPost>;
