import { NextFunction, Router ,Response} from "express"
import { authentication, ResponseFormatter, validation } from "../../middleware";
import { TokenType } from "../../common/enum";
import { AuthenticatedRequest } from "../user/user.controller";
import { IResponse } from "../../common/interface";
import { notificationModuleService } from "./notification.service";
import * as validators from "./notification.validation"
import { Types } from "mongoose";


const router=Router({
    strict:true,
    caseSensitive:true
})





router.get(
    "/",
    authentication(TokenType.ACCESS),
    validation(validators.getNotifications),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {

            const data = await notificationModuleService.getUserNotifications({
                userId: req.user._id,
                ...req.validate.query
            });

            return { status: 200, data };
        }
    )
);


router.patch(
    "/:notificationId/seen",
    authentication(TokenType.ACCESS),
    validation(validators.markNotificationAsSeen),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {

            const data = await notificationModuleService.markNotificationAsSeen({
                userId: req.user._id,
                notificationId: new Types.ObjectId(
                    req.validate.params.notificationId
                )
            });

            return { status: 200, data };
        }
    )
);


router.patch(
    "/seen-all",
    authentication(TokenType.ACCESS),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {

            const data = await notificationModuleService.markAllNotificationsAsSeen({
                userId: req.user._id
            });

            return { status: 200, data };
        }
    )
);


router.delete(
    "/:notificationId",
    authentication(TokenType.ACCESS),
    validation(validators.deleteNotification),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {

            const data = await notificationModuleService.deleteNotification({
                userId: req.user._id,
                notificationId: new Types.ObjectId(
                    req.validate.params.notificationId
                )
            });

            return { status: 200, data };
        }
    )
);



export default router