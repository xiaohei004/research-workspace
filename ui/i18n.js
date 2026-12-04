'use strict';
// Only localize interface strings. Project data and file paths are never translated.
(function(global){
 const browser=typeof document!=='undefined';
 let lang=browser&&global.rwLanguage==='en'?'en':'zh';
 const pick=(zh,en)=>lang==='en'?en:zh;
 const labels={
  "打开或收起项目列表": "Toggle navigation",
  "☰ 导航": "☰ Menu",
  "主导航": "Main navigation",
  "工作台": "Dashboard",
  "日程": "Schedule",
  "日历": "Calendar",
  "任务总览": "All tasks",
  "周 / 月回顾": "Reviews",
  "切换 Tokyo Night / Day / Aurora": "Switch theme",
  "设置": "Settings",
  "AI 助手": "AI assistant",
  "项目切换": "Projects",
  "项目": "Projects",
  "收起项目栏": "Collapse sidebar",
  "正在打开本地工作空间…": "Opening local workspace…",
  "本地工作空间": "Local workspace",
  "收起 AI 助手": "Collapse AI assistant",
  "关闭": "Close",
  "取消": "Cancel",
  "保存": "Save",
  "Orbit · 项目秘书": "Orbit · Project assistant",
  "项目秘书": "Project assistant",
  "收起对话": "Collapse chat",
  "今日三件事": "Top three today",
  "继续工作": "Resume work",
  "收工回顾": "Daily wrap-up",
  "提醒": "Alerts",
  "随时叫我。": "Ready when you are.",
  "可修改项目": "Editable project",
  "@ 未选项目 · 项目只读": "@ No project · Projects are read-only",
  "进入选中项目": "Open selected project",
  "打开选中项目所有工作文件夹": "Open all project folders",
  "文件夹": "Folders",
  "当前任务": "Current task",
  "整个项目": "Entire project",
  "允许建议碎片事项和提醒 · 修改需确认": "Allow quick item and reminder proposals · Changes require confirmation",
  "记下进展，或问我现在先做什么…": "Log progress or ask what to do next…",
  "发给 Orbit 的消息": "Message Orbit",
  "Enter 发送 · Shift+Enter 换行": "Enter Send · Shift+Enter new line",
  "发送": "Send",
  "停止": "Stop",
  "专注与桌宠设置": "Focus and companion settings",
  "专注分钟": "Focus minutes",
  "开始专注": "Start focus",
  "暂停": "Pause",
  "继续": "Resume",
  "结束": "Finish",
  "免打扰": "Do Not Disturb",
  "免打扰时保留定时事项提示": "Allow timed alerts in quiet mode",
  "停靠在主软件窗口右下角": "Dock at bottom right",
  "鼠标穿透（快捷键或托盘可恢复）": "Click through (restore via shortcut or tray)",
  "大小 ": "Size ",
  "软件设置 / API": "Settings / API",
  "Orbit，拖动移动，点击打开对话，双击休息": "Orbit, Drag to move, click to chat, double-click for quiet mode",
  "待机": "Idle",
  "文字对话": "Chat",
  "聊聊": "Chat",
  "隐藏桌宠，可从软件或托盘恢复": "Hide companion. Restore from the tray or toolbar."
};
 const api={pick,
   startup(prefs,existing){return ['en','zh'].includes(prefs?.language)?prefs.language:(existing?'zh':'en')},get language(){return lang},get locale(){return pick('zh-CN','en-US')},
   set(value){lang=value==='en'?'en':'zh'},
   phase(value){return lang==='en'?({'进行中':'In progress','等待中':'Waiting','已完成':'Completed'}[value]||value):value},
   notes(p){return p.folderLanguage==='en'?'Notes':'正式笔记'},
   system(p){return p.folderLanguage==='en'?'System':'系统文件'}
 };
 if(!browser){module.exports=api;return}
 global.RWLang=api;
 document.documentElement.lang=api.locale;
 if(lang==='en'){
   // Runs once before dynamic content or any user records are mounted.
   const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
   while(walker.nextNode()){const n=walker.currentNode;if(Object.hasOwn(labels,n.data))n.data=labels[n.data]}
   for(const el of document.querySelectorAll('[aria-label],[placeholder],[title]')){
     for(const key of ['aria-label','placeholder','title']){
       const value=el.getAttribute(key);if(Object.hasOwn(labels,value))el.setAttribute(key,labels[value]);
     }
   }
 }
})(globalThis);
