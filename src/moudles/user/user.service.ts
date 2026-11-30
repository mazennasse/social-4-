import mongoose, { HydratedDocument, Types } from "mongoose";
import { UserRepository } from "../../common/repository";
import { CacheSerivce,cahceservice, CloudService } from "../../common/service"
import { IUser } from "../../common/interface";
import { decrypt, encrypt } from "../../common/security";
import { UpdateProfileDto ,FollowDto, UnfollowDto, SearchUsersDto, UpdatePrivacyDto, GetProfileDto} from "./user.dto";
import { ConflictRequestException, ForbiddenRequestException, NotFoundRequestException } from "../../common/exception";
import { FollowRepository } from "../../common/repository/follow.repository";
import { FollowRequestRepository } from "../../common/repository/follow-request.repository";
import { FollowRequestStatusEnum } from "../../common/enum/FollowRequestStatus.enum";
import { Express } from "express";
import { notificationModuleService, NotificationModuleService } from "../notification/notification.service";
import { NotificationTypeEnum } from "../../common/enum/notification.enum";

export class UserService{
        private userRepo:UserRepository
            private cahceservice:CacheSerivce
            private followrepo:FollowRepository
            private followRequestRepo:FollowRequestRepository
            private cloudService: CloudService;   
                 private notificationModuleService: NotificationModuleService;


        constructor(){
            this.userRepo=new UserRepository()
            this.cahceservice = cahceservice
            this.followrepo=new FollowRepository()
            this.followRequestRepo=new FollowRequestRepository()
            this.cloudService=new CloudService()
                this.notificationModuleService = notificationModuleService;

        }

        async profile(account:HydratedDocument<IUser>){
            if (account.phone) {
                account.phone = await decrypt(account.phone);
            }
            return account

        }

                async updateProfile(account: HydratedDocument<IUser>, data: UpdateProfileDto) {
            const updateData = { ...data };

            if (updateData.phone) {
                updateData.phone = await encrypt(updateData.phone);
            }

            const userafterupdate = await this.userRepo.findByIdAndUpdate({
                id: account._id,
                update: updateData
            });

            if (!userafterupdate) {
                throw new NotFoundRequestException("user not found");
            }

            if (userafterupdate.phone) {
                userafterupdate.phone = await decrypt(userafterupdate.phone);
            }

            return userafterupdate;
        }

     async follow(account: HydratedDocument<IUser>, paramsObject: FollowDto) {
    if (account._id.toString() === paramsObject.followingId) {
        throw new ConflictRequestException("you cant follow yourself");
    }

    const followingId = new Types.ObjectId(paramsObject.followingId);

    const followingUser = await this.userRepo.findById({ id: followingId });

    if (!followingUser) {
        throw new NotFoundRequestException("this user is not found");
    }

    if (followingUser.isPrivate) {
        const existingRequest = await this.followRequestRepo.findOne({
            filter: {
                requester: account._id,
                recipient: followingId,
                status: FollowRequestStatusEnum.PENDING
            }
        });

        if (existingRequest) {
            throw new ConflictRequestException("you already sent a follow request");
        }

        const followRequest = await this.followRequestRepo.createOne({
            data: {
                requester: account._id,
                recipient: followingId,
                status: FollowRequestStatusEnum.PENDING
            }
        });

        await this.notificationModuleService.createNotification({
            senderId: account._id,
            recipientIds: [followingId],
            type: NotificationTypeEnum.FOLLOW_REQUEST,
            targetId: followRequest._id,
            title: "New Follow Request",
            body: `${account.username} requested to follow you`
        });

        return followRequest;
    }

    try {
        const followRelation = await this.followrepo.createOne({
            data: {
                follower: account._id,
                following: followingId
            }
        });

        await this.notificationModuleService.createNotification({
            senderId: account._id,
            recipientIds: [followingId],
            type: NotificationTypeEnum.FOLLOW,
            targetId: followRelation._id,
            title: "New Follower",
            body: `${account.username} started following you`
        });

        return followRelation;

    } catch (e: any) {
        if (e.code === 11000) {
            throw new ConflictRequestException("you already followed this account");
        }
        throw e;
    }
}



           async handleFollowRequest(
    account: HydratedDocument<IUser>,
    paramsObject: { requestId: string },
    body: { action: FollowRequestStatusEnum.ACCEPTED | FollowRequestStatusEnum.REJECTED }
) {
    const requestId = new Types.ObjectId(paramsObject.requestId);

    const followRequest = await this.followRequestRepo.findOne({
        filter: {
            _id: requestId,
            recipient: account._id
        }
    });

    if (!followRequest) {
        throw new NotFoundRequestException("follow request not found");
    }

    if (followRequest.status !== FollowRequestStatusEnum.PENDING) {
        throw new ConflictRequestException("this request is already handled");
    }

    if (body.action === FollowRequestStatusEnum.ACCEPTED) {

        const updated = await this.followRequestRepo.findOneAndUpdate({
            filter: {
                _id: requestId,
                recipient: account._id,
                status: FollowRequestStatusEnum.PENDING
            },
            update: {
                $set: { status: FollowRequestStatusEnum.ACCEPTED }
            }
        });

        if (!updated) {
            throw new ConflictRequestException("this request is already handled");
        }

        try {
    const followRelation = await this.followrepo.createOne({
        data: {
            follower: updated.requester,
            following: updated.recipient
        }
    });

    await this.notificationModuleService.createNotification({
        senderId: updated.requester,
        recipientIds: [updated.recipient],
        type: NotificationTypeEnum.FOLLOW,
        targetId: followRelation._id,
        title: "New Follower",
        body: `${account.username} started following you`
    });

} catch (e: any) {
    if (e.code !== 11000) throw e;
}

        return {
            message: "follow request accepted successfully"
        };
    }

    await this.followRequestRepo.findOneAndUpdate({
        filter: {
            _id: requestId,
            status: FollowRequestStatusEnum.PENDING
        },
        update: {
            $set: {
                status: FollowRequestStatusEnum.REJECTED
            }
        }
    });

    return {
        message: "follow request rejected successfully"
    };
}






