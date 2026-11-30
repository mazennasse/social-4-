
import { NextFunction, Response, Router } from "express";
import {
    authentication,
    ResponseFormatter,
    uploadMiddleware,
    validation
} from "../../middleware";
import {
    fileValidtion,
    localFileUpload
} from "../../common/utlis/multer";
import {
    StorageApproachEnum,
    TokenType,
    UploadStorageTypeEnum
} from "../../common/enum";
import { AuthenticatedRequest } from "../user/user.controller";
import { postService } from "./post.service";
import * as validators from "./post.validation";
import { IPgaginate, IResponse } from "../../common/interface";
import { IPost } from "../../common/interface/post.interface";

const router = Router({
    strict: true,
    caseSensitive: true
});

router.post(
    "/",
    authentication(TokenType.ACCESS),
    uploadMiddleware({
        isrequired: false,
        multermiddleware: localFileUpload({
            maxFileSize: 10,
            storageApproach: StorageApproachEnum.MEMORY
        }).array("attach", 5),
        customPath: "user-post",
        validation: fileValidtion.image,
        storageType: UploadStorageTypeEnum.CLOUD
    }),
    validation(validators.createPost),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const data = await postService.createPost(
                req.user,
                req.validate.body,
                req.files as Express.Multer.File[]
            );

            return { status: 201, data };
        }
    )
);

router.get(  // get all my posts
    "/",
    authentication(TokenType.ACCESS),
    validation(validators.getPosts),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse<IPgaginate<IPost>>> => {
            const data = await postService.getPosts(
                req.user._id,
                req.validate.query
            );

            return { status: 200, data };
        }
    )
);

router.get(  // get specific post me
    "/me/:postId",
    authentication(TokenType.ACCESS),
    validation(validators.getPostAboutMe),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const data = await postService.getPostAboutMe(
                req.user._id,
                req.validate.params.postId
            );

            return { status: 200, data };
        }
    )
);






router.get(  // get all posts
    "/allposts",
    authentication(TokenType.ACCESS),
    validation(validators.getAllPosts),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse<IPgaginate<IPost>>> => {
            const data = await postService.getAllPosts(
                req.user._id,
                req.validate.query
            );

            return { status: 200, data };
        }
    )
);









router.get( // get any specific post 
    "/:postId",
    authentication(TokenType.ACCESS),
    validation(validators.getPost),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const data = await postService.getPost(
                req.user._id,
                req.validate.params.postId
            );

            return {
                status: 200,
                data
            };
        }
    )
);



router.patch(
    "/:postId",
    authentication(TokenType.ACCESS),
    uploadMiddleware({
        isrequired: false,
        multermiddleware: localFileUpload({
            maxFileSize: 10,
            storageApproach: StorageApproachEnum.MEMORY
        }).array("attach", 5),
        customPath: "user-post",
        validation: fileValidtion.image,
        storageType: UploadStorageTypeEnum.CLOUD
    }),
    validation(validators.updatePost),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const data = await postService.updatePost(
                req.user,
                req.validate.params.postId,
                req.validate.body,
                req.validate.files
            );

            return { status: 200, data };
        }
    )
);


// soft delete
router.delete(
    "/soft/:postId",
    authentication(TokenType.ACCESS),
    validation(validators.deletePost),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const data = await postService.softDeletePost(
                req.user._id,
                req.validate.params.postId
            );

            return { status: 200, data };
        }
    )
);

// hard delete
router.delete(
    "/hard/:postId",
    authentication(TokenType.ACCESS),
    validation(validators.deletePost),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const data = await postService.hardDeletePost(
                req.user._id,
                req.validate.params.postId
            );

            return { status: 200, data };
        }
    )
);



router.patch( // react
    "/:postId/react",
    authentication(TokenType.ACCESS),
    validation(validators.react),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const data = await postService.react(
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



router.post(
    "/:postId/share",
    authentication(TokenType.ACCESS),
    validation(validators.sharePost),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {
            const data = await postService.sharePost(
                req.user,
                req.validate.params.postId,
                req.validate.body
            );

            return { status: 201, data };
        }
    )
);







export default router;
