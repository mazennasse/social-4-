import mongoose, { HydratedDocument } from "mongoose";
import { IFollowRequest } from "../../common/interface/IFollowRequest.interface";
import { FollowRequestStatusEnum } from "../../common/enum/FollowRequestStatus.enum";

const FollowRequestSchema = new mongoose.Schema<IFollowRequest>({
    requester: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    recipient: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    status: {
        type: String,
        enum: Object.values(FollowRequestStatusEnum),
        default: FollowRequestStatusEnum.PENDING,
        required: true
    }
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    validateBeforeSave: true,
    autoIndex: true
});

FollowRequestSchema.index({ requester: 1, recipient: 1, status: 1 });

export const FollowRequestModel = mongoose.models.FollowRequest || mongoose.model<IFollowRequest>("FollowRequest", FollowRequestSchema);

export type HFollowRequest = HydratedDocument<IFollowRequest>;