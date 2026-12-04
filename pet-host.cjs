'use strict';
const RWLang=require('./ui/i18n.js');
const path=require('node:path'),{pathToFileURL}=require('node:url');const {PetState}=require('./pet-core.cjs');
function createPet({electron,store,main,openMain,openFolders,reminders}){
 const {BrowserWindow,ipcMain,screen,globalShortcut}=electron,model=new PetState(store.dir,()=>store.state),file=path.join(__dirname,'ui','pet.html');let pet,expanded=false,feedback={status:'idle',answer:RWLang.pick('随时叫我。记录进展、安排今天，或者一起专注一会儿。',"Ask about progress, plan your day or start a focus session.")},notice=null,drag=null,hotkey=false,hiddenTest=!!process.env.RCC_HIDDEN_TEST;
 const valid=ev=>pet&&!pet.isDestroyed()&&ev.sender===pet.webContents&&ev.senderFrame.url===pathToFileURL(file).href;
 const snapshot=()=>({...model.snapshot(),expanded,feedback,notice,hotkey});
 function emit(){if(pet&&!pet.isDestroyed())pet.webContents.send('pet:state',snapshot());}
 function bounds(w,h,x,y){const area=screen.getDisplayMatching({x:Math.round(x),y:Math.round(y),width:1,height:1}).workArea;w=Math.min(w,area.width);h=Math.min(h,area.height);return {width:w,height:h,x:Math.round(Math.max(area.x,Math.min(area.x+area.width-w,x))),y:Math.round(Math.max(area.y,Math.min(area.y+area.height-h,y)))};}
 function resize(open){if(!pet||pet.isDestroyed())return;const b=pet.getBounds();expanded=open;const size=model.data.prefs.size,w=open?440:Math.max(240,size+40),h=open?760:size+110;pet.setBounds(bounds(w,h,b.x+b.width-w,b.y+b.height-h));pet.setIgnoreMouseEvents(false);emit();if(open&&!hiddenTest)pet.show();}
 function show(open=false){if(!pet||pet.isDestroyed())return;if(model.data.prefs.clickThrough)model.configure({clickThrough:false});if(!model.data.prefs.enabled)model.configure({enabled:true});resize(open);if(!hiddenTest){open?pet.show():pet.showInactive();}emit();}
 function configure(prefs){model.configure(prefs);if(model.data.prefs.enabled){resize(expanded);if(!hiddenTest)pet.showInactive();}else pet.hide();pet.setIgnoreMouseEvents(model.data.prefs.clickThrough,{forward:true});dock();emit();return snapshot();}
 function dock(){if(!pet||pet.isDestroyed()||!model.data.prefs.dock||!main.isVisible())return;const b=main.getBounds(),p=pet.getBounds();pet.setBounds(bounds(p.width,p.height,b.x+b.width-p.width,b.y+b.height-p.height));}
 function command(value){main.webContents.send('rcc:pet-command',value);}
 const pending=new Map();let requestNo=0,reviewId=null,reviewSaving=false,savedAt=0;const noticeQueue=[];
 function syncMain(type='flush',data={}){return new Promise((resolve,reject)=>{const id=String(++requestNo),timer=setTimeout(()=>{pending.delete(id);reject(Error(RWLang.pick('主窗口尚未就绪，请打开工作台后重试',"Open the dashboard and try again.")));},15000);pending.set(id,{resolve,reject,timer});command({...data,type,id});});}
 function flushed(id,error){const wait=pending.get(id);if(!wait)return;clearTimeout(wait.timer);pending.delete(id);error?wait.reject(Error(String(error))):wait.resolve();}
 function setFeedback(value){if(!value||!['idle','thinking','confirm','saved','error'].includes(value.status))return;savedAt=value.status==='saved'?Date.now():0;feedback={status:value.status,answer:String(value.answer||'').slice(0,60000),questions:Array.isArray(value.questions)?value.questions.slice(0,3):[],hasProposal:!!value.hasProposal};emit();}
 function notify(event){if(notice){if(notice.key&&notice.key===event.key)return;if(event.type==='reminder'&&notice.type!=='reminder'){noticeQueue.push(notice);notice=event;}else noticeQueue.push(event);}else notice=event;emit();if(!model.data.prefs.enabled)return;if(model.data.prefs.dnd&&!(event.type==='reminder'&&model.data.prefs.importantReminders))return;if(!hiddenTest)pet.showInactive();}
 function sendInput(input){if(feedback.status==='thinking')throw Error(RWLang.pick('正在思考，请稍候',"Thinking. Please wait."));if(!input||typeof input.text!=='string'||!input.text.trim()||input.text.length>16000)throw Error(RWLang.pick('请输入 1–16000 字以内的内容',"Enter up to 1–16000 characters"));if(input.projectId)model.target(input.projectId,input.taskId);setFeedback({status:'thinking',answer:RWLang.pick('正在读取记录…',"Reading records…")});command({type:'chat',text:input.text,projectId:input.projectId||null,allowQuick:input.allowQuick===true});}
 async function action(a,data={}){
  if(['today','context','endday','focus-start','folders','project','quick'].includes(a))await syncMain();
  if(a==='expand'){resize(!expanded);return snapshot();}if(a==='hide'){configure({enabled:false});return snapshot();}
  if(a==='configure')return configure(data);
  if(a==='chat'){sendInput(data);return snapshot();}
  if(a==='cancel'){command({type:'cancel'});return snapshot();}
  if(a==='review'){openMain();command({type:'review'});return snapshot();}
  if(a==='retry'){openMain();command({type:'review'});return snapshot();}
  if(a==='settings'){openMain();command({type:'settings'});return snapshot();}
  if(a==='project'){model.target(data.projectId,data.taskId);model.transaction(()=>{model.data.last={projectId:data.projectId,taskId:data.taskId||null,at:Date.now()};});openMain();command({type:'project',...model.data.last});return snapshot();}
  if(a==='folders'){model.target(data.projectId);await openFolders(data.projectId);return snapshot();}
  if(a==='quick'){if(!store.state.quick.some(q=>q.id===data.quickId))throw Error(RWLang.pick('事项不存在',"Item not found"));openMain();command({type:'quick',quickId:data.quickId});return snapshot();}
  if(a==='today')return {...snapshot(),card:{type:'today',items:model.today()}};
  if(a==='context')return {...snapshot(),card:{type:'context',item:model.context()}};
  if(a==='endday'){reviewId=String(++requestNo);return {...snapshot(),card:{type:'endday',id:reviewId,...model.endday()}};}
  if(a==='save-review'){if(reviewSaving)throw Error(RWLang.pick('回顾正在保存',"Saving review"));if(!reviewId||data.id!==reviewId)throw Error(RWLang.pick('请重新生成回顾，避免重复保存',"Generate a fresh review to avoid saving twice."));if(typeof data.text!=='string'||!data.text.trim()||data.text.length>60000)throw Error(RWLang.pick('回顾正文格式不正确',"Invalid review"));reviewSaving=true;try{await syncMain('save-review',{text:data.text});reviewId=null;}finally{reviewSaving=false;}return snapshot();}
  if(a==='focus-start'){model.start(data.projectId,data.taskId,Number(data.minutes));notice=null;emit();return snapshot();}
  if(a==='focus-action'){model.focusAction(data.action);if(data.action==='finish')notify({type:'focus',text:RWLang.pick('专注结束，记下刚才的进展吧。',"Focus finished. Log your progress.")});emit();return snapshot();}
  if(a==='notice-dismiss'){if(notice?.key)reminders.act(notice.key,'dismiss');notice=noticeQueue.shift()||null;emit();return snapshot();}
  if(a==='notice-snooze'){if(notice?.key)reminders.act(notice.key,'snooze');notice=noticeQueue.shift()||null;emit();return snapshot();}
  if(a==='reminders')return {...snapshot(),card:{type:'reminders',items:reminders.list().filter(e=>!e.read&&Date.parse(e.at)<=Date.now())}};
  throw Error(RWLang.pick('不支持的桌宠操作',"Unsupported companion action"));
 }
 pet=new BrowserWindow({width:260,height:300,transparent:true,frame:false,resizable:false,show:false,hasShadow:false,skipTaskbar:true,alwaysOnTop:true,webPreferences:{preload:path.join(__dirname,'pet-preload.cjs'),contextIsolation:true,nodeIntegration:false,sandbox:true,backgroundThrottling:false}});
 pet.webContents.setWindowOpenHandler(()=>({action:'deny'}));pet.webContents.on('will-navigate',e=>e.preventDefault());
 const area=screen.getPrimaryDisplay().workArea,pos=model.data.position;pet.setBounds(bounds(260,model.data.prefs.size+110,pos?.x??area.x+area.width-280,pos?.y??area.y+area.height-320));
 pet.on('close',e=>{e.preventDefault();configure({enabled:false});});
 ipcMain.handle('pet:load',ev=>{if(!valid(ev))throw Error(RWLang.pick('无效桌宠来源',"Invalid companion source"));return snapshot();});
 ipcMain.handle('pet:action',async(ev,a,data)=>{if(!valid(ev))throw Error(RWLang.pick('无效桌宠来源',"Invalid companion source"));try{return {ok:true,value:await action(a,data)};}catch(e){return {ok:false,error:e.message};}});
 ipcMain.on('pet:hit',(ev,hit)=>{if(valid(ev)&&!drag)pet.setIgnoreMouseEvents(model.data.prefs.clickThrough||!hit,{forward:true});});
 ipcMain.on('pet:drag',(ev,phase)=>{if(!valid(ev))return;if(phase==='start'){drag={cursor:screen.getCursorScreenPoint(),bounds:pet.getBounds()};}else if(phase==='move'&&drag){const c=screen.getCursorScreenPoint(),b=drag.bounds;pet.setBounds(bounds(b.width,b.height,b.x+c.x-drag.cursor.x,b.y+c.y-drag.cursor.y));}else if(phase==='end'&&drag){drag=null;const b=pet.getBounds(),a=screen.getDisplayMatching(b).workArea;let x=b.x,y=b.y;if(Math.abs(x-a.x)<32)x=a.x;if(Math.abs(x+b.width-a.x-a.width)<32)x=a.x+a.width-b.width;if(Math.abs(y+b.height-a.y-a.height)<32)y=a.y+a.height-b.height;pet.setPosition(x,y);model.transaction(()=>{model.data.position={x,y};model.data.prefs.dock=false;});emit();}});
 pet.loadFile(file).then(()=>{resize(false);pet.setIgnoreMouseEvents(model.data.prefs.clickThrough,{forward:true});dock();if(model.data.prefs.enabled&&!hiddenTest)pet.showInactive();}).catch(e=>setFeedback({status:'error',answer:RWLang.pick('桌宠界面加载失败：',"Could not load companion: ")+e.message}));
 if(!hiddenTest){hotkey=globalShortcut.register('CommandOrControl+Shift+Space',()=>{show(true);pet.webContents.send('pet:focus');});globalShortcut.register('CommandOrControl+Shift+Alt+P',()=>{if(pet.isVisible())configure({enabled:false});else show(false);});}
 main.on('move',dock);main.on('resize',dock);main.on('show',dock);
 const timer=setInterval(()=>{try{if(savedAt&&Date.now()-savedAt>6000){savedAt=0;feedback={...feedback,status:'idle'};}if(notice?.key&&!reminders.list().some(e=>e.key===notice.key&&!e.read&&Date.parse(e.at)<=Date.now()))notice=noticeQueue.shift()||null;for(const e of model.tick())notify(e);emit();}catch(e){setFeedback({status:'error',answer:RWLang.pick('桌宠状态保存失败：',"Could not save companion state: ")+e.message});}},1000);
 return {snapshot,configure,show,setFeedback,notify,flushed,allowImportant:()=>!model.data.prefs.dnd||model.data.prefs.importantReminders,dispose(){clearInterval(timer);for(const wait of pending.values()){clearTimeout(wait.timer);wait.reject(Error(RWLang.pick('软件正在退出',"Quitting")));}pending.clear();if(!hiddenTest){globalShortcut.unregister('CommandOrControl+Shift+Space');globalShortcut.unregister('CommandOrControl+Shift+Alt+P');}if(pet&&!pet.isDestroyed())pet.destroy();},window:pet};
}
module.exports={createPet};
