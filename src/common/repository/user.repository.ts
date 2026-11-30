
import { DataBaseRepository } from "./base.repository";
import { IUser } from "../interface";
import { UserModel } from "../../DB/models/user.model";

export class UserRepository extends DataBaseRepository<IUser> {
    constructor() {
        super(UserModel);
    }
}
