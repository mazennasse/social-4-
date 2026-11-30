import z from "zod";
import { follow, getProfile, searchUsers, unfollow, updatePrivacy, updateProfile } from "./user.validation";

export type UpdateProfileDto = z.infer<
    ReturnType<typeof updateProfile>
>["body"];

export type FollowDto = z.infer<
    ReturnType<typeof follow>
>["params"];

export type UnfollowDto = z.infer<
    ReturnType<typeof unfollow>
>["params"];

export type SearchUsersDto = z.infer<
    ReturnType<typeof searchUsers>
>["query"];


export type UpdatePrivacyDto = z.infer<
    ReturnType<typeof updatePrivacy>
>["body"];

export type GetProfileDto = z.infer<
    ReturnType<typeof getProfile>
>["params"];