import mongoose from "mongoose";
import { FollowRequestStatusEnum } from "../enum/FollowRequestStatus.enum";

export interface IFollowRequest {
    requester: mongoose.Types.ObjectId;
    recipient: mongoose.Types.ObjectId;
    status: FollowRequestStatusEnum;
    createdAt?: Date;
    updatedAt?: Date;
}