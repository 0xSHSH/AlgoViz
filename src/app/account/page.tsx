import { headers } from "next/headers";
import { getAuth } from "@/server/auth";
import { getDb } from "@/server/db";
import {
  getProgress,
  listBookmarks,
  getPreferences,
} from "@/server/services/learning";
import { Account } from "./panel";
async function load(){
 const h=await headers()
 const auth=getAuth()
 if(!auth)return 'disabled' as const
 const session=await auth.api.getSession({headers:h})
 if(!session)return undefined
 const {id,email}=session.user
 const db=getDb()
 const [progress, stars, prefs]=await Promise.all([getProgress(db,id), listBookmarks(db,id), getPreferences(db,id)])
 return {email,stars,done:progress.completed.map(x=>x.slug),...prefs}
}
export default async function Page(){
 const user=await load().catch(()=>'offline' as const)
 if(user==='disabled')return <p>Accounts are disabled. You can still use every visualizer as a guest.</p>
 if(user==='offline')return <p role="alert">Accounts temporarily unavailable. Please try again later.</p>
 return <Account user={user}/>
}
