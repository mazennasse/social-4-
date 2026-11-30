import { Router } from "express";
import type { Request,Response,NextFunction } from "express";
import  authservice  from "./authentication.service";
import { ResponseFormatter, validation } from "../../middleware";
import * as validators from "./authentication.validation"
import { IResponse } from "../../common/interface";
import { authentication } from "../../middleware/authentication.middleware";
import { LogoutEnum, TokenType } from "../../common/enum";
import { UnauthorizedRequestException } from "../../common/exception";
import { getIssuer } from "../../common/utlis";
import { IGoogleSignupResponse, ILoginResponse } from "./entities/authentication.entity";
const router=Router({
    strict:true,
    caseSensitive:true
})


router.post("/signup",validation(validators.signup),ResponseFormatter(
    async(
        req:Request,
          res:Response, 
          next:NextFunction
        ):Promise<IResponse>=>{
    const data = await authservice.signup(req.validate.body)
    return {status:201,data}

}))


router.patch("/confirm-email",validation(validators.confirmEmail),ResponseFormatter(async (req:Request , res:Response ,next:NextFunction)=>{
     await authservice.confirmEmail(req.validate.body)
     return {
            status: 200,
            message: "Email confirmed successfully"
        };
}))

router.patch("/resend-confirm-email",validation(validators.resendconfirmEmail),ResponseFormatter(async (req:Request , res:Response ,next:NextFunction)=>{
    await authservice.resendConfirmEmail(req.validate.body)
     return {
            status: 200,
            message: "Confirmation email sent successfully"
        };
}))



router.post(
    "/login",
    validation(validators.login),
    ResponseFormatter(
        async (
            req: Request,
            res: Response,
            next: NextFunction
        ): Promise<IResponse<ILoginResponse>> => {
            const data = await authservice.login(
                req.validate.body,
                getIssuer(req)
            );

            return { status: 200, data };
        }
    )
);



router.post(
    "/rotate-token",
    authentication(TokenType.REFRESH),
    ResponseFormatter(async (req: Request, res: Response, next: NextFunction): Promise<IResponse> => {
        if (!req.payload || !req.user) {
            throw new UnauthorizedRequestException("unauthorized");
        }

        const data = await authservice.rotateToken(
            req.payload,
            req.user,
            `${req.protocol}://${req.get("host")}`
        );

        return {
            status: 200,
            data
        };
    })
);



router.post(
    "/logout",
    authentication(TokenType.ACCESS),
    validation(validators.logout),
    ResponseFormatter(
        async (
            req: Request,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            if (!req.payload || !req.user) {
                throw new UnauthorizedRequestException("unauthorized");
            }

            const { action } = req.validate.body;

            await authservice.logout(
                req.payload,
                req.user,
                action ?? LogoutEnum.DEVICE
            );

            return {
                status: 200,
                data: {
                    message: "logged out successfully"
                }
            };
        }
    )
);


router.post(
    "/forgot-password",
    validation(validators.forgotPassword),
    ResponseFormatter(
        async (
            req: Request,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            await authservice.forgotPassword(req.validate.body)

            

            return {
                status: 200,
                data: {
                    message: "If the account exists an OTP has been sent"
                }
            };
        }
    )
);



router.post(
    "/verify-reset-otp",
    validation(validators.verifyResetOtp),
    ResponseFormatter(
        async (
            req: Request,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            await authservice.verifyForgetPasswordCode(
                req.validate.body
            );

            return {
                status: 200,
                data: {
                    message: "OTP verified successfully"
                }
            };
        }
    )
);



router.patch(
    "/reset-password",
    validation(validators.resetPassword),
    ResponseFormatter(
        async (
            req: Request,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const message = await authservice.resetPassword(
                req.validate.body
            );

            return {
                status: 200,
                data: {
                    message:"password changed"
                }
            };
        }
    )
);



router.post(
    "/forgot-password-link",
    validation(validators.forgotPasswordLink),
    ResponseFormatter(
        async (
            req: Request,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            await authservice.forgotPasswordLink(req.validate.body)

            

            return {
                status: 200,
                data: {
                    message: "If the account exists, a reset link has been sent"
                }
            };
        }
    )
);





router.post(
    "/verify-reset-link",
    validation(validators.verifyResetLink),
    ResponseFormatter(
        async (
            req: Request,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            await authservice.verifyResetLink(
                req.validate.body
            );

            return {
                status: 200,
                data: {
                    message: "Token Link verified successfully"
                }
            };
        }
    )
);



router.patch(
    "/reset-password-link",
    validation(validators.resetPasswordLink),
    ResponseFormatter(
        async (
            req: Request,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
             await authservice.resetPasswordLink(
                req.validate.body
            );

            return {
                status: 200,
                data: {
                    message:"password changed"
                }
            };
        }
    )
);

router.post(
    "/signup-with-gmail",
    ResponseFormatter(async (req: Request,
            res: Response,
            next: NextFunction): Promise<IResponse<IGoogleSignupResponse>> => {

        const { tokens, status } = await authservice.signupWithGoogle(
            req.body,
            getIssuer(req)
        );

        return {
            status,
            data: tokens
        };
    })
);





export default router