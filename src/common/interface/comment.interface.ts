import { Types } from "mongoose";
import { CommentStatusEnum } from "../enum";
import { IPost, IReaction } from "./post.interface";
import { IUser } from "./user.interface";

export interface IComment {
    folderId: string;
    changeStatusAt?:Date
    attachments:string[]
    reactions?:IReaction[],
    mentions?: (Types.ObjectId | IUser)[];
    status?:CommentStatusEnum
    content?: string;
    createdBy: Types.ObjectId;
    postId: Types.ObjectId | IPost
    replyCommentId:(Types.ObjectId | IComment);
    createdAt?: Date;
    updatedAt?: Date;
}