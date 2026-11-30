
import { config } from "dotenv";
import { resolve } from "path";

export const NODE_ENV: string = process.env.NODE_ENV ?? "development";

config({
    path: resolve(`.env.${NODE_ENV}`)
});

export const PORT: number = parseInt(process.env.PORT ?? "9000");
export const DB_URI: string = process.env.DB_URI as string;

export const ENC_KEY: Buffer = Buffer.from(
    process.env.ENC_KEY ?? "",
    "hex"
);

export const IV_LENGTH: number = parseInt(process.env.IV_LENGTH ?? "16");

export const ACCESS_USER_TOKEN_SIGNTURE: string = process.env.ACCESS_USER_TOKEN_SIGNTURE as string;
export const ACCESS_ADMIN_TOKEN_SIGNTURE: string = process.env.ACCESS_ADMIN_TOKEN_SIGNTURE as string;
export const REFRESH_ADMIN_TOKEN_SIGNTURE: string = process.env.REFRESH_ADMIN_TOKEN_SIGNTURE as string;
export const REFRESH_USER_TOKEN_SIGNTURE: string = process.env.REFRESH_USER_TOKEN_SIGNTURE as string;

export const ACCESS_TOKEN_EXPIRES_IN: number = parseInt(process.env.ACCESS_TOKEN_EXPIRES_IN ?? "1800");
export const REFRESH_TOKEN_EXPIRES_IN: number = parseInt(process.env.REFRESH_TOKEN_EXPIRES_IN ?? "31536000");

export const WEB_CLIENT_IDS: string[] = (process.env.WEB_CLIENT_IDS ?? "").split(",");

export const REDIS_URI: string = process.env.REDIS_URI as string;

export const APP_PASSWORD: string = process.env.APP_PASSWORD as string;
export const APP_EMAIL: string = process.env.APP_EMAIL as string;

export const INSTGRAM_LINK: string = process.env.INSTGRAM_LINK as string;
export const TWITTER_LINK: string = process.env.TWITTER_LINK as string;
export const FACEBOOK_LINK: string = process.env.FACEBOOK_LINK as string;

export const ORIGINS: string[] = (process.env.ORIGINS ?? "").split(",")


export const AWS_ACCESS_KEY_ID: string = process.env.AWS_ACCESS_KEY_ID as string;

export const AWS_ACCESS_SECRET_KEY: string = process.env.AWS_ACCESS_SECRET_KEY as string;
export const AWS_REGION: string = process.env.AWS_REGION as string;
export const AWS_BUCKET_NAME: string = process.env.AWS_BUCKET_NAME as string;

export const APPLICATION_NAME: string = process.env.APPLICATION_NAME as string;


