import { Model } from "mongoose"
import { BadRequestException, ConflictRequestException, NotFoundRequestException, TooManyRequestException, UnauthorizedRequestException } from "../../common/exception"
import { IUser } from "../../common/interface"
import { HUser, UserModel } from "../../DB/models"
import { ConfirmemailDto, ForgotPasswordDto, LoginDto, resendConfirmemailDto, SignupDto ,ResetPasswordDto,VerifyResetOtpDto, ForgotPasswordLinkDto, VerifyResetLinkDto, ResetPasswordLinkDto} from "./dto/authentication.dto"
import { UserRepository } from "../../common/repository"
import { tokenService, compare, encrypt, hash, type TokenPayload, TokenService, LoginTokens } from "../../common/security";
import { CacheSerivce,cahceservice, notificationService, NotificationService } from "../../common/service"
import { EmailSubject, LogoutEnum, ProviderEnum } from "../../common/enum"
import { createOTP, userEmailTrialsOtpKey, userOtpKey, userResetLinkKey } from "../../common/utlis/email"
import { emailEvent } from "../../common/utlis/email/email.event"
import { JwtPayload } from "jsonwebtoken"
import { randomBytes, createHash } from "node:crypto";
import { ACCESS_TOKEN_EXPIRES_IN } from "../../config"
import { string } from "zod"
import { OAuth2Client } from "google-auth-library";
import { WEB_CLIENT_IDS } from "../../config";
import { IGoogleAccount, IGoogleSignupResult, ILoginResponse } from "./entities/authentication.entity"


export class AuthenticationService{
  private notificaionService:NotificationService
    private userRepo:UserRepository
    private cahceservice:CacheSerivce
    private googleClient: OAuth2Client;
        private tokenService:TokenService

    constructor() {
    this.userRepo = new UserRepository()
    this.cahceservice = cahceservice
    this.googleClient = new OAuth2Client();
    this.tokenService=tokenService
    this.notificaionService=notificationService
}

     async sendEmailotpc({email,subject,expiresIn=120,maxTrials=3,blockInSeconds=300}:{email:string,subject:EmailSubject,expiresIn?:number,maxTrials?:number,blockInSeconds?:number}){ // function send email with otp 
  const exisitOTP_ttl=await this.cahceservice.ttl({key:userOtpKey({email,subject})})
  if(exisitOTP_ttl>0){
    throw new ConflictRequestException(`sorry we cannot send you new otp while existing one still valid please try again after ${exisitOTP_ttl} `)
  }
  const old_trials :number= await  this.cahceservice.get({
  key: userEmailTrialsOtpKey({ email, subject })
}) ?? 0

if (old_trials >= maxTrials) {
  const trialsTTL = await this.cahceservice.ttl({
    key: userEmailTrialsOtpKey({ email, subject })
  })

  throw new TooManyRequestException(
    `max otp trials has been reached, try again after ${trialsTTL} seconds`
  )
}
  const currentTrials=await this.cahceservice.incrBy({key:userEmailTrialsOtpKey({email,subject})})

if(currentTrials==maxTrials){
  await this.cahceservice.expire({key:userEmailTrialsOtpKey({email,subject}),ttl:blockInSeconds})
}
  const otp=createOTP()
  await this.cahceservice.set({key:userOtpKey({email,subject}),
     value:await hash(otp.toString()),
    ttl:expiresIn
  })
   emailEvent.emit("sendEmail", {
    recipient: {
        to: [email],
    },
    subject,
    data: otp
});
   return
}




      async signup  ({ email, password, username, phone }:SignupDto["body"]):Promise<IUser>  {
    const duplicateEmail = await this.userRepo.findOne({
        filter:{
          email
        }
    });
    if (duplicateEmail) {
        throw new ConflictRequestException("email is already exixtts");
    }
    const user = await this.userRepo.createOne({
      data:{email, password, username, phone}

    });
    await this.sendEmailotpc({email,subject:EmailSubject.CONFIRM_EMAIL})
    return user
    };


async confirmEmail  ({ email,otp }:ConfirmemailDto):Promise<void>{
  const account = await this.userRepo.findOne({
    
    filter: { email ,
      provider:ProviderEnum.SYSTEM,
      confirmEmail:{$exists:false}
    },
    options: {
      select: "email",
    },
  });
  if (!account) {
    throw new NotFoundRequestException("email is not found");
  }
  const hashOTP= await this.cahceservice.get({key:userOtpKey({email,subject:EmailSubject.CONFIRM_EMAIL})})
  if(!hashOTP || !await compare(otp,hashOTP)){
    throw new BadRequestException("invalid otp")
  }
  account.confirmEmail=new Date() 
  await account.save()
  await this.cahceservice.del({
    key: userOtpKey({
        email,
        subject: EmailSubject.CONFIRM_EMAIL
    })
})
  return
};




async resendConfirmEmail  ({ email }:resendConfirmemailDto):Promise<void> {
  const account = await this.userRepo.findOne({
    
    filter: { email ,
      provider:ProviderEnum.SYSTEM,
      confirmEmail:{$exists:false}
    },
    options: {
      select: "email",
    },
  });
  if (!account) {
    throw new NotFoundRequestException("email is not found");
  }
  await this.sendEmailotpc({email,subject:EmailSubject.CONFIRM_EMAIL})
  
};




