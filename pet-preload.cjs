const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('petAPI',{load:()=>ipcRenderer.invoke('pet:load'),action:async(a,d)=>{const r=await ipcRenderer.invoke('pet:action',a,d);if(!r.ok)throw Error(r.error);return r.value;},hit:value=>ipcRenderer.send('pet:hit',!!value),drag:phase=>ipcRenderer.send('pet:drag',phase),onState:fn=>ipcRenderer.on('pet:state',(_e,s)=>fn(s)),onFocus:fn=>ipcRenderer.on('pet:focus',fn)});

require('electron').contextBridge.exposeInMainWorld('rwLanguage',require('electron').ipcRenderer.sendSync('rcc:language'));
