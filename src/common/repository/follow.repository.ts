import { DataBaseRepository } from "./base.repository";
import { IFollow } from "../interface";
import { FollowModel } from "../../DB/models/follow.model";

export class FollowRepository extends DataBaseRepository<IFollow> {
    constructor() {
        super(FollowModel);
    }
}