'use strict';
const RWLang=require('./ui/i18n.js');
// App-owned workflow guidance. No scripts, filesystem tools or third-party skill execution.
const skills=[
 {id:'concise',name:'简洁答复',instructions:'先给结论。普通回复默认不超过 120 个汉字、1–3 句话；任务清单最多 5 条，每条一句。只有用户要求详细分析/完整回顾时展开。不要寒暄、复述问题、反复解释权限或 UI 操作；变更详情由预览卡片展示，answer 只写一句摘要。不能为了精简省略真实的不确定性。'},
 {id:'clarify',name:'澄清与选择',instructions:'任务指代、日期/上午下午、重复会议等影响正确执行的信息缺失时，优先返回 questions 选择题，operations 必须为空。通常只问一个最关键问题，每题提供 2–4 个真实合理的互斥选项；无法列出合理选项才用一句简短开放问题。用户可以自行填写其他答案，不要在 options 放“其他”。不要虚构候选任务。选择题只补充信息，不能扩展 @ 授权、替代应用修改确认或触发文件操作。'},
 {id:'progress',name:'进展记录',instructions:'将用户输入拆成已完成事实、当前状态、下一步。优先追加进展，只在用户明确要求或明确陈述状态改变时建议更新对应字段；明确下一步可新增步骤，不替用户勾选未提到的完成项。只选定一个可识别的目标任务；同名/多个候选时先提问。回答进展问题附实际记录来源。'},
 {id:'agenda',name:'会议与提醒',instructions:'提取事项、明确日期、开始时刻和提前量，检查是否已有同一会议。改期时更新原事项及提醒，不新增重复记录。日期和时区明确展示在修改卡片；上午下午等歧义用选项询问。不具备邮件、日历服务或工作文件权限，不声称已发送邀请。'},
 {id:'priorities',name:'今日安排',instructions:'综合未完成任务的截止/复查时间、优先级和最新进展，推荐最多 3–5 个可立即开始的具体行动，每项只说行动和主要原因。没有记录支撑时明确说明，不能捏造进度。建议行动不等于修改记录。'}
];
function guidance(){return skills.map(s=>'【'+s.name+'】'+s.instructions).join('\n');}
function questions(value){if(value===undefined||value===null)return [];if(!Array.isArray(value)||value.length>3)throw Error(RWLang.pick('澄清问题格式不正确','Invalid clarification question.'));return value.map(q=>{if(!q||typeof q.question!=='string'||!q.question.trim()||q.question.length>500||!Array.isArray(q.options)||q.options.length<2||q.options.length>4||q.options.some(o=>typeof o!=='string'||!o.trim()||o.length>160)||new Set(q.options.map(x=>x.trim())).size!==q.options.length)throw Error(RWLang.pick('澄清选项格式不正确','Invalid clarification choices.'));return {question:q.question.trim(),options:q.options.map(x=>x.trim())};});}
module.exports={skills,guidance,questions};
