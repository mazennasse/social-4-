
import mongoose, {
    AnyKeys,
    CreateOptions,
    HydratedDocument,
    Model,
    PipelineStage,
    QueryFilter,
    UpdateQuery,
    QueryOptions,
    ProjectionType,
    PopulateOption,
    PopulateOptions,
    FlattenMaps,
    Types,
    UpdateWithAggregationPipeline,
    MongooseUpdateQueryOptions,
    QueryWithHelpers,
    UpdateWriteOpResult,
    DeleteResult
} from "mongoose";
import { IPgaginate } from "../interface";



// CREATE

export abstract class DataBaseRepository<TRawDocType> {
    constructor(protected model: Model<TRawDocType>) {}

    async create({data}:{data:AnyKeys<TRawDocType>}):Promise<HydratedDocument<TRawDocType>>;
    async create({data,options}:{data:AnyKeys<TRawDocType>[]; options?:CreateOptions}):Promise<HydratedDocument<TRawDocType>[]>;

     async create({data,options}:{data:AnyKeys<TRawDocType>|AnyKeys<TRawDocType>[]; options?:CreateOptions}):Promise<HydratedDocument<TRawDocType>|HydratedDocument<TRawDocType>[]>{
        
        return await this.model.create(data as any ,options);
    }

    async createOne({data,options={}}:{data:AnyKeys<TRawDocType>; options?:CreateOptions}):Promise<HydratedDocument<TRawDocType>>{
        
        const [doc]= await this.create({data:[data] ,options});
        return doc as HydratedDocument<TRawDocType>
    }

    // FINDERS

    async findOne({
        filter,
              projection,
              options,
        

    }:{
            filter: QueryFilter<TRawDocType>,
              projection?: ProjectionType<TRawDocType> | null |undefined,
              options?: QueryOptions<TRawDocType>& {lean?:false} |null | undefined
    }):Promise<HydratedDocument<TRawDocType>|undefined |null>


    async findOne({
        filter,
              projection,
              options,
        

    }:{
            filter: QueryFilter<TRawDocType>,
              projection?: ProjectionType<TRawDocType> | null |undefined,
              options?: QueryOptions<TRawDocType>&{lean:true} |null | undefined
    }):Promise<FlattenMaps<TRawDocType>|undefined |null>




    async findOne({
        filter={},
              projection,
              options,
        

    }:{
            filter: QueryFilter<TRawDocType>,
              projection?: ProjectionType<TRawDocType> | null |undefined,
              options?: QueryOptions<TRawDocType> |null | undefined
    }):Promise<HydratedDocument<TRawDocType>|FlattenMaps<TRawDocType>|undefined |null>{
        const doc =  this.model.findOne(filter,projection)
        if(options?.populate){
            doc.populate(options.populate as PopulateOptions[])
        }
        if(options?.lean){
            doc.lean(options.lean)
        }

        return await doc.exec()
    }




    
    // FIND BY ID

    async findById({
        id,
              projection,
              options,
        

    }:{
            id:mongoose.Types.ObjectId,
              projection?: ProjectionType<TRawDocType> | null |undefined,
              options?: QueryOptions<TRawDocType>& {lean?:false} |null | undefined
    }):Promise<HydratedDocument<TRawDocType>|undefined |null>


    async findById({
        id,
              projection,
              options,
        

    }:{
            id:mongoose.Types.ObjectId,
              projection?: ProjectionType<TRawDocType> | null |undefined,
              options?: QueryOptions<TRawDocType>&{lean:true} |null | undefined
    }):Promise<FlattenMaps<TRawDocType>|undefined |null>




    async findById({
        id,
              projection,
              options,
        

    }:{
            id:mongoose.Types.ObjectId,
              projection?: ProjectionType<TRawDocType> | null |undefined,
              options?: QueryOptions<TRawDocType> |null | undefined
    }):Promise<HydratedDocument<TRawDocType>|FlattenMaps<TRawDocType>|undefined |null>{
        const doc =  this.model.findById(id,projection)
        if(options?.populate){
            doc.populate(options.populate as PopulateOptions[])
        }
        if(options?.lean){
            doc.lean(options.lean)
        }

        return await doc.exec()
    }



    //FIND


