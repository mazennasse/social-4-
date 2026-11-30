
import mongoose, { HydratedDocument } from "mongoose";
import { INotification } from "../../common/interface/notification.interface";
import { NotificationTypeEnum } from "../../common/enum/notification.enum";

const NotificationSchema = new mongoose.Schema<INotification>({
    recipientId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    senderId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    type: {
        type: Number,
        enum: NotificationTypeEnum,
        required: true
    },

    targetId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true
    },

    isSeen: {
        type: Boolean,
        default: false
    }
}, {
    timestamps: true,
    strict: true,
    strictQuery: true,
    validateBeforeSave: true,
    autoIndex: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true }
});

// Prevent self notifications
NotificationSchema.pre("validate", function () {
    if (this.recipientId.toString() === this.senderId.toString()) {
        this.invalidate(
            "senderId",
            "Users cannot receive notifications from themselves"
        );
    }
});

// Index for recipient 
NotificationSchema.index({
    recipientId: 1,
    createdAt: -1
});

export const NotificationModel =
    mongoose.models.Notification ||
    mongoose.model<INotification>("Notification", NotificationSchema);

export type HNotification = HydratedDocument<INotification>;
