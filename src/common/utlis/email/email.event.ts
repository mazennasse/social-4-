
import { EventEmitter } from "node:events";
import { EmailSubject } from "../../enum";
import { sendemail } from "./send.email";
import { getEmailTemplate } from "./templates/confirmemail.template";

export const emailEvent = new EventEmitter();

emailEvent.on("sendEmail", async ({
    recipient,
    subject = EmailSubject.CONFIRM_EMAIL,
    data
}: {
    recipient: {
        to?: string[];
        cc?: string[];
        bcc?: string[];
    };
    subject?: EmailSubject;
    data: string;
}) => {
    try {
        await sendemail({
            ...recipient,
            subject,
            html: getEmailTemplate({ subject, data })
        });
    } catch (error) {
        console.log(error);
        console.log("Failed to send email");
    }
});
