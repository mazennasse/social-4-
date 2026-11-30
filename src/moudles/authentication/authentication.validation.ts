import {z} from "zod"
import { GenderEnum, LanguageEnum, LogoutEnum } from "../../common/enum/index"
import { generalValidation } from "../../common/utlis"
import { Role } from "../../common/enum/index"
export const loginschema =(lang:LanguageEnum)=>{
    return z.strictObject({
    email:generalValidation.email(lang),
    password:generalValidation.password(lang),
    FCM:z.string().optional()
})
}

export const login=(lang:LanguageEnum)=>{
    return z.object({
    body:loginschema(lang),
    query:z.strictObject({
        lang:z.enum(["ar","en"]).default("ar")
    })
})
}
export const signup =(lang:LanguageEnum)=>{
    return  z.object({
    body: loginschema(lang)
        .safeExtend({
            username: generalValidation.username(lang),
            phone: generalValidation.phone(lang),
            confirmPassword:generalValidation.password(lang),
        })
        .superRefine((data, ctx) => {

           generalValidation.matchFields({orginal:"password",copy:"confirmPassword",data,ctx,lang})


            if (!data.username.includes(" ")) {
                ctx.addIssue({
                    code: "custom",
                    path: ["username"],
                    message: "username must be contain space"
                })
            }

        })
})
}


export const confirmEmail=(lang:LanguageEnum)=>{
    return z.object({
    body:z.strictObject({
        otp:generalValidation.otp(lang),
        email:generalValidation.email(lang)
    })
   
})
}

export const resendconfirmEmail=(lang:LanguageEnum)=>{
    return z.object({
    body:z.strictObject({
        email:generalValidation.email(lang)
    })
   
})
}

export const twoStepVerification =(lang:LanguageEnum)=>{
    return z.object({
    body:z.strictObject({
        otp:generalValidation.otp(lang)
    })
   
})
}

export const confirmTwoStepVerification =(lang:LanguageEnum)=>{
    return z.object({
    body:z.strictObject({
        otp:generalValidation.otp(lang)
    })
   
})
}

export const confirmLoginTwoStepVerification = (lang:LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      email: generalValidation.email(lang),
      otp: generalValidation.otp(lang),
    }),
  });
};


export const forgotPassword = (lang:LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      email: generalValidation.email(lang)
      
    }),
  });
};



export const verifyResetOtp = (lang: LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      email: generalValidation.email(lang),
      otp: generalValidation.otp(lang),
    }),
  });
};


export const resetPassword = (lang:LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      email: generalValidation.email(lang),
      otp: generalValidation.otp(lang),
      newPassword: generalValidation.password(lang),
      confirmPassword: generalValidation.password(lang),
    }).superRefine((data, ctx) => {
      generalValidation.matchFields({
        orginal: "newPassword",
        copy: "confirmPassword",
        data,
        ctx,
        lang,
      });
    }),
  });
};


export const logout = (lang: LanguageEnum) => {
    return z.object({
        body: z.strictObject({
            action: z.union([
                z.literal(LogoutEnum.DEVICE),
                z.literal(LogoutEnum.ALL)
            ]).optional()
        })
    });
};




export const forgotPasswordLink = (lang: LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      email: generalValidation.email(lang),
    }),
  });
};

export const verifyResetLink = (lang: LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      email: generalValidation.email(lang),
      token: z.string().min(1),
    }),
  });
};

export const resetPasswordLink = (lang: LanguageEnum) => {
  return z.object({
    body: z.strictObject({
      email: generalValidation.email(lang),
      token: z.string().min(1),
      newPassword: generalValidation.password(lang),
      confirmPassword: generalValidation.password(lang),
    }).superRefine((data, ctx) => {
      generalValidation.matchFields({
        orginal: "newPassword",
        copy: "confirmPassword",
        data,
        ctx,
        lang,
      });
    }),
  });
};