    async find  ({
    
    filter = {},
    options = {}
}:{
        filter?: QueryFilter<TRawDocType>,
          projection?: ProjectionType<TRawDocType> | null | undefined,
          options?: QueryOptions<TRawDocType> 
}):Promise<HydratedDocument<TRawDocType>[]> {

    const query = this.model.find(filter)
    if (options.select) {
        query.select(options.select)
    }

    if (options.populate) {
        query.populate(options.populate as PopulateOptions[])
    }

    if (options.sort) {
        query.sort(options.sort)
    }

    if (options.skip) {
        query.skip(options.skip)
    }

    if (options.limit) {
        query.limit(options.limit)
    }

    if (options.lean) {
        query.lean()
    }

    if (options.session) {
        query.session(options.session)
    }

    return await query.exec()

}

// COUNT DOCS

async countDocs(
    {filter={}}:
    {filter: QueryFilter<TRawDocType>}
):Promise<number> {
     return await this.model.countDocuments(filter)
}

// PAGINATE
async paginate  ({
    filter = {},
    options = {},
    page=1,
    size=5
}:{
    filter?: QueryFilter<TRawDocType>,
          projection?: ProjectionType<TRawDocType> | null | undefined,
          options?: QueryOptions<TRawDocType>  ,
          page:number,
          size:number
}) :Promise<IPgaginate<HydratedDocument<TRawDocType>>> {

  const skip=(page-1)*size
    const allDocs=await this.countDocs({filter})
    const pages=Math.ceil(allDocs/size)


    const documents=await this.find({
        
        filter,
        options:{
            ...options,
            skip,
            limit:size
        }
            
        
    })
    return {documents,currentpage:page,allpages:pages,size,allDocs}

}
// UPDATEONE
async updateOne({filter={},update,options}:{
        filter: QueryFilter<TRawDocType>,
          update: UpdateQuery<TRawDocType> | UpdateWithAggregationPipeline,
          options?:  MongooseUpdateQueryOptions<TRawDocType> | null

}):Promise<UpdateWriteOpResult>{
    return await this.model.updateOne(filter,update,options)

}

//UPDATEMANY

async updateMany({filter={},update,options}:{
        filter: QueryFilter<TRawDocType>,
          update: UpdateQuery<TRawDocType> | UpdateWithAggregationPipeline,
          options?:  MongooseUpdateQueryOptions<TRawDocType> | null

}):Promise<UpdateWriteOpResult>{
    return await this.model.updateMany(filter,update,options)

}
 //FND ONE AND UPDATE 

async findOneAndUpdate({
    filter = {},
    update,
    options
}: {
    filter?: QueryFilter<TRawDocType>,
    update?: UpdateQuery<TRawDocType> | UpdateWithAggregationPipeline,
    options?: (QueryOptions<TRawDocType> & {
        updatePipeline?: boolean
    }) | null
}): Promise<HydratedDocument<TRawDocType> | null> {

    const result = await this.model.findOneAndUpdate(
        filter as any,
        update as any,
        {
            ...options,
            updatePipeline: Array.isArray(update)
                ? true
                : options?.updatePipeline,
            returnDocument: "after"
        } as any
    );

    return result as HydratedDocument<TRawDocType> | null;
}



// findByIdAndUpdate


 async findByIdAndUpdate({id,update,options}:{
    id:mongoose.Types.ObjectId
      update?: UpdateQuery<TRawDocType>,
      options?: QueryOptions<TRawDocType> | null

}):Promise<HydratedDocument<TRawDocType>|null>{
    return await this.model.findByIdAndUpdate(id,update,{
        ...options,
        returnDocument:"after"
    })

}

//DELETE 



// DELETE ONE
async deleteOne({filter={}}:{
         filter: QueryFilter<TRawDocType>,

}):Promise<DeleteResult>{
    return await this.model.deleteOne(filter)

}

//UPDATEMANY

async deleteMany({filter={}}:{
        filter: QueryFilter<TRawDocType>,

}):Promise<DeleteResult>{
    return await this.model.deleteMany(filter)

}
 //FND ONE AND DELETE 

 async findOneAndDelete({filter={}}:{
        filter?: QueryFilter<TRawDocType>,
     
    

}):Promise<HydratedDocument<TRawDocType>|null>{
    return await this.model.findOneAndDelete(filter)

}


// findByIdAndDelete


 async findByIdAndDelete({id}:{
    id:mongoose.Types.ObjectId
      

}):Promise<HydratedDocument<TRawDocType>|null>{
    return await this.model.findByIdAndDelete(id)

}


// insertmany 
async insertMany({data}:{data:AnyKeys<TRawDocType>[]}){
    return await this.model.insertMany(data)
}





}
 


    


