import * as Crypto from "expo-crypto";
import * as WebBrowser from "expo-web-browser";
import * as SecureStore from "expo-secure-store";
import {Linking} from "react-native";
import {API,api,saveToken} from "./api";
import {GOOGLE_RETURN,base64url,parseGoogleReturn} from "./google-contract";
const KEY="simbad_google_pending";
export const AUTH_WEB_URL=(process.env.EXPO_PUBLIC_AUTH_WEB_URL||"https://app.130-61-212-91.sslip.io").replace(/\/+$/,"");
type Pending={state:string;verifier:string;created:number;apiUrl:string;expectedUserId?:string};
let active=false,initialChecked=false;
let redeem:Promise<void>|null=null;
const random=async()=>base64url(btoa(String.fromCharCode(...await Crypto.getRandomBytesAsync(32))));
async function complete(url:string){
  if(redeem)return redeem;
  redeem=(async()=>{
    const raw=await SecureStore.getItemAsync(KEY);
    if(!raw)throw Error("google_failed");
    const pending=JSON.parse(raw) as Pending;
    if(Date.now()-pending.created>600000||pending.apiUrl!==API.url)throw Error("google_failed");
    const result=parseGoogleReturn(url,pending.state);
    if(result.error)throw Error("google_"+result.error);
    const r=await api<{access_token:string}>("/v1/auth/google/mobile/redeem",{method:"POST",auth:false,
      body:{state:pending.state,verifier:pending.verifier,ticket:result.ticket}});
    if(!r.ok||!r.data.access_token)throw Error("google_failed");
    if(pending.expectedUserId){
      const headers={Authorization:"Bearer "+r.data.access_token};
      const me=await api<{user:{id:string}}>("/v1/me",{auth:false,headers});
      if(!me.ok||me.data.user.id!==pending.expectedUserId){
        await api("/v1/auth/logout",{method:"POST",auth:false,headers});throw Error("google_failed");
      }
    }
    await saveToken(r.data.access_token);
  })();
  try{await redeem;}finally{await SecureStore.deleteItemAsync(KEY);redeem=null;}
}
export async function googleSignIn(expectedUserId?:string){
  if(active)throw Error("google_failed");
  active=true;
  // The sign-in page stays open in the phone's browser tab even when the app stops waiting for it (for example when
  // the user leaves to read a two-step code in the Authenticator app). The pending key therefore stays for its 10
  // minutes and the return link is completed by onGoogleReturn() below, whenever it arrives.
  let keepPending=false;
  try{
    const web=new URL(AUTH_WEB_URL);
    if(web.protocol!=="https:"||web.username||web.password||web.search||web.hash||!API.url)throw Error("google_failed");
    const state=await random(),verifier=await random();
    const challenge=base64url(await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256,verifier,{encoding:Crypto.CryptoEncoding.BASE64}));
    await SecureStore.setItemAsync(KEY,JSON.stringify({state,verifier,created:Date.now(),apiUrl:API.url,expectedUserId} satisfies Pending));
    const url=AUTH_WEB_URL+"/auth/google/mobile/start?"+new URLSearchParams({state,challenge});
    const result=await WebBrowser.openAuthSessionAsync(url,GOOGLE_RETURN);
    if(result.type!=="success"){keepPending=true;throw Error("google_cancelled");}
    await complete(result.url);
  }finally{active=false;if(!keepPending)await SecureStore.deleteItemAsync(KEY);}
}
/** Completes a Google sign-in whose return link arrives after the app had stopped waiting (two-step code typed in
 *  another app). Stale or foreign links are ignored. Returns the function that removes the listener. */
export function onGoogleReturn(signedIn:()=>void){
  const sub=Linking.addEventListener("url",({url})=>{
    if(!url?.startsWith(GOOGLE_RETURN+"?"))return;
    complete(url).then(signedIn).catch(()=>{/* nothing pending, expired or already completed */});
  });
  return ()=>sub.remove();
}
export async function resumeGoogleSignIn(){
  if(initialChecked)return;
  initialChecked=true;
  const url=await Linking.getInitialURL();
  if(url?.startsWith(GOOGLE_RETURN+"?")){
    try{await complete(url);}catch{/* A stale/cancelled deep link does not remove a valid existing local session. */}
  }
}
