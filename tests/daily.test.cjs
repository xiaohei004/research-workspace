const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {Store,validate}=require('../core.cjs'),{AIService}=require('../ai.cjs'),model=require('../ui/model.js');
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'workspace-daily-'));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 const db=new Store(dir),pid=db.createProject('甲'),other=db.createProject('乙'),s=db.snapshot(),p=s.projects[0],task=model.task('复核');
 task.notes='原文';p.sticky='便签记录';p.tasks.push(task);s.projects[1].sticky='其他项目不可见';s.calendarNotes[model.day()]='日历记录';
 const item={pid,tid:task.id,name:'分次安排',minutes:35};db.save(s);
 const ai=new AIService(db,{public:()=>({defaultMinutes:30})});ai.setScope({projectIds:[pid]});
 return {db,pid,other,item,ai,p,dir};
}
test('legacy records load unchanged and separate schedule instances survive restart',t=>{
 const {db,item,dir}=fixture(t),s=db.snapshot();delete s.schedule;delete s.calendarNotes;validate(s);
 s.schedule=[0,1].map(i=>({...item,id:String(i),day:model.add(model.day(),i),done:!i}));db.save(s);
 const result=new Store(dir).snapshot();assert.equal(result.schedule.length,2);assert.equal(result.projects[0].tasks[0].notes,'原文');assert.equal(result.projects[0].tasks[0].phase,'进行中');
 for(const patch of [{day:'2026-02-30'},{minutes:-1},{tid:'missing'}])assert.throws(()=>validate({...s,schedule:[{...s.schedule[0],...patch}]}));
});
test('day planning scopes records, validates IDs and never writes directly',async t=>{
 const {db,ai,item,other}=fixture(t),before=db.snapshot();
 ai.request=async messages=>{const data=JSON.stringify(messages);assert.match(data,/便签记录/);assert.match(data,/日历记录/);assert.doesNotMatch(data,/其他项目不可见/);return JSON.stringify({items:[item]})};
 assert.deepEqual((await ai.plan(model.day(),'今天做什么')).items,[item]);
 for(const invalid of [[{...item,pid:other}],[item,item],[{...item,minutes:999}]]){ai.request=async()=>JSON.stringify({items:invalid});await assert.rejects(ai.plan(model.day(),'安排'))}
 assert.deepEqual(db.snapshot(),before);
});
test('only opt-in top-level project Markdown enters chat, other documents stay private',async t=>{
 const {db,ai,pid,p}=fixture(t),base=db.rootPath(p,p.links[0].id);
 fs.writeFileSync(path.join(base,'正式笔记','记录.md'),'授权笔记内容');fs.writeFileSync(path.join(base,'其他.md'),'非笔记文件');
 for(const readMarkdown of [false,true]){
  ai.setScope({projectIds:[pid],readMarkdown});ai.request=async messages=>{const content=JSON.stringify(messages);assert.equal(content.includes('授权笔记内容'),readMarkdown);assert.doesNotMatch(content,/非笔记文件|其他项目不可见/);assert.match(content,/日历记录/);return JSON.stringify({answer:'完成',operations:[]})};
  await ai.chat('查询');
 }
});
test('cancelling a plan prevents late results',async t=>{
 const {ai,item}=fixture(t);ai.request=async()=>{ai.cancel();return JSON.stringify({items:[item]})};await assert.rejects(ai.plan(model.day(),'安排'),/取消/);
});
