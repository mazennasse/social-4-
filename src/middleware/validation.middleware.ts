import { z } from "zod"
import { LanguageEnum } from "../common/enum"
import { BadRequestException } from "../common/exception"
import { NextFunction, Request, Response } from "express"
import { ValidationSchemaType } from "../common/utlis/validation.types"

export const validation = (schema: ValidationSchemaType) => {
    return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
        const lang = Number(req.headers["accept-language"] ?? LanguageEnum.EN)

        const files = Array.isArray(req.files)
            ? req.files
            : req.file
                ? [req.file]
                : []

        const body = { ...(req.body ?? {}) }

        if (req.is("multipart/form-data")) {

            for (const field of ["allowComments", "allowShare"]) {
                if (body[field] === "true") {
                    body[field] = true
                } else if (body[field] === "false") {
                    body[field] = false
                }
            }

            if (["0", "1", "2"].includes(body.privacy)) {
                body.privacy = Number(body.privacy)
            }

            if (typeof body.mentions === "string") {
                if (body.mentions.trim() === "") {
                    delete body.mentions
                } else {
                    try {
                        body.mentions = JSON.parse(body.mentions)
                    } catch {
                        
                    }
                }
            }
        }

        const validatorResult = schema(lang).safeParse({
            body,
            files,
            params: req.params,
            query: req.query,
            headers: req.headers
        })

        if (!validatorResult.success) {
            throw new BadRequestException(
                "validation error",
                validatorResult.error.issues
            )
        }

        req.validate = validatorResult.data
        next()
    }
}