# Contributing & Governance Guide（团队协作与 Skill 评审规范）

本仓库（及未来独立的团队 Skill 公用仓库）遵循**透明、可审查、人工把关、真机实测**的工程原则。**AI 仅作为辅助编写工具，绝不替代人工 Code Review。**

---

## 1. 分支保护与权限原则

建议在 GitHub 仓库 `Settings → Branches` 为 `main` 分支开启以下保护规则：
- **禁止直接推送 `main`**：所有代码与 Skill 修改必须通过 **Pull Request (PR)** 提交。
- **强制人工 Code Review**：至少需要 **1 名核心工程师（CODEOWNER）** 人工审查并 Approve 后才允许合并。
- **版本化分发**：稳定版本打 Git Tag（如 `v1.0.0`、`v1.1.0`），生产项目按 Tag 引用，避免未验证改动影响现场工程。

---

## 2. 什么是 Skill？为什么不是“黑箱”？

在本团队体系中，`.agents/skills/<skill-name>/SKILL.md` 是一份**纯文本 Markdown 工程规范文档**（而非二进制插件或隐蔽脚本）：
- 任何人打开 GitHub 就能在 2 分钟内逐行读完每一条规则；
- 它只记录**跨项目通用的底层规范、协议避坑点与验收清单**（例如 CH5 相对路径、WebXPanel 49200 端口与 VC-4 兼容处理）；
- 绝不允许把某个具体项目的脏业务逻辑、黑箱脚本或私密配置塞进公用 Skill。

---

## 3. 提交 Skill 的准入门槛（4 条硬标准）

每一份提交到 `.agents/skills/` 的 PR 必须同时满足：
1. **透明精简**：纯 Markdown 可读，说明“解决什么问题、为什么这么做、适用边界是什么”，不夹带未审查的二进制或混淆脚本。
2. **去项目化与脱敏**：严禁包含客户名称、生产 IP、真实账号密码、Token 或私密证书。
3. **不破坏既有兼容**：如果针对特定环境（如 HTTP-only VC-4）做兼容，必须明确验证不影响标准环境（如 HTTPS 4-Series 处理器）。
4. **实机验证背书**：PR 描述中必须附带在 **VC-4 或 4-Series 真机** 上实测通过的验证记录（如编译结果、控制台 0 报错截图、IP Table `Online` 状态）。

---

## 4. 提交 C# / HTML5 代码的 PR 审查清单

提交前请先在本地运行一键构建与测试脚本：
```powershell
.\build-all.ps1
```

Reviewer 重点检查以下 5 项：
- **架构边界**：`BoardroomAV.Core` 是否保持零硬件 SDK 依赖？新增控制逻辑是否补齐了 `BoardroomAV.Tests` 单元测试？
- **Join 一致性**：`csharp/BoardroomAV.Core/JoinMap.cs` 与 `html5/src/crestron/joins.js` 编号与含义是否严格 1:1 对齐？
- **构建质量**：`dotnet build -c Release`（`net6.0` + `net472`）是否 **0 Error / 0 Warning**，`dotnet test` 是否 **100% 通过**？
- **CH5 打包规范**：`vite.config.js` 是否保留 `base: './'`，`ch5-cli archive` 是否正常生成 `.ch5z` 且未丢失 `vendor/webxpanel/*.worker.js`？
- **资源释放与安全**：4-Series `Stopping` / `Rebooting` 事件中是否正确释放 Timer/Socket，且未把密码/Token 提交到 Git？