        async unfollow(account: HydratedDocument<IUser>, paramsObject: UnfollowDto) {
         const followingId = new Types.ObjectId(paramsObject.followingId);

         const followRelation = await this.followrepo.findOne({
                filter: {
                    follower: account._id,
                    following: followingId
                }
            });

        if (!followRelation) {
            throw new NotFoundRequestException("you are not following this user");
        }

        await this.followrepo.deleteOne({
            filter: {
                follower: account._id,
                following: followingId
            }
        });

        return {
            message: "unfollowed successfully"
        };
}

    async searchUsers(account: HydratedDocument<IUser>, queryObject: SearchUsersDto) {

    const { keyword, page, limit } = queryObject;

    const result = await this.userRepo.paginate({
        filter: {
            _id: { $ne: account._id },
            $or: [
                { firstName: { $regex: keyword, $options: "i" } },
                { LastName: { $regex: keyword, $options: "i" } }
            ]
        },
        page,
        size: limit
    });

    return result;
}


async suggestions(account: HydratedDocument<IUser>) {
    const followingUsers = await this.followrepo.find({
        filter: {
            follower: account._id
        },
        options: {
            select: "following"
        }
    });

    const followingIds = followingUsers.map(user => user.following);

    const suggestedUsers = await this.followrepo.find({
        filter: {
            follower: { $in: followingIds },
            following: {
                $nin: [...followingIds, account._id]
            }
        },
        options: {
            select: "following"
        }
    });

    const suggestedIds = [
        ...new Set(suggestedUsers.map(user => user.following.toString()))
    ];

    return await this.userRepo.find({
        filter: {
            _id: {
                $in: suggestedIds,
                $ne: account._id
            }
        }
    });
}


async updatePrivacy(
    account: HydratedDocument<IUser>,
    data: UpdatePrivacyDto
) {
    const userAfterUpdate = await this.userRepo.findByIdAndUpdate({
         id: account._id,
    update: { isPrivate: data.isPrivate }
    });

    if (!userAfterUpdate) {
        throw new NotFoundRequestException("user not found");
    }

    return userAfterUpdate;
}
async getProfileUser(account: HydratedDocument<IUser>, data: GetProfileDto) {
    const userId = new Types.ObjectId(data.userId);

    const userAccount = await this.userRepo.findById({
        id: userId,
        options: {
            select: "-password"
        }
    });

    if (!userAccount) {
        throw new NotFoundRequestException("this user is not found");
    }

    if (account._id.equals(userId) || userAccount.isPrivate === false) {
        return userAccount;
    }

    const followRelation = await this.followrepo.findOne({
        filter: {
            follower: account._id,
            following: userId
        }
    });

    if (!followRelation) {
        throw new ForbiddenRequestException("this not allowed to you to show this profile");
    }

    return userAccount;
}


async updateProfileImage(
    account: HydratedDocument<IUser>,
    file: Express.Multer.File
) {
    const Key = await this.cloudService.uploadAsset({
        file,
        folder: `user/${account._id.toString()}`
    });

    const userAfterUpdate = await this.userRepo.findByIdAndUpdate({
        id: account._id,
        update: {
            image: Key
        }
    });

    if (!userAfterUpdate) {
        throw new NotFoundRequestException("user not found");
    }

    return userAfterUpdate;
}




async uploadMultipleAssets(
    account: HydratedDocument<IUser>,
    files: Express.Multer.File[]
) {
    const Keys = await this.cloudService.uploadAssets({
        files,
        folder: `user/${account._id.toString()}`
    });

    return Keys;
}





async uploadLargeProfileAsset(
    account: HydratedDocument<IUser>,
    file: Express.Multer.File
) {
    const result = await this.cloudService.uploadLargeAsset({
        file,
        folder: `user/${account._id.toString()}`,
        partSize: 5
    });

    return result.Key;
}



async getFollowRequests(account: HydratedDocument<IUser>) {
    return await this.followRequestRepo.find({
        filter: {
            recipient: account._id,
            status: FollowRequestStatusEnum.PENDING
        },
        options: {
            sort: { createdAt: -1 },
            populate: [{ path: "requester", select: "firstName LastName " }]
        }
    });
}



async getFollowers(account: HydratedDocument<IUser>) {
    return await this.followrepo.find({
        filter: { following: account._id },
        options: {
            sort: { createdAt: -1 },
            populate: [{ path: "follower", select: "firstName LastName " }]
        }
    });
}

async getFollowing(account: HydratedDocument<IUser>) {
    return await this.followrepo.find({
        filter: { follower: account._id },
        options: {
            sort: { createdAt: -1 },
            populate: [{ path: "following", select: "firstName LastName " }]
        }
    });
}


async cancelFollowRequest(account: HydratedDocument<IUser>, paramsObject: { requestId: mongoose.Types.ObjectId }) {
    const {requestId}=paramsObject

    const deleted = await this.followRequestRepo.findOneAndDelete({
        filter: {
            _id: requestId,
            requester: account._id,
            status: FollowRequestStatusEnum.PENDING
        }
    });

    if (!deleted) {
        throw new NotFoundRequestException("follow request not found");
    }

    return { message: "follow request canceled successfully" };
}


}


export default new UserService()