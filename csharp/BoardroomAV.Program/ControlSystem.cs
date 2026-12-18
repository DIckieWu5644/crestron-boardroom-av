using System;
using Crestron.SimplSharp;
using Crestron.SimplSharpPro;
using Crestron.SimplSharpPro.CrestronThread;
using Crestron.SimplSharpPro.UI;
using BoardroomAV.Core.Controllers;
using BoardroomAV.Core.Drivers;
using BoardroomAV.Core.Models;
using BoardroomAV.Program.Adapters;

namespace BoardroomAV.Program
{
    /// <summary>
    /// Crestron 4-Series SIMPL# Pro ControlSystem entry point.
    ///
    /// Default IP Table:
    ///   - IP ID 0x03 : HTML5 Web XPanel (XpanelForHtml5) -> Hosted .ch5z web UI on 4-Series processor
    ///   - IP ID 0x04 : Physical Touchpanel (TSW-1070)    -> Optional tabletop/wall touchpanel
    ///
    /// Console Commands (Crestron Toolbox Text Console):
    ///   - ROOMSTATUS              : Print current room power, source, volume, lighting, and camera state
    ///   - ROOMPOWER ON|OFF        : Power on or shut down the room AV system
    ///   - ROOMSOURCE 1..5         : Switch active AV source (1=HDMI1, 2=HDMI2, 3=AirMedia, 4=Teams, 5=AppleTV)
    ///   - ROOMSYNC                : Force full feedback resync to all connected UI panels
    /// </summary>
    public class ControlSystem : CrestronControlSystem
    {
        public const uint WebXpanelIpId = 0x03;
        public const uint Tsw1070IpId = 0x04;

        private CrestronLogger _logger;
        private CrestronUiBridge _uiBridge;
        private RoomController _roomController;

        public ControlSystem() : base()
        {
            try
            {
                Thread.MaxNumberOfUserThreads = 40;

                _logger = new CrestronLogger();
                _logger.Info("=== BoardroomAV 4-Series Program Starting ===");

                CrestronEnvironment.SystemEventHandler += OnSystemEvent;
                CrestronEnvironment.ProgramStatusEventHandler += OnProgramStatusEvent;
                CrestronEnvironment.EthernetEventHandler += OnEthernetEvent;

                if (SupportsEthernet)
                {
                    _uiBridge = new CrestronUiBridge(_logger);

                    // Primary HTML5 Web XPanel (matches CH5 project-config.json ipId: 0x03)
                    var webXpanel = new XpanelForHtml5(WebXpanelIpId, this);
                    _uiBridge.RegisterPanel(webXpanel, "Boardroom A - HTML5 Web XPanel");

                    // Optional physical TSW-1070 touchpanel sharing identical join map
                    var tswPanel = new Tsw1070(Tsw1070IpId, this);
                    _uiBridge.RegisterPanel(tswPanel, "Boardroom A - TSW-1070 Touchpanel");
                }
                else
                {
                    _logger.Warn("Processor reported SupportsEthernet == false; UI panels not registered.");
                }

                RegisterConsoleCommands();
            }
            catch (Exception ex)
            {
                ErrorLog.Error("Error in ControlSystem constructor: {0}", ex);
            }
        }

        public override void InitializeSystem()
        {
            try
            {
                if (_uiBridge == null)
                {
                    _logger.Error("UI bridge not initialized; aborting RoomController startup.");
                    return;
                }

                var diagnostics = BuildDiagnostics();

                // Demo-ready simulated hardware drivers out of the box.
                // To connect real display hardware over TCP/PJLink, swap SimulatedDisplayDriver
                // with: var display = new PjLinkTcpDisplayDriver("192.168.1.101", 4352, _logger); display.Connect();
                var display = new SimulatedDisplayDriver(_logger);
                var dsp = new SimulatedDspDriver(_logger);
                var env = new SimulatedEnvironmentDriver(_logger);
                var camera = new SimulatedCameraDriver(_logger);

                _roomController = new RoomController(
                    _uiBridge,
                    display,
                    dsp,
                    env,
                    camera,
                    _logger,
                    diagnostics,
                    warmupDurationMs: 3000,
                    cooldownDurationMs: 2000);

                _roomController.Initialize();
                _logger.Info($"BoardroomAV initialized cleanly. Web XPanel IPID: 0x{WebXpanelIpId:X2}, TSW-1070 IPID: 0x{Tsw1070IpId:X2}");
            }
            catch (Exception ex)
            {
                ErrorLog.Error("Error in InitializeSystem: {0}", ex);
            }
        }

