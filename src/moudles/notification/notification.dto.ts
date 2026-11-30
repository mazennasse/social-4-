
import { Types } from "mongoose";
import { z } from "zod";
import { NotificationTypeEnum } from "../../common/enum/notification.enum";
import { getNotifications, markNotificationAsSeen } from "./notification.validation";


export type CreateNotificationDto = {
    senderId: Types.ObjectId;
    recipientIds: Types.ObjectId[];
    type: NotificationTypeEnum;
    targetId: Types.ObjectId;
    title: string;
    body: string;
};


export type GetNotificationsQueryDto = z.infer<
    ReturnType<typeof getNotifications>
>["query"];

export type GetUserNotificationsDto = GetNotificationsQueryDto & {
    userId: Types.ObjectId;
};




export type MarkNotificationAsSeenDto = {
    userId: Types.ObjectId;
    notificationId: Types.ObjectId;
};

export type MarkAllNotificationsAsSeenDto = {
    userId: Types.ObjectId;
};
export type DeleteNotificationDto = {
    userId: Types.ObjectId;
    notificationId: Types.ObjectId;
};

export type DeleteNotificationsByTargetDto = {
    targetId: Types.ObjectId;
};