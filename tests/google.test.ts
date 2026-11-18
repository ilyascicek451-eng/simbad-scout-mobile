import test from "node:test";
import assert from "node:assert/strict";
import {parseGoogleReturn,base64url,GOOGLE_RETURN} from "../src/google-contract.ts";
const state="s".repeat(43),ticket="t".repeat(100);
test("native Google callback requires exact app route and initiating state",()=>{
 assert.deepEqual(parseGoogleReturn(GOOGLE_RETURN+"?"+new URLSearchParams({state,ticket}),state),{ticket});
 for(const raw of ["https://attacker.invalid/auth/google","simbadscout://other/google","simbadscout://auth/other",
  GOOGLE_RETURN+"?state=wrong&ticket="+ticket,GOOGLE_RETURN+"?state="+state+"&state="+state+"&ticket="+ticket,
  GOOGLE_RETURN+"?state="+state+"&ticket="+ticket+"#fragment"]){
  assert.throws(()=>parseGoogleReturn(raw,state));
 }
});
test("provider cancellation and account linking are distinct from a session",()=>{
 assert.deepEqual(parseGoogleReturn(GOOGLE_RETURN+"?"+new URLSearchParams({state,error:"cancelled"}),state),{error:"cancelled"});
 assert.deepEqual(parseGoogleReturn(GOOGLE_RETURN+"?"+new URLSearchParams({state,error:"link_required"}),state),{error:"link_required"});
 assert.throws(()=>parseGoogleReturn(GOOGLE_RETURN+"?"+new URLSearchParams({state,ticket,error:"failed"}),state));
 assert.equal(base64url("ab+c/d=="),"ab-c_d");
});

test("native callback does not depend on React Native HTTP-only URL host parsing",()=>{
 const original=globalThis.URL;
 try{
  globalThis.URL=class {constructor(){throw Error("HTTP-only URL shim");}} as unknown as typeof URL;
  assert.deepEqual(parseGoogleReturn(GOOGLE_RETURN+"?"+new URLSearchParams({state,ticket}),state),{ticket});
 }finally{globalThis.URL=original;}
});
