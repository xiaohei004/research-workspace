'use strict';
const RWLang=require('./ui/i18n.js');
// Native delivery is separate from the durable scheduler; the inbox is authoritative.
function deliver({tray,win,Notification,showWindow},e){const body=(e.late?RWLang.pick('补提醒 · ',"Missed reminder · "):'')+e.text+(e.startAt?RWLang.pick('\n开始：',"\nStart: ")+new Date(e.startAt).toLocaleString('zh-CN'):'')+(e.remark?'\n'+e.remark.slice(0,200):'');if(tray){tray.displayBalloon({title:RWLang.pick('Research Workspace · 事项提醒',"Research Workspace · Reminders"),content:body,iconType:'info',respectQuietTime:false});}else if(Notification.isSupported()){const notification=new Notification({title:RWLang.pick('事项提醒',"Reminders"),body,silent:false});notification.on('click',()=>{showWindow();win.webContents.send('rcc:reminder-open');});notification.show();}if(win&&!win.isDestroyed())win.webContents.send('rcc:reminders');}
module.exports={deliver};
