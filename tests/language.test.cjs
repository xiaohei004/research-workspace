'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const lang = require('../ui/i18n.js');
const model = require('../ui/model.js');
const {Store} = require('../core.cjs');
const {AIService} = require('../ai.cjs');

function library(t, language) {
  const previous = lang.language;
  lang.set(language);
  fs.mkdirSync(path.resolve(__dirname, "../artifacts"), {recursive:true});
  const dir = fs.mkdtempSync(path.resolve(__dirname, '../artifacts/lang-'));
  t.after(() => {
    lang.set(previous);
    fs.rmSync(dir, {recursive:true, force:true});
  });
  return new Store(dir);
}

test('fresh, legacy and explicitly configured libraries choose the expected language', t => {
  assert.equal(lang.startup(null,false),'en');
  assert.equal(lang.startup({},true),'zh');
  assert.equal(lang.startup({language:'invalid'},true),'zh');
  assert.equal(lang.startup({language:'en'},true),'en');
  assert.equal(library(t,'en').snapshot().prefs.language,'en');
});

test('language changes affect labels and leave stored stage codes intact', t => {
  library(t,'en');
  const task = model.task('项目概览');
  assert.equal(task.phase,'进行中');
  assert.equal(lang.phase(task.phase),'In progress');
  assert.equal(model.priorities.P0.name,'Critical');
  assert.equal(model.alerts({due:'2026-12-01'},'2026-12-02').length,1);
  lang.set('zh');
  assert.equal(lang.phase(task.phase),'进行中');
  assert.equal(model.priorities.P0.name,'最高');
  assert.equal(task.name,'项目概览');
});

test('mixed libraries retain note paths, mirror languages and exact user text across restart', t => {
  const db = library(t,'zh');
  const old = db.createProject('项目概览');
  db.createNote(old,'第一份');
  const legacy = db.snapshot();
  delete legacy.projects[0].folderLanguage;
  delete legacy.prefs.language;
  fs.writeFileSync(db.file,JSON.stringify(legacy));
  const upgraded = new Store(db.dir);
  lang.set('en');
  const next = upgraded.createProject('Example');
  upgraded.createNote(old,'Second');
  upgraded.createNote(next,'实验');
  const s = upgraded.snapshot();
  s.prefs.language='zh';
  for(const p of s.projects) {
    p.sticky='项目概览 / Keep exactly';
    p.tasks.push(model.task('Test'));
    p.folderLanguage='zh';
  }
  lang.set('zh');
  assert.deepEqual(upgraded.save(s).warnings,[]);
  const restored=new Store(db.dir);
  assert.equal(restored.snapshot().prefs.language,'zh');
  for(const [id,notes,mirror] of [[old,['正式笔记/第一份.md','正式笔记/Second.md'],'系统文件/任务'],[next,['Notes/实验.md'],'System/Tasks']]) {
    const p=restored.project(id);
    const file=rel=>restored.resolve(id,p.links[0].id,rel);
    assert.equal(p.sticky,'项目概览 / Keep exactly');
    for(const name of notes)assert.ok(fs.existsSync(file(name)));
    const text=fs.readFileSync(file(mirror+'/'+p.tasks[0].id+'.md'),'utf8');
    assert.match(text,id===old?/进展记录/:/Progress log/);
  }
});

test('English chat requests English output and preserves the stored task phase in a preview',async t=>{
  const db=library(t,'en');
  const pid=db.createProject('Sample');
  const s=db.snapshot();
  const task=model.task('Example');
  s.projects[0].tasks.push(task);
  db.save(s);
  const ai=new AIService(db,{public:()=>({model:'mock',defaultMinutes:30})});
  ai.setScope({projectId:pid,readAll:true,allowQuick:false});
  let system;
  ai.request=async messages=>{
    system=messages[0].content;
    return JSON.stringify({answer:'Ready for review.',questions:[],operations:[]});
  };
  await ai.chat('What changed?');
  assert.match(system,/respond in English/);
  const diff=ai.describe({type:'update_task',taskId:task.id,changes:{phase:'等待中'}},s.projects[0],{...s.projects[0],tasks:[{...task,phase:'等待中'}]});
  assert.equal(diff[0].after,'Waiting');
  assert.equal(db.project(pid).tasks[0].phase,'进行中');
});
