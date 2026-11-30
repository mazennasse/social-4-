import mongoose, { HydratedDocument } from "mongoose";
import { GenderEnum ,Role,LanguageEnum,ProviderEnum,TokenType,LogoutEnum, AccountStatusEnum} from "../../common/enum";
import { IUser } from "../../common/interface";
import { hash } from "../../common/security/hash.security";
import { encrypt } from "../../common/security/encryption";
const UserSchema=new mongoose.Schema<IUser>({
    firstName:{
        type:String,
        minLength:2,
        maxLength:25,
        required:true,
    
    },
    LastName:{
        type:String,
        minLength:2,
        maxLength:25,
        required:true,
    },
    email:{
         type:String,
        required:true,
        unique:true
    },
    password:{
         type:String,
        required:function():boolean{
            return this.provider==ProviderEnum.SYSTEM
        }
        
        
        
    },
    isPrivate: {
    type: Boolean,
    default: false
},
    
    gender:{
        type:Number,
        enum:GenderEnum,
        default:GenderEnum.MALE
    },role:{
        type:Number,
        enum:Role,
        default:Role.USER
    },
    provider:{
        type:Number,
        enum:ProviderEnum,
        default:ProviderEnum.SYSTEM
    },
    twoStepVerification: {
        type: Boolean,
        default: false,
    },
  
    phone:String,
    DOB:Date,
    confirmEmail:Date,
    image:String,
    coverImage:[String],
    changeCredintailsTime:Date,
    status:{type:Number,enum:AccountStatusEnum,default:AccountStatusEnum.ACTIVE},
    changeStatusAt:Date

},{
    timestamps:true,
    strict:true,
    strictQuery:true,
    validateBeforeSave:true,
    autoIndex:true,
    toJSON:{
        virtuals:true
    },
    toObject:{
        virtuals:true
    },
    
    
})
UserSchema.virtual("username").set(function(val:string){
     const[fname,lname]:string[]=val?.split(" ")||[]
      if (!fname || !lname) {
        throw new Error("Username must contain first and last name");
    }
     this.set({firstName:fname,LastName:lname})
}).get(function(){
    return `${this.firstName} ${this.LastName}`


})

UserSchema.pre("validate", function () {
    if (this.provider === ProviderEnum.GOOGLE && this.password) {
        throw new Error("Google users cannot provide a password");
    }

});

UserSchema.pre("save", async function () {
    if (this.isModified("password") && this.password) {
        this.password = await hash(this.password);
    }

    if (this.isModified("phone") && this.phone) {
        this.phone = await encrypt(this.phone);
    }
});


UserSchema.pre(["findOne","find","countDocuments"],function(){
    const query=this.getFilter()
    console.log({qbefore:query})

    if(query.paranoid!=false){
        this.setQuery({...query,status:{$ne:AccountStatusEnum.ARCHIVE}})
    }
    
})

UserSchema.pre(["updateOne", "updateMany", "findOneAndUpdate"], function () {
    const query = this.getFilter();
    const updateData = this.getUpdate() as any;

    const status = updateData.$set?.status ?? updateData.status;

    if (status === AccountStatusEnum.ARCHIVE) {
        this.setQuery({
            ...query,
            status: { $ne: AccountStatusEnum.ARCHIVE }
        });
    }

    if (status === undefined && query.paranoid === true) {
        this.setQuery({
            ...query,
            status: { $ne: AccountStatusEnum.ARCHIVE }
        });
    }

    if (status !== undefined) {
        this.setUpdate({
            ...updateData,
            $set: {
                ...updateData.$set,
                changeStatusAt: new Date()
            }
        });
    }
});

UserSchema.pre(["deleteOne", "deleteMany", "findOneAndDelete"], function () {
    const query = this.getFilter();


    if ( !query.force) {
        this.setQuery({
            ...query,
            status: { $eq: AccountStatusEnum.ARCHIVE }
        });
    }

});



export const UserModel=mongoose.models.User || mongoose.model<IUser>("User",UserSchema)
export type HUser=HydratedDocument<IUser>