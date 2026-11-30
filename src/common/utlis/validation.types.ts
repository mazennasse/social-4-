import { ZodType } from "zod"
import { LanguageEnum } from "../enum"

export type ValidationCode =
    102 | 103 | 104 | 105 | 106 | 107 |
    108 | 109 | 110 | 111 | 112


export type ValidationSchemaType=(lang:LanguageEnum)=> ZodType