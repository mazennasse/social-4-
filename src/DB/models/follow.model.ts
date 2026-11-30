import mongoose, { HydratedDocument } from "mongoose";
import { IFollow } from "../../common/interface/IFollow.interface";

const FollowSchema = new mongoose.Schema<IFollow>({
    follower: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    following: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    }
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    validateBeforeSave: true,
    autoIndex: true
});

FollowSchema.index({ follower: 1, following: 1 }, { unique: true });

export const FollowModel = mongoose.models.Follow || mongoose.model<IFollow>("Follow", FollowSchema);

export type HFollow = HydratedDocument<IFollow>;