 async login  ({ email, password,FCM }:LoginDto, issuer:string): Promise<ILoginResponse>   {
  const account = await this.userRepo.findOne({
    filter: {
      email,
      provider: ProviderEnum.SYSTEM,
    },
  });

  if (!account) {
    throw new NotFoundRequestException("this email is not found");
  }
  if(!account.confirmEmail){
    throw new ConflictRequestException("this email is not verfiyed")
  }

  const match = await compare(password, account.password);

  if (!match) {
    throw new UnauthorizedRequestException("invalid login");
  }
  await this.notificaionService.sendNotifications({
    tokens:await this.notificaionService.getFCMs({userId:account._id}),
    notification:{
      title:"login session",
      body:"new login"
    }
  })

  
  if(FCM){
     await this.notificaionService.addFCM({userId:account._id,FCM})

  }

  return await this.tokenService.createCredintialsLogin({
    user: {
        _id: account._id,
        role: account.role,
    },
    issuer,
});
};




async rotateToken(
    payload: TokenPayload,
    user: Awaited<ReturnType<TokenService["authBasic"]>>,
    issuer: string
) {
    if (typeof payload.iat !== "number" || !payload.jti) {
        throw new UnauthorizedRequestException("invalid refresh token");
    }

    const accessExpireAt =
        (payload.iat + Number(ACCESS_TOKEN_EXPIRES_IN)) * 1000;

    const currentTime = Date.now() + 30_000;
    
    

    if (currentTime < accessExpireAt) {
        throw new ConflictRequestException(
            "cannot rotate tokens while access token is still valid"
        );
    }

    const data = await this.tokenService.createCredintialsLogin({
        user: {
            _id: user._id,
            role: user.role
        },
        issuer
    });

    await this.tokenService.createRevokeToken({ payload });

    return data;
}



async logout(
    payload: TokenPayload,
  user: Awaited<ReturnType<TokenService["authBasic"]>>,
    action: LogoutEnum = LogoutEnum.DEVICE
): Promise<void> {
    switch (action) {
        case LogoutEnum.ALL: {
            user.changeCredintailsTime = new Date();
            await user.save();

            const revokeKeys = await this.cahceservice.keys({
                prefix: this.tokenService.userBaserevokeTokenKey({
                    userId: payload.sub
                })
            });

            if (revokeKeys.length > 0) {
                await this.cahceservice.del({ key: revokeKeys });
            }

            break;
        }

        case LogoutEnum.DEVICE:
            await this.tokenService.createRevokeToken({ payload });
            break;

        default:
            throw new BadRequestException("invalid logout action");
    }
}

async forgotPassword({email}:ForgotPasswordDto):Promise<void>{
  const account=await this.userRepo.findOne({
    filter:{email,provider:ProviderEnum.SYSTEM}
  })
  if(!account){
    throw new NotFoundRequestException("this account is not found")
  }
  await this.sendEmailotpc({email,subject:EmailSubject.FORGOT_PASSWORD})

}



async verifyForgetPasswordCode({ email, otp }: VerifyResetOtpDto) {
  const account = await this.userRepo.findOne({
    filter: {
      email,
      provider: ProviderEnum.SYSTEM,
      confirmEmail: { $exists: true },
    },
    options: {
      select: "email",
    },
  });

  if (!account) {
    throw new NotFoundRequestException("this email is not found");
  }

  const hashOTP = await this.cahceservice.get({
    key: userOtpKey({
      email,
      subject: EmailSubject.FORGOT_PASSWORD,
    }),
  });

  if (!hashOTP || !(await compare(otp, hashOTP))) {
    throw new BadRequestException("invalid otp");
  }

  return account;
}

async resetPassword({
  email,
  otp,
  newPassword,
}: ResetPasswordDto): Promise<string> {
  const account = await this.verifyForgetPasswordCode({
    email,
    otp,
  });

  account.password = newPassword
  account.changeCredintailsTime = new Date();

  await account.save();

  const revokeKeys = await this.cahceservice.keys({
    prefix: this.tokenService.userBaserevokeTokenKey({
      userId: account._id.toString(),
    }),
  });

  const otpKey = userOtpKey({
    email,
    subject: EmailSubject.FORGOT_PASSWORD,
  });

  await this.cahceservice.del({
    key: [...revokeKeys, otpKey],
  });

  return "reset password done";
}


async forgotPasswordLink({email}:ForgotPasswordLinkDto):Promise<void>{
  const account=await this.userRepo.findOne({
    filter:{email,provider:ProviderEnum.SYSTEM}
  })
  if(!account){
    throw new NotFoundRequestException("this account is not found")
  }
const token = randomBytes(32).toString("hex");
const hashedToken=await hash(token)
await this.cahceservice.set({key:userResetLinkKey({email}),value:hashedToken,ttl:600})
const resetPasswordUrl =
    `http://localhost:3000/auth/reset-password?email=${encodeURIComponent(email)}&token=${token}`;
emailEvent.emit("sendEmail", {
    recipient: {
        to: [email]
    },
    subject: EmailSubject.FORGOT_PASSWORD_LINK,
    data: resetPasswordUrl
});
}



async verifyResetLink({ email, token }: VerifyResetLinkDto):Promise<void> {
  const account = await this.userRepo.findOne({
    filter: {
      email,
      provider: ProviderEnum.SYSTEM,
      confirmEmail: { $exists: true },
    },
    options: {
      select: "email",
    },
  });

  if (!account) {
    throw new NotFoundRequestException("this email is not found");
  }

  const hashedToken = await this.cahceservice.get({
    key: userResetLinkKey({ email })
});

if (!hashedToken) {
    throw new BadRequestException("invalid or expired token");
}

const match = await compare(token, hashedToken);

if (!match) {
    throw new BadRequestException("invalid or expired token");
}
}


async resetPasswordLink({
    email,
    token,
    newPassword
}: ResetPasswordLinkDto): Promise<void> {

    await this.verifyResetLink({ email, token });

    const account = await this.userRepo.findOne({
        filter: {
            email,
            provider: ProviderEnum.SYSTEM,
            confirmEmail: { $exists: true }
        }
    });

    if (!account) {
        throw new NotFoundRequestException("this email is not found");
    }

    account.password =newPassword;
    account.changeCredintailsTime = new Date();

    await account.save();

    const revokeKeys = await this.cahceservice.keys({
        prefix: this.tokenService.userBaserevokeTokenKey({
            userId: account._id.toString()
        })
    });

    await this.cahceservice.del({
        key: [
            ...revokeKeys,
            userResetLinkKey({ email })
        ]
    });
}


async verifyGoogleAccount(idToken: string): Promise<IGoogleAccount> {
    const ticket = await this.googleClient.verifyIdToken({
        idToken,
        audience: WEB_CLIENT_IDS,
    });

    const payload = ticket.getPayload();

   if (!payload || !payload.email || payload.email_verified !== true) {
    throw new UnauthorizedRequestException("email is not verified");
}

return {
    ...payload,
    email: payload.email
};
}
async signupWithGoogle(
    { idToken }: { idToken: string },
    issuer: string
) : Promise<IGoogleSignupResult>{
    const { email, name, picture } = await this.verifyGoogleAccount(idToken);
    const fullName = name?.trim().split(/\s+/);

if (!fullName || fullName.length < 2) {
    throw new BadRequestException("Google account must have first and last name");
}

    const account = await this.userRepo.findOne({
        filter: { email }
    });

    if (account) {
        if (account.provider !== ProviderEnum.GOOGLE) {
            throw new ConflictRequestException(
                "this account is registered with system provider"
            );
        }

        return {
            status: 200,
            tokens: await this.tokenService.createCredintialsLogin({
                user: {
                    _id: account._id,
                    role: account.role
                },
                issuer
            })
        };
    }

    const user = await this.userRepo.createOne({
        data: {
            username: fullName.join(" "),
            email,
            image: picture,
            confirmEmail: new Date(),
            provider: ProviderEnum.GOOGLE
        }
    });

    return {
        status: 201,
        tokens: await this.tokenService.createCredintialsLogin({
            user: {
                _id: user._id,
                role: user.role
            },
            issuer
        })
    };
}

}

export default new AuthenticationService()