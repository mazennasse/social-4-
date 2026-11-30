import dns from "dns";

dns.setServers(["8.8.8.8", "1.1.1.1"]);

import express from "express"
import { authenticationcontroller, usercontroller,postcontroller,commentcontroller, notificationcontroller } from "./moudles/index"
import { ApplicationException } from "./common/exception"
import {  globalErrorHandling } from "./middleware"
import { ORIGINS, PORT } from "./config"
import { startserver } from "./DB/database.connection";
import { sendemail } from "./common/utlis/email";
import { EmailSubject } from "./common/enum";
import { getEmailTemplate } from "./common/utlis/email/templates/confirmemail.template";
import authhhhservice from "./moudles/authentication/authentication.service"
import cors, { CorsOptions } from "cors"
import { notificationService } from "./common/service";

const app:express.Application=express()

const corsOptions: CorsOptions = {
    origin: (origin, callback) => {
        if (!origin || !ORIGINS.includes(origin)) {
            return callback(
                new Error("unauthorized origin", {
                    cause: { status: 401 }
                })
            );
        }

        callback(null, true);
    }
};

app.use(cors(),express.json())


app.all("/",async(req:express.Request,res:express.Response,next:express.NextFunction):Promise<express.Response>=>{
    return res.status(200).json({message:"done"})
})

app.post("/send-notification",async(req:express.Request,res:express.Response,next:express.NextFunction):Promise<express.Response>=>{
    const token =req.body.token
    await notificationService.sendNotification({
        token,
        notification:{
            title:"girst notification",
            body:"followwwwww"
        }
    })
    return res.status(200).json({message:"done"})
})

app.use("/auth",authenticationcontroller)
app.use("/user",usercontroller)
app.use("/post",postcontroller)
app.use("/comment",commentcontroller)
app.use("/notification",notificationcontroller)






app.use(globalErrorHandling)

startserver(app,PORT)