using System;
using System.Collections.Generic;
using System.Threading;
using BoardroomAV.Core;
using BoardroomAV.Core.Controllers;
using BoardroomAV.Core.Drivers;
using BoardroomAV.Core.Interfaces;
using BoardroomAV.Core.Models;
using Xunit;

namespace BoardroomAV.Tests
{
    internal sealed class TestLogger : ILogger
    {
        public List<string> Logs { get; } = new List<string>();
        public void Info(string message) => Logs.Add($"INFO: {message}");
        public void Warn(string message) => Logs.Add($"WARN: {message}");
        public void Error(string message, Exception ex = null) => Logs.Add($"ERROR: {message} {ex?.Message}");
    }

    internal sealed class MockUiBridge : IUiBridge
    {
        public Dictionary<uint, bool> DigitalFb { get; } = new Dictionary<uint, bool>();
        public Dictionary<uint, ushort> AnalogFb { get; } = new Dictionary<uint, ushort>();
        public Dictionary<uint, string> SerialFb { get; } = new Dictionary<uint, string>();

        public event Action<uint, bool> DigitalInputChanged;
        public event Action<uint, ushort> AnalogInputChanged;
        public event Action<uint, string> SerialInputChanged;
        public event Action<string, bool> PanelOnlineChanged;

        public void PressDigital(uint join)
        {
            DigitalInputChanged?.Invoke(join, true);
            DigitalInputChanged?.Invoke(join, false);
        }

        public void SetDigitalInput(uint join, bool value) => DigitalInputChanged?.Invoke(join, value);
        public void SetAnalogInput(uint join, ushort value) => AnalogInputChanged?.Invoke(join, value);
        public void SetSerialInput(uint join, string value) => SerialInputChanged?.Invoke(join, value);
        public void TriggerPanelOnline(string name) => PanelOnlineChanged?.Invoke(name, true);

        public void SetDigitalFeedback(uint join, bool value) => DigitalFb[join] = value;
        public void SetAnalogFeedback(uint join, ushort value) => AnalogFb[join] = value;
        public void SetSerialFeedback(uint join, string value) => SerialFb[join] = value;
        public void Dispose() { }
    }

    public sealed class RoomControllerTests
    {
        private static (RoomController controller, MockUiBridge ui, SimulatedDisplayDriver display, SimulatedDspDriver dsp, SimulatedEnvironmentDriver env, SimulatedCameraDriver cam)
            CreateRig(int warmupMs = 0, int cooldownMs = 0)
        {
            var logger = new TestLogger();
            var ui = new MockUiBridge();
            var display = new SimulatedDisplayDriver(logger);
            var dsp = new SimulatedDspDriver(logger);
            var env = new SimulatedEnvironmentDriver(logger);
            var cam = new SimulatedCameraDriver(logger);
            var controller = new RoomController(ui, display, dsp, env, cam, logger, null, warmupMs, cooldownMs);
            controller.Initialize();
            return (controller, ui, display, dsp, env, cam);
        }

        [Fact]
        public void InitialState_IsStandby_WithAllDiagnosticsSynced()
        {
            var (ctrl, ui, _, _, _, _) = CreateRig();
            using (ctrl)
            {
                Assert.Equal(SystemPowerState.Standby, ctrl.PowerState);
                Assert.True(ui.DigitalFb[JoinMap.Digital.SystemStandbyFb]);
                Assert.False(ui.DigitalFb[JoinMap.Digital.SystemPowerOn]);
                Assert.Equal("Executive Boardroom A", ui.SerialFb[JoinMap.Serial.RoomName]);
                Assert.Equal("4829", ui.SerialFb[JoinMap.Serial.AirMediaPin]);
                Assert.True(ui.DigitalFb[JoinMap.Digital.DisplayOnlineFb]);
                Assert.True(ui.DigitalFb[JoinMap.Digital.DspOnlineFb]);
                Assert.True(ui.DigitalFb[JoinMap.Digital.CameraOnlineFb]);
            }
        }

