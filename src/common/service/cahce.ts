import { RedisClientType } from "@redis/client";
import { createClient } from "redis";
import { REDIS_URI } from "../../config";

export class CacheSerivce{
    private readonly client:RedisClientType
    constructor(){
        this.client= createClient({url:REDIS_URI})

    }
   async connect() {
    try {
        await this.client.connect()
        console.log("REDIS CONNECTED")
    } catch (error) {
        console.error("FAIL TO CONNECT", error)
        throw error
    }
}





async set({key,value,ttl=undefined}:{key:string,value:any,ttl?:number|undefined}){
    if(typeof value=="object"){
        value=JSON.stringify(value)
    }
    return await this.client.set(key,value,{...(ttl ?{EX:ttl}:{})})

}

async get({key}:{key:string}){
    let value=await this.client.get(key)
    try{
        return JSON.parse(value as string)
    }catch(error){
        return value
    }
}

async exisits({key}:{key:string}){
    return await this.client.exists(key)
}


async update({key,value,ttl=undefined}:{key:string,value:any,ttl?:number}){
    if(! await this.exisits({key})){
        return 0   // not found this key 
    }
    return await this.set({key,value,ttl})

}

async del({key}:{key:string|string[]}){
    return await this.client.del(key)
}

async keys({prefix}:{prefix:string}){
    return await this.client.keys(`${prefix}*`)

}

async ttl({key}:{key:string}){
    return await this.client.ttl(key)
}

async expire({key,ttl}:{key:string,ttl:number}){
    return await this.client.expire(key,ttl)
}

async incrBy({key,value=1}:{key:string,value?:number}){
    return await this.client.incrBy(key,value)
}

async sAdd({key,value}:{key:string,value:string}){
    return await this.client.sAdd(key,value)
}
async sRem({key,value}:{key:string,value:string}){
    return await this.client.sRem(key,value)
}

async sMembers({key}:{key:string}){
    return await this.client.sMembers(key)
}

async sCard({key}:{key:string}){
    return await this.client.sCard(key)
}











}

export const cahceservice= new CacheSerivce()