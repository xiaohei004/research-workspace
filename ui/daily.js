
'use strict';
window.Daily=(()=>{
 let anchor,selected,sticky=true,tab='files',openIds=new Set(),lastProject,drag=null,notesSeq=0;
 const entries=()=>state.schedule??=[],memos=()=>state.calendarNotes??={},on=d=>entries().filter(e=>e.day===d);
 const active=p=>!p.archived&&p.phase!=='已完成',available=()=>state.projects.filter(active).filter(p=>p.tasks.some(active));
 const project=id=>state.projects.find(p=>p.id===id),task=e=>project(e.pid)?.tasks.find(t=>t.id===e.tid);
 const btn=(label,a,id='',cls='',extra='')=>button(label,a,`data-id="${esc(id)}" ${extra}`,cls);
 const go=(p,t,label,cls='')=>button(label,t?'enter-task':'overview-go',`data-pid="${esc(p.id)}" data-tid="${esc(t?.id)}"`,cls);
 const date=d=>new Date(d+'T12:00:00'),short=d=>d.slice(5).replace('-','/'),week=d=>date(d).toLocaleDateString(RWLang.locale,{weekday:'short'});
 const relative=d=>[RWLang.pick('昨天',"Yesterday"),RWLang.pick('今天',"Today"),RWLang.pick('明天',"Tomorrow"),RWLang.pick('后天',"In two days")][[-1,0,1,2].findIndex(i=>add(day(),i)===d)]||week(d);
 function enter(pid,tid){if(lastProject!==pid||state.ui.page!=='workspace'||!tid||tid==='overview')sticky=true;lastProject=pid;openIds.add(pid)}
 function nav(){
   const list=$('#project-switcher'),scroll=list.scrollTop;
   if(!lastProject&&!openIds.size)for(const id of state.ui.openBranches||[])openIds.add(id);
   if(!lastProject&&state.ui.page==='workspace'){lastProject=pNow()?.id;openIds.add(lastProject)}
   list.innerHTML=sortProjects(state.projects.filter(p=>!p.archived||p===pNow()&&state.ui.page==='workspace')).map(p=>{
     const here=state.ui.page==='workspace'&&p===pNow(),opened=openIds.has(p.id);
     return `<div class="branch">${btn((opened?'▾ ':'▸ ')+esc(p.name),'branch',p.id,here?'here':'',`aria-expanded="${opened}" title="${esc(p.name)}"`)}${opened?`<div class="children">${go(p,null,RWLang.pick('项目概览',"Overview"),here&&state.ui.view==='overview'?'active':'')}${p.tasks.filter(active).map(t=>go(p,t,esc(t.name),here&&state.ui.view==='task'&&t===tNow()?'active':'')).join('')}</div>`:''}</div>`;
   }).join('')+button(RWLang.pick('＋ 新建项目',"+ New project"),'drawer-new');
   list.scrollTop=scroll;
 }
 function showSticky(){sticky=true;const el=$('#sticky');if(el)el.open=true}
 function stickyHTML(p){return `<div class="project-tools">${state.ui.view==='overview'?'':button(RWLang.pick('项目概览',"Overview"),'overview')+button(RWLang.pick('＋ 新建任务',"+ New task"),'task-new')}${button(RWLang.pick('项目目录',"Project menu"),'project-index')}</div><details id="sticky" ${sticky?'open':''}><summary>${RWLang.pick("项目便签","Project sticky note")}</summary><textarea rows="2" data-bind="project.sticky" placeholder="${RWLang.pick("临时提醒，同一项目内共享…","A quick reminder shared across this project…")}" aria-label="${RWLang.pick("项目便签","Project sticky note")}">${esc(p.sticky)}</textarea></details>`}
 function tabs(){return `<div class="rail-tabs">${btn(RWLang.pick('工作目录',"Files"),'rail','files')}${btn(RWLang.pick('工作笔记',"Notes"),'rail','notes')}</div><section id="project-notes"></section>`}
 async function refreshNotes(){
   const el=$('#project-notes'),p=pNow();if(!el||!p)return;
   const seq=++notesSeq;
   $('.files').hidden=tab!=='files';el.hidden=tab!=='notes';
   document.querySelectorAll('.rail-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.id===tab));
   if(el.hidden)return;
   const scroll=el.scrollTop;
   el.innerHTML=`<div class="heading">${button(RWLang.pick('＋ 新建笔记',"+ New note"),'formal-new','','primary')}${button(RWLang.pick('刷新',"Refresh"),'refresh-notes')}</div><small>${RWLang.pick("正式笔记","Markdown notes")} · ${RWLang.pick("双击用默认编辑器打开","Double-click to open in the default editor")}</small><div id="md-list">${RWLang.pick("正在读取…","Loading…")}</div><h3>${RWLang.pick("内部项目笔记","Internal project notes")}</h3>${p.notes.map(n=>btn(esc(n.title),'note',n.id,'note-tile')).join('')}${button(RWLang.pick('＋ 内部笔记',"+ Internal note"),'note-new')}<details><summary>${RWLang.pick("任务补充笔记","Task notes")}</summary>${p.tasks.filter(t=>t.notes).map(t=>btn(esc(t.name),'legacy',t.id,'note-tile')).join('')||empty(RWLang.pick('暂无补充笔记',"No task notes"))}</details>`;
   try{
    const files=await api.list(p.id,p.links[0].id,RWLang.notes(p));if(seq!==notesSeq||!el.isConnected)return;
    $('#md-list').innerHTML=files.filter(f=>!f.directory&&/\.md$/i.test(f.name)).map(f=>btn(esc(f.name),'md',f.relative,'note-tile',RWLang.pick('title="双击或按回车打开"',"title=\"Double-click or press Enter to open\""))).join('')||empty(RWLang.pick('还没有 Markdown 笔记',"No Markdown Notes"));el.scrollTop=scroll;
   }catch(e){if(seq===notesSeq&&el.isConnected)$('#md-list').textContent=e.message}
 }
 function events(d){
   const result=[];
   for(const p of state.projects.filter(p=>!p.archived))for(const t of [null,...p.tasks.filter(t=>!t.archived)]){
     const item=t||p;for(const [key,label] of [['due',RWLang.pick('截止',"Due")],['review',RWLang.pick('复查',"Review")]])if(item[key]===d)result.push({key,label,text:item.name,html:go(p,t,label+' · '+esc(item.name),'marker '+key)});
   }
   for(const q of state.quick.filter(q=>!q.archived)){
     const when=q.startAt&&new Date(q.startAt),timed=when&&day(when)===d;
     if(!timed&&q.due!==d)continue;
     const label=timed?when.toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false}):RWLang.pick('截止',"Due"),key=timed?'timed':'due';
     result.push({key,label,text:q.text,html:btn(label+' · '+esc(q.text),'quick-edit',q.id,'marker '+key)});
   }
   return result;
 }
 function row(e){
   const p=project(e.pid),t=task(e),title=esc(e.name||t?.name||RWLang.pick('原任务不可用',"Task unavailable"));
   return `<article class="agenda-item ${e.done?'finished':''}" draggable="true" data-entry="${esc(e.id)}"><input type="checkbox" data-finish="${esc(e.id)}" aria-label="${RWLang.pick("完成本次日程","Complete this entry")}" ${e.done?'checked':''}><div>${t?go(p,t,title):title}<small>${esc(p?.name)}${t&&t.name!==e.name&&e.name?' / '+esc(t.name):''} · ${e.minutes} ${RWLang.pick("分钟","min")}</small></div>${btn(RWLang.pick('编辑',"Edit"),'edit-entry',e.id,'small')}</article>`;
 }
 function today(){const d=day();return `<section class="today-box"><div class="heading"><h2>${RWLang.pick("今日日程","Today")}</h2><div class="toolbar">${btn(RWLang.pick('＋ 添加日程',"+ Schedule task"),'add-entry',d)}${button(RWLang.pick('＋ 新建项目',"+ New project"),'project-new','','primary')}</div></div>${on(d).map(row).join('')||RWLang.pick('<small>今天暂无项目日程，可添加子任务或询问 AI 助手。</small>',"<small>No tasks scheduled. Add one or ask the AI assistant.</small>")}<div class="today-flags">${events(d).map(x=>x.html).join('')}${memos()[d]?btn(RWLang.pick('备注 · ',"Note · ")+esc(memos()[d]),'date-go',d,'memo'):''}</div></section>`}
 function head(title,kind){return `<div class="heading date-head"><h2>${title}</h2><div class="toolbar">${btn('‹','shift-date','-1','',RWLang.pick('aria-label="向前"',"aria-label=\"Previous\""))}${btn(RWLang.pick('今天',"Today"),'shift-date','0')}${btn('›','shift-date','1','',RWLang.pick('aria-label="向后"',"aria-label=\"Next\""))}</div></div>`}
 function schedule(){
   anchor??=add(day(),-1);
   return head(anchor+' — '+add(anchor,3))+`<div class="agenda">${[0,1,2,3].map(i=>{
     const d=add(anchor,i),list=on(d),batches=[...new Set(list.map(e=>e.batch).filter(Boolean))];
     return `<section class="lane ${d===day()?'now':''}" data-day="${d}"><div class="heading"><h3>${relative(d)}</h3>${btn(short(d),'date-go',d)}</div><small>${week(d)} · ${RWLang.pick("待办","Remaining")} ${list.reduce((s,e)=>s+(e.done?0:e.minutes),0)} ${RWLang.pick("分钟","min")}</small>${btn(RWLang.pick('＋ 添加日程',"+ Schedule task"),'add-entry',d,'add-entry')}${list.map(row).join('')}${batches.map(id=>btn(RWLang.pick('撤销本批自动排程',"Undo auto-schedule"),'undo-plan',id,'small')).join('')}${events(d).map(x=>x.html).join('')}${memos()[d]?btn(RWLang.pick('备注 · ',"Note · ")+esc(memos()[d]),'date-go',d,'marker memo'):''}</section>`;
   }).join('')}</div>`;
 }
 function calendar(){
   selected??=day();const first=selected.slice(0,7)+'-01',start=add(first,-((date(first).getDay()+6)%7)),n=add(start,35).slice(0,7)===first.slice(0,7)?42:35;
   return head(selected.slice(0,7))+`<div class="month-layout"><div class="month-grid">${Array.from({length:7},(_,i)=>`<small>${week(add(start,i))}</small>`).join('')}${Array.from({length:n},(_,i)=>{
    const d=add(start,i),marks=events(d),labels=[['due',RWLang.pick('截止',"Due")],['review',RWLang.pick('复查',"Review")],['timed',RWLang.pick('定时',"Timed")],['plan',RWLang.pick('日程',"Schedule")],['memo',RWLang.pick('备注',"Note")]];
    return btn(`<b>${date(d).getDate()}${d===day()?RWLang.pick(' 今'," Today"):''}</b><div class="cal-tags">${labels.map(([k,l])=>{const count=k==='plan'?on(d).length:k==='memo'?Number(!!memos()[d]):marks.filter(x=>x.key===k).length;return count?`<span class="${k}">${l}${k==='memo'?'':' '+count}</span>`:''}).join('')}</div>`,'date-go',d,'cell '+(selected===d?'active ':'')+(d.slice(0,7)!==first.slice(0,7)?'outside':''),`aria-label="${d}" aria-pressed="${selected===d}"`);
   }).join('')}</div><section class="day-panel"><h3>${selected}　${week(selected)}</h3>${events(selected).map(x=>x.html).join('')}${on(selected).map(row).join('')}${btn(RWLang.pick('＋ 添加日程',"+ Schedule task"),'add-entry',selected)}<label class="field">${RWLang.pick("当天备注","Day notes")}<textarea id="calendar-memo" rows="8" placeholder="${RWLang.pick("记录当天安排、想法或注意事项…","Plans, ideas or reminders for this date…")}">${esc(memos()[selected])}</textarea></label><small>${RWLang.pick("自动保存","Autosaved")}</small></section></div>`;
 }
 const opts=(items,id)=>items.map(x=>`<option value="${esc(x.id)}" ${x.id===id?'selected':''}>${esc(x.name)}</option>`).join('');
 function edit(d,e=null,t=null){
   const ps=available(),p=project(e?.pid)||(t?pNow():ps[0]);
   if(!p){toast(RWLang.pick('请先在项目概览中新建一个进行中的任务',"Create an active task in the project overview first."));return}
   if(!ps.includes(p))ps.push(p);
   modal(e?RWLang.pick('编辑日程',"Edit entry"):RWLang.pick('添加日程',"Schedule task"),`<label class="field">${RWLang.pick("项目","Project")}<select id="plan-project" name="pid">${opts(ps,p.id)}</select></label><label class="field">${RWLang.pick("已有子任务","Existing task")}<select id="plan-task" name="tid" required>${opts(p.tasks.filter(x=>active(x)||x.id===e?.tid||x===t),e?.tid||t?.id)}</select></label>`+mInput(RWLang.pick('日程名称（留空沿用子任务名）',"Entry title (blank uses task name)"),'name',e?.name||'')+mInput(RWLang.pick('日期',"Date"),'day',d,'date',true)+`<label class="field">${RWLang.pick("预计分钟","Estimated minutes")}<input name="minutes" type="number" min="1" max="1440" required value="${e?.minutes||45}"></label>`+(e?RWLang.pick('<label class="check"><input name="remove" type="checkbox">移除此条日程，保留原任务</label>',"<label class=\"check\"><input name=\"remove\" type=\"checkbox\">Remove this entry and keep the task</label>"):''),f=>{
    const item=e||{id:uid(),done:false};
    if(f.has('remove'))state.schedule=entries().filter(x=>x!==e);
    else{
      const next={pid:f.get('pid'),tid:f.get('tid'),day:f.get('day'),name:f.get('name').trim(),minutes:Number(f.get('minutes'))};
      if(!task(next))throw Error(RWLang.pick('请选择已有子任务',"Select an existing task."));
      Object.assign(item,next);if(!e)entries().push(item);else delete item.batch;
      selected=item.day;if(!anchor||selected<anchor||selected>add(anchor,3))anchor=add(selected,-1);
    }
    changed();render();
   });
 }
 const handles=a=>'branch overview-go project-index rail refresh-notes legacy md plan-task add-entry edit-entry date-go shift-date undo-plan'.split(' ').includes(a);
 async function act(a,b){
   const {id,pid}=b.dataset;
   switch(a){
    case 'branch':if(openIds.has(id))openIds.delete(id);else{openIds.add(id);if(pNow()?.id===id)showSticky()}state.ui.openBranches=[...openIds];changed();nav();return;
    case 'overview-go':openProject(pid,'overview');return;
    case 'project-index':modal(RWLang.pick('项目目录',"Project menu"),'<div class="index-links">'+sidebarHTML()+'</div>',()=>{},RWLang.pick('关闭',"Close"));return;
    case 'rail':tab=id;if(tab==='files')showSticky();refreshNotes();return;
    case 'refresh-notes':refreshNotes();return;
    case 'legacy':openProject(pNow().id,id);$('.legacy-note').open=true;$('.legacy-note').scrollIntoView({block:'nearest'});return;
    case 'md':return;
    case 'plan-task':edit(day(),null,tNow());return;
    case 'add-entry':edit(id);return;
    case 'edit-entry':{const e=entries().find(x=>x.id===id);if(e)edit(e.day,e);return}
    case 'date-go':selected=id;navigate('calendar');return;
    case 'shift-date':if(state.ui.page==='schedule')anchor=+id?add(anchor,4*Number(id)):add(day(),-1);else selected=+id?add(selected.slice(0,7)+'-01',+id>0?32:-1).slice(0,7)+'-01':day();render();return;
    case 'undo-plan':{if(!id)return;const n=entries().length;state.schedule=entries().filter(e=>e.batch!==id||e.done);changed();render();toast(RWLang.pick('撤回 ',"Removed ")+(n-entries().length)+RWLang.pick(' 条未改动日程'," unchanged entries"));b.disabled=true;return}
   }
 }
 document.addEventListener('toggle',e=>{if(e.target.id==='sticky'&&e.target.isConnected)sticky=e.target.open},true);
 document.addEventListener('click',e=>{
   const b=e.target.closest('[data-action]');if(!b)return;
   if(b.closest('#modal-body .index-links')&&$('#modal-title').textContent===RWLang.pick('项目目录',"Project menu"))$('#dialog').close();
   if(b.dataset.action==='md'&&e.detail!==1)openFile({linkId:pNow().links[0].id,relative:b.dataset.id,name:b.textContent}).catch(err=>toast(err.message));
 },true);
 document.addEventListener('input',e=>{if(e.target.id==='calendar-memo'){memos()[selected]=e.target.value;changed();const cell=$('.cell.active .cal-tags');cell.querySelector('.memo')?.remove();if(e.target.value)cell.insertAdjacentHTML('beforeend',RWLang.pick('<span class="memo">备注</span>',"<span class=\"memo\">Note</span>"))}});
 document.addEventListener('change',e=>{
   const el=e.target;
   if(el.id==='plan-project')$('#plan-task').innerHTML=opts(project(el.value).tasks.filter(active));
   if(el.dataset.finish){const item=entries().find(x=>x.id===el.dataset.finish);item.done=el.checked;delete item.batch;changed();render()}
 });
 document.addEventListener('dragstart',e=>{const el=e.target.closest('[data-entry]');if(el){drag=el.dataset.entry;e.dataTransfer.setData('text/plain',el.innerText)}});
 document.addEventListener('dragover',e=>{if(drag&&e.target.closest('.lane'))e.preventDefault()});
 document.addEventListener('drop',e=>{const lane=e.target.closest('.lane');if(!drag||!lane)return;e.preventDefault();const item=entries().find(x=>x.id===drag);item.day=lane.dataset.day;delete item.batch;drag=null;changed();render()});
 document.addEventListener('dragend',()=>drag=null);
 window.addEventListener('focus',()=>{if(tab==='notes'&&$('#project-notes'))refreshNotes()});
 function captureScroll(){
   const positions=[];
   for(const el of document.querySelectorAll('.lane,.day-panel,.month-layout,.agenda,.month-grid')){
     positions.push([el.classList[0],el.dataset.day,el.scrollTop]);
   }
   return positions;
 }
 function restoreScroll(positions){
   for(const [cls,d,y] of positions){
     const el=$(d?'.lane[data-day="'+d+'"]':'.'+cls);if(el)el.scrollTop=y;
   }
 }
 return {captureScroll,restoreScroll,nav,enter,showSticky,sticky:stickyHTML,tabs,refreshNotes,today,schedule,calendar,handles,act,midnight(){anchor=selected=undefined},entries,on,task,events,memos};
})();
