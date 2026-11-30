import { DataBaseRepository } from "./base.repository";
import { INotification } from "../interface/notification.interface";
import { NotificationModel } from "../../DB/models/notification.model";

export class NotificationRepository extends DataBaseRepository<INotification> {
    constructor() {
        super(NotificationModel);
    }
}