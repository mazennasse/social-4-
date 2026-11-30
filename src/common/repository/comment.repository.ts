import { DataBaseRepository } from "./base.repository";
import { IComment } from "../interface";
import { CommentModel } from "../../DB/models";


export class CommentRepository extends DataBaseRepository<IComment> {
    constructor() {
        super(CommentModel);
    }
}