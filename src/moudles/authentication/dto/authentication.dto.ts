import z from "zod"

import { signup ,confirmEmail, resendconfirmEmail, login, forgotPassword, verifyResetOtp, resetPassword, forgotPasswordLink, verifyResetLink, resetPasswordLink} from "../authentication.validation"

export type SignupDto=z.infer<ReturnType<typeof signup>>
export type ConfirmemailDto=z.infer<ReturnType<typeof confirmEmail>>["body"]
export type resendConfirmemailDto=z.infer<ReturnType<typeof resendconfirmEmail>>["body"]

export type LoginDto = z.infer<ReturnType<typeof login>>["body"];



export type ForgotPasswordDto = z.infer<ReturnType<typeof forgotPassword>>["body"];


export type VerifyResetOtpDto = z.infer<
  ReturnType<typeof verifyResetOtp>
>["body"];


export type ResetPasswordDto = z.infer<
  ReturnType<typeof resetPassword>
>["body"];




export type ForgotPasswordLinkDto = z.infer<
  ReturnType<typeof forgotPasswordLink>
>["body"];

export type VerifyResetLinkDto = z.infer<
  ReturnType<typeof verifyResetLink>
>["body"];

export type ResetPasswordLinkDto = z.infer<
  ReturnType<typeof resetPasswordLink>
>["body"];