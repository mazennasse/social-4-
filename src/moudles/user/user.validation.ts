import { z } from "zod";
import { GenderEnum, LanguageEnum } from "../../common/enum";
import { generalValidation } from "../../common/utlis";
import { FollowRequestStatusEnum } from "../../common/enum/FollowRequestStatus.enum";
export const updateProfile = (lang: LanguageEnum) => {
    return z.object({
        body: z.strictObject({
            username: generalValidation.username(lang).optional(),
            email: generalValidation.email(lang).optional(),
            phone: generalValidation.phone(lang).optional(),
            gender: z.nativeEnum(GenderEnum).optional(),
            DOB: z.coerce.date().optional(),
            image: z.string().optional(),
            coverImage: z.array(z.string()).optional()
        })
    });
};



export const follow = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            followingId: generalValidation.id(lang)
        })
    });
};

export const handleFollowRequest = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            requestId: generalValidation.id(lang)
        }),
        body: z.strictObject({
            action: z.enum([
                FollowRequestStatusEnum.ACCEPTED,
                FollowRequestStatusEnum.REJECTED
            ])
        })
    });
};

export const unfollow = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            followingId: generalValidation.id(lang)
        })
    });
};

export const searchUsers = (lang: LanguageEnum) => {
    return z.object({
        query: z.strictObject({
            keyword: z.string().trim().min(1),
            page: z.coerce.number().int().min(1).default(1),
            limit: z.coerce.number().int().min(1).max(50).default(10)
        })
    });
};

export const updatePrivacy = (lang: LanguageEnum) => z.object({
    body: z.strictObject({
        isPrivate: z.boolean()
    })
});

export const getProfile = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            userId: generalValidation.id(lang)
        })
    });
};


export const cancelFollowRequest = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            requestId: generalValidation.id(lang)
        })
    });
};