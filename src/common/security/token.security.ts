import jwt, {
    type JwtPayload,
    type SignOptions,
    type Secret,
} from "jsonwebtoken";
import {
    ACCESS_USER_TOKEN_SIGNTURE,
    ACCESS_TOKEN_EXPIRES_IN,
    REFRESH_TOKEN_EXPIRES_IN,
    ACCESS_ADMIN_TOKEN_SIGNTURE,
    REFRESH_ADMIN_TOKEN_SIGNTURE,
    REFRESH_USER_TOKEN_SIGNTURE,
} from "../../config";
import {
    BadRequestException,
    NotFoundRequestException,
    UnauthorizedRequestException,
} from "../exception/index";
import { UserRepository } from "../repository/user.repository";
import { TokenType, Role } from "../enum";
import { randomUUID } from "node:crypto";
import { CacheSerivce, cahceservice } from "../service";
import { compare } from "./hash.security";
import mongoose from "mongoose";
import { toObjectId } from "../utlis";
import { HUser } from "../../DB/models";

export type TokenPayload = JwtPayload & {
    sub: string;
    jti: string;
    iat: number;
     aud: string | string[];
};

type CreateTokenParams = {
    payload?: string| Buffer|object;
    option?: SignOptions;
    secret?: Secret;
};

type VerifyTokenParams = {
    token?: string;
    secret?: Secret;
};

type UserIdParams = {
    userId: mongoose.Types.ObjectId | string;
};

type RevokeTokenKeyParams = UserIdParams & {
    jti: string;
};

type GetRoleSignatureParams = {
    role?: Role;
};

type GetFinalSignatureParams = {
    tokenType: TokenType;
    role?: Role;
};

type DecodeTokenParams = {
    token: string;
    tokenType?: TokenType;
};
type LoginTokenParams = {
    user: {
        _id: mongoose.Types.ObjectId;
        role: Role;
    };
    issuer: string;
};

type AuthBasicParams = {
    email: string;
    password: string;
};
export type LoginTokens = {
    access_token: string;
    refresh_token: string;
};

type CreateRevokeTokenParams = {
    payload: TokenPayload;
};

export class TokenService {
    private readonly userRepo: UserRepository;
    private readonly cacheService: CacheSerivce;

    constructor() {
        this.cacheService = cahceservice;
        this.userRepo = new UserRepository();
    }

    userBaserevokeTokenKey({ userId }: UserIdParams): string {
        return `user ::${userId.toString()}::RevokeToken`;
    }

    revokeTokenKey({ userId, jti }: RevokeTokenKeyParams): string {
        return `${this.userBaserevokeTokenKey({ userId })}::${jti}`;
    }

    async createToken({
        payload = {},
        option = {},
        secret = ACCESS_USER_TOKEN_SIGNTURE as Secret,
    }: CreateTokenParams): Promise<string> {
        return jwt.sign(payload, secret, option);
    }

    async verifiyToken({
    token = "",
    secret = ACCESS_USER_TOKEN_SIGNTURE as Secret,
}: VerifyTokenParams): Promise<string | JwtPayload> {
    return jwt.verify(token, secret);
}
    async getRoleSignture({ role = Role.USER }: GetRoleSignatureParams) {
        switch (role) {
            case Role.ADMIN:
                return {
                    accesssignture: ACCESS_ADMIN_TOKEN_SIGNTURE,
                    refreshsignture: REFRESH_ADMIN_TOKEN_SIGNTURE,
                };

            default:
                return {
                    accesssignture: ACCESS_USER_TOKEN_SIGNTURE,
                    refreshsignture: REFRESH_USER_TOKEN_SIGNTURE,
                };
        }
    }

    async getFinalSignture({
        tokenType = TokenType.ACCESS,
        role = Role.USER,
    }: GetFinalSignatureParams):Promise<string> {
        const signature = await this.getRoleSignture({ role });

        return tokenType === TokenType.ACCESS
            ? signature.accesssignture
            : signature.refreshsignture;
    }

