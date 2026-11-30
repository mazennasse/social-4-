
import { emoji, z } from "zod";
import { LanguageEnum } from "../../common/enum";
import { EmojiEnum, PrivacyEnum } from "../../common/enum/reaction.enum";
import { generalValidation } from "../../common/utlis";



export const createPost = (lang: LanguageEnum) => {
    return z.object({
        body: z.strictObject({
            content: z.string()
                .trim()
                .max(50000)
                .transform((content) => content || undefined)
                .optional(),

            allowComments: z.boolean().optional(),

            privacy: z.nativeEnum(PrivacyEnum)
                .default(PrivacyEnum.PUBLIC),

            mentions: z.array(generalValidation.id(lang))
                .min(1)
                .max(5)
                .transform((mentions) => [...new Set(mentions)])
                .optional(),

            allowShare: z.boolean().default(true)
        }),

        files: z.array(generalValidation.files(lang))
            .max(5)
            .default([])
    }).superRefine(({ body, files }, ctx) => {
        if (!body.content && files.length === 0) {
            ctx.addIssue({
                code: "custom",
                path: ["body", "content"],
                message: "Post must contain content or attachments"
            })
        }
    })
}



export const getPosts = (lang: LanguageEnum) => {
    return z.object({
        query: z.strictObject({
            page: z.coerce.number().int().min(1).default(1),
            limit: z.coerce.number().int().min(1).max(50).default(10),
            search:z.string().optional()
        })
    });
};

export const getPostAboutMe = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidation.id(lang)
        })
    });
};

export const getPost = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidation.id(lang)
        })
    });
};


export const updatePost = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidation.id(lang)
        }),

        body: z.strictObject({
            content: z.string()
                .trim()
                .max(50000)
                .optional(),

            privacy: z.nativeEnum(PrivacyEnum).optional(),

            mentions: z.array(generalValidation.id(lang))
                .max(5)
                .transform((mentions) => [...new Set(mentions)])
                .optional(),

            allowShare: z.boolean().optional(),

            allowComments: z.boolean().optional(),

            removeAttachments: z.array(
                z.string().trim().min(1)
            )
                .min(1)
                .transform((attachments) => [...new Set(attachments)])
                .optional()
        }),

        files: z.array(generalValidation.files(lang))
            .max(5)
            .default([])
    }).superRefine(({ body, files }, ctx) => {
        const hasBodyData = Object.entries(body).some(
            ([key, value]) =>
                key !== "removeAttachments" &&
                value !== undefined
        );

        const hasRemovedAttachments =
            (body.removeAttachments?.length ?? 0) > 0;

        if (
            !hasBodyData &&
            files.length === 0 &&
            !hasRemovedAttachments
        ) {
            ctx.addIssue({
                code: "custom",
                path: ["body"],
                message: "At least one field or attachment is required"
            });
        }
    });
};



export const deletePost = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidation.id(lang)
        })
    });
};


export const getAllPosts = (lang: LanguageEnum) => {
    return z.object({
        query: z.strictObject({
            page: z.coerce.number().int().min(1).default(1),
            limit: z.coerce.number().int().min(1).max(50).default(10),
            search:z.string().optional()
        })
    });
};

export const react = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidation.id(lang)
        }),
        body:z.strictObject({
            emoji:z.enum(EmojiEnum).default(EmojiEnum.LIKE)
        })
    });
};

export const sharePost = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidation.id(lang)
        }),

        body: z.strictObject({
            content: z.string()
                .trim()
                .max(50000)
                .transform((content) => content || undefined)
                .optional(),

            privacy: z.nativeEnum(PrivacyEnum)
                .default(PrivacyEnum.PUBLIC)
        })
    });
};