import {randomInt} from "node:crypto"
export const createOTP=():string=>{
    return randomInt(
        100000,
        1000000
    ).toString()
}