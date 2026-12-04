'use strict';
window.AIPanel=(()=>{
 const panel=document.getElementById('ai-drawer');let drag=null;
 function limits(){
  const right=parseFloat(getComputedStyle(panel).right)||0;
  const rail=projectsOpen?(parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--project-rail-width'))||0):0;
  const remaining=innerWidth-right-rail-650;
  const dock=false; // Keep the work surface the same width when changing pages.
  return {min:320,max:Math.floor(dock?remaining:Math.max(320,innerWidth-right-20)),right,dock};
 }
 const width=(value,{min,max}=limits())=>Math.round(Math.max(min,Math.min(max,value)));
 function paint(value){
  const layout=limits(),actual=width(value,layout);
  panel.style.width=actual+'px';
  document.body.style.setProperty('--ai-dock-space',(actual+layout.right)+'px');
  document.body.classList.toggle('ai-docked',aiOpen&&layout.dock);
  const handle=document.getElementById('ai-resize');
  handle?.setAttribute('aria-valuenow',String(actual));handle?.setAttribute('aria-valuemax',String(layout.max));
  return actual;
 }
 function refresh(){if(!state)return;paint(state.ui.aiPanelExpanded?Math.min(850,limits().max):(Number(state.ui.aiPanelWidth)||420));const button=document.querySelector('[data-ai=expand-panel]');if(button){button.textContent=state.ui.aiPanelExpanded?RWLang.pick('还原',"Restore"):RWLang.pick('展开',"Expand");button.setAttribute('aria-pressed',String(!!state.ui.aiPanelExpanded));}}
 function save(value){state.ui.aiPanelExpanded=false;state.ui.aiPanelWidth=width(value);changed();refresh();}
 panel.insertAdjacentHTML('afterbegin',RWLang.pick('<div id="ai-resize" role="separator" aria-label="调整 AI 面板宽度，左右方向键调整" aria-orientation="vertical" aria-valuemin="320" aria-valuenow="420" tabindex="0"></div>',"<div id=\"ai-resize\" role=\"separator\" aria-label=\"Resize AI panel with the left and right arrow keys\" aria-orientation=\"vertical\" aria-valuemin=\"320\" aria-valuenow=\"420\" tabindex=\"0\"></div>"));
 panel.querySelector('.drawer-heading h2').insertAdjacentHTML('afterend',RWLang.pick('<button type="button" data-ai="expand-panel" aria-pressed="false" title="展开或还原对话面板">展开</button>',"<button type=\"button\" data-ai=\"expand-panel\" aria-pressed=\"false\" title=\"Expand or restore the chat panel\">Expand</button>"));
 const handle=document.getElementById('ai-resize');handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();drag={x:e.clientX,width:panel.getBoundingClientRect().width,id:e.pointerId};handle.setPointerCapture(e.pointerId);panel.classList.add('resizing');});
 handle.addEventListener('pointermove',e=>{if(drag)paint(drag.width+drag.x-e.clientX);});
 const finish=()=>{if(!drag)return;drag=null;panel.classList.remove('resizing');save(panel.getBoundingClientRect().width);};
 handle.addEventListener('pointerup',finish);handle.addEventListener('pointercancel',finish);handle.addEventListener('lostpointercapture',finish);
 handle.addEventListener('keydown',e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();save(e.key==='Home'?320:e.key==='End'?limits().max:panel.getBoundingClientRect().width+(e.key==='ArrowLeft'?40:-40));});
 panel.addEventListener('click',e=>{if(!e.target.closest('[data-ai=expand-panel]'))return;state.ui.aiPanelExpanded=!state.ui.aiPanelExpanded;changed();refresh();});
 addEventListener('resize',refresh);refresh();return {refresh};
})();
