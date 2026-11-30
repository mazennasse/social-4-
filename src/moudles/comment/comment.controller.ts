import { NextFunction, Router,Response } from "express";
import { authentication, ResponseFormatter, uploadMiddleware, validation } from "../../middleware";
import * as validators from "./comment.validation"
import { AuthenticatedRequest } from "../user/user.controller";
import { IResponse } from "../../common/interface";
import { commentService } from "./comment.service";
import { fileValidtion, localFileUpload } from "../../common/utlis/multer";
import { StorageApproachEnum, TokenType, UploadStorageTypeEnum } from "../../common/enum";

const router=Router({
    strict:true,
    caseSensitive:true
})

router.post( // main comment or reply on comment
    "/:postId",
    authentication(TokenType.ACCESS),
    uploadMiddleware({
        isrequired: false,
        multermiddleware: localFileUpload({
            maxFileSize: 10,
            storageApproach: StorageApproachEnum.MEMORY
        }).array("attach", 3),
        customPath: "user-comment",
        validation: fileValidtion.image,
        storageType: UploadStorageTypeEnum.CLOUD
    }),
    validation(validators.createComment),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const data = await commentService.createComment(
                req.user,
                req.validate.params.postId,
                req.validate.body,
                req.files as Express.Multer.File[]
            );

            return { status: 201, data };
        }
    )
);



router.get(  // get all comments of post main and replies
    "/:postId",
    authentication(TokenType.ACCESS),
    validation(validators.getComments),
    ResponseFormatter(async (
         req: AuthenticatedRequest,
            res: Response,
            next: NextFunction): Promise<IResponse> => {
        const data = await commentService.getComments(
            req.user._id,
            req.validate.params.postId
        );

        return { status: 200, data };
    })
);


router.patch(
    "/:commentId",
    authentication(TokenType.ACCESS),
    validation(validators.updateComment),
    ResponseFormatter(async ( 
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction): Promise<IResponse> => {
        const data = await commentService.updateComment(
            req.user._id,
            req.validate.params.commentId,
            req.validate.body
        );

        return { status: 200, data };
    })
);


router.delete(  //soft
    "/soft-delete/:commentId",
    authentication(TokenType.ACCESS),
    validation(validators.softDeleteComment),
    ResponseFormatter(async ( 
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction): Promise<IResponse> => {
        const data = await commentService.softDeleteComment(
            req.user._id,
            req.validate.params.commentId
           
        );

        return { status: 200, data };
    })
);


router.delete( //hard delete
    "/hard-delete/:commentId",
    authentication(TokenType.ACCESS),
    validation(validators.hardDeleteComment),
    ResponseFormatter(async (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction
    ): Promise<IResponse> => {
        const data = await commentService.hardDeleteComment(
            req.user._id,
            req.validate.params.commentId
        );

        return { status: 200, data };
    })
);







router.get(
    "/specific-comment/:commentId",
    authentication(TokenType.ACCESS),
    validation(validators.getSpecificComment),
    ResponseFormatter(async (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction
    ): Promise<IResponse> => {
        const data = await commentService.getSpecificComment(
            req.user._id,
            req.validate.params
        );

        return { data, status: 200 };
    })
);


router.patch( // react
    "/:commentId/react",
    authentication(TokenType.ACCESS),
    validation(validators.react),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const data = await commentService.react(
                req.user,
                req.validate.params,
                req.validate.body
            );

            return {
                status: 200,
                data
            };
        }
    )
);



export default router