        private RoomDiagnostics BuildDiagnostics()
        {
            bool isVc4 = CrestronEnvironment.DevicePlatform == eDevicePlatform.Server;
            string processorModel = InitialParametersClass.ControllerPromptName ?? (isVc4 ? "VC-4 Server" : "4-Series");
            string firmware = InitialParametersClass.FirmwareVersion ?? "Unknown FW";
            string roomId = InitialParametersClass.RoomId ?? string.Empty;
            string roomName = !string.IsNullOrEmpty(InitialParametersClass.RoomName)
                ? InitialParametersClass.RoomName
                : "Executive Boardroom A";
            string ipAddress = "127.0.0.1";

            try
            {
                short adapterId = CrestronEthernetHelper.GetAdapterdIdForSpecifiedAdapterType(
                    EthernetAdapterType.EthernetLANAdapter);
                string resolvedIp = CrestronEthernetHelper.GetEthernetParameter(
                    CrestronEthernetHelper.ETHERNET_PARAMETER_TO_GET.GET_CURRENT_IP_ADDRESS,
                    adapterId);
                if (!string.IsNullOrEmpty(resolvedIp))
                {
                    ipAddress = resolvedIp;
                }
            }
            catch (Exception ex)
            {
                _logger.Warn($"Unable to query LAN IP address: {ex.Message}");
            }

            string runtimeTag =
#if NET6_0_OR_GREATER
                isVc4 ? ".NET 6 / VC-4" : ".NET 6 / 4-Series";
#else
                isVc4 ? ".NET 4.7.2 / VC-4" : ".NET 4.7.2 / 4-Series";
#endif

            string platformLabel = isVc4
                ? $"Crestron VC-4 • RoomID: {roomId} • FW {firmware}"
                : $"{processorModel} • FW {firmware}";

            _logger.Info($"Runtime Diagnostics -> Platform={platformLabel}, IP={ipAddress}, RoomName={roomName}");

            return new RoomDiagnostics
            {
                RoomName = roomName,
                ProcessorInfo = platformLabel,
                ProcessorIpAddress = ipAddress,
                ProgramVersion = $"BoardroomAV v1.0.0 ({runtimeTag})",
                AirMediaAddress = $"{ipAddress} / boardroom-a.local",
                AirMediaPin = "4829"
            };
        }

        private void RegisterConsoleCommands()
        {
            if (CrestronEnvironment.DevicePlatform == eDevicePlatform.Server)
            {
                _logger.Info("Running on VC-4 Server; skipping appliance Text Console command registration.");
                return;
            }

            CrestronConsole.AddNewConsoleCommand(
                HandleStatusCommand,
                "ROOMSTATUS",
                "Display BoardroomAV system state",
                ConsoleAccessLevelEnum.AccessOperator);

            CrestronConsole.AddNewConsoleCommand(
                HandlePowerCommand,
                "ROOMPOWER",
                "Control room power: ROOMPOWER ON | OFF",
                ConsoleAccessLevelEnum.AccessOperator);

            CrestronConsole.AddNewConsoleCommand(
                HandleSourceCommand,
                "ROOMSOURCE",
                "Switch AV source: ROOMSOURCE 1..5",
                ConsoleAccessLevelEnum.AccessOperator);

            CrestronConsole.AddNewConsoleCommand(
                _ =>
                {
                    _roomController?.SyncAllFeedback();
                    CrestronConsole.ConsoleCommandResponse("Synced all feedback to connected UI panels.\r\n");
                },
                "ROOMSYNC",
                "Force full UI join feedback synchronization",
                ConsoleAccessLevelEnum.AccessOperator);
        }

