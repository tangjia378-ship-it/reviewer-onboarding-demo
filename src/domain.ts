import { TAGS, clone } from './data';
import type { AcademicData, AcademicWork, Applicant, Application, Checklist, JournalApplication, JournalRuleSet, RuleCheck, SharedProfile } from './types';
export function validateApplication(data:AcademicData,step?:number):string[] {
 const errors:string[]=[];
 if(step===undefined||step===0) { if(!data.name.trim()) errors.push('请填写姓名'); if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) errors.push('请填写有效的联系邮箱'); if(!data.paths.length||!data.evidence.length) errors.push('请至少完成一条学术身份核验路径'); }
 if(step===undefined||step===1) { if(!data.works.length) errors.push('请至少提供一项学术成果或专业经历'); if(data.works.some(w=>!w.title.trim()||!w.source.trim()||!w.contribution.trim())) errors.push('请补全成果标题、来源与本人贡献说明'); }
 if(step===undefined||step===2) { if(!data.tags.some(t=>TAGS.some(v=>v.id===t.id&&v.category!=='method')&&t.evidenceIds.length)) errors.push('请确认至少一个有证据支持的学科或细分领域标签'); }
 if(step===undefined||step===3) { if(data.declarations.length!==3||!data.declarations.every(Boolean)) errors.push('请完整确认三项规范声明'); }
 return errors;
}
export function evidenceOptions(data:AcademicData) { return [...data.evidence.map(e=>({id:e.id,label:`${e.id} · ${e.fact}`,verified:e.status==='verified'})),...data.works.map(w=>({id:w.id,label:`${w.id} · ${w.title}`,verified:w.ownership==='verified'})),...data.reviews.map(r=>({id:r.id,label:`${r.id} · 历史审稿证明`,verified:r.status==='verified'}))]; }
export const hasSupport=(data:AcademicData,ids:string[])=>ids.length>0&&ids.every(id=>evidenceOptions(data).some(x=>x.id===id&&x.verified));
export const approvedTags=(data:AcademicData)=>data.tags.filter(t=>t.confirmed&&hasSupport(data,t.evidenceIds)&&TAGS.some(v=>v.id===t.id));
export function platformDecisions(app:Application,externalRisk=false) {
 const c=app.checklist;
 const complete=(key:keyof Checklist)=>!!c[key].value&&!!c[key].reason.trim()&&hasSupport(app.data,c[key].evidenceIds);
 const noConflict=!app.data.evidence.some(e=>e.status==='conflict');
 const identityEvidence=app.data.evidence.some(e=>e.status==='verified'&&(e.fact.includes('身份关联')||(e.fact.includes('姓名')&&e.fact.includes('机构'))||(e.fact.includes('资历')&&e.fact.includes('归属'))));
 const tags=approvedTags(app.data).some(t=>TAGS.find(v=>v.id===t.id)?.category!=='method');
 const allComplete=(Object.keys(c) as (keyof Checklist)[]).every(complete);
 const base=app.status==='reviewing'&&!externalRisk&&allComplete&&c.identity.value==='pass'&&identityEvidence&&c.relevance.value==='pass'&&c.contribution.value==='sufficient'&&c.risk.value==='clear'&&noConflict&&tags&&app.data.declarations.every(Boolean)&&!!app.reason.trim();
 const formal=base&&(app.type==='fact'||c.independence.value==='sufficient');
 const candidate=base&&['insufficient','unmet'].includes(c.independence.value)&&app.type!=='upgrade'&&!!app.gaps.trim();
 const rejected=app.status==='reviewing'&&!!app.reason.trim()&&((c.risk.value==='violation'&&complete('risk'))||(c.identity.value==='fail'&&complete('identity'))||(c.relevance.value==='unmet'&&complete('relevance'))||(c.contribution.value==='unmet'&&complete('contribution')));
 const needsEvidence=app.data.evidence.some(e=>['pending','missing','declared','conflict','failed'].includes(e.status))||Object.values(c).some(v=>!v.value||['pending','insufficient'].includes(v.value));
 const supplement=app.status==='reviewing'&&needsEvidence&&!!app.reason.trim()&&app.requestedFields.length>0&&!!app.proofRequirement.trim();
 const blockers:string[]=[];
 if(externalRisk)blockers.push('期刊提交的基础事实疑点尚未完成平台复核');
 if(app.status!=='reviewing') blockers.push('请先开始审核'); if(!allComplete) blockers.push('每项检查须填写判断、已核验证据及理由');if(!noConflict) blockers.push('存在未解决的信息冲突');if(!identityEvidence) blockers.push('缺少可信身份关联证据');if(!tags) blockers.push('至少确认一个有证据支持的专业领域');if(!app.reason.trim()) blockers.push('请填写最终审核理由');if(c.risk.value&&c.risk.value!=='clear') blockers.push('风险尚未排除');
 return {formal,candidate,rejected,supplement,blockers};
}
export const normalizeDoi=(doi:string)=>doi.trim().toLowerCase().replace(/^https?:\/\/(dx\.)?doi\.org\//,'').replace(/^doi:\s*/,'');
export function countedPapers(works:AcademicWork[],fields:string[],confirmedIds:string[]):AcademicWork[] {
 const keys=new Set<string>();
 return works.filter(w=>{ if(w.type!=='paper'||w.ownership!=='verified'||w.publication!=='published'||!w.publicationVerified) return false;
 if(fields.length&&!w.tagIds.some(t=>fields.includes(t)&&confirmedIds.includes(t))) return false;
 const doi=normalizeDoi(w.doi); if(!doi&&!w.noDoiConfirmed) return false;
 const key=doi||`${w.title.replace(/\s/g,'').toLowerCase()}|${w.authors.trim().toLowerCase()}|${w.year}`;
 if(keys.has(key))return false;keys.add(key);return true; });
}
export function shareProfile(a:Applicant):SharedProfile {
 if(!a.profile) throw new Error('尚无认证档案'); const data=a.profile.data;
 return clone({revision:a.profile.revision,name:data.name,institution:data.institution,degree:data.degree,title:data.title,stage:data.stage,tags:approvedTags(data),evidence:data.evidence.filter(e=>e.status==='verified'&&!e.private&&!e.fact.includes('邮箱')&&['姓名','机构','学历','专业','账户'].some(t=>e.fact.includes(t))),works:data.works.filter(w=>w.ownership==='verified'),reviews:data.reviews.filter(r=>r.status==='verified'),qualificationType:a.qualification.type});
}
export function journalChecks(a:Applicant,rules:JournalRuleSet,snapshot?:SharedProfile,materials:Record<string,string>={}):RuleCheck[] {
 const p=snapshot||(a.profile?shareProfile(a):undefined);const tags=p?.tags.filter(t=>t.confirmed&&TAGS.some(v=>v.id===t.id&&v.category!=='method')).map(t=>t.id)||[];
 const papers=countedPapers(p?.works||[],rules.fields,tags);
 const result:RuleCheck[]=[{id:'platform',label:'有效的平台基础认证',result:a.qualification.type!=='none'&&a.qualification.validity==='active'&&!a.reviewRisk?'pass':'fail',detail:a.qualification.type==='none'?'请先完成平台认证':a.reviewRisk?'基础事实存在重大疑点，等待平台复核':a.qualification.validity!=='active'?'平台资格已暂停或撤销':'平台资格当前有效',required:true},
 {id:'qualification',label:rules.acceptCandidate?'正式或候选审稿人':'仅接收正式审稿人',result:a.qualification.type==='none'?'fail':a.qualification.type==='candidate'&&!rules.acceptCandidate?'fail':'pass',detail:a.qualification.type==='candidate'?'候选资格只能进入候选资源库':'按当前平台资格类型判断',required:true}];
 const degreeVerified=p?.evidence.some(e=>e.status==='verified'&&e.fact.includes('学历'));
 result.push({id:'degree',label:rules.degree==='any'?'学历 / 资历不限':rules.degree==='doctor'?'博士及以上':'博士或同等专业资历',result:rules.degree==='any'?'na':!degreeVerified||p?.degree==='unknown'?'insufficient':p?.degree==='doctor'?'pass':rules.degree==='equivalent'&&p?.degree==='equivalent'?'manual':'fail',detail:rules.degree==='any'?'本刊未启用学历门槛':!degreeVerified?'需由平台核验学历或资历事实':p?.degree==='equivalent'?'请补充同等资历说明，由本刊人工判断':`已核验学历：${p?.degree==='doctor'?'博士':p?.degree==='student'?'博士在读':p?.degree==='master'?'硕士':p?.degree}`,required:true,...(rules.degree==='equivalent'&&p?.degree==='equivalent'?{proof:'请说明与博士同等的专业资历，并引用已核验证明。'}:{})});
 result.push({id:'fields',label:'专业领域匹配',result:!rules.fields.length?'na':rules.fields.some(t=>tags.includes(t))?'pass':'insufficient',detail:!rules.fields.length?'专业领域不限':'仅精确匹配平台审核确认的学科 / 细分领域 ID',required:true});
 result.push({id:'papers',label:`正式发表相关论文 ≥ ${rules.minPapers} 篇`,result:rules.minPapers===0?'na':papers.length>=rules.minPapers?'pass':'insufficient',detail:`当前计入 ${papers.length} 篇；已去重并排除未核验、未发表及非相关成果`,required:true});
 result.push({id:'reviews',label:'已核验历史审稿经历',result:!rules.reviewRequired?'na':p?.reviews.some(r=>r.status==='verified')?'pass':'insufficient',detail:!rules.reviewRequired?'本刊不要求历史审稿经历':'至少一条平台已核验的公开记录或出版商证明',required:true});
 result.push(...rules.custom.map(c=>({id:c.id,label:c.name,result:'manual' as const,detail:c.description,required:c.required,proof:c.proof})));
 return result.map(c=>c.result==='manual'&&c.required&&!materials[c.id]?.trim()?{...c,detail:c.detail+'；请先提供所需材料'}:c);
}
export function canSubmitJournal(a:Applicant,rules:JournalRuleSet,materials:Record<string,string>,consent:boolean,snapshot?:SharedProfile) {const checks=journalChecks(a,rules,snapshot,materials); return consent&&checks.every(c=>!c.required||c.result==='pass'||c.result==='na'||(c.result==='manual'&&!!materials[c.id]?.trim()));}
export function canApproveJournal(a:Applicant,app:JournalApplication) {
 return app.status==='pending'&&app.consent.active&&a.qualification.validity==='active'&&a.qualification.type!=='none'&&!!app.reason.trim()&&journalChecks(a,app.ruleVersion.rules,app.snapshot,app.materials).every(c=>!c.required||['pass','na'].includes(c.result)||(c.result==='manual'&&!!app.materials[c.id]?.trim()&&app.judgments[c.id]?.value==='pass'&&!!app.judgments[c.id]?.reason.trim()));
}
export const actualUsability=(a:Applicant,app:JournalApplication)=>a.qualification.type!=='none'&&a.qualification.validity==='active'&&app.qualification.type!=='none'&&app.qualification.validity==='active'&&app.consent.active;
export const canReadJournalProfile=(app:JournalApplication)=>app.consent.active;
export function validateRules(r:JournalRuleSet):string[] {
 const errors:string[]=[];if(!Number.isInteger(r.minPapers)||r.minPapers<0)errors.push('最低论文数必须为非负整数');
 const names=new Set<string>();r.custom.forEach(c=>{const name=c.name.trim();if(!name||!c.description.trim()||(c.required&&!c.proof.trim()))errors.push('人工审核项须填写名称、说明；必需项须有明确材料要求');if(names.has(name))errors.push('人工审核项名称不可重复');names.add(name);});
 if(r.fields.some(id=>!TAGS.some(t=>t.id===id&&t.category!=='method')))errors.push('专业领域只能使用标准学科或细分领域 ID');return errors;
}
export function canReapply(a:Applicant,previous:Application|undefined,newData:AcademicData) { if(a.restricted||previous?.status!=='rejected')return false;return !!newData.supplement.trim()&&(newData.evidence.some(e=>!previous.data.evidence.some(p=>p.id===e.id))||newData.works.some(w=>!previous.data.works.some(p=>p.id===w.id))); }
