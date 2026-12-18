# Executive Boardroom A — Crestron 4-Series C# (SIMPL# Pro) + HTML5 (CH5) Sample

一套完整的单房间商用会议室 AV 中控示例工程，包含：
- **C# SIMPL# Pro 4-Series 程序**（双目标编译 `net6.0` 与 `net472`，直接生成可导入 4-Series 主机的 `.cpz`）
- **HTML5 CH5 触控界面**（浅色系苹果磨砂玻璃风格、Apple Control Center 竖直音量推子、集成官方 `@crestron/ch5-crcomlib` + `@crestron/ch5-webxpanel`，内置 HTTP-only VC-4 与 HTTPS 4-Series 双模式兼容，使用 `ch5-cli archive` 打包生成 `.ch5z`）
- **可复用 Antigravity Skill**（位于 `.agents/skills/crestron-ch5-html5/SKILL.md`，拉取本仓库到任意电脑都会自动加载 Crestron CH5 连接与打包规范）

> **团队评审文档**：
> - 架构分层与通信时序图：见 [`ARCHITECTURE.md`](./ARCHITECTURE.md)
> - 团队 Skill 治理与人工 Code Review 规范：见 [`CONTRIBUTING.md`](./CONTRIBUTING.md)
- **自动化单元测试 (`xUnit`)** + **离线浏览器模拟器**（无真机时也可直接在浏览器里体验全部控制与状态反馈）

---

## 一、目录结构

```text
CrestronBoardroomAV/
├── build-all.ps1                     # 一键编译 C# (.cpz) + 运行测试 + 构建并打包 HTML5 (.ch5z)
├── release/                          # 【成品目录】直接导入 4-Series 主机
│   ├── BoardroomAV_net6.cpz          # 4-Series (.NET 6, 固件 >= 2.8003 & VC-4)
│   ├── BoardroomAV_net472.cpz        # 4-Series (.NET 4.7.2, 兼容所有 4-Series 固件 >= 2.0000)
│   └── BoardroomAV.ch5z              # 官方 ch5-cli 打包生成的 HTML5 UI 归档
├── csharp/
│   ├── BoardroomAV.sln               # Visual Studio 2022 / dotnet CLI 解决方案
│   ├── BoardroomAV.Core/             # 与硬件解耦的房间 AV 核心引擎 + JoinMap + 模拟驱动
│   ├── BoardroomAV.Program/          # 4-Series SIMPL# Pro 入口 (ControlSystem.cs + PjLinkTcpDisplayDriver.cs)
│   └── BoardroomAV.Tests/            # xUnit 单元测试
└── html5/
    ├── package.json
    ├── vite.config.js                # 相对路径 base:'./' + 自动同步 Crestron 官方 UMD/Worker 库
    ├── public/config/project-config.json  # 默认 IP ID = 0x03, Port = 49200
    └── src/
        ├── crestron/joins.js         # 与 C# JoinMap.cs 1:1 对应的 Join 定义
        ├── crestron/webxpanel.js     # 官方 WebXPanel 初始化（支持 URL 参数覆盖与真机自动切换）
        ├── crestron/bridge.js        # CrComLib 通信层 + 离线演示模拟器
        ├── ui/app.js                 # 完整单房间 AV 控制 UI
        └── styles/main.css           # 1280×800 TSW-1070 / 桌面浏览器自适应深色中控视觉
```

---

## 二、如何导入 4-Series 主机（CP4 / RMC4 / MC4 / PRO4 / AV4）

### 1. 加载 C# 程序 (`.cpz`)
1. 打开 **Crestron Toolbox** → **System Info**，连接到你的 4-Series 主机。
2. 点击 **Functions** → **SIMPL Program**（选择一个 Program Slot，例如 Slot 1）。
3. 选择成品文件：
   - 如果主机固件版本 **>= `2.8003`**（推荐）：选择 `release\BoardroomAV_net6.cpz`
   - 如果主机固件较旧或不确定版本：选择 `release\BoardroomAV_net472.cpz`（兼容所有 4-Series 固件）
4. 上传并启动后，程序会自动注册：
   - **IP ID `0x03`**：`XpanelForHtml5`（供主机 Web Server 托管的 HTML5 页面连接）
   - **IP ID `0x04`**：`Tsw1070`（可选实体 10 寸触摸屏，与 Web XPanel 实时双向同步）

> **内置 Text Console 调试命令**（在 Toolbox Text Console 中输入）：
> - `ROOMSTATUS` — 查看当前电源、信号源、灯光场景与 IP ID
> - `ROOMPOWER ON` / `ROOMPOWER OFF` — 命令行开关机
> - `ROOMSOURCE 1` ~ `5` — 切换信号源（1=HDMI1, 2=HDMI2, 3=AirMedia, 4=Teams, 5=AppleTV）
> - `ROOMSYNC` — 强制同步全部反馈到所有在线面板

