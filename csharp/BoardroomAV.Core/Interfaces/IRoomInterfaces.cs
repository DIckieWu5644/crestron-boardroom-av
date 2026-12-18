using System;
using BoardroomAV.Core.Models;

namespace BoardroomAV.Core.Interfaces
{
    public interface ILogger
    {
        void Info(string message);
        void Warn(string message);
        void Error(string message, Exception ex = null);
    }

    /// <summary>
    /// Abstraction over Crestron BasicTriList (XpanelForHtml5, TSW-1070, etc.)
    /// so the RoomController can run identically on a 4-Series processor and in automated tests.
    /// </summary>
    public interface IUiBridge : IDisposable
    {
        event Action<uint, bool> DigitalInputChanged;
        event Action<uint, ushort> AnalogInputChanged;
        event Action<uint, string> SerialInputChanged;
        event Action<string, bool> PanelOnlineChanged;

        void SetDigitalFeedback(uint join, bool value);
        void SetAnalogFeedback(uint join, ushort value);
        void SetSerialFeedback(uint join, string value);
    }

    public interface IDisplayDriver : IDisposable
    {
        bool IsOnline { get; }
        bool IsPowerOn { get; }
        bool IsVideoMuted { get; }
        bool IsFrozen { get; }
        string StatusSummary { get; }

        void SetPower(bool on);
        void SelectInput(string inputCommand, string sourceName);
        void SetVideoMute(bool muted);
        void SetFreeze(bool frozen);
    }

    public interface IDspDriver : IDisposable
    {
        bool IsOnline { get; }
        ushort ProgramVolume { get; }
        bool IsProgramMuted { get; }
        ushort MicVolume { get; }
        bool IsMicMuted { get; }

        void SetProgramVolume(ushort level);
        void SetProgramMute(bool muted);
        void SetMicVolume(ushort level);
        void SetMicMute(bool muted);
    }

    public interface IEnvironmentDriver : IDisposable
    {
        ushort FrontLightLevel { get; }
        ushort TableLightLevel { get; }
        ushort PerimeterLightLevel { get; }
        ushort ShadePosition { get; } // 0 = Open, 65535 = Closed

        void SetLightZone(int zoneIndex, ushort level);
        void RecallLightScene(LightingScenePreset preset);
        void SetShadeTarget(ushort targetPosition);
        void StopShades();
    }

    public interface ICameraDriver : IDisposable
    {
        bool IsOnline { get; }
        bool AutoTrackingEnabled { get; }
        bool PrivacyShutterClosed { get; }
        int ActivePreset { get; }

        void Move(CameraDirection direction);
        void StopMove();
        void GoHome();
        void RecallPreset(int presetNumber);
        void SavePreset(int presetNumber);
        void SetAutoTracking(bool enabled);
        void SetPrivacyShutter(bool closed);
    }
}
