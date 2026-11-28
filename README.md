# 知序 审稿人入驻认证平台 Demo

基于 **PRD V1.2 Final** 实现的可运行网页原型：一次平台基础认证，复用学术档案申请不同期刊。七个核心页面、三个演示角色共用真实的本地业务数据。

## 本地运行

推荐 Node.js 22.16+ 或 24，npm 10+。

```bash
npm install
npm run dev
```

默认访问 `http://127.0.0.1:5173/`。终端如提示端口被占用，以实际输出地址为准。

```bash
npm run typecheck
npm test
npm run build
npm run preview
```

构建产物在 `dist/`。开发与预览默认仅监听本机。

## 体验方式

右上角切换申请人、平台审核人员和期刊管理人员；“演示控制”中切换案例和重置演示数据。案例 A 演示正常认证，B 演示机构冲突补充与候选资格，C 演示同一档案的跨刊准入差异；D、E、F 是异常测试案例。

完整操作见 [演示指南](docs/demo-guide.md)，实测范围与未测试内容见 [测试报告](docs/test-report.md)。

## 已实现

- FR-01 认证中心：动态入口、准备清单、流程和隐私边界。
- FR-02 四步申请：ORCID 成功/失败/取消/空档案/重试、替代路径、可编辑成果、AI 推荐与手工标签、校验、草稿及提交快照。
- FR-03 进度档案：指定字段补充、历史修订、正式/候选结论、专项升级、档案事实补充与重新申请。
- FR-04 期刊准入：两刊规则预检、五种结果、材料缺口、授权范围、提交及撤权。
- FR-05 平台审核：状态筛选与提交时间排序、证据核验、冲突处理、标签确认、逐项依据/理由、动态决策、暂停恢复及限制复核。
- FR-06 期刊规则：锁定基础规则、独立草稿、自定义人工项、校验、预览和版本发布。
- FR-07 期刊审核：授权档案、原规则与档案快照、人工判断、准入/退回/拒绝、本刊资格及平台复核入口。

## 技术与目录

React 19 + TypeScript + Vite + Tailwind CSS 4 + Lucide React + Zustand。localStorage 持久化，Hash 导航。

```text
src/
  types.ts             业务对象与分离状态
  data.ts              统一标签、六类虚构案例、两刊默认规则
  domain.ts            校验、审核门槛、论文去重、标签/规则、共享投影
  store.ts             全局数据及业务事务、快照、修订、审计
  components.tsx       公共控件、对话框、状态、证据、时间线
  ApplicantPages.tsx   FR-01 / FR-02 / FR-03
  PlatformPage.tsx     FR-05
  JournalPages.tsx     FR-04 / FR-06 / FR-07
  App.tsx              公共框架、角色及案例控制
  styles.css           布局、视觉及响应式
tests/acceptance.test.ts  AT-01—AT-23 与额外业务边界
scripts/browser-test.cjs 三条核心路径的真实浏览器验证
docs/                   正式 PRD、提取文本及交付文档
```

## 静态部署

将 `dist/` 全部内容部署到任意静态 HTTP 服务；支持子目录部署（Vite `base: './'`）。页面使用 `/#profile` 等 Hash 导航，因此不需要服务器 rewrite。刷新时仍能找到入口文件。请使用 HTTP 访问，不要直接双击 `dist/index.html`。

数据绑定当前浏览器与站点来源。更换域名/端口、清除网站数据、无痕会话或重置会恢复初始案例。不提供服务器同步与真实账户权限。

## 浏览器测试

已在本机 Chrome 的 1440×1000、1100×850、390×844 视口实际执行。主测试脚本支持已安装的 Playwright：

```bash
npm install --no-save playwright
node scripts/browser-test.cjs
```

先启动 Demo，且本机须安装 Chrome。也可通过 `PLAYWRIGHT_MODULE` 环境变量指定已有 Playwright 包路径。截图与机器结果写入 `.local/`（已忽略）。`npm test` 不依赖浏览器。

## 演示边界

所有人物、期刊、成果、材料与核验均为虚构，AI 是确定性模拟；不调用认证、出版或大模型 API。不采集真实敏感材料，不建设投稿、稿件分配、在线审稿或培训模块。角色切换仅为原型体验；浏览器数据可被本机使用者读取和修改，不能用于生产认证。
