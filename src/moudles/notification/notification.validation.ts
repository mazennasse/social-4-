import { z } from "zod";

import { LanguageEnum } from "../../common/enum";
import { generalValidation } from "../../common/utlis";


export const getNotifications = (lang: LanguageEnum) => {
    return z.object({
        query: z.strictObject({
            page: z.coerce.number()
                .int()
                .min(1)
                .default(1),

            limit: z.coerce.number()
                .int()
                .min(1)
                .max(50)
                .default(10)
        })
    });
};


export const markNotificationAsSeen = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            notificationId: generalValidation.id(lang)
        })
    });
};


export const deleteNotification = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            notificationId: generalValidation.id(lang)
        })
    });
};