'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const version = require('../package.json').version;
if (process.platform !== 'win32' || process.arch !== 'x64') throw Error('Build on Windows x64. / 请在 Windows x64 上构建');
const dist = process.env.RW_BUILD_ELECTRON_DIST || path.dirname(require('electron'));
const out = path.join(root, 'release', 'ResearchWorkspace-' + version + '-win-x64');
if (fs.existsSync(out)) throw Error('Move the previous build first. / 目标目录已存在，请先将旧产物移至其他位置，以免混入无关文件');
fs.cpSync(dist, out, {recursive:true});
fs.renameSync(path.join(out,'electron.exe'), path.join(out,'Research Workspace.exe'));
const app = path.join(out,'resources','app');
fs.mkdirSync(app,{recursive:true});
const modules = [
  'pet-core','pet-host','pet-preload','main','preload','core','explorer','upgrade',
  'ai','ai-response','secretary-skills','directory-metadata','reminders','notifications'
];
const copy = (file, target, name=file) => {
  fs.mkdirSync(path.dirname(path.join(target,name)),{recursive:true});
  fs.copyFileSync(path.join(root,file),path.join(target,name));
};
for (const name of modules) copy(name+'.cjs',app);
for (const file of ['package.json','LICENSE','THIRD_PARTY_NOTICES.md']) copy(file,app);
copy('native/explorer-tabs.ps1',app);
for (const file of fs.readdirSync(path.join(root,'ui'))) {
  if (/\.(js|css|html)$/.test(file)) copy('ui/'+file,app);
}
for (const target of [app,out]) copy('licenses/TokyoNight-APACHE-2.0.txt',target);
for (const file of ['CONTRIBUTING.md','CONTRIBUTING.zh-CN.md','SECURITY.md','CHANGELOG.md','THIRD_PARTY_NOTICES.md']) copy(file,out);
for (const suffix of ['', '.zh-CN']) {
  for (const page of ['guide','privacy']) copy('docs/'+page+suffix+'.md',out);
  const name='README'+suffix+'.md';
  const readme=fs.readFileSync(path.join(root,name),'utf8');
  fs.writeFileSync(path.join(out,name),readme.replace('[MIT](LICENSE)','[MIT](LICENSE-Research-Workspace.txt)'));
}
for (const name of ['board','task','schedule','calendar']) {
  for(const suffix of ['','-en']) copy('docs/images/'+name+suffix+'.png',out);
}
copy('docs/images/language.png',out);
// Preserve Electron's own LICENSE next to the executable.
copy('LICENSE',out,'LICENSE-Research-Workspace.txt');
console.log(out);
