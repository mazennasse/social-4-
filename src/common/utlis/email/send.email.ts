
import nodemailer, { type SendMailOptions } from "nodemailer";
import { APP_EMAIL, APP_PASSWORD } from "../../../config";
import { BadRequestException } from "../../exception";
import { EmailSubject } from "../../enum";

const transporter = nodemailer.createTransport({
    service: "gmail",
    secure: true,
    auth: {
        user: APP_EMAIL,
        pass: APP_PASSWORD,
    },
});



export async function sendemail({
    to,
    cc,
    bcc,
    subject,
    text,
    html,
    attachments = [],
}: {
    to?: string[];
    cc?: string[];
    bcc?: string[];
    subject: EmailSubject;
    text?: string;
    html?: string;
    attachments?: SendMailOptions["attachments"];
}) {
    if (!to?.length && !cc?.length && !bcc?.length) {
        throw new BadRequestException("Invalid recipient");
    }

    if (!html?.length && !text?.length && !attachments.length) {
        throw new BadRequestException("Invalid email content");
    }

    try {
        const info = await transporter.sendMail({
            from: `"Mazen Nasser" <${APP_EMAIL}>`,
            to,
            cc,
            bcc,
            subject,
            text,
            html,
            attachments,
        });

        console.log("Message sent:", info.messageId);

        return info;
    } catch (error) {
        console.error("Error while sending email:", error);
        throw error;
    }
}

export const userOtpKey = ({
    email,
    subject,
}: {
    email: string;
    subject: EmailSubject;
}): string => {
    return `user with email ${email} ${subject} otp`;
};

export const userEmailTrialsOtpKey = ({
    email,
    subject,
}: {
    email: string;
    subject: EmailSubject;
}): string => {
    return `${userOtpKey({ email, subject })}::trials`;
};

export const userResetLinkKey = ({
    email,
}: {
    email: string;
}): string => {
    return `user::${email}::ResetPasswordLink`;
};