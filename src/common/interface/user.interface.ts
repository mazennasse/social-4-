import {  AccountStatusEnum, GenderEnum, ProviderEnum, Role } from "../enum";

export interface IUser {
    status?:AccountStatusEnum
    changeStatusAt?:Date
    firstName: string;
    LastName: string;
    username?: string;
    email: string;
    password: string;
    isPrivate: boolean;
    gender: GenderEnum;
    role: Role;
    provider: ProviderEnum;
    twoStepVerification: boolean;
    phone?: string;
    DOB?: Date;
    confirmEmail?: Date;
    image?: string;
    coverImage?: string[];
    changeCredintailsTime?: Date;
    createdAt?: Date;
    updatedAt?: Date;
}

