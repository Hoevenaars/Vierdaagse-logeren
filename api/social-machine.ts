import { studioActor } from '../src/lib/social-studio-auth.mjs';
import { sameOrigin } from '../src/lib/admin-auth.mjs';
import { remoteStoreEnabled } from '../packages/social-engine/src/remote-store.mjs';
import { createPublishDb } from '../packages/social-engine/src/publish-db.mjs';
import { settingsId,machineSettings,editSettings,changeMode,machineEligible } from '../packages/social-engine/src/machine-settings.mjs';
import { loadBrandConfig } from '../packages/social-engine/src/brand-config.mjs';
import { dashboardInfrastructureEnabled } from '../packages/social-engine/src/unified-publisher.mjs';
import { validateUnifiedInstagram } from '../packages/social-engine/src/instagram-unified.mjs';
import { storyAccount } from '../packages/social-engine/src/story-publisher.mjs';
import { runScheduledInstagram } from '../packages/social-engine/src/run-unified.mjs';

export default async function handler(req:any,res:any) {
  res.setHeader('Cache-Control','private, no-store, max-age=0');res.setHeader('X-Robots-Tag','noindex, nofollow');
  if(!studioActor(req))return res.status(401).json({error:'Studio is niet beschikbaar.'});
  if(!remoteStoreEnabled())return res.status(503).json({error:'Duurzame opslag ontbreekt.'});
  const db=createPublishDb();
  try {
    const SETTINGS_ID=settingsId();
    const raw=await db.get(SETTINGS_ID),settings=machineSettings(raw);
    if(req.method!=='GET'&&req.method!=='POST')return res.status(405).end();
    if(req.method==='POST'&&!sameOrigin(req))return res.status(403).json({error:'Ongeldige herkomst.'});
    const body=req.method==='POST'?(typeof req.body==='string'?JSON.parse(req.body):req.body||{}):{};
    if(body.action==='pause'){
      for(let attempt=0;attempt<3;attempt++){
        const current=await db.get(SETTINGS_ID);
        try{return res.status(200).json({settings:await db.saveSettings(SETTINGS_ID,current,changeMode(machineSettings(current),'off'))});}
        catch{if(attempt===2)throw Error('Pause conflict');}
      }
    }
    const state=await db.get('default')||{posts:[],publishLog:[]};
    const instagramUsername=loadBrandConfig().platforms.instagram.username;
    const hasTest=Boolean(state.publishLog?.some((x:any)=>x.live===true&&x.instagram===instagramUsername&&/^\d+$/.test(x.externalMediaId||'')));
    const infrastructure=dashboardInfrastructureEnabled();
    if(req.method==='GET'){
      const posts=state.posts||[];
      const now=new Date();
      return res.status(200).json({settings,infrastructure,hasTest,stories:{instagram:!!storyAccount('instagram'),facebook:!!storyAccount('facebook'),paused:process.env.SOCIAL_STORIES_PAUSED==='1'},refill:state.stockRefill||null,counts:{review:posts.filter((p:any)=>p.status==='pending_review').length,approved:posts.filter((p:any)=>p.status==='approved').length,scheduled:posts.filter((p:any)=>p.status==='scheduled').length,published:state.publishLog?.filter((x:any)=>x.live&&x.instagram===instagramUsername).length||0},eligible:posts.filter((p:any)=>machineEligible(p,settings,now,'manual',p.id)).map((p:any)=>({id:p.id,caption:p.caption,format:p.format,scheduledAt:p.scheduledAt,renderUrl:p.renderUrl})),recent:posts.filter((p:any)=>p.instagramPublication).slice(0,12).map((p:any)=>({id:p.id,caption:p.caption,status:p.instagramPublication.status,reason:p.instagramPublication.reason,mediaId:p.instagramPublication.mediaId,stories:p.storyPublication||null}))});
    }
    if(body.revision!==settings.owner)return res.status(409).json({error:'Instellingen gewijzigd. Vernieuw het dashboard.'});
    if(body.action==='save')return res.status(200).json({settings:await db.saveSettings(SETTINGS_ID,raw,editSettings(settings,body.settings||{}))});
    if(body.action==='mode'){
      let ready=false;
      if(infrastructure&&body.confirmed===true){const account=await validateUnifiedInstagram();ready=account.connected&&account.userId===process.env.SOCIAL_UNIFIED_ACCOUNT_ID;}
      const next=changeMode(settings,body.mode,{confirmed:body.confirmed===true,hasTest,ready});
      return res.status(200).json({settings:await db.saveSettings(SETTINGS_ID,raw,next)});
    }
    if(body.action==='publish_one'){
      if(!infrastructure||settings.mode!=='manual'||body.confirmed!==true||typeof body.postId!=='string'||!state.posts?.some((p:any)=>machineEligible(p,settings,new Date(),'manual',body.postId)))return res.status(400).json({error:'Deze post is niet vrijgegeven voor handmatige publicatie.'});
      return res.status(200).json(await runScheduledInstagram({trigger:'manual',postId:body.postId}));
    }
    return res.status(400).json({error:'Onbekende actie.'});
  }catch{ return res.status(400).json({error:'Actie geblokkeerd. Controleer invoer, account en instellingen; vernieuw bij gelijktijdige wijzigingen.'}); }
}
