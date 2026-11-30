import crypto from "node:crypto"
import { ENC_KEY, IV_LENGTH } from "../../config"
export const encrypt =async(plaintext:string):Promise<string>=>{
    const iv=crypto.randomBytes(IV_LENGTH)
    const cipher=crypto.createCipheriv("aes-256-cbc",ENC_KEY,iv)
    let encrypted =cipher.update(plaintext,"utf-8","hex")
    encrypted +=cipher.final("hex")
    return  `${iv.toString("hex")}::${encrypted}`

}
export const decrypt=async(encryptedData:string):Promise<string>=>{
    let[iv,encrypteddata]=encryptedData.split("::") as string[]
    const iv_decrypt=Buffer.from(iv as string,"hex")
    const decrypteddata=crypto.createDecipheriv("aes-256-cbc",ENC_KEY,iv_decrypt)
    let plaintext=decrypteddata.update(encrypteddata as string,"hex","utf-8")
    plaintext+=decrypteddata.final("utf-8")
    return plaintext
}