import type {
    Request,
    Response,
    NextFunction,
    RequestHandler
} from "express";

import {
    processFileMulterUpload
} from "../common/utlis/multer/local.multer.js";

import { BadRequestException } from "../common/exception/domain.exception.js";

import { UploadStorageTypeEnum } from "../common/enum/multer.enum.js";

export const uploadMiddleware = ({
    isrequired = true,
    multermiddleware,
    customPath = "general",
    validation,
    storageType = UploadStorageTypeEnum.LOCAL
}: {
    isrequired?: boolean;
    multermiddleware: RequestHandler;
    customPath?: string;
    validation: string[];
    storageType?: UploadStorageTypeEnum;
}): RequestHandler => {

    return (req: Request, res: Response, next: NextFunction) => {

        multermiddleware(req, res, async (error?: unknown) => {

            if (error) {
                next(
                    new BadRequestException(
                        error instanceof Error
                            ? error.message
                            : "File upload failed"
                    )
                );
                return;
            }

            try {
                const existsFiles =
                    Boolean(req.file) ||
                    (Array.isArray(req.files) && req.files.length > 0) ||
                    (
                        req.files !== undefined &&
                        !Array.isArray(req.files) &&
                        Object.keys(req.files).length > 0
                    );

                if (isrequired && !existsFiles) {
                    next(new BadRequestException("file is required"));
                    return;
                }

                await processFileMulterUpload({
                    req,
                    customPath,
                    validation,
                    storageType
                });

                next();

            } catch (error) {
                next(error);
            }
        });
    };
};