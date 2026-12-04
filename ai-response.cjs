'use strict';
const RWLang=require('./ui/i18n.js');
class ResponseFormatError extends Error{
 constructor(code,message,retryable=true){super(message);this.code=code;this.retryable=retryable;}
}
function parseResponse(response){
 const r=typeof response==='string'?{content:response}:response||{};
 if(r.refusal||r.finishReason==='content_filter')throw new ResponseFormatError('blocked',RWLang.pick('服务未提供可执行的回复（拒绝或内容过滤）',"No actionable reply (refused or filtered)"),false);
 if(r.finishReason==='length')throw new ResponseFormatError('truncated',RWLang.pick('模型输出达到长度限制，JSON 未完整返回',"Model output limit reached, JSON incomplete"));
 if(r.finishReason&&r.finishReason!=='stop')throw new ResponseFormatError('incomplete',RWLang.pick('接口未正常结束回复（',"Unexpected completion status (")+(['tool_calls','function_call','insufficient_system_resource'].includes(r.finishReason)?r.finishReason:RWLang.pick('未知结束状态',"Unknown status"))+'）',false);
 if(r.content===null||typeof r.content==='string'&&!r.content.trim())throw new ResponseFormatError('empty',r.reasoningChars?RWLang.pick('模型只返回了思考过程，没有最终 JSON 答案',"Only reasoning returned, no final JSON answer"):RWLang.pick('模型返回空内容或只有空格（JSON 模式也可能出现）',"Empty response (JSON mode can also return this)"));
 if(typeof r.content!=='string')throw new ResponseFormatError('protocol',RWLang.pick('接口未返回 Chat Completions 文本，请核对接口类型',"No Chat Completions text. Check the endpoint type."),false);
 const text=r.content.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');let result;
 try{result=JSON.parse(text);}catch{throw new ResponseFormatError('syntax',RWLang.pick('模型回复不是完整、合法的 JSON 对象',"Invalid or incomplete JSON object"));}
 if(!result||typeof result!=='object'||Array.isArray(result))throw new ResponseFormatError('shape',RWLang.pick('模型回复的顶层必须是 JSON 对象',"Expected a top-level JSON object"));
 return result;
}
function validateEnvelope(result){
 if(result.directoryQueries!==undefined&&(!Array.isArray(result.directoryQueries)||result.directoryQueries.length>4))throw new ResponseFormatError('shape',RWLang.pick('目录查询格式不正确',"Invalid directory query"));
 if(!result.directoryQueries?.length&&(typeof result.answer!=='string'||result.answer.length>60000||!Array.isArray(result.operations)||result.operations.length>12))throw new ResponseFormatError('shape',RWLang.pick('模型未返回有效的 answer 文本和 operations 操作数组',"Invalid model response answer text and operations operations array"));
 return result;
}
const repairMessage='上次响应未通过程序的 JSON 格式检查，未执行任何操作。请根据同一轮用户输入和授权重新生成完整 JSON 对象；不要解释格式错误，不要扩展修改范围。所有字段名和字符串必须用双引号，禁止省略值、注释和尾逗号。格式：{"answer":"简短中文回复","sources":[],"operations":[],"directoryQueries":[],"questions":[]}。如用户要求修改且目标和授权明确，operations 填实际所需操作；如不明确，用 questions 提问。只返回这一个 JSON 对象。';
module.exports={parseResponse,validateEnvelope,ResponseFormatError,repairMessage};
