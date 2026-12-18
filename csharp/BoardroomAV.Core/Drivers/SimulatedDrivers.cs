using System;
using BoardroomAV.Core.Interfaces;
using BoardroomAV.Core.Models;

namespace BoardroomAV.Core.Drivers
{
    public sealed class SimulatedDisplayDriver : IDisplayDriver
    {
        private readonly ILogger _logger;
        private string _currentInput = "HDMI1";
        private readonly int _lampHours = 1240;

        public bool IsOnline { get; private set; } = true;
        public bool IsPowerOn { get; private set; }
        public bool IsVideoMuted { get; private set; }
        public bool IsFrozen { get; private set; }

        public string StatusSummary =>
            $"4K Laser Display • {(IsOnline ? "Online" : "Offline")} • {(IsPowerOn ? "Power ON" : "Standby")} • {_lampHours:N0} hrs";

        public SimulatedDisplayDriver(ILogger logger)
        {
            _logger = logger;
        }

        public void SetPower(bool on)
        {
            IsPowerOn = on;
            if (!on)
            {
                IsVideoMuted = false;
                IsFrozen = false;
            }
            _logger.Info($"[Display] PJLink CMD: %1POWR {(on ? "1" : "0")} (Power {(on ? "ON" : "OFF")})");
        }

        public void SelectInput(string inputCommand, string sourceName)
        {
            _currentInput = inputCommand;
            IsVideoMuted = false;
            IsFrozen = false;
            _logger.Info($"[Display] PJLink CMD: %1INPT {inputCommand} ({sourceName})");
        }

        public void SetVideoMute(bool muted)
        {
            IsVideoMuted = muted;
            _logger.Info($"[Display] PJLink CMD: %1AVMT {(muted ? "11" : "10")} (Video Mute {(muted ? "ON" : "OFF")})");
        }

        public void SetFreeze(bool frozen)
        {
            IsFrozen = frozen;
            _logger.Info($"[Display] CMD: FREEZE {(frozen ? "ON" : "OFF")}");
        }

        public void Dispose() { }
    }

    public sealed class SimulatedDspDriver : IDspDriver
    {
        private readonly ILogger _logger;

        public bool IsOnline { get; private set; } = true;
        public ushort ProgramVolume { get; private set; } = LightingScenePreset.PercentToUShort(62);
        public bool IsProgramMuted { get; private set; }
        public ushort MicVolume { get; private set; } = LightingScenePreset.PercentToUShort(70);
        public bool IsMicMuted { get; private set; }

        public SimulatedDspDriver(ILogger logger)
        {
            _logger = logger;
        }

        public void SetProgramVolume(ushort level)
        {
            ProgramVolume = level;
            if (level > 0 && IsProgramMuted)
            {
                IsProgramMuted = false;
            }
            int pct = LightingScenePreset.UShortToPercent(level);
            _logger.Info($"[DSP] Program Volume -> {pct}% (raw {level})");
        }

        public void SetProgramMute(bool muted)
        {
            IsProgramMuted = muted;
            _logger.Info($"[DSP] Program Mute -> {(muted ? "MUTED" : "UNMUTED")}");
        }

        public void SetMicVolume(ushort level)
        {
            MicVolume = level;
            int pct = LightingScenePreset.UShortToPercent(level);
            _logger.Info($"[DSP] Mic Gain -> {pct}% (raw {level})");
        }

        public void SetMicMute(bool muted)
        {
            IsMicMuted = muted;
            _logger.Info($"[DSP] Master Mic Mute -> {(muted ? "MUTED" : "LIVE")}");
        }

        public void Dispose() { }
    }

    public sealed class SimulatedEnvironmentDriver : IEnvironmentDriver
    {
        private readonly ILogger _logger;

        public ushort FrontLightLevel { get; private set; } = LightingScenePreset.PercentToUShort(80);
        public ushort TableLightLevel { get; private set; } = LightingScenePreset.PercentToUShort(85);
        public ushort PerimeterLightLevel { get; private set; } = LightingScenePreset.PercentToUShort(65);
        public ushort ShadePosition { get; private set; } // 0 = Open

        public SimulatedEnvironmentDriver(ILogger logger)
        {
            _logger = logger;
        }

        public void SetLightZone(int zoneIndex, ushort level)
        {
            switch (zoneIndex)
            {
                case 1: FrontLightLevel = level; break;
                case 2: TableLightLevel = level; break;
                case 3: PerimeterLightLevel = level; break;
            }
            _logger.Info($"[Lighting] Zone {zoneIndex} -> {LightingScenePreset.UShortToPercent(level)}%");
        }

        public void RecallLightScene(LightingScenePreset preset)
        {
            FrontLightLevel = preset.FrontLevel;
            TableLightLevel = preset.TableLevel;
            PerimeterLightLevel = preset.PerimeterLevel;
            _logger.Info($"[Lighting] Recalled Scene '{preset.Name}'");
        }

        public void SetShadeTarget(ushort targetPosition)
        {
            ShadePosition = targetPosition;
            _logger.Info($"[Shades] Target Position -> {LightingScenePreset.UShortToPercent(targetPosition)}% closed");
        }

        public void StopShades()
        {
            _logger.Info("[Shades] STOP command issued");
        }

        public void Dispose() { }
    }

    public sealed class SimulatedCameraDriver : ICameraDriver
    {
        private readonly ILogger _logger;

        public bool IsOnline { get; private set; } = true;
        public bool AutoTrackingEnabled { get; private set; } = true;
        public bool PrivacyShutterClosed { get; private set; }
        public int ActivePreset { get; private set; } = 1;

        public SimulatedCameraDriver(ILogger logger)
        {
            _logger = logger;
        }

        public void Move(CameraDirection direction)
        {
            if (PrivacyShutterClosed) return;
            _logger.Info($"[Camera] VISCA Move: {direction}");
        }

        public void StopMove()
        {
            _logger.Info("[Camera] VISCA Move: STOP");
        }

        public void GoHome()
        {
            ActivePreset = 1;
            _logger.Info("[Camera] VISCA Command: HOME");
        }

        public void RecallPreset(int presetNumber)
        {
            ActivePreset = presetNumber;
            _logger.Info($"[Camera] VISCA Recall Preset #{presetNumber}");
        }

        public void SavePreset(int presetNumber)
        {
            ActivePreset = presetNumber;
            _logger.Info($"[Camera] VISCA Store Preset #{presetNumber}");
        }

        public void SetAutoTracking(bool enabled)
        {
            AutoTrackingEnabled = enabled;
            _logger.Info($"[Camera] Auto-Tracking -> {(enabled ? "ENABLED" : "DISABLED")}");
        }

        public void SetPrivacyShutter(bool closed)
        {
            PrivacyShutterClosed = closed;
            if (closed)
            {
                AutoTrackingEnabled = false;
            }
            _logger.Info($"[Camera] Privacy Shutter -> {(closed ? "CLOSED" : "OPEN")}");
        }

        public void Dispose() { }
    }
}
