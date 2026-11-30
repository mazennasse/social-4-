
import z from "zod";
import {
    createPost,
    getAllPosts,
    getPost,
    getPostAboutMe,
    getPosts,
    react,
    sharePost,
    updatePost
} from "./post.validation";

export type CreatePostDto = z.infer<
    ReturnType<typeof createPost>
>["body"];

export type getPostsDto = z.infer<
    ReturnType<typeof getPosts>
>["query"];

export type getSinglePostAboutMeDto = z.infer<
    ReturnType<typeof getPostAboutMe>
>["params"];

export type getSinglePostDto = z.infer<
    ReturnType<typeof getPost>
>["params"];



export type UpdatePostDto = z.infer<
    ReturnType<typeof updatePost>
>["body"];


export type getAllPostsDto = z.infer<
    ReturnType<typeof getAllPosts>
>["query"];

export type ReactDto = z.infer<
    ReturnType<typeof react>>


    export type SharePostDto = z.infer<
    ReturnType<typeof sharePost>
>["body"];