        [Fact]
        public void PowerOnAndSourceSwitching_UpdatesDisplayAndMutualExclusiveFeedback()
        {
            var (ctrl, ui, display, _, _, _) = CreateRig();
            using (ctrl)
            {
                // Selecting AirMedia from Standby auto-boots system and routes AirMedia
                ui.PressDigital(JoinMap.Digital.SourceAirMedia);

                Assert.Equal(SystemPowerState.On, ctrl.PowerState);
                Assert.Equal(AvSourceId.AirMedia, ctrl.ActiveSource);
                Assert.True(display.IsPowerOn);
                Assert.True(ui.DigitalFb[JoinMap.Digital.SystemPowerOn]);
                Assert.True(ui.DigitalFb[JoinMap.Digital.SourceAirMedia]);
                Assert.False(ui.DigitalFb[JoinMap.Digital.SourceHdmi1]);
                Assert.Equal((ushort)AvSourceId.AirMedia, ui.AnalogFb[JoinMap.Analog.ActiveSourceIndex]);
                Assert.Contains("AirMedia", ui.SerialFb[JoinMap.Serial.ActiveSourceName]);

                // Switch to Microsoft Teams
                ui.PressDigital(JoinMap.Digital.SourceTeams);
                Assert.Equal(AvSourceId.MicrosoftTeams, ctrl.ActiveSource);
                Assert.True(ui.DigitalFb[JoinMap.Digital.SourceTeams]);
                Assert.False(ui.DigitalFb[JoinMap.Digital.SourceAirMedia]);

                // Switch to HDMI 3
                ui.PressDigital(JoinMap.Digital.SourceHdmi3);
                Assert.Equal(AvSourceId.Hdmi3Auxiliary, ctrl.ActiveSource);
                Assert.True(ui.DigitalFb[JoinMap.Digital.SourceHdmi3]);
                Assert.False(ui.DigitalFb[JoinMap.Digital.SourceTeams]);
                Assert.Contains("HDMI 3", ui.SerialFb[JoinMap.Serial.ActiveSourceName]);
            }
        }

        [Fact]
        public void WarmupAndCooldown_TransitionTimersCompleteCleanly()
        {
            var (ctrl, ui, _, _, _, _) = CreateRig(warmupMs: 180, cooldownMs: 150);
            using (ctrl)
            {
                ui.PressDigital(JoinMap.Digital.SystemPowerOn);
                Assert.Equal(SystemPowerState.WarmingUp, ctrl.PowerState);
                Assert.True(ui.DigitalFb[JoinMap.Digital.SystemWarmingUpFb]);

                Thread.Sleep(350);
                Assert.Equal(SystemPowerState.On, ctrl.PowerState);
                Assert.True(ui.DigitalFb[JoinMap.Digital.SystemPowerOn]);
                Assert.Equal(AvSourceId.Hdmi1Table, ctrl.ActiveSource);

                // Request power off -> modal opens -> confirm shutdown
                ui.PressDigital(JoinMap.Digital.SystemPowerOffRequest);
                Assert.True(ctrl.PowerOffModalVisible);
                Assert.True(ui.DigitalFb[JoinMap.Digital.SystemPowerOffRequest]);

                ui.PressDigital(JoinMap.Digital.SystemPowerOffConfirm);
                Assert.Equal(SystemPowerState.CoolingDown, ctrl.PowerState);
                Assert.False(ctrl.PowerOffModalVisible);

                Thread.Sleep(320);
                Assert.Equal(SystemPowerState.Standby, ctrl.PowerState);
                Assert.True(ui.DigitalFb[JoinMap.Digital.SystemStandbyFb]);
            }
        }

        [Fact]
        public void DisplayVideoMuteAndFreeze_ToggleCorrectlyWhenOn()
        {
            var (ctrl, ui, display, _, _, _) = CreateRig();
            using (ctrl)
            {
                ui.PressDigital(JoinMap.Digital.SystemPowerOn);

                ui.PressDigital(JoinMap.Digital.DisplayVideoMute);
                Assert.True(display.IsVideoMuted);
                Assert.True(ui.DigitalFb[JoinMap.Digital.DisplayVideoMute]);
                Assert.Contains("MUTED", ui.SerialFb[JoinMap.Serial.ActiveSourceSignalInfo]);

                ui.PressDigital(JoinMap.Digital.DisplayFreeze);
                Assert.True(display.IsFrozen);
                Assert.True(ui.DigitalFb[JoinMap.Digital.DisplayFreeze]);

                // Switching source resets video mute & freeze
                ui.PressDigital(JoinMap.Digital.SourceHdmi2);
                Assert.False(display.IsVideoMuted);
                Assert.False(display.IsFrozen);
            }
        }

