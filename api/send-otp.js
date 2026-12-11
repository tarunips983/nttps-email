import nodemailer from "nodemailer";
import {timingSafeEqual,createHash} from "node:crypto";
const hash = value => createHash("sha256").update(value).digest();
export default async function handler(req,res) {
  res.setHeader("Cache-Control","no-store");
  if(req.method!=="POST") return res.status(405).end();
  const key=process.env.TMCAM_MAIL_KEY;
  if(!key || !timingSafeEqual(hash(req.headers.authorization||""),hash("Bearer "+key))) return res.status(401).end();
  const {email,otp,verifyOnly}=req.body||{};
  const mail=nodemailer.createTransport({service:"gmail",connectionTimeout:8000,auth:{user:process.env.EMAIL_USER,pass:process.env.EMAIL_PASS}});
  try {
    if(verifyOnly===true) await mail.verify();
    else {
      if(typeof email!=="string" || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) || !/^\d{6}$/.test(otp)) return res.status(400).end();
      await mail.sendMail({from:process.env.EMAIL_USER,to:email,subject:"TM&CAM verification code",text:"Your verification code is "+otp+". It expires in 10 minutes."});
    }
    return res.status(200).json({success:true});
  } catch (error) {return res.status(503).json({message:"Email service unavailable",code:error.code || "SMTP",smtpStatus:error.responseCode || null});}
}