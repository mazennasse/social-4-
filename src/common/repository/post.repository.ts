import { DataBaseRepository } from "./base.repository";
import { IPost } from "../interface/post.interface";
import { PostModel } from "../../DB/models/post.model";

export class PostRepository extends DataBaseRepository<IPost> {
    constructor() {
        super(PostModel);
    }
}