import type { AcademicData, AcademicWork, Applicant, Checklist, DemoState, ExpertiseTag, JournalRuleSet, TagSelection } from './types';
export const TAGS: ExpertiseTag[] = [
  ...[['DISC_HEALTH','医学与健康科学'],['DISC_CS','计算机科学'],['DISC_LIFE','生命科学'],['DISC_SOC','社会科学'],['DISC_STAT','统计与数学'],['DISC_ENG','工程技术']].map(([id,name])=>({id,name,category:'discipline' as const})),
  ...[['FIELD_PH','公共卫生'],['FIELD_EPI','流行病学'],['FIELD_MH','心理健康'],['FIELD_DH','数字健康'],['FIELD_HDS','健康数据科学'],['FIELD_CLIN','临床医学'],['FIELD_BIOMED','生物医学'],['FIELD_AI','人工智能'],['FIELD_BIOINFO','生物信息学'],['FIELD_MCH','母婴健康']].map(([id,name])=>({id,name,category:'field' as const})),
  ...[['METHOD_COHORT','队列研究'],['METHOD_RCT','随机对照试验'],['METHOD_META','Meta分析'],['METHOD_ML','机器学习'],['METHOD_NLP','自然语言处理'],['METHOD_BIOSTAT','生物统计分析'],['METHOD_QUAL','定性研究'],['METHOD_TOPIC','主题模型']].map(([id,name])=>({id,name,category:'method' as const}))
];
export const tagName=(id:string)=>TAGS.find(t=>t.id===id)?.name||id;
export const time=()=>new Date().toISOString();
export const id=(prefix:string)=>`${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2,7)}`;
export const clone=<T,>(obj:T):T=>JSON.parse(JSON.stringify(obj));
export const emptyChecklist=():Checklist=>Object.fromEntries(['identity','relevance','contribution','independence','risk'].map(k=>[k,{value:'',evidenceIds:[],reason:''}])) as unknown as Checklist;
export const emptyData=():AcademicData=>({name:'',email:'',institution:'',degree:'unknown',title:'',stage:'',orcid:'',paths:[],evidence:[],works:[],reviews:[],tags:[],freeTags:'',declarations:[false,false,false],supplement:''});
const stamp='2026-11-26T02:30:00.000Z';
function template(key:string,name:string,youth=false,cross=false):AcademicData {
 const prefix=`EV-${key}`;
 const titles=['城市社区慢病防控的多中心队列研究','环境暴露与居民健康风险的纵向分析','社区健康干预的长期效果评估','可穿戴设备支持的数字健康干预研究','健康数据平台中的风险预测方法'];
 const works:AcademicWork[]=titles.slice(0,youth?1:cross?4:5).map((title,i)=>({id:`WK-${key}-${i+1}`,title:youth?'基于移动健康应用的青年健康行为研究':title,type:'paper',publication:'published',publicationVerified:true,ownership:'verified',doi:`10.0000/demo.${key.toLowerCase()}.${i+1}`,authors:`${name}，沈明，赵清`,year:2026-i%3,source:'模拟出版元数据 / 公开出版页面',contribution:i===0?'第一作者，负责研究设计、数据分析与论文撰写':'共同作者，负责方法设计与结果解释',tagIds:youth?['FIELD_DH','FIELD_HDS']:i<3?['FIELD_PH','FIELD_EPI']:['FIELD_DH','FIELD_HDS'],noDoiConfirmed:false}));
 if(cross) { works[2].tagIds=['FIELD_DH','FIELD_HDS']; works.push({...clone(works[0]),id:`WK-${key}-DUP`,title:works[0].title+'（重复导入）'}); works.push({...clone(works[0]),id:`WK-${key}-UNVERIFIED`,doi:'10.0000/demo.unverified',ownership:'pending',title:'待确认作者归属的公共卫生研究'}); works.push({...clone(works[0]),id:`WK-${key}-SUBMITTED`,doi:'10.0000/demo.submitted',publication:'submitted',publicationVerified:false,title:'在投：公共卫生服务可及性研究'}); works.push({...clone(works[0]),id:`WK-${key}-OTHER`,doi:'10.0000/demo.other',tagIds:['FIELD_BIOMED'],title:'蛋白表达的实验方法比较'}); }
 const tagIds=youth?['DISC_HEALTH','FIELD_DH','FIELD_HDS','METHOD_ML']:['DISC_HEALTH','FIELD_PH','FIELD_EPI','FIELD_DH','FIELD_HDS','METHOD_COHORT'];
 const tags:TagSelection[]=tagIds.map(tag=>({id:tag,evidenceIds:tag.startsWith('DISC')?[`${prefix}-ORG`]:[works.find(w=>w.tagIds.includes(tag))?.id||works[0].id],rationale:tag.startsWith('METHOD')?'研究设计与本人贡献说明中包含该方法。':'根据公开成果的标题、关键词及机构研究方向提取。',confirmed:false}));
 return {name,email:`${key.toLowerCase()}@example.edu`,institution:youth?'澄江大学 · 公共卫生学院':'明川大学 · 健康科学学院',degree:youth?'student':'doctor',title:youth?'博士研究生':cross?'副研究员':'教授',stage:youth?'青年研究者':'独立科研人员',orcid:`0000-0000-0000-000${key==='A'?1:key==='B'?2:3}`,paths:['orcid'],evidence:[
 {id:`${prefix}-ORCID`,source:'ORCID 模拟授权',fact:'账户控制与学术档案关联',content:`${name} 已授权关联模拟 ORCID 账户；机构信息由本人填写。`,status:'verified',time:stamp,reason:'仅确认账户控制，不代表全部学术事实已核验。'},
 {id:`${prefix}-ORG`,source:'模拟机构公开主页',fact:'姓名、当前机构与任职记录',content:youth?'ORCID 为原机构“明川大学”；现机构主张为“澄江大学”，时间关系待确认。':`${name}，明川大学健康科学学院，任职记录与邮箱及姓名对应。`,status:youth?'conflict':'verified',time:stamp,reason:youth?'需提供现机构证明及原机构离任时间，排除身份关联疑点。':'机构公开主页与姓名、任职起始日期相互支持。'},
 {id:`${prefix}-DEG`,source:'模拟机构资历记录',fact:'学历与专业资历',content:youth?'博士在读（2024年至今）':'博士，2017 年获学位',status:'verified',time:stamp,reason:'模拟机构页面列明学历及时间，与申请记录一致。'},
 {id:`${prefix}-ID`,source:'模拟身份关联证明',fact:'申请人与学术身份关联',content:`${name} 的机构邮箱、任职记录与学术账户一致。`,status:youth?'pending':'verified',time:stamp,reason:youth?'待补充机构变更证明后复核。':'模拟邮箱控制与机构公开记录相互印证。',private:true}
 ],works,reviews:youth?[]:[{id:`RV-${key}-1`,source:'模拟出版商审稿证明',description:'2024—2026 年完成 4 次公开可核实的同行评议',status:'verified'}],tags,freeTags:'',declarations:[false,false,false],supplement:''};
}
function applicant(key:string,name:string,headline:string,youth=false,cross=false):Applicant {
 const data=template(key,name,youth,cross);
 return {id:key,caseLabel:`案例 ${key}`,initials:name.slice(-2),headline,template:data,draft:emptyData(),qualification:{type:cross?'formal':'none',validity:'active',reason:''},...(cross?{profile:{revision:1,data:{...clone(data),tags:data.tags.map(t=>({...t,confirmed:true})),declarations:[true,true,true]},confirmedAt:stamp,conclusion:'学术身份、实际贡献及独立评议条件充分，授予正式审稿人资格。',gaps:''}}:{}),restricted:false,restrictionReason:'',restrictionHistory:[]};
}
export function initialState():DemoState {
 const a=applicant('A','林知远','成熟学者 · 教授 / 博士');
 const b=applicant('B','陈予安','青年研究者 · 机构信息待核实',true);
 const c=applicant('C','周明澈','跨期刊申请者 · 已获正式资格',false,true);
 const d=applicant('D','许嘉宁','异常案例 · 学历未知 / 非违规拒绝，可补证重申');d.template.degree='unknown';d.template.evidence.find(e=>e.fact.includes('学历'))!.status='pending';d.template.evidence.find(e=>e.fact.includes('学历'))!.reason='学历未知，尚无独立证据支持，不直接判定不符合。';
 const e=applicant('E','沈亦舟','异常案例 · 冒用限制待平台复核');e.restricted=true;e.restrictionReason='已确认身份冒用；需平台复核解除限制。';
 const f=applicant('F','顾清禾','异常案例 · 平台暂停 / 已撤回授权',false,true);f.qualification.validity='paused';f.qualification.reason='新任职信息待复核，资格暂时停止使用。';
 const rulesA:JournalRuleSet={acceptCandidate:false,degree:'equivalent',fields:['FIELD_PH','FIELD_EPI'],minPapers:3,reviewRequired:true,custom:[{id:'CUSTOM-COHORT',name:'队列研究经验',description:'能够评价队列设计、偏倚控制及结果解释。',proof:'提供公开队列研究成果编号及本人研究角色说明。',required:true}]};
 const rulesB:JournalRuleSet={acceptCandidate:true,degree:'any',fields:['FIELD_DH','FIELD_HDS'],minPapers:1,reviewRequired:false,custom:[]};
 const rejected=[d,e].map((p,i)=>{const data={...clone(p.template),declarations:[true,true,true]};return {id:`APP-HISTORY-${p.id}`,applicantId:p.id,type:'initial' as const,status:'rejected' as const,data,revisions:[{id:`REV-${p.id}-1`,time:stamp,data:clone(data)}],submittedAt:stamp,checklist:emptyChecklist(),reason:i?'充分核查确认身份冒用，已限制重新申请。':'当前提交材料无法充分支持专业基础；可提供相关研究经历的新证据后重新申请。',gaps:'',requestedFields:[],proofRequirement:'',history:[{id:`AUD-${p.id}`,time:stamp,role:'platform' as const,action:'拒绝申请',reason:i?'确认冒用':'专业基础经核查不满足',before:'reviewing',after:'rejected',evidenceIds:[p.template.evidence[1].id]}]};});
 const fs=f.profile!;
 return {schema:1,role:'applicant',applicantId:'A',journalId:'J-A',applicants:[a,b,c,d,e,f],applications:rejected,journals:[{id:'J-A',name:'公共卫生研究',englishName:'PUBLIC HEALTH RESEARCH',code:'PHR',description:'关注人群健康、流行病学与公共卫生实践。',published:[{version:1,effectiveAt:stamp,rules:clone(rulesA)}],draft:clone(rulesA)},{id:'J-B',name:'数字健康前沿',englishName:'FRONTIERS IN DIGITAL HEALTH',code:'FDH',description:'探索数字技术与健康科学的交叉研究。',published:[{version:1,effectiveAt:stamp,rules:clone(rulesB)}],draft:clone(rulesB)}],journalApplications:[{id:'JA-F-WITHDRAWN',applicantId:'F',journalId:'J-B',type:'admission',status:'approved',submittedAt:stamp,ruleVersion:{version:1,effectiveAt:stamp,rules:clone(rulesB)},snapshot:{revision:1,name:fs.data.name,institution:fs.data.institution,degree:fs.data.degree,title:fs.data.title,stage:fs.data.stage,tags:clone(fs.data.tags),evidence:fs.data.evidence.filter(x=>!x.private),works:clone(fs.data.works),reviews:clone(fs.data.reviews),qualificationType:'formal'},revisions:[],materials:{},judgments:{},consent:{active:false,time:stamp,scopes:['学术背景','专业标签','公开成果','核验结论'],allowUpdates:true,revokedAt:stamp},qualification:{type:'formal',validity:'paused'},reason:'准入后已撤回共享授权；历史决定保留。',requestedItems:[],history:[]}],audit:[]};
}
export const evidenceLabel:Record<string,string>={missing:'未提供',declared:'自我声明',pending:'待核验',verified:'已核验',conflict:'存在冲突',failed:'核验失败'};
export const appStatusLabel:Record<string,string>={draft:'草稿',pending:'待审核',reviewing:'审核中',supplement:'待补充',approved:'已通过',rejected:'已拒绝',withdrawn:'已撤回'};
export const appTypeLabel:Record<string,string>={initial:'首次认证',upgrade:'候选升级',reapply:'重新申请',fact:'档案事实补充'};
export const degreeLabel:Record<string,string>={doctor:'博士及以上',master:'硕士',student:'博士在读',equivalent:'同等专业资历',unknown:'未知 / 待核验',na:'不适用'};
