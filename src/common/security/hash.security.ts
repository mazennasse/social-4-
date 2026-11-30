import bcrypt from "bcrypt"
export const hash=async(palintext:string,rounds:number=12,minor:"a"|"b"="b"):Promise<string>=>{
    const salt=await bcrypt.genSalt(rounds,minor)
    return await bcrypt.hash(palintext,salt)
}

export const compare=async(plaintext:string,ciphertext:string):Promise<boolean>=>{
    return await bcrypt.compare(plaintext,ciphertext)
}