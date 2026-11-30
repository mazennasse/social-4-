import multer from "multer";
import { randomUUID } from "crypto";
import {
    mkdir,
    rename,
    unlink,
    writeFile,
    copyFile
} from "fs/promises";
import { extname, resolve } from "path";
import {
    fileTypeFromBuffer,
    fileTypeFromFile
} from "file-type";
import type { Request } from "express";
import { tmpdir } from "os";
import { BadRequestException } from "../../exception/domain.exception.js";
import {
    StorageApproachEnum,
    UploadStorageTypeEnum
} from "../../enum/multer.enum.js";

export const fileValidtion = {
    image: ["image/jpeg", "image/png", "image/gif"],
    files: ["application/json", "application/pdf"]
} satisfies Record<string, string[]>;

type DetectedFileType = NonNullable<
    Awaited<ReturnType<typeof fileTypeFromBuffer>>
>;

export type ProcessedFile = {
    file: Express.Multer.File;
    result: DetectedFileType;
};

export type UploadedFile = Express.Multer.File & {
    FinalPath?: string;
};

export type SavedFile = Express.Multer.File & {
    FinalPath: string;
};

export const localFileUpload = ({
    maxFileSize = 5,
    storageApproach = StorageApproachEnum.MEMORY
}: {
    maxFileSize?: number;
    storageApproach?: StorageApproachEnum;
} = {}) => {
    const storage =
        storageApproach === StorageApproachEnum.MEMORY
            ? multer.memoryStorage()
            : multer.diskStorage({
                destination(req, file, callback) {
                    callback(null, tmpdir());
                },
                filename(req, file, callback) {
                    callback(
                        null,
                        `${randomUUID()}${extname(file.originalname)}`
                    );
                }
            });

    return multer({
        storage,
        limits: {
            fileSize: maxFileSize * 1024 * 1024
        }
    });
};

export const processFile = async ({
    file,
    validation
}: {
    file: Express.Multer.File;
    validation: string[];
}): Promise<ProcessedFile> => {
    const result = file.path
        ? await fileTypeFromFile(file.path)
        : await fileTypeFromBuffer(file.buffer);

    if (!result || !validation.includes(result.mime)) {
        throw new BadRequestException("invalid file format type");
    }

    return { file, result };
};

export const processFiles = async ({
    files,
    validation
}: {
    files: Express.Multer.File[];
    validation: string[];
}): Promise<ProcessedFile[]> => {
    const validatedFiles: ProcessedFile[] = [];

    for (const file of files) {
        const result = await processFile({
            file,
            validation
        });

        validatedFiles.push(result);
    }

    return validatedFiles;
};

export const saveFile = async ({
    customPath = "general",
    file,
    result
}: {
    customPath?: string;
    file: Express.Multer.File;
    result: DetectedFileType;
}): Promise<SavedFile> => {
    const directory = resolve(`./assets/${customPath}`);

    await mkdir(directory, { recursive: true });

    const finalPath = resolve(
        `./assets/${customPath}/${randomUUID()}.${result.ext}`
    );

    if (file.path) {
        try {
            await rename(file.path, finalPath);
        } catch (error) {
            if (
                error instanceof Error &&
                "code" in error &&
                error.code === "EXDEV"
            ) {
                await copyFile(file.path, finalPath);
                await unlink(file.path);
            } else {
                throw error;
            }
        }
    } else {
        await writeFile(finalPath, file.buffer);
    }

    const savedFile = file as SavedFile;
    savedFile.FinalPath = finalPath;

    return savedFile;
};

export const saveFiles = async ({
    customPath = "general",
    files
}: {
    customPath?: string;
    files: ProcessedFile[];
}): Promise<SavedFile[]> => {
    const savedFiles: SavedFile[] = [];

    try {
        for (const item of files) {
            const savedFile = await saveFile({
                customPath,
                file: item.file,
                result: item.result
            });

            savedFiles.push(savedFile);
        }

        return savedFiles;
    } catch (error) {
        for (const file of savedFiles) {
            await unlink(file.FinalPath).catch(() => undefined);
        }

        throw error;
    }
};

export const processFileds = async ({
    fields,
    validation
}: {
    fields: Record<string, Express.Multer.File[]>;
    validation: string[];
}): Promise<{
    field: string;
    filesuploaded: ProcessedFile[];
}[]> => {
    const uploadedFiles: {
        field: string;
        filesuploaded: ProcessedFile[];
    }[] = [];

    for (const field of Object.keys(fields)) {
        const fieldFiles = fields[field];

        if (!fieldFiles) continue;

        const filesuploaded = await processFiles({
            files: fieldFiles,
            validation
        });

        uploadedFiles.push({
            field,
            filesuploaded
        });
    }

    return uploadedFiles;
};

export const processFileMulterUpload = async ({
    req,
    customPath = "general",
    validation,
    storageType = UploadStorageTypeEnum.LOCAL
}: {
    req: Request;
    customPath?: string;
    validation: string[];
    storageType?: UploadStorageTypeEnum;
}): Promise<UploadedFile[]> => {

    const uploadedFiles = [
        ...(req.file ? [req.file] : []),
        ...(Array.isArray(req.files) ? req.files : []),
        ...(
            req.files && !Array.isArray(req.files)
                ? Object.values(req.files).flat()
                : []
        )
    ];

    try {
        const validatedFiles = await processFiles({
            files: uploadedFiles,
            validation
        });
       

        if (storageType === UploadStorageTypeEnum.CLOUD) {
            return uploadedFiles;
        }

        return await saveFiles({
            customPath,
            files: validatedFiles
        });

    } catch (error) {
        for (const file of uploadedFiles) {
            if (file.path) {
                await unlink(file.path).catch(() => undefined);
            }
        }

        throw error;
    }
};