### 2. 加载 HTML5 界面 (`.ch5z`)
**方式 A：使用 Crestron Toolbox（图形界面）**
1. 连接 4-Series 主机，打开 **Functions** → **Web Pages and Mobility Projects**。
2. 勾选启用 **Web Server**，选择 `release\BoardroomAV.ch5z` 并上传。
3. 在浏览器访问：`https://<主机IP>/BoardroomAV/index.html`

**方式 B：使用命令行 `ch5-cli deploy`**
```powershell
ch5-cli deploy -H <主机IP> -p -t web .\release\BoardroomAV.ch5z
```

> **4-Series Web XPanel 首次访问注意事项**：
> 1. 4-Series 主机默认使用自签名 HTTPS 证书，首次访问 `https://<主机IP>/BoardroomAV/index.html` 时请在浏览器接受证书，否则 `wss://<主机IP>:49200` 会被浏览器拦截。
> 2. 如主机开启了 WebSocket Token 认证，可在 Text Console 执行 `websockettoken generate`，并通过 URL 参数访问：
>    `https://<主机IP>/BoardroomAV/index.html?ipId=0x03&authtoken=<生成的Token>`
> 3. 如需在本地浏览器直连远端 4-Series 主机调试，也可访问：`http://localhost:5173/?host=<主机IP>&ipId=0x03`

---

## 三、本地开发与一键重新编译

```powershell
# 一键编译 C# (.cpz) + 运行全部单元测试 + 构建并打包 HTML5 (.ch5z)
.\build-all.ps1

# 本地启动 HTML5 实时预览（自动启用离线模拟器，无需真机）
cd html5
npm run dev
```

---

## 四、Join Map 总表（IP ID `0x03` / `0x04`）

| 类别 | Join 编号 | 说明 |
| :--- | :--- | :--- |
| **Digital** | `1` / `2` / `3` / `4` | 系统开机(1 & FB) / 关机弹窗请求(2 & FB) / 确认关机(3) / 取消关机(4) |
| **Digital** | `5` / `6` / `7` | 状态反馈：预热中(5) / 冷却中(6) / 待机欢迎页(7) |
| **Digital** | `10` – `14` | 页面切换：Sources(10) / Audio(11) / Room(12) / Camera(13) / 诊断弹窗(14) |
| **Digital** | `21` – `26` | 信号源切换与互斥反馈：HDMI1(21) / HDMI2(22) / AirMedia(23) / Teams(24) / AppleTV(25) / HDMI3(26) |
| **Digital** | `30` – `34` | 显示控制：黑屏静音(30) / 画面冻结(31) / 显示电源FB(32) / 信号同步FB(33) / 在线FB(34) |
| **Digital** | `41` – `47` | 音频：节目音量+/-(41/42 长按步进) / 静音(43) / 麦克风+/-(44/45) / 麦静音(46) / DSP在线FB(47) |
| **Digital** | `61` – `64` | 灯光场景：Bright(61) / Presentation(62) / Video Call(63) / All Off(64) |
| **Digital** | `71` – `74` | 电动窗帘：全开(71) / 停止(72) / 全关(73) / 50%预置(74) |
| **Digital** | `81` – `89` | 摄像头：上/下/左/右(81-84长按) / Home(85) / 变焦+/-(86/87) / 自动追踪(88) / 隐私遮罩(89) |
| **Digital** | `91` – `96` | 摄像头预置位 1–4(91–94) / 保存模式切换(95) / 摄像头在线FB(96) |
| **Analog** | `1` / `10` | 开关机进度(1, `0-65535`) / 当前信号源索引(10, `0-5`) |
| **Analog** | `20` / `21` | 节目音量推子(20, `0-65535` → `-40 dB ~ +10 dB`) / 麦克风增益推子(21, `0-65535`) |
| **Analog** | `30` – `32`, `35` | 灯光调光 1/2/3 区(30/31/32, `0-65535`) / 窗帘位置(35, `0=全开..65535=全关`) |
| **Analog** | `40` | 当前摄像头预置位编号(`1-4`) |
| **Serial** | `1` – `6` | 房间名(1) / 系统状态(2) / 信号源名(3) / 分辨率信息(4) / AirMedia地址(5) / PIN码(6) |
| **Serial** | `10` – `11`, `20` – `21`, `30` | 节目音量文本(10) / 麦克风文本(11) / 灯光场景名(20) / 窗帘状态(21) / 摄像头状态(30) |
| **Serial** | `40` – `44` | 主机型号固件(40) / 主机IP(41) / 程序版本(42) / 显示器信息(43) / Toast 提示消息(44) |

---

## 五、接入真实显示设备

项目默认内置完整模拟驱动（无需接外设即可立即在 4-Series 主机上测试全部联动）。
当需要控制真实的 PJLink 显示器/投影机时，只需打开 `csharp\BoardroomAV.Program\ControlSystem.cs`，将 `SimulatedDisplayDriver` 替换为已写好的 `PjLinkTcpDisplayDriver`：

```csharp
var display = new PjLinkTcpDisplayDriver("192.168.1.101", 4352, _logger);
display.Connect();
```
