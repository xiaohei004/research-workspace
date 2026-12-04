'use strict';
// System icons are fetched by the desktop UI; none are sent to the AI service.
(()=>{let scheduled=false,active=0;const queue=[];
 function scan(){scheduled=false;for(const el of document.querySelectorAll('[data-system-icon]:not([data-icon-requested])')){el.dataset.iconRequested='1';queue.push(el);}pump();}
 function pump(){if(!window.desktop?.fileIcon)return;while(active<4&&queue.length){const el=queue.shift();if(!el.isConnected)continue;active++;window.desktop.fileIcon(el.dataset.pid,el.dataset.lid,el.dataset.rel).then(url=>{if(el.isConnected&&typeof url==='string'&&url.startsWith('data:image/png;base64,')){const img=document.createElement('img');img.src=url;img.alt='';img.className='file-icon system-file-icon';el.replaceChildren(img);}}).catch(()=>{}).finally(()=>{active--;pump();});}}
 new MutationObserver(()=>{if(!scheduled){scheduled=true;requestAnimationFrame(scan);}}).observe(document.getElementById('view'),{childList:true,subtree:true});
})();
