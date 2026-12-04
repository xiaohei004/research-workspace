'use strict';
window.PetUI=(()=>{
 if(!api?.petSnapshot)return {settings(){}};
 $('#top').insertAdjacentHTML('beforeend',RWLang.pick('<button type="button" data-pet="show" title="呼出 Orbit 桌面秘书 · Ctrl+Shift+Space">Orbit</button>',"<button type=\"button\" data-pet=\"show\" title=\"Open Orbit desktop assistant · Ctrl+Shift+Space\">Orbit</button>"));
 let generation=0,reviewSaving=false;
 const report=v=>api.petFeedback(v).catch(()=>{});
 function showAI(){aiOpen=true;syncDrawers();$('#ai-input')?.focus();}
 api.onPetCommand(async c=>{
  try{
   if(c.type==='flush'){try{await window.AIUI?.waitWrite();await flush();await api.petFlushed(c.id);}catch(e){await api.petFlushed(c.id,e.message);}return;}
   if(c.type==='chat'){await window.AIUI.fromPet(c);return;}
   if(c.type==='cancel'){await api.aiCancel();return;}
   if(c.type==='review'){showAI();return;}
   if($('#dialog').open)throw Error(RWLang.pick('请先保存或关闭工作台当前的编辑窗口，再从桌宠继续。',"Finish or close the current dialog first."));
   await window.AIUI?.waitWrite();await flush();
   if(c.type==='settings'){navigate('settings');return;}
   if(c.type==='project'){openProject(c.projectId,c.taskId);return;}
   if(c.type==='quick'){const q=state.quick.find(q=>q.id===c.quickId);if(!q)throw Error(RWLang.pick('事项已不存在',"Item no longer exists"));quickModal(q);return;}
   if(c.type==='save-review'){
    if(reviewSaving)throw Error(RWLang.pick('回顾正在保存，请稍候',"Saving review…"));reviewSaving=true;
    try{const date=day(),old=state.diary[date]||'';state.diary[date]=old+'\n\n'+c.text.trim();changed();try{await flush();}catch(e){state.diary[date]=old;changed();throw e;}await report({status:'saved',answer:RWLang.pick('收工回顾已存入 ',"Review saved to ")+date+RWLang.pick(' 的日记。可在工作台底部“日记”查看。'," journal. Open Journal from the dashboard.")});await api.petFlushed(c.id);}finally{reviewSaving=false;}
   }
  }catch(e){if(c.type==='save-review')await api.petFlushed(c.id,e.message);await report({status:'error',answer:e.message});toast(e.message);}
 });
 async function settings(){if(state.ui.page!=='settings')return;const gen=++generation;
  $('.page').insertAdjacentHTML('beforeend',RWLang.pick('<section id="pet-settings" class="surface pet-settings"><h3>Orbit 桌面秘书</h3><p class="small">正在读取设置…</p></section>',"<section id=\"pet-settings\" class=\"surface pet-settings\"><h3>Orbit desktop assistant</h3><p class=\"small\">Loading settings…</p></section>"));
  try{const s=await api.petSnapshot();if(gen!==generation||!$('#pet-settings'))return;if(!s){$('#pet-settings').innerHTML=RWLang.pick('<h3>Orbit 桌面秘书</h3><p>桌宠尚未就绪，请稍后重新进入设置。</p>',"<h3>Orbit desktop assistant</h3><p>Companion unavailable. Reopen Settings to retry.</p>");return;}
   const check=(key,label)=>'<label class="check"><input type="checkbox" data-pet-pref="'+key+'" '+(s.prefs[key]?'checked':'')+'>'+label+'</label>';
   $('#pet-settings').innerHTML=RWLang.pick('<div class="heading"><h3>Orbit 桌面秘书</h3><button type="button" data-pet="show" class="primary">呼出秘书</button></div><div class="two"><div>',"<div class=\"heading\"><h3>Orbit desktop assistant</h3><button type=\"button\" data-pet=\"show\" class=\"primary\">Show assistant</button></div><div class=\"two\"><div>")+check('enabled',RWLang.pick('显示桌宠',"Show companion"))+check('dock',RWLang.pick('停靠在软件窗口右下角',"Dock at the bottom right"))+check('clickThrough',RWLang.pick('鼠标穿透（从顶部按钮或快捷键恢复操作）',"Click through (restore via toolbar or shortcut)"))+'</div><div>'+check('dnd',RWLang.pick('免打扰',"Do Not Disturb"))+check('importantReminders',RWLang.pick('免打扰时仍允许事项闹钟提醒',"Allow scheduled reminders during Do Not Disturb"))+RWLang.pick('<label class="field">角色大小<input type="range" min="120" max="260" step="10" data-pet-pref="size" value="',"<label class=\"field\">Size<input type=\"range\" min=\"120\" max=\"260\" step=\"10\" data-pet-pref=\"size\" value=\"")+s.prefs.size+RWLang.pick('"></label></div></div><p class="small">Ctrl+Shift+Space 呼出文字输入；Ctrl+Shift+Alt+P 显示 / 隐藏。拖动角色可改变位置，靠近屏幕边缘自动吸附。',"\"></label></div></div><p class=\"small\">Ctrl+Shift+Space Open chat. Ctrl+Shift+Alt+P Show / hide. Drag to move and snap to a screen edge.")+(s.hotkey?'':RWLang.pick('当前快捷键未注册，请使用软件按钮或托盘。',"Shortcut unavailable. Use the toolbar or tray."))+RWLang.pick('</p><p class="small">桌宠与 AI 助手共享对话；@ 选定项目后可提出修改，仍需在主窗口预览并确认。今日清单、计时与收工草稿在本机生成。完全退出软件后不会发送提醒，计时到点会在下次启动时补报。</p>',"</p><p class=\"small\">Orbit and the AI assistant share a conversation. @ Review project changes in the main window. Daily suggestions, timers and wrap-up drafts run locally. Alerts stop when you exit. Missed timers resume at launch.</p>");
  }catch(e){if($('#pet-settings'))$('#pet-settings').textContent=RWLang.pick('桌宠设置读取失败：',"Could not load companion settings: ")+e.message;}
 }
 document.addEventListener('click',async e=>{if(e.target.closest('[data-pet=show]'))try{await api.petShow();}catch(err){toast(err.message);}});
 document.addEventListener('change',async e=>{const key=e.target.dataset.petPref;if(!key)return;try{await api.petConfigure({[key]:key==='size'?Number(e.target.value):e.target.checked});}catch(err){toast(err.message);await settings();}});
 return {settings};
})();
