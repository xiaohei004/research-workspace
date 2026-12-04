'use strict';
const RWLang=require('./ui/i18n.js');
// Names only: no file-content API, writes, shell or model-supplied absolute paths.
const fs=require('node:fs'),path=require('node:path');
function manifest(snapshot,ids){const folders=[];let truncated=false;for(const p of snapshot.projects.filter(p=>ids.includes(p.id)))for(const l of p.links.filter(l=>!l.detached)){if(folders.length>=400){truncated=true;continue;}const root=snapshot.roots.find(r=>r.id===l.rootId);folders.push({projectId:p.id,projectName:p.name,linkId:l.id,displayName:l.name,folderName:root?path.basename(path.resolve(root.path,l.relative)):'',role:l===p.links[0]?'main':'related'});}return {folders,truncated};}
async function query(store,request,allowedIds,signal){
 const fail=message=>({error:message});
 if(!request||typeof request!=='object'||Array.isArray(request)||Object.keys(request).some(k=>!['action','projectId','linkId','relative','query','offset'].includes(k)))return fail(RWLang.pick('目录请求格式不正确',"Invalid directory request"));
 const {action,projectId,linkId}=request,relative=request.relative??'',offset=request.offset??0,term=request.query??'';
 if(!['list','search'].includes(action)||!allowedIds.includes(projectId))return fail(RWLang.pick('目录不在本轮可参考项目范围',"This folder is outside the selected projects"));
 if(typeof relative!=='string'||relative.length>2000||typeof term!=='string'||term.length>200||!Number.isInteger(offset)||offset<0||offset>5000)return fail(RWLang.pick('目录参数不正确',"Invalid folder parameters"));
 if(action==='search'&&!term.trim())return fail(RWLang.pick('搜索需要文件名关键词',"Enter a file name to search"));
 let base;try{base=store.resolve(projectId,linkId,relative);if(!(await fs.promises.lstat(base)).isDirectory())return fail(RWLang.pick('该条目不是文件夹',"This item is not a folder"));}catch{return fail(RWLang.pick('目录不可用、已取消关联或路径不在工作文件夹内',"The folder is unavailable, detached or outside the workspace"));}
 const entries=[],queue=[relative],started=Date.now();let visited=0,matched=0,truncated=false;
 const stop=()=>signal?.aborted||visited>=5000||Date.now()-started>4000;
 while(queue.length&&!stop()){
  const rel=queue.shift();let dir;
  try{const resolved=store.resolve(projectId,linkId,rel);if((await fs.promises.lstat(resolved)).isSymbolicLink())continue;dir=await fs.promises.opendir(resolved);}catch{truncated=true;continue;}
  try{for await(const entry of dir){if(stop()){truncated=true;break;}visited++;if(entry.isSymbolicLink()||(!entry.isFile()&&!entry.isDirectory()))continue;const child=path.posix.join(rel.replaceAll('\\','/'),entry.name);if(action==='list'||child.toLowerCase().includes(term.toLowerCase())){if(matched++>=offset){if(entries.length>=100){truncated=true;break;}entries.push({name:entry.name,relative:child,directory:entry.isDirectory(),extension:entry.isDirectory()?'':path.extname(entry.name)});}}if(action==='search'&&entry.isDirectory()&&!['.git','node_modules'].includes(entry.name))queue.push(child);}}catch{truncated=true;}
  if(action==='list'||entries.length>=100)break;
 }
 if(signal?.aborted)throw Error(RWLang.pick('目录查询已取消',"Directory query cancelled"));
 if(queue.length||visited>=5000||Date.now()-started>4000)truncated=true;
 return {projectId,linkId,action,relative,query:action==='search'?term:undefined,entries,truncated,nextOffset:truncated&&entries.length===100?offset+entries.length:null,note:truncated?RWLang.pick('仅返回部分名称；可缩小目录/关键词或用 nextOffset 分页，不能据此断言文件不存在。',"Partial results. Narrow the search or use nextOffset. Missing names may appear on another page."):RWLang.pick('仅包含名称和相对路径，不含文件正文。',"Names and relative paths only. File contents excluded.")};
}
module.exports={manifest,query};
