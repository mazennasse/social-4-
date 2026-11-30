import { Router } from "express";
import { authentication, authorization } from "../../middleware/authentication.middleware";
import { Role, StorageApproachEnum, TokenType, UploadStorageTypeEnum } from "../../common/enum";
import { IResponse } from "../../common/interface";
import type { Request,Response,NextFunction } from "express";
import { ResponseFormatter, uploadMiddleware, validation } from "../../middleware";
import  userservice  from "./user.service";
import * as validators from "./user.validation"
import type { TokenService } from "../../common/security/token.security";
import { fileValidtion, localFileUpload } from "../../common/utlis/multer";


export type AuthenticatedRequest = Request & {
    user: Awaited<ReturnType<TokenService["authBasic"]>>;
};



const router=Router({
    strict:true,
    caseSensitive:true
})





router.get("/",authentication(TokenType.ACCESS),ResponseFormatter(
    async(
        req:AuthenticatedRequest,
          res:Response, 
          next:NextFunction
        ):Promise<IResponse>=>{
   
    const data = await userservice.profile(req.user)
    return {status:200,data}

}))

router.patch("/", authentication(TokenType.ACCESS),authorization(Role.ADMIN), validation(validators.updateProfile), ResponseFormatter(
    async (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction
    ): Promise<IResponse> => {

        const data = await userservice.updateProfile(req.user, req.validate.body)

        return { status: 200, data }

    }
))



router.post("/follow/:followingId", authentication(TokenType.ACCESS), validation(validators.follow), ResponseFormatter(
    async (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction
    ): Promise<IResponse> => {

        const data = await userservice.follow(req.user, req.validate.params)

        return { status: 201, data }

    }
))



router.patch(
    "/follow-requests/:requestId",
    authentication(TokenType.ACCESS),
    validation(validators.handleFollowRequest),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {

            const data = await userservice.handleFollowRequest(
                req.user,
                req.validate.params,
                req.validate.body
            );

            return { status: 200, data };
        }
    )
);


router.delete("/follow/:followingId",
    authentication(TokenType.ACCESS),
    validation(validators.unfollow),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {

            const data = await userservice.unfollow(req.user, req.validate.params);

            return {
                status: 200,
                data
            };
        }
    )
);



router.get("/search",authentication(TokenType.ACCESS),validation(validators.searchUsers),ResponseFormatter(
    async(
        req:AuthenticatedRequest,
          res:Response, 
          next:NextFunction
        ):Promise<IResponse>=>{
   
    const data = await userservice.searchUsers(req.user,req.validate.query)
    return {status:200,data}

}))



router.get(
    "/suggestions",
    authentication(TokenType.ACCESS),
    ResponseFormatter(
        async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<IResponse> => {
            const data = await userservice.suggestions(req.user);
            return { status: 200, data };
        }
    )
);



router.patch("/change-privacy", authentication(TokenType.ACCESS), validation(validators.updatePrivacy), ResponseFormatter(
    async (
        req: AuthenticatedRequest,
        res: Response,
        next: NextFunction
    ): Promise<IResponse> => {

        const data = await userservice.updatePrivacy(req.user,req.validate.body)

        return { status: 201, data }

    }
))



router.get(
    "/profile/:userId",
    authentication(TokenType.ACCESS),
    validation(validators.getProfile),
    ResponseFormatter(
        async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<IResponse> => {
            const data = await userservice.getProfileUser(req.user,req.validate.params);
            return { status: 200, data };
        }
    )
);

router.patch(
    "/profile-image",    // cloud
    authentication(TokenType.ACCESS),
    uploadMiddleware({
        multermiddleware: localFileUpload({
            maxFileSize: 2,
            storageApproach: StorageApproachEnum.MEMORY
        }).single("attach"),
        customPath: "user_mazen",
        validation: fileValidtion.image,
        storageType: UploadStorageTypeEnum.CLOUD
    }),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {

            const data = await userservice.updateProfileImage(
                req.user,
                req.file as Express.Multer.File
            );

            return { status: 200, data };
        }
    )
);


router.patch(              //local
    "/profile-image-local",
    authentication(),
    uploadMiddleware({
        multermiddleware: localFileUpload({
            maxFileSize: 2,
            storageApproach: StorageApproachEnum.DISK
        }).single("attach"),
        customPath: "user_mazen",
        validation: fileValidtion.image,
        storageType: UploadStorageTypeEnum.LOCAL
    }),
    ResponseFormatter(
        async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
            return { data: req.file };
        }
    )
);



router.post(
    "/upload-assets",
    authentication(TokenType.ACCESS),
    uploadMiddleware({
        multermiddleware: localFileUpload({
            maxFileSize: 2,
            storageApproach: StorageApproachEnum.MEMORY
        }).array("attach", 5),
        customPath: "user_mazen",
        validation: fileValidtion.image,
        storageType: UploadStorageTypeEnum.CLOUD
    }),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {

            const data = await userservice.uploadMultipleAssets(
                req.user,
                req.files as Express.Multer.File[]
            );

            return { status: 200, data };
        }
    )
);



router.post(
    "/upload-large-asset",
    authentication(TokenType.ACCESS),
    uploadMiddleware({
        multermiddleware: localFileUpload({
            maxFileSize: 50,
            storageApproach: StorageApproachEnum.MEMORY
        }).single("attach"),
        customPath: "user_mazen",
        validation: fileValidtion.image,
        storageType: UploadStorageTypeEnum.CLOUD
    }),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {

            const data = await userservice.uploadLargeProfileAsset(
                req.user,
                req.file as Express.Multer.File
            );

            return { status: 200, data };
        }
    )
);



router.get(                    // get all follow requests
    "/follow-requests",
    authentication(TokenType.ACCESS),
    ResponseFormatter(
        async (
            req: AuthenticatedRequest,
            res: Response,
            next: NextFunction
        ): Promise<IResponse> => {

            const data = await userservice.getFollowRequests(req.user);

            return { status: 200, data };
        }
    )
);

router.get(  //get all followers
    "/followers",
    authentication(TokenType.ACCESS),
    ResponseFormatter(
        async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<IResponse> => {
            const data = await userservice.getFollowers(req.user);
            return { status: 200, data };
        }
    )
);

router.get( //get all followng
    "/following",
    authentication(TokenType.ACCESS),
    ResponseFormatter(
        async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<IResponse> => {
            const data = await userservice.getFollowing(req.user);
            return { status: 200, data };
        }
    )
);

router.delete( // remove follow request to private acc
    "/follow-requests/:requestId",
    authentication(TokenType.ACCESS),
    validation(validators.cancelFollowRequest),
    ResponseFormatter(
        async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<IResponse> => {
            const data = await userservice.cancelFollowRequest(req.user, req.validate.params);
            return { status: 200, data };
        }
    )
);



export default router