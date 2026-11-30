import { Types } from "mongoose";
import { IUser } from "./user.interface";
import { NotificationTypeEnum } from "../enum/notification.enum";

export interface INotification {
    recipientId: Types.ObjectId | IUser;
    senderId: Types.ObjectId | IUser;
    type: NotificationTypeEnum;
    targetId: Types.ObjectId;
    isSeen: boolean;
    createdAt?: Date;
    updatedAt?: Date;
}