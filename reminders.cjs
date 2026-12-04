'use strict';
const RWLang=require('./ui/i18n.js');
const fs=require('node:fs'),path=require('node:path');const {atomic}=require('./core.cjs');
class Reminders{
 constructor(dir,getState,notify){this.file=path.join(dir,'reminders.json');this.getState=getState;this.notify=notify;this.entries=fs.existsSync(this.file)?JSON.parse(fs.readFileSync(this.file,'utf8')):[];}
 save(){atomic(this.file,JSON.stringify(this.entries,null,2));}
 active(e){const q=this.getState().quick.find(q=>q.id===e.quickId);return !!q&&!q.done&&!q.archived&&(q.reminders||[]).includes(e.originalAt);}
 tick(now=Date.now()){const previous=structuredClone(this.entries);let changed=false;for(const q of this.getState().quick){if(q.done||q.archived)continue;for(const at of q.reminders||[]){if(!Number.isFinite(Date.parse(at))||Date.parse(at)>now)continue;const key=q.id+'|'+at;if(this.entries.some(e=>e.key===key))continue;this.entries.push({key,quickId:q.id,originalAt:at,at,text:q.text,remark:q.remark||'',startAt:q.startAt||'',read:false,delivered:false,createdAt:new Date(now).toISOString()});changed=true;}}
 const due=[];for(const e of this.entries){if(!this.active(e)){if(!e.read){e.read=true;e.cancelled=true;changed=true;}continue;}if(!e.read&&!e.delivered&&Date.parse(e.at)<=now){const q=this.getState().quick.find(q=>q.id===e.quickId);e.text=q.text;e.remark=q.remark||'';e.startAt=q.startAt||'';e.delivered=true;due.push(e);changed=true;}}
 if(changed){try{this.save();}catch(error){this.entries=previous;throw error;}}for(const e of due){try{this.notify({...e,late:now-Date.parse(e.originalAt)>60000});}catch{e.notificationFailed=true;this.save();}}return due;}
 list(){return this.entries.filter(e=>this.active(e)&&!e.cancelled).slice().reverse().map(e=>({...e,text:this.getState().quick.find(q=>q.id===e.quickId)?.text||e.text}));}
 act(key,action,now=Date.now()){const previous=structuredClone(this.entries);const e=this.entries.find(e=>e.key===key);if(!e||!this.active(e))throw Error(RWLang.pick('提醒已取消或事项已完成',"Reminder cancelled or item completed"));if(action==='snooze'){e.at=new Date(now+10*60*1000).toISOString();e.read=false;e.delivered=false;}else if(action==='dismiss')e.read=true;else throw Error(RWLang.pick('不支持的提醒操作',"Unsupported reminder action"));try{this.save();}catch(error){this.entries=previous;throw error;}return this.list();}
}
module.exports={Reminders};
