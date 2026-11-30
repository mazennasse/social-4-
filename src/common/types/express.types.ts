import type { TokenService, TokenPayload } from "../security/token.security";

declare module "express-serve-static-core" {
    interface Request {
        validate: any;
        user?: Awaited<ReturnType<TokenService["authBasic"]>>;
        payload?: TokenPayload;
    }
}

export {};