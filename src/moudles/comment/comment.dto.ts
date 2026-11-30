import z from "zod";
import { createComment, deleteSpecificComment, getComments, getSpecificComment, react, updateComment } from "./comment.validation";
export type CreateCommentParamsDto = z.infer<
    ReturnType<typeof createComment>
>["params"];
export type CreateCommentDto = z.infer<
    ReturnType<typeof createComment>
>["body"];

export type getPostCommentsDto = z.infer<
    ReturnType<typeof getComments>
>["params"];

export type getSpecificCommentDto = z.infer<
    ReturnType<typeof getSpecificComment>
>["params"];

export type UpdateCommentParamsDto = z.infer<
    ReturnType<typeof updateComment>
>["params"];

export type UpdateCommentDto = z.infer<
    ReturnType<typeof updateComment>
>["body"];

export type deleteSpecificCommentDto = z.infer<
    ReturnType<typeof deleteSpecificComment>
>["params"];


export type ReactDto = z.infer<
    ReturnType<typeof react>
>;