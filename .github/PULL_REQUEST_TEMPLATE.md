## 变更说明 (What & Why)
<!-- 简要说明本次 PR 解决的问题、新增的功能或沉淀的 Skill 规范 -->

## 变更类型
- [ ] C# Core / 4-Series 逻辑修改
- [ ] HTML5 CH5 界面 / 通信层修改
- [ ] 团队 Skill 规范新增或更新 (`.agents/skills/`)
- [ ] 文档 / 构建脚本更新

## 架构与安全自查
- [ ] `BoardroomAV.Core` 未引入 Crestron 硬件耦合依赖
- [ ] C# `JoinMap.cs` 与前端 `joins.js` 严格 1:1 对齐
- [ ] 未包含任何真实密码、Token、客户机密信息或临时构建产物
- [ ] 若修改 `.agents/skills/`，内容为纯文本透明规范，无黑箱脚本

## 本地与真机验证记录（必填）
- [ ] `.\build-all.ps1` 编译通过（0 Error / 0 Warning）
- [ ] `dotnet test` 单元测试全部通过（通过数：___ / ___）
- [ ] 已在 VC-4 或 4-Series 真机验证通过（浏览器 Console 0 报错，IPID Online）

<!-- 可粘贴测试输出或真机截图 -->
