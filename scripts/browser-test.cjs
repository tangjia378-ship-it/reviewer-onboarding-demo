const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const results=[];
async function main(){
 const browser=await chromium.launch({channel:'chrome',headless:true});
 const context=await browser.newContext({viewport:{width:1440,height:1000}});
 const page=await context.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const button=(name)=>page.getByRole('button',{name,exact:true});
 const expectText=async(text)=>{await page.getByText(text,{exact:false}).first().waitFor();};
 const db=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('zhixu-reviewer-demo-v1')).state.db);
 const record=(name)=>{results.push({name,status:'PASS'});console.log('PASS '+name);};
 const confirm=async(name)=>{await button(name).click();await page.getByRole('dialog').getByRole('button',{name:'确认操作',exact:true}).click();};
 const role=async(r)=>{await page.getByLabel('切换演示角色').selectOption(r);};
 const selectCase=async(id)=>{await button('演示控制').click();await page.getByLabel('切换模拟案例').selectOption(id);};
 const go=async(hash)=>{await page.goto('http://127.0.0.1:5173/#'+hash);await page.waitForFunction(()=>document.querySelector('h1'));};
 const next=async()=>button('下一步').click();
 async function fillApplication(){
  await button('开始入驻认证').click();
  await button('下一步').click();await expectText('请填写姓名');record('必填校验与缺项定位');
  await page.getByRole('button',{name:/关联 ORCID/}).click();
  await button('同意并模拟授权').click();await button('完成并查看资料').waitFor();await button('完成并查看资料').click();
  await next();await button('导入模拟学术成果').click();await next();await button('分析专业标签').click();await page.getByText('支持证据：',{exact:false}).first().waitFor();await next();
  const declarations=page.locator('.declaration input');for(let i=0;i<3;i++)await declarations.nth(i).check();
  await confirm('提交认证申请');await page.getByRole('heading',{name:'认证进度与档案',exact:true}).waitFor();
 }
 async function approve(type){
  await role('platform');await button('开始审核').click();await button('填入模拟检查表示例').click();
  await page.getByRole('button',{name:/专业标签/}).click();const checks=page.locator('.tag-evidence input[type=checkbox]');for(let i=0;i<await checks.count();i++)if(await checks.nth(i).isEnabled())await checks.nth(i).check();
  await page.getByLabel('最终审核理由',{exact:false}).fill(type==='candidate'?'身份疑点已排除，专业基础充分，独立评议证据尚不足。':'身份及专业贡献证据完整，独立评议条件充分。');
  await confirm(type==='candidate'?'通过：候选审稿人':'通过：正式审稿人');
 }
 await go('center');await page.screenshot({path:'.local/home-desktop.png',fullPage:true,style:'.toast{visibility:hidden}'});
 await fillApplication();let state=await db();assert.equal(state.applications.filter(x=>x.applicantId==='A').at(-1).status,'pending');
 await approve('formal');await role('applicant');await button('认证进度与档案').click();await expectText('正式审稿人认证档案');record('路径一：模拟授权→四步提交→平台正式审核→档案');
 await page.reload();await expectText('正式审稿人认证档案');record('刷新持久化与跨角色联动');
 await page.screenshot({path:'.local/profile-desktop.png',fullPage:true,style:'.toast{visibility:hidden}'});
 await selectCase('B');await fillApplication();await role('platform');await button('开始审核').click();
 assert.equal(await button('通过：正式审稿人').isEnabled(),false);assert.equal(await button('通过：候选审稿人').isEnabled(),false);
 await page.getByLabel('最终审核理由',{exact:false}).fill('ORCID 的旧机构与当前机构不一致，请补充任职时间证明。');
 await page.getByText('退回补充设置',{exact:true}).click();await page.getByLabel('学术身份',{exact:true}).check();await page.getByLabel('可接受的证明要求',{exact:false}).fill('现机构任职证明与旧机构离任时间，需标明可核查来源。');
 await confirm('退回补充');await role('applicant');await button('认证进度与档案').click();await expectText('需要您补充的内容');await button('补充指定材料').click();
 await page.getByLabel('补充说明',{exact:false}).fill('2026年8月从明川大学离任，2026年9月加入澄江大学，ORCID机构记录尚未更新。');await button('添加模拟证明').click();await page.getByLabel('支持的事实',{exact:false}).fill('当前机构任职及原机构离任时间');await page.getByLabel('材料内容与可核查来源',{exact:false}).fill('模拟澄江大学2026年9月任职页面与明川大学2026年8月离任证明，姓名与学术身份相互印证。');await button('保存模拟证明').click();
 await page.getByRole('button',{name:/4.*规范确认/}).click();const ds=page.locator('.declaration input');for(let i=0;i<3;i++)await ds.nth(i).check();await confirm('提交认证申请');
 await role('platform');await button('开始审核').click();
 async function verifyCard(heading,reason){const card=page.locator('.evidence-item').filter({has:page.getByText(heading,{exact:true})});await card.getByRole('button',{name:/核验 \/ 处理疑点/}).click();await page.getByLabel('核验依据及排除疑点的理由',{exact:false}).fill(reason);await button('保存核验结论').click();}
 await verifyCard('当前机构任职及原机构离任时间','已核查现任职及离任证明，时间无重叠并可关联同一申请人。');
 await verifyCard('姓名、当前机构与任职记录','新任职证明与原机构离任时间相互支持，ORCID为未更新的历史记录，排除冲突。');
 await verifyCard('申请人与学术身份关联','机构邮箱、任职页面与新证明相互支持同一申请人。');
 await button('填入模拟检查表示例').click();await page.getByRole('button',{name:/专业标签/}).click();const tags=page.locator('.tag-evidence input[type=checkbox]');for(let i=0;i<await tags.count();i++)await tags.nth(i).check();await page.getByLabel('最终审核理由',{exact:false}).fill('机构变更已核验并排除疑点；研究贡献充分，独立评议证据尚不足，授予候选资格。');await confirm('通过：候选审稿人');
 await role('applicant');await button('认证进度与档案').click();await expectText('候选审稿人认证档案');await expectText('当前能力缺口');state=await db();assert.equal(state.applications.filter(x=>x.applicantId==='B').length,1);assert.equal(state.applications.filter(x=>x.applicantId==='B')[0].revisions.length,2);record('路径二：机构冲突→指定补充→核验排疑→候选资格');
 await page.screenshot({path:'.local/candidate-desktop.png',fullPage:true,style:'.toast{visibility:hidden}'});
 await selectCase('C');await button('期刊准入').click();await expectText('当前计入 2 篇');assert.equal(await button('提交期刊申请').isEnabled(),false);
 await page.getByRole('button',{name:/数字健康前沿/}).click();await expectText('正式发表相关论文 ≥ 1 篇');record('双刊差异预检查（A不足、B满足）');
 await role('journal');await page.getByRole('button',{name:/数字健康前沿/}).click();await button('新增人工项').click();await page.getByLabel('人工项1名称').fill('数据治理经验');await page.getByLabel('人工项1说明').fill('核查在数字健康研究中承担的数据治理工作。');await page.getByLabel('人工项1材料要求').fill('提供公开项目编号及本人负责的数据治理说明。');
 await confirm('发布新版本');state=await db();assert.equal(state.journals[1].published.at(-1).version,2);
 await role('applicant');await button('期刊准入').click();await page.getByRole('button',{name:/数字健康前沿/}).click();await expectText('数据治理经验');await page.getByLabel('数据治理经验',{exact:false}).fill('WK-C-4数字健康研究：本人负责数据字典、去标识化与质量控制。');await page.getByLabel('我同意向「数字健康前沿」共享上述资料').check();await confirm('提交期刊申请');
 await role('journal');await page.getByRole('button',{name:/^期刊准入审核/}).click();assert.equal(await button('通过期刊准入').isEnabled(),false);await page.getByLabel('判断结果',{exact:false}).selectOption('pass');await page.getByLabel('判断理由',{exact:false}).fill('公开项目证据与申请人说明一致，满足本刊数据治理要求。');await page.getByLabel('最终审核理由 / 补充要求',{exact:false}).fill('平台正式资格有效，领域及相关论文满足，人工项已确认。');await confirm('通过期刊准入');await role('applicant');await button('期刊准入').click();await page.getByRole('button',{name:/数字健康前沿/}).click();await expectText('已进入正式资源库');record('路径三：规则新增人工项→发布v2→授权提交→人工审核→期刊正式库');
 await page.screenshot({path:'.local/journal-admission.png',fullPage:true,style:'.toast{visibility:hidden}'});
 await confirm('撤回共享授权');await role('journal');await page.getByRole('button',{name:/^期刊准入审核/}).click();await expectText('期刊档案访问已停止');assert.equal(await page.locator('.submitted-material').count(),0);record('撤回授权后期刊档案及材料停止展示');
 await role('applicant');await selectCase('A');await go('center');await page.setViewportSize({width:1100,height:850});await page.screenshot({path:'.local/home-laptop.png',fullPage:true,style:'.toast{visibility:hidden}'});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);record('1100px笔记本无横向溢出');
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:'.local/home-mobile.png',fullPage:true,style:'.toast{visibility:hidden}'});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);record('390px窄屏无横向溢出');
 await page.setViewportSize({width:1440,height:1000});await button('演示控制').click();await confirm('重置演示数据');state=await db();assert.equal(state.applications.filter(a=>a.applicantId==='A').length,0);assert.equal(state.applicants[0].qualification.type,'none');record('重置演示数据恢复初始案例');
 assert.deepEqual(errors,[]);record('浏览器无未捕获运行错误');
 await page.screenshot({path:'.local/home-desktop.png',fullPage:true,style:'.toast{visibility:hidden}'});
 fs.writeFileSync('.local/browser-test-results.json',JSON.stringify({date:'2026-11-28',viewport:'1440 × 1000',results,errors},null,2));
 await browser.close();
}
main().catch(e=>{console.error(e);fs.writeFileSync('.local/browser-test-results.json',JSON.stringify({results,error:e.stack},null,2));process.exit(1);});
