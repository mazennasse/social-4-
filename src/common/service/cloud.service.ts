import { CompleteMultipartUploadCommandOutput, ObjectCannedACL, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import {
    APPLICATION_NAME,
    AWS_ACCESS_KEY_ID,
    AWS_ACCESS_SECRET_KEY,
    AWS_BUCKET_NAME,
    AWS_REGION
} from "../../config";
import type { Express } from "express";
import { randomUUID } from "node:crypto";
import { BadRequestException } from "../exception";
import { Progress, Upload } from "@aws-sdk/lib-storage";

export class CloudService {
    private cloudClient: S3Client;

    constructor() {
        this.cloudClient = new S3Client({
            region: AWS_REGION,
            credentials: {
                accessKeyId: AWS_ACCESS_KEY_ID,
                secretAccessKey: AWS_ACCESS_SECRET_KEY
            }
        });
    }     
    private generateKey({folder="public",file}:{folder?:string,file:Express.Multer.File}){
        return `${APPLICATION_NAME}/${folder}/${randomUUID()}_${file.originalname}`
    }

    async uploadAsset({
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        file,
        folder = "general"
    }: {
        ACL?: ObjectCannedACL;
        Bucket?: string;
        file: Express.Multer.File;
        folder?: string;
    }): Promise<string> {
        const Key = this.generateKey({folder,file})

        const command = new PutObjectCommand({
            Bucket,
            Key,
            ACL,
            Body: file.buffer,
            ContentType: file.mimetype
        });
        if(!command.input.Key){
            throw new BadRequestException("fail to upload this assets")
        }

        await this.cloudClient.send(command);

        return command.input.Key;
    }



    async uploadLargeAsset({
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        file,
        folder = "general",
        partSize = 5
    }: {
        ACL?: ObjectCannedACL;
        Bucket?: string;
        file: Express.Multer.File;
        folder?: string;
        partSize: number;
    }): Promise<CompleteMultipartUploadCommandOutput> {

        const Key = this.generateKey({ folder, file });

        const upload = new Upload({
            client: this.cloudClient,
            params: {
                Bucket,
                Key,
                ACL,
                Body: file.buffer,
                ContentType: file.mimetype
            },
            partSize: partSize * 1024 * 1024
        });

        upload.on("httpUploadProgress", (process: Progress) => {
            console.log(
                `file upload is ${
                    (process.loaded as number) /
                    (process.total as number) * 100
                }%`
            );
        });

        return await upload.done();
    }





    
    async uploadAssets({
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        files,
        folder = "general"
    }: {
        ACL?: ObjectCannedACL;
        Bucket?: string;
        files: Express.Multer.File[];
        folder?: string;
    }): Promise<string[]> {
        

       return await Promise.all(files.map((file)=>{return this.uploadAsset({file,folder,Bucket,ACL})}))
       
    }

      async uploadLargeAssets({
        Bucket = AWS_BUCKET_NAME,
        ACL = ObjectCannedACL.private,
        files,
        folder = "general",
        partSize=5
    }: {
        ACL?: ObjectCannedACL;
        Bucket?: string;
        files: Express.Multer.File[];
        folder?: string;
        partSize:number
    }): Promise<string[]> {
        

       const result= await Promise.all(files.map((file)=>{return this.uploadLargeAsset({file,folder,Bucket,ACL,partSize})}))
       return await result.map((ele)=>{return ele.Key})as string[]
    }


    


}

export const cloudService = new CloudService();