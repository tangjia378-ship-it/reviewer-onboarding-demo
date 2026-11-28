import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { clone, emptyChecklist, id, initialState, time } from './data';
import { canApproveJournal, canReapply, canSubmitJournal, hasSupport, platformDecisions, shareProfile, validateApplication, validateRules } from './domain';
import type { AcademicData, Application, ApplicationType, AuditRecord, DemoState, Role } from './types';
export function audit(db:DemoState,action:string,reason:string,before:string,after:string,evidenceIds:string[]=[]):AuditRecord { const event={id:id('AUD'),time:time(),role:db.role,action,reason,before,after,evidenceIds};db.audit.push(event);return event; }
export const findApplicant=(db:DemoState,applicantId=db.applicantId)=>db.applicants.find(a=>a.id===applicantId)!;
export const latestApplication=(db:DemoState,applicantId=db.applicantId)=>db.applications.filter(a=>a.applicantId===applicantId).at(-1);
export function startApplication(db:DemoState,type:ApplicationType='initial'):string {
 const a=findApplicant(db);const last=latestApplication(db);
 if(last&&['draft','pending','reviewing','supplement'].includes(last.status)) return last.id;
 if(type==='reapply'&&a.restricted)throw new Error('重新申请限制尚未解除，请先由平台复核。');
 if(type==='upgrade'&&(a.qualification.type!=='candidate'||a.qualification.validity!=='active'))throw new Error('仅有效候选资格可申请升级。');
 if(type==='fact'&&(!a.profile||a.qualification.validity!=='active'))throw new Error('请先取得有效平台资格。');
 const data=type==='initial'?clone(a.draft):type==='reapply'&&last?clone(last.data):clone(a.profile!.data);
 data.declarations=[false,false,false];data.supplement='';
 if(type==='reapply')data.tags=data.tags.map(t=>({...t,confirmed:false}));
 const app:Application={id:id('APP'),applicantId:a.id,type,status:'draft',data,revisions:[],submittedAt:'',checklist:emptyChecklist(),reason:'',gaps:'',requestedFields:[],proofRequirement:'',history:[]};
 if((type==='upgrade'||type==='fact')&&a.profile){const previous=db.applications.filter(x=>x.applicantId===a.id&&x.status==='approved').at(-1);if(previous)app.checklist=clone(previous.checklist); if(type==='upgrade')app.checklist.independence={value:'',evidenceIds:[],reason:''};}
 db.applications.push(app);return app.id;
}
export function saveApplication(db:DemoState,appId:string,data:AcademicData) {
 const app=db.applications.find(a=>a.id===appId)!;if(!['draft','supplement'].includes(app.status))throw new Error('已提交申请只读。');
 if(app.type==='upgrade'&&['name','email','institution','degree','title','stage','orcid','paths'].some(key=>JSON.stringify(data[key as keyof AcademicData])!==JSON.stringify(app.data[key as keyof AcademicData])))throw new Error('升级只补充能力证据；关键身份变更请使用档案事实补充。');
 if(app.status==='supplement') {
 const allowed=new Set(['supplement','declarations','evidence',...(app.requestedFields.includes('identity')?['name','email','institution','degree','title','stage','orcid','paths']:[]),...(app.requestedFields.includes('capacity')?['works','reviews']:[]),...(app.requestedFields.includes('tags')?['tags','freeTags']:[])]);
 for(const key of Object.keys(data) as (keyof AcademicData)[])if(!allowed.has(key)&&JSON.stringify(data[key])!==JSON.stringify(app.data[key]))throw new Error('仅能编辑审核员指定的补充字段。');
 }
 app.data=clone(data);findApplicant(db,app.applicantId).draft=clone(data);
}
export function submitApplication(db:DemoState,appId:string) {
 const app=db.applications.find(a=>a.id===appId)!;const a=findApplicant(db,app.applicantId);
 if(!['draft','supplement'].includes(app.status))throw new Error('该申请已提交。');
 const errors=validateApplication(app.data);if(errors.length)throw new Error(errors.join('；'));
 if((app.type==='upgrade'||app.type==='fact')&&app.status==='draft'&&a.profile){const previous=a.profile.data;const changed=['evidence','works','reviews'].some(key=>JSON.stringify(app.data[key as keyof AcademicData])!==JSON.stringify(previous[key as keyof AcademicData]));if(!changed||!app.data.supplement.trim())throw new Error('请新增或变更相关学术证据，并填写本次补充说明。');}
 if(app.status==='supplement'&&(!app.data.supplement.trim()||!app.data.evidence.some(e=>e.source==='申请人模拟补充证明'&&!app.revisions.at(-1)?.data.evidence.some(p=>p.id===e.id))))throw new Error('请按证明要求添加新的模拟证明，并填写补充说明。');
 if(app.type==='reapply'){const previous=db.applications.filter(x=>x.applicantId===a.id&&x.status==='rejected').at(-1);if(!canReapply(a,previous,app.data))throw new Error('请提供与原拒绝原因相关的新证据及说明；限制未解除时不能提交。');}
 if(a.restricted)throw new Error('重新申请限制尚未解除。');
 const before=app.status;app.data.name=app.data.name.trim();app.data.email=app.data.email.trim();app.status='pending';app.submittedAt=time();app.revisions.push({id:id('REV'),time:time(),data:clone(app.data)});app.history.push(audit(db,before==='supplement'?'补充后重新提交':'提交认证申请',app.data.supplement||'申请人确认三项规范声明',before,'pending',app.data.evidence.map(e=>e.id)));
}
export function startReview(db:DemoState,appId:string) {const app=db.applications.find(a=>a.id===appId)!;if(app.status!=='pending')throw new Error('仅待审核申请可开始审核');app.status='reviewing';app.history.push(audit(db,'开始平台审核','进入人工核验','pending','reviewing'));}
export function platformDecision(db:DemoState,appId:string,decision:'formal'|'candidate'|'supplement'|'rejected') {
 const app=db.applications.find(a=>a.id===appId)!;const gate=platformDecisions(app,!!findApplicant(db,app.applicantId).reviewRisk);if(!gate[decision])throw new Error('尚未满足该审核决定的条件，请完成检查表、证据与理由。');
 const a=findApplicant(db,app.applicantId);const before=app.status;if((decision==='formal'||decision==='candidate')&&a.reviewRisk)throw new Error('存在期刊提交的重大基础事实疑点，请先由平台完成复核。');
 if(decision==='formal'||decision==='candidate') {
 app.status='approved';if(app.type!=='fact')a.qualification={type:decision,validity:'active',reason:app.reason};
 const previousRevision=a.profile?.revision||0;const data=clone(app.data);data.tags=data.tags.filter(t=>t.confirmed&&hasSupport(data,t.evidenceIds));
 const gaps=app.type==='fact'?(a.profile?.gaps||''):decision==='candidate'?app.gaps:'';
 a.profile={revision:previousRevision+1,data,confirmedAt:time(),conclusion:app.reason,gaps};
 if(app.type==='fact') for(const ja of db.journalApplications.filter(j=>j.applicantId===a.id&&j.consent.active&&j.consent.allowUpdates)) { ja.revisions.push({time:time(),snapshot:clone(ja.snapshot)});ja.snapshot=shareProfile(a);ja.history.push(audit(db,'授权档案修订更新','平台已核验新增事实；保留原规则版本',`档案 r${previousRevision}`,`档案 r${a.profile.revision}`,app.data.evidence.map(e=>e.id))); }
 } else if(decision==='supplement') {app.status='supplement';app.data.declarations=[false,false,false];} else {app.status='rejected';if(app.checklist.risk.value==='violation'){a.restricted=true;a.restrictionReason=app.reason;}}
 app.history.push(audit(db,decision==='formal'?'通过：正式审稿人':decision==='candidate'?'通过：候选审稿人':decision==='supplement'?'退回补充':'拒绝申请',app.reason,before,app.status,Object.values(app.checklist).flatMap(x=>x.evidenceIds)));
}
export function setQualification(db:DemoState,applicantId:string,paused:boolean,reason:string,evidenceIds:string[]=[]) {
 const a=findApplicant(db,applicantId);if(a.qualification.type==='none'||!reason.trim())throw new Error('资格操作须有现有资格并填写理由。');if(!paused&&(!a.profile||!hasSupport(a.profile.data,evidenceIds)))throw new Error('恢复前须关联已核验证据并填写排除疑点的理由。');const before=a.qualification.validity;a.qualification.validity=paused?'paused':'active';a.qualification.reason=reason;a.restrictionHistory.push(audit(db,paused?'暂停平台资格':'恢复平台资格',reason,before,a.qualification.validity,evidenceIds));
}
export function flagPlatformRisk(db:DemoState,jaId:string,reason:string) {const ja=db.journalApplications.find(j=>j.id===jaId)!;if(ja.status!=='pending'||!ja.consent.active||!reason.trim())throw new Error('请先填写基础事实疑点及复核理由。');const a=findApplicant(db,ja.applicantId);a.reviewRisk={reason,journalId:ja.journalId,time:time()};ja.history.push(audit(db,'提交基础事实平台复核',reason,'无复核标记','待平台复核'));}
export function resolvePlatformRisk(db:DemoState,applicantId:string,reason:string,evidenceIds:string[]) {const a=findApplicant(db,applicantId);if(!a.reviewRisk||!a.profile||!reason.trim()||!hasSupport(a.profile.data,evidenceIds))throw new Error('排除疑点须填写平台复核理由并关联已核验证据。');delete a.reviewRisk;a.restrictionHistory.push(audit(db,'平台复核排除疑点',reason,'待平台复核','疑点已排除',evidenceIds));}
export function publishRules(db:DemoState,journalId:string) {const j=db.journals.find(j=>j.id===journalId)!;const errors=validateRules(j.draft);if(errors.length)throw new Error(errors.join('；'));const old=j.published.at(-1)!;j.published.push({version:old.version+1,effectiveAt:time(),rules:clone(j.draft)});audit(db,'发布期刊规则',j.name,`v${old.version}`,`v${old.version+1}`);}
export function submitJournal(db:DemoState,journalId:string,materials:Record<string,string>,consent:boolean,allowUpdates:boolean) {
 const a=findApplicant(db),j=db.journals.find(j=>j.id===journalId)!;const rules=j.published.at(-1)!;
 const previous=db.journalApplications.filter(x=>x.applicantId===a.id&&x.journalId===j.id);
 if(previous.some(x=>['pending','supplement'].includes(x.status)))throw new Error('本刊已有处理中申请，请在原申请补充。');
 const admitted=previous.filter(x=>x.status==='approved'&&x.qualification.validity!=='revoked').at(-1);const promotion=admitted?.qualification.type==='candidate'&&a.qualification.type==='formal';
 if(admitted&&!promotion&&admitted.consent.active)throw new Error('已有本刊同类资格，无需重复申请。');
 const rejected=previous.filter(x=>x.status==='rejected').at(-1);if(rejected&&a.profile&&a.profile.revision<=rejected.snapshot.revision&&rules.version===rejected.ruleVersion.version&&JSON.stringify(materials)===JSON.stringify(rejected.materials))throw new Error('请补充与拒绝原因有关的新证据或等待适用规则变更后重新申请。');
 if(!canSubmitJournal(a,rules.rules,materials,consent))throw new Error('请补齐规则证据及必需人工材料，并确认共享授权。');
 const ja={id:id('JA'),applicantId:a.id,journalId:j.id,type:promotion?'promotion' as const:'admission' as const,status:'pending' as const,submittedAt:time(),ruleVersion:clone(rules),snapshot:shareProfile(a),revisions:[],materials:clone(materials),judgments:{},consent:{active:true,time:time(),scopes:['姓名与学术背景','确认专业标签','相关公开成果','核验结论与资格'],allowUpdates},qualification:{type:'none' as const,validity:'active' as const},reason:'',requestedItems:[],history:[audit(db,promotion?'申请期刊正式准入确认':'提交期刊申请',`同意共享档案 r${a.profile!.revision}，规则 v${rules.version}`,'未申请','pending')]};
 db.journalApplications.push(ja);return ja.id;
}
export function resubmitJournal(db:DemoState,jaId:string,materials:Record<string,string>) {const ja=db.journalApplications.find(x=>x.id===jaId)!;const a=findApplicant(db,ja.applicantId);if(ja.status!=='supplement'||!ja.consent.active)throw new Error('仅有效授权的待补充申请可重提');if(!canSubmitJournal(a,ja.ruleVersion.rules,materials,true,ja.snapshot)||ja.requestedItems.some(k=>!materials[k]?.trim()))throw new Error('请补齐指定材料');ja.materials=clone(materials);ja.status='pending';ja.judgments={};ja.history.push(audit(db,'重提期刊补充材料',ja.reason,'supplement','pending'));}
export function journalDecision(db:DemoState,jaId:string,decision:'approved'|'supplement'|'rejected') {const ja=db.journalApplications.find(x=>x.id===jaId)!;const a=findApplicant(db,ja.applicantId);if(ja.status!=='pending'||!ja.consent.active||!ja.reason.trim())throw new Error('仅可处理已授权待审核申请，且须填写理由。');if(decision==='approved'&&!canApproveJournal(a,ja))throw new Error('平台资格、规则预检或必需人工判断尚未满足。');if(decision==='supplement'&&!ja.requestedItems.length)throw new Error('退回时须指定补充项及证明要求。');ja.status=decision;if(decision==='approved'){ja.qualification={type:a.qualification.type,validity:'active'};if(ja.type==='promotion')for(const old of db.journalApplications.filter(x=>x.id!==ja.id&&x.applicantId===a.id&&x.journalId===ja.journalId&&x.qualification.type==='candidate'))old.qualification.validity='revoked';}ja.history.push(audit(db,decision==='approved'?'期刊准入通过':decision==='supplement'?'期刊退回补充':'期刊拒绝申请',ja.reason,'pending',decision));}
export function withdrawConsent(db:DemoState,jaId:string) {const ja=db.journalApplications.find(x=>x.id===jaId)!;if(!ja.consent.active)throw new Error('授权已经撤回。');ja.consent.active=false;ja.consent.revokedAt=time();const before=ja.status;if(['pending','supplement'].includes(ja.status))ja.status='withdrawn';ja.history.push(audit(db,'撤回共享授权','申请人主动撤回，停止档案访问',before,ja.status));}
export function liftRestriction(db:DemoState,applicantId:string,reason:string,evidenceIds:string[]) {const a=findApplicant(db,applicantId);if(!reason.trim()||!hasSupport(a.template,evidenceIds))throw new Error('解除限制须记录复核理由并关联已核验证据。');a.restricted=false;a.restrictionReason='';a.restrictionHistory.push(audit(db,'解除重新申请限制',reason,'受限','已解除',evidenceIds));}
interface Store { db:DemoState; storageError:string; mutate:(fn:(db:DemoState)=>void)=>string|undefined; switchRole:(role:Role)=>void; reset:()=>void }
export const useDemo=create<Store>()(persist((set,get)=>({db:initialState(),storageError:'',mutate:(fn)=>{try{const db=clone(get().db);fn(db);set({db});return undefined;}catch(e){return (e as Error).message;}},switchRole:(role)=>set({db:{...get().db,role}}),reset:()=>set({db:initialState()})}),{name:'zhixu-reviewer-demo-v1',partialize:s=>({db:s.db}),onRehydrateStorage:()=> (_state,error)=>{if(error)console.error('本地演示数据恢复失败',error);}}));
