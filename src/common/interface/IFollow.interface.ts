import mongoose, { Types } from "mongoose";

export interface IFollow {
    follower: mongoose.Types.ObjectId
    following: mongoose.Types.ObjectId;
    createdAt?: Date;
    updatedAt?: Date;
}