        [Fact]
        public void AudioControls_AnalogVolumeAndMuteAndHoldRampWork()
        {
            var (ctrl, ui, _, dsp, _, _) = CreateRig();
            using (ctrl)
            {
                // Verify -40 dB .. +10 dB scale across 0%, 50%, 100%
                ui.SetAnalogInput(JoinMap.Analog.ProgramVolume, 0);
                Assert.Equal("0% (-40 dB)", ui.SerialFb[JoinMap.Serial.ProgramVolumeText]);

                ui.SetAnalogInput(JoinMap.Analog.ProgramVolume, 65535);
                Assert.Equal("100% (+10 dB)", ui.SerialFb[JoinMap.Serial.ProgramVolumeText]);

                // Set analog slider to 50% -> -15 dB
                ui.SetAnalogInput(JoinMap.Analog.ProgramVolume, 32768);
                Assert.Equal((ushort)32768, dsp.ProgramVolume);
                Assert.Equal((ushort)32768, ui.AnalogFb[JoinMap.Analog.ProgramVolume]);
                Assert.Equal("50% (-15 dB)", ui.SerialFb[JoinMap.Serial.ProgramVolumeText]);

                // Mute & verify
                ui.PressDigital(JoinMap.Digital.ProgramMuteToggle);
                Assert.True(dsp.IsProgramMuted);
                Assert.Equal("MUTED", ui.SerialFb[JoinMap.Serial.ProgramVolumeText]);

                // Ramping up automatically unmutes and increases level
                ushort before = dsp.ProgramVolume;
                ui.SetDigitalInput(JoinMap.Digital.ProgramVolumeUp, true);
                Thread.Sleep(260);
                ui.SetDigitalInput(JoinMap.Digital.ProgramVolumeUp, false);
                Assert.False(dsp.IsProgramMuted);
                Assert.True(dsp.ProgramVolume > before);

                // Mic mute toggle
                ui.PressDigital(JoinMap.Digital.MicMuteToggle);
                Assert.True(dsp.IsMicMuted);
                Assert.Equal("MIC MUTED", ui.SerialFb[JoinMap.Serial.MicVolumeText]);
            }
        }

        [Fact]
        public void LightingAndShades_ScenesAndManualDimmingSyncProperly()
        {
            var (ctrl, ui, _, _, env, _) = CreateRig();
            using (ctrl)
            {
                ui.PressDigital(JoinMap.Digital.LightScenePresentation);
                Assert.Equal(LightingSceneId.Presentation, ctrl.ActiveLightScene);
                Assert.True(ui.DigitalFb[JoinMap.Digital.LightScenePresentation]);
                Assert.Equal("Presentation", ui.SerialFb[JoinMap.Serial.ActiveLightSceneName]);

                // Manual slider switches scene to Custom
                ui.SetAnalogInput(JoinMap.Analog.LightZoneFront, 50000);
                Assert.Equal(LightingSceneId.Custom, ctrl.ActiveLightScene);
                Assert.Equal((ushort)50000, env.FrontLightLevel);
                Assert.Equal("Custom", ui.SerialFb[JoinMap.Serial.ActiveLightSceneName]);

                // Shades half & close
                ui.PressDigital(JoinMap.Digital.ShadesHalf);
                Assert.True(ui.DigitalFb[JoinMap.Digital.ShadesHalf]);
                ui.PressDigital(JoinMap.Digital.ShadesClose);
                Assert.Equal(ushort.MaxValue, env.ShadePosition);
                Assert.True(ui.DigitalFb[JoinMap.Digital.ShadesClose]);
            }
        }

        [Fact]
        public void CameraPtz_PresetsSaveModeAndPrivacyShutterWork()
        {
            var (ctrl, ui, _, _, _, cam) = CreateRig();
            using (ctrl)
            {
                // Save Preset 3
                ui.PressDigital(JoinMap.Digital.CameraSaveModeToggle);
                Assert.True(ctrl.CameraSaveMode);
                ui.PressDigital(JoinMap.Digital.CameraPreset3);
                Assert.False(ctrl.CameraSaveMode);
                Assert.Equal(3, cam.ActivePreset);
                Assert.True(ui.DigitalFb[JoinMap.Digital.CameraPreset3]);

                // Privacy shutter disables auto-tracking
                ui.PressDigital(JoinMap.Digital.CameraPrivacyToggle);
                Assert.True(cam.PrivacyShutterClosed);
                Assert.False(cam.AutoTrackingEnabled);
                Assert.Contains("CLOSED", ui.SerialFb[JoinMap.Serial.CameraStatusText]);

                // Recalling a preset re-opens privacy shutter
                ui.PressDigital(JoinMap.Digital.CameraPreset1);
                Assert.False(cam.PrivacyShutterClosed);
                Assert.Equal(1, cam.ActivePreset);
            }
        }

        [Fact]
        public void PanelReconnect_AutomaticallyResyncsFullState()
        {
            var (ctrl, ui, _, _, _, _) = CreateRig();
            using (ctrl)
            {
                ui.PressDigital(JoinMap.Digital.SourceHdmi2);
                ui.DigitalFb.Clear();
                ui.SerialFb.Clear();

                ui.TriggerPanelOnline("WebXPanel-0x03");

                Assert.True(ui.DigitalFb[JoinMap.Digital.SystemPowerOn]);
                Assert.True(ui.DigitalFb[JoinMap.Digital.SourceHdmi2]);
                Assert.Equal("Executive Boardroom A", ui.SerialFb[JoinMap.Serial.RoomName]);
            }
        }
    }
}
