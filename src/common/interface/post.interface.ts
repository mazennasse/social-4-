
import { Types } from "mongoose";
import { PostStatusEnum } from "../enum";
import { IUser } from "./user.interface";
import { PrivacyEnum } from "../enum/reaction.enum";
import { EmojiEnum } from "../enum/reaction.enum";

export interface IReaction {
    createdBy: Types.ObjectId | IUser;
    emoji:EmojiEnum
    createdAt?: Date;
    updatedAt?: Date;
}

export interface IPost {
    folderId:string
    content?: string;
    changeStatusAt?: Date;
    attachments: string[];
    createdBy: Types.ObjectId | IUser;
    allowComments: boolean;
    isDeleted: boolean;
    createdAt?: Date;
    updatedAt?: Date;
    status?: PostStatusEnum;
    mentions?: (Types.ObjectId | IUser)[];
    reactions: IReaction[];
    privacy: PrivacyEnum;
    sharedBy: (Types.ObjectId | IUser)[];
    allowShare: boolean;
    sharedPostId?: Types.ObjectId | IPost;
}
