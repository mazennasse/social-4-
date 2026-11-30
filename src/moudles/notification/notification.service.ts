
import { Types } from "mongoose";

import { NotificationRepository } from "../../common/repository/notification.repository";
import {
    notificationService,
    NotificationService
} from "../../common/service";

import { NotificationTypeEnum } from "../../common/enum/notification.enum";
import { CreateNotificationDto, DeleteNotificationDto, DeleteNotificationsByTargetDto, GetUserNotificationsDto, MarkAllNotificationsAsSeenDto, MarkNotificationAsSeenDto } from "./notification.dto";


export class NotificationModuleService {
    private notificationService: NotificationService;
    private notificationRepo: NotificationRepository;

    constructor() {
        this.notificationService = notificationService;
        this.notificationRepo = new NotificationRepository();
    }

    private getUniqueRecipients({// get array of recipients that we will sent to them notification  execlude sender 
        senderId,
        recipientIds
    }: {
        senderId: Types.ObjectId;
        recipientIds: Types.ObjectId[];
    }): Types.ObjectId[] {

        const uniqueRecipients = new Map<string, Types.ObjectId>();

        for (const recipientId of recipientIds) {
            const id = recipientId.toString();

            if (id !== senderId.toString()) {
                uniqueRecipients.set(id, recipientId);
            }
        }

        return [...uniqueRecipients.values()];
    }


    async createNotification({
        senderId,
        recipientIds,
        type,
        targetId,
        title,
        body
    }: CreateNotificationDto): Promise<void> {

        const uniqueRecipients = this.getUniqueRecipients({ // array of recipients
            senderId,
            recipientIds
        });

        if (!uniqueRecipients.length) {
            return;
        }

        const notifications = uniqueRecipients.map((recipientId) => ({ //array of notifications each notification to recipient
            recipientId,
            senderId,
            type,
            targetId,
            isSeen: false
        }));

        await this.notificationRepo.create({
            data: notifications
        });// inser manyyy

        try {  // return token for each recipient
            const tokens = await Promise.all(
                uniqueRecipients.map((recipientId) =>
                    this.notificationService.getFCMs({
                        userId: recipientId
                    })
                )
            );

            const uniqueTokens = [...new Set(tokens.flat())];

            if (uniqueTokens.length) {
                await this.notificationService.sendNotifications({ // send notifiaction actualy
                    tokens: uniqueTokens,
                    notification: {
                        title,
                        body
                    }
                });
            }

        } catch (error) {
            console.error("Push notification failed:", error);
        }
    }


    async getUserNotifications({
        userId,
        page = 1,
        limit = 10
    }: GetUserNotificationsDto) {

        // we need to read notification of user that authenticated that has notification
        const filter = {
            recipientId: userId
        };

        const [notifications, unreadCount] = await Promise.all([

            this.notificationRepo.paginate({   // get all notification 
                filter,
                page,
                size: limit,
                options: {
                    sort: {
                        createdAt: -1
                    }
                }
            }),

            this.notificationRepo.countDocs({ //count docs of notification that dosent read
                filter: {
                    ...filter,
                    isSeen: false
                }
            })

        ]);

        return {
            ...notifications,
            unreadCount
        };
    }
 async markNotificationAsSeen({
        userId,
        notificationId
    }: MarkNotificationAsSeenDto) {

        return await this.notificationRepo.updateOne({
            filter: {
                _id: notificationId,
                recipientId: userId
            },
            update: {
                $set: {
                    isSeen: true
                }
            }
        });
    }


    async markAllNotificationsAsSeen({
        userId
    }: MarkAllNotificationsAsSeenDto) {

        return await this.notificationRepo.updateMany({
            filter: {
                recipientId: userId,
                isSeen: false
            },
            update: {
                $set: {
                    isSeen: true
                }
            }
        });
    }

async deleteNotification({
    userId,
    notificationId
}: DeleteNotificationDto) {

    return await this.notificationRepo.deleteOne({
        filter: {
            _id: notificationId,
            recipientId: userId
        }
    });
}

async deleteNotificationsByTarget({
    targetId
}: DeleteNotificationsByTargetDto) {

    return await this.notificationRepo.deleteMany({
        filter: {
            targetId
        }
    });
}





}


export const notificationModuleService =new NotificationModuleService();
