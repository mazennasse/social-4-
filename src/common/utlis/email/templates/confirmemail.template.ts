
import { EmailSubject } from "../../../enum";

type EmailTemplateData = {
    title?: string;
    data: string;
};

export const htmlTemplates: Record<
    EmailSubject,
    (data: EmailTemplateData) => string
> = {
    [EmailSubject.CONFIRM_EMAIL]: ({ title = "Confirm Email", data }) => `
        <!DOCTYPE html>
        <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>${title}</title>
            </head>
            <body style="font-family: Arial, sans-serif; padding: 20px;">
                <h2>${title}</h2>
                <p>Your verification code is:</p>
                <h1>${data}</h1>
            </body>
        </html>
    `,

    [EmailSubject.FORGOT_PASSWORD]: ({ title = "Forgot Password", data }) => `
        <!DOCTYPE html>
        <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>${title}</title>
            </head>
            <body style="font-family: Arial, sans-serif; padding: 20px;">
                <h2>${title}</h2>
                <p>Your password reset code is:</p>
                <h1>${data}</h1>
            </body>
        </html>
    `,

    [EmailSubject.TWO_STEP_VERIFICATION]: ({ title = "Two-Step Verification", data }) => `
        <!DOCTYPE html>
        <html>
            <head>
                <meta charset="UTF-8">
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <title>${title}</title>
            </head>
            <body style="font-family: Arial, sans-serif; padding: 20px;">
                <h2>${title}</h2>
                <p>Your two-step verification code is:</p>
                <h1>${data}</h1>
            </body>
        </html>
    `,
    [EmailSubject.FORGOT_PASSWORD_LINK]: ({
    title = "Reset Your Password",
    data,
}) => `
    <!DOCTYPE html>
    <html>
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <title>${title}</title>
        </head>
        <body style="font-family: Arial, sans-serif; padding: 20px;">
            <h2>${title}</h2>
            <p>We received a request to reset your password.</p>
            <p>Click the link below to reset your password:</p>
            <a href="${data}" style="
                display: inline-block;
                padding: 12px 24px;
                background-color: #2563eb;
                color: white;
                text-decoration: none;
                border-radius: 6px;
            ">
                Reset Password
            </a>
            <p>This link will expire in 10 minutes.</p>
            <p>If you did not request a password reset, please ignore this email.</p>
        </body>
    </html>
`,
};

export const getEmailTemplate = ({
    subject,
    title,
    data,
}: {
    subject: EmailSubject;
    title?: string;
    data: string;
}) => {
    const templateData: EmailTemplateData =
        title === undefined ? { data } : { title, data };

    return htmlTemplates[subject](templateData);
};
