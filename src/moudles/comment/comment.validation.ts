import z from "zod";
import { generalValidation } from "../../common/utlis";
import { LanguageEnum } from "../../common/enum";
import { EmojiEnum } from "../../common/enum/reaction.enum";

export const createComment = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidation.id(lang)
        }),

        body: z.strictObject({
            content: z.string()
                .trim()
                .max(2000)
                .transform((content) => content || undefined)
                .optional(),

            mentions: z.array(generalValidation.id(lang))
                .min(1)
                .max(5)
                .transform((mentions) => [...new Set(mentions)])
                .optional(),

            replyCommentId: generalValidation.id(lang).optional()
        }),

        files: z.array(generalValidation.files(lang))
            .max(3)
            .default([])
    }).superRefine(({ body, files }, ctx) => {
        if (!body.content && files.length === 0) {
            ctx.addIssue({
                code: "custom",
                path: ["body", "content"],
                message: "Comment must contain content or attachments"
            });
        }
    });
};






export const getComments = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            postId: generalValidation.id(lang)
        }),
        
    });
};


export const getSpecificComment = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            commentId: generalValidation.id(lang)
        }),
        
    });
};


export const updateComment = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            commentId: generalValidation.id(lang)
        }),
        body: z.strictObject({
            content: z.string()
                .trim()
                .min(1)
                .max(2000)
        })
    });
};

export const softDeleteComment = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            commentId: generalValidation.id(lang)
        })
        
    });
};


export const hardDeleteComment = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            commentId: generalValidation.id(lang)
        })
    });
};




export const deleteSpecificComment = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            commentId: generalValidation.id(lang)
        })
    });
};

export const react = (lang: LanguageEnum) => {
    return z.object({
        params: z.strictObject({
            commentId: generalValidation.id(lang)
        }),
        body: z.strictObject({
            emoji: z.enum(EmojiEnum).default(EmojiEnum.LIKE)
        })
    });
};