    async decodeToken({
        token ,
        tokenType = TokenType.ACCESS,
    }: DecodeTokenParams):Promise<{account:HUser,payload:TokenPayload}> {
        const decoded = jwt.decode(token);

        if (
            !decoded ||
            typeof decoded === "string" ||
            !decoded.aud ||
            (Array.isArray(decoded.aud) && decoded.aud.length === 0)
        ) {
            throw new BadRequestException("there is no audience");
        }

        const roleValue = Array.isArray(decoded.aud)
            ? decoded.aud[0]
            : decoded.aud;

        const role = Number(roleValue);

        if (role !== Role.ADMIN && role !== Role.USER) {
            throw new BadRequestException("invalid token audience");
        }

        const payload = await this.verifiyToken({
            token,
            secret: (await this.getFinalSignture({
                tokenType,
                role,
            })) as Secret,
        });

            if (
        typeof payload === "string" ||
        typeof payload.sub !== "string" ||
        typeof payload.jti !== "string" ||
        typeof payload.iat !== "number" ||
        !payload.aud
    ) {
        throw new BadRequestException("missing token payload data");
    }

    const tokenPayload = payload as TokenPayload;

        const isRevoked = await this.cacheService.exisits({
            key: this.revokeTokenKey({
                userId: tokenPayload.sub,
                jti: tokenPayload.jti,
            }),
        });

        if (isRevoked) {
            throw new UnauthorizedRequestException(
                "expired login credintails",
            );
        }

        const account = await this.userRepo.findById({
            id: toObjectId(tokenPayload.sub )
        });

        if (!account) {
            throw new NotFoundRequestException("this user is not found");
        }

        const changeTime = account.changeCredintailsTime
            ? new Date(account.changeCredintailsTime).getTime()
            : 0;

        if (changeTime > tokenPayload.iat * 1000) {
            throw new UnauthorizedRequestException(
                "expired login credintails",
            );
        }

        return { account, payload: tokenPayload };
    }

    async createCredintialsLogin({
        user,
        issuer,
        
    }: LoginTokenParams): Promise<LoginTokens>  {
        const { accesssignture, refreshsignture } =
            await this.getRoleSignture({
                role: user.role,
            });

        const jwtid = randomUUID();

        const access_token = await this.createToken({
            payload: {
                sub: user._id.toString(),
            },
            option: {
                
                audience: [String(user.role)],
                issuer,
                expiresIn: ACCESS_TOKEN_EXPIRES_IN,
                jwtid,
            },
            secret: accesssignture as Secret,
        });

        const refresh_token = await this.createToken({
            payload: {
                sub: user._id.toString(),
            },
            option: {
                
                audience: [String(user.role)],
                issuer,
                expiresIn: REFRESH_TOKEN_EXPIRES_IN,
                jwtid,
            },
            secret: refreshsignture as Secret,
        });

        return { access_token, refresh_token };
    }

    async authBasic({
        email,
        password,
    }: AuthBasicParams) {
        const account = await this.userRepo.findOne({
            filter: { email },
        });

        if (!account) {
            throw new NotFoundRequestException(
                "this email is not found",
            );
        }

        const match = await compare(password, account.password);

        if (!match) {
            throw new UnauthorizedRequestException("invalid login");
        }

        return account;
    }

    async createRevokeToken({
        payload,
    }: CreateRevokeTokenParams): Promise<void> {
        const now = Math.floor(Date.now() / 1000);
        const refreshTokenExpire =
            payload.iat + Number(REFRESH_TOKEN_EXPIRES_IN);
        const ttl = refreshTokenExpire - now;

        if (ttl <= 0) {
            return;
        }

        await this.cacheService.set({
            key: this.revokeTokenKey({
                userId: payload.sub,
                jti: payload.jti,
            }),
            value: payload.jti,
            ttl,
        });
    }
}

export const tokenService = new TokenService();