        private void HandleStatusCommand(string args)
        {
            if (_roomController == null)
            {
                CrestronConsole.ConsoleCommandResponse("RoomController not initialized.\r\n");
                return;
            }

            CrestronConsole.ConsoleCommandResponse(
                $"=== Executive Boardroom A ===\r\n" +
                $"Power State   : {_roomController.PowerState}\r\n" +
                $"Active Source : {_roomController.ActiveSource}\r\n" +
                $"Active Tab    : {_roomController.ActiveTab}\r\n" +
                $"Light Scene   : {_roomController.ActiveLightScene}\r\n" +
                $"WebXPanel IPID: 0x{WebXpanelIpId:X2}\r\n" +
                $"TSW-1070 IPID : 0x{Tsw1070IpId:X2}\r\n");
        }

        private void HandlePowerCommand(string args)
        {
            string cmd = (args ?? string.Empty).Trim().ToUpperInvariant();
            if (cmd == "ON")
            {
                _roomController?.PowerOnSystem(AvSourceId.Hdmi1Table);
                CrestronConsole.ConsoleCommandResponse("Room power ON triggered.\r\n");
            }
            else if (cmd == "OFF")
            {
                _roomController?.PowerOffSystem();
                CrestronConsole.ConsoleCommandResponse("Room power OFF triggered.\r\n");
            }
            else
            {
                CrestronConsole.ConsoleCommandResponse("Usage: ROOMPOWER ON | OFF\r\n");
            }
        }

        private void HandleSourceCommand(string args)
        {
            if (int.TryParse((args ?? string.Empty).Trim(), out int idx) && idx >= 1 && idx <= 6)
            {
                _roomController?.PowerOnSystem((AvSourceId)idx);
                CrestronConsole.ConsoleCommandResponse($"Switched to source {(AvSourceId)idx}.\r\n");
            }
            else
            {
                CrestronConsole.ConsoleCommandResponse("Usage: ROOMSOURCE 1..6 (1=HDMI1, 2=HDMI2, 3=AirMedia, 4=Teams, 5=AppleTV, 6=HDMI3)\r\n");
            }
        }

        private void OnEthernetEvent(EthernetEventArgs ethernetEventArgs)
        {
            if (ethernetEventArgs.EthernetAdapter == EthernetAdapterType.EthernetLANAdapter)
            {
                _logger.Info($"LAN Adapter status changed: {ethernetEventArgs.EthernetEventType}");
            }
        }

        private void OnProgramStatusEvent(eProgramStatusEventType programStatusEventType)
        {
            switch (programStatusEventType)
            {
                case eProgramStatusEventType.Paused:
                    _logger.Info("Program paused.");
                    break;
                case eProgramStatusEventType.Resumed:
                    _logger.Info("Program resumed.");
                    _roomController?.SyncAllFeedback();
                    break;
                case eProgramStatusEventType.Stopping:
                    _logger.Info("Program stopping — releasing resources...");
                    Cleanup();
                    break;
            }
        }

        private void OnSystemEvent(eSystemEventType systemEventType)
        {
            if (systemEventType == eSystemEventType.Rebooting)
            {
                _logger.Info("Processor rebooting — releasing resources...");
                Cleanup();
            }
        }

        private void Cleanup()
        {
            try
            {
                _roomController?.Dispose();
                _roomController = null;
                _uiBridge?.Dispose();
                _uiBridge = null;
            }
            catch (Exception ex)
            {
                ErrorLog.Error("Error during Cleanup: {0}", ex);
            }
        }
    }
}
