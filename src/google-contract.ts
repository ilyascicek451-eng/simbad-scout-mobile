export const GOOGLE_RETURN="simbadscout://auth/google";
export type GoogleReturn={ticket:string;error?:never}|{error:"cancelled"|"failed"|"link_required";ticket?:never};
export function parseGoogleReturn(raw:string,state:string):GoogleReturn{
  // React Native URL only parses HTTP(S) hosts reliably; require the exact app URI before parsing its query.
  if(!raw.startsWith(GOOGLE_RETURN+"?")||raw.includes("#"))throw Error("google_failed");
  const searchParams=new URLSearchParams(raw.slice(GOOGLE_RETURN.length+1));
  if(searchParams.getAll("state").length!==1||searchParams.get("state")!==state)throw Error("google_failed");
  if(searchParams.getAll("ticket").length>1||searchParams.getAll("error").length>1)throw Error("google_failed");
  const ticket=searchParams.get("ticket"),error=searchParams.get("error");
  if(error&&["cancelled","failed","link_required"].includes(error)&&!ticket)return {error:error as "cancelled"|"failed"|"link_required"};
  if(!error&&ticket&&ticket.length>=80&&ticket.length<=4000)return {ticket};
  throw Error("google_failed");
}
export function base64url(value:string){return value.replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");}
