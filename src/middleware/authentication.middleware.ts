
import type { Request, Response, NextFunction } from "express";
import { Role, TokenType } from "../common/enum";
import {
    ForbiddenRequestException,
    UnauthorizedRequestException
} from "../common/exception";
import {
    tokenService,
    type TokenPayload
} from "../common/security/token.security";
type AuthenticatedRequest = Request & {
    user?: Awaited<ReturnType<typeof tokenService.authBasic>>;
    payload?: TokenPayload;
};

export const bearerauth = async ({
    req,
    tokenType = TokenType.ACCESS
}: {
    req: AuthenticatedRequest;
    tokenType?: TokenType;
}): Promise<void> => {
    const authorization = req.headers.authorization;

    if (!authorization) {
        throw new UnauthorizedRequestException("unauthorized");
    }

    const [key, token] = authorization.split(" ");

    if (key !== "Bearer" || !token) {
        throw new UnauthorizedRequestException(
            "invalid authentication credentials"
        );
    }

    const { account, payload } = await tokenService.decodeToken({
    token,
    tokenType
});

    req.user = account;
    req.payload = payload;
};

export const authentication = (
    tokenType: TokenType = TokenType.ACCESS
) => {
    return async (
        req: Request,
        res: Response,
        next: NextFunction
    ): Promise<void> => {
        try {
            const authorization = req.headers.authorization;

            if (!authorization) {
                throw new UnauthorizedRequestException("unauthorized");
            }

            const [key, credential] = authorization.split(" ");

            if (!credential) {
                throw new UnauthorizedRequestException(
                    "invalid authentication credentials"
                );
            }

            const authenticatedReq = req as AuthenticatedRequest;

            switch (key) {
                case "Basic": {
                    const decoded = Buffer.from(
                        credential,
                        "base64"
                    ).toString();

                    const [email, password] = decoded.split(":");

                    if (!email || !password) {
                        throw new UnauthorizedRequestException(
                            "invalid basic credentials"
                        );
                    }

                    authenticatedReq.user = await tokenService.authBasic({
                        email,
                        password
                    });

                    break;
                }

                case "Bearer": {
                    await bearerauth({
                        req: authenticatedReq,
                        tokenType
                    });

                    break;
                }

                default:
                    throw new ForbiddenRequestException(
                        "invalid authentication schema"
                    );
            }

            next();
        } catch (error) {
            next(error);
        }
    };
};



export const authorization = (accessRole: Role) => {
    return (
        req: Request,
        res: Response,
        next: NextFunction
    ): void => {
        if (!req.user) {
            next(new UnauthorizedRequestException("unauthorized"));
            return;
        }

        if (req.user.role < accessRole) {
            next(
                new ForbiddenRequestException(
                    "there is not allowed for you"
                )
            );
            return;
        }

        next();
    };
};
