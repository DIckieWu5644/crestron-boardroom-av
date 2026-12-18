# System Architecture — Crestron 4-Series / VC-4 C# + HTML5 (CH5)

本文档用于团队架构评审（Code Review），说明本项目的分层边界、通信协议、测试策略与硬件替换方式。

---

## 1. 总体分层架构

本项目严格遵循 **业务逻辑与硬件宿主机解耦（Ports & Adapters）** 原则：核心房间控制引擎不直接依赖 Crestron 硬件类，既能在 4-Series / VC-4 上运行，也能在本地 Windows/CI 环境下运行自动化单元测试。

```mermaid
flowchart LR
    subgraph UI["HTML5 CH5 Touch UI (html5/)"]
        U1["src/ui/app.js + main.css<br/>纯视图渲染与交互"]
        U2["src/crestron/joins.js<br/>前端 Join 表 (1:1 映射)"]
        U3["src/crestron/bridge.js + webxpanel.js<br/>CrComLib / WebXPanel 通信层"]
        U1 --> U2 --> U3
    end

    subgraph Transport["Crestron CIP over WSS / Native"]
        T1["4-Series / VC-4: wss://host:49200<br/>IPID 0x03 (XpanelForHtml5)"]
        T2["TSW-1070: Native CrComLib<br/>IPID 0x04"]
    end

    subgraph Program["Crestron 宿主机适配层 (BoardroomAV.Program)"]
        P1["ControlSystem.cs<br/>程序入口 / 生命周期 / 诊断"]
        P2["CrestronUiBridge.cs<br/>BasicTriList 适配器"]
        P3["PjLinkTcpDisplayDriver.cs<br/>真实设备协议驱动 (TCP/RS-232)"]
        P4["CrestronLogger.cs<br/>Console + ErrorLog.Notice"]
    end

    subgraph Core["纯 .NET 业务核心层 (BoardroomAV.Core)"]
        C1["JoinMap.cs<br/>单一信号源定义 (Digital/Analog/Serial)"]
        C2["RoomController.cs<br/>状态机: 开关机/切源/音量/灯光/窗帘/云台"]
        C3["IRoomInterfaces.cs<br/>IUiBridge / IDisplayDriver / IDspDriver / ..."]
        C4["SimulatedDrivers.cs<br/>无外设联调模拟驱动"]
        C2 --> C1
        C2 --> C3
    end

    subgraph Tests["自动化测试 (BoardroomAV.Tests)"]
        X1["RoomControllerTests.cs (xUnit)<br/>MockUiBridge + 8 项核心场景回归测试"]
    end

    U3 <-->|"CIP Binary Protocol"| T1
    U3 <-->|"Native Bridge"| T2
    T1 <--> P2
    T2 <--> P2
    P1 --> P2
    P1 --> C2
    P2 -.实现.-> C3
    P3 -.实现.-> C3
    C4 -.实现.-> C3
    X1 -->|"dotnet test (脱离真机)"| C2
```

---

## 2. 端到端通信时序（Web XPanel ↔ VC-4 / 4-Series）

```mermaid
sequenceDiagram
    participant Browser as Browser / TSW Panel
    participant WXP as WebXPanel + CrComLib
    participant VC4 as 4-Series / VC-4 (IPID 0x03)
    participant CS as RoomController (C#)
    participant Dev as Display / DSP / Lighting / Camera

    Browser->>WXP: 加载 index.html (相对路径 ./vendor/)
    WXP->>VC4: wss://<host>:49200 + CIP 0x26 (IPID 0x03, RoomId)
    VC4-->>WXP: CIP 0x27 Accepted (OnlineStatusChange = true)
    VC4->>CS: PanelOnlineChanged("Web XPanel", true)
    CS->>VC4: SyncAllFeedback() 全量推送 Digital/Analog/Serial
    VC4-->>Browser: 渲染当前真实状态 (VC-4 FW / IP / 房间状态)

    Browser->>WXP: 用户点击 HDMI 3 (Digital Join 26)
    WXP->>VC4: CIP Digital Join 26 Press/Release
    VC4->>CS: OnDigitalInputChanged(26, true)
    CS->>Dev: SelectInput("36", "HDMI 3 — Wall Plate")
    CS->>VC4: 广播最新 Source / Display Feedback
    VC4-->>Browser: 所有在线面板 (Web + TSW-1070) 实时同步更新
```

---

## 3. 目录职责与边界约束

| 模块 | 路径 | 职责 | 禁止事项 |
| :--- | :--- | :--- | :--- |
| **Core 引擎** | `csharp/BoardroomAV.Core` | 房间状态机、`JoinMap`、接口定义、无硬件依赖逻辑 | 严禁直接引用 `Crestron.SimplSharpPro.*` 硬件 SDK |
| **4-Series 宿主机层** | `csharp/BoardroomAV.Program` | `CrestronControlSystem` 入口、面板注册、TCP/RS-232 驱动、日志适配 | 不写复杂房间业务状态判断，全部委托给 `RoomController` |
| **自动化测试** | `csharp/BoardroomAV.Tests` | 基于 xUnit 验证状态机、定时器、边界值（如 `-40~+10 dB`） | 不可依赖真机网络或外部设备，保证本地秒级运行 |
| **CH5 通信层** | `html5/src/crestron/` | `joins.js`、`webxpanel.js`、`bridge.js`（真机/模拟器隔离） | 不操作 DOM，只做 Join 收发与连接管理 |
| **CH5 视图层** | `html5/src/ui/` & `styles/` | UI 渲染与用户交互，严格只读写 `JOINS` | 严禁硬编码设备 IP、不绕过 Join 直接修改核心状态 |
| **团队 Skill** | `.agents/skills/` | 纯文本 Markdown 规范文档（透明可读、可 Review） | 严禁包含黑箱二进制、硬编码密码或特定客户私密信息 |

---

## 4. 如何从模拟驱动平滑切换为真实设备

在 `csharp/BoardroomAV.Program/ControlSystem.cs` 的 `InitializeSystem()` 中完成依赖注入替换，**`RoomController` 与前端 HTML5 均无需改动**：

```csharp
// 默认（无外设演示 / VC-4 纯逻辑验证）
var display = new SimulatedDisplayDriver(_logger);

// 接入真实 PJLink 显示器 / 投影机（仅替换这一行）
var display = new PjLinkTcpDisplayDriver("192.168.1.101", 4352, _logger);
display.Connect();
```

同理，DSP（Biamp / Q-SYS）、灯光（Crestron / Lutron）、摄像头（VISCA over IP）只需分别实现 `IDspDriver`、`IEnvironmentDriver`、`ICameraDriver` 即可无痛替换。

---

## 5. 编译产物与真机兼容性

通过根目录 `.\build-all.ps1` 一键产出 3 个经过验证的部署包：
1. `BoardroomAV_net6.cpz`：适用于 4-Series 固件 `>= 2.8003` 与 VC-4 `>= 4.0`。
2. `BoardroomAV_net472.cpz`：适用于所有旧版 4-Series 固件（`>= 2.0000`）。
3. `BoardroomAV.ch5z`：官方 `ch5-cli archive` 打包，同时兼容 HTTPS 4-Series、HTTP-only VC-4 虚拟机以及物理 TSW 触摸屏。
