import type { LoginTokens } from "../../../common/security";

export interface ILoginResponse{
    access_token: string;
    refresh_token: string;
}


export interface IGoogleSignupResult {
    status: 200 | 201;
    tokens: LoginTokens;
}

export interface IGoogleSignupResponse {
    access_token: string;
    refresh_token: string;
}
export interface IGoogleAccount {
    email: string;
    name?: string;
    picture?: string;
}