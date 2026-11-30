import { DataBaseRepository } from "./base.repository";
import { IFollowRequest } from "../interface/IFollowRequest.interface";
import { FollowRequestModel } from "../../DB/models/follow-request.model";

export class FollowRequestRepository extends DataBaseRepository<IFollowRequest> {
    constructor() {
        super(FollowRequestModel);
    }
}