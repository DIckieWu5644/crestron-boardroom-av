namespace BoardroomAV.Core.Models
{
    public enum SystemPowerState
    {
        Standby = 0,
        WarmingUp = 1,
        On = 2,
        CoolingDown = 3
    }

    public enum NavigationTab
    {
        Presentation = 0,
        Audio = 1,
        Environment = 2,
        Camera = 3
    }

    public enum AvSourceId
    {
        None = 0,
        Hdmi1Table = 1,
        Hdmi2Lectern = 2,
        AirMedia = 3,
        MicrosoftTeams = 4,
        AppleTvSignage = 5,
        Hdmi3Auxiliary = 6
    }

    public enum LightingSceneId
    {
        Custom = 0,
        Bright = 1,
        Presentation = 2,
        VideoCall = 3,
        Off = 4
    }

    public enum CameraDirection
    {
        Stop = 0,
        Up,
        Down,
        Left,
        Right,
        ZoomIn,
        ZoomOut
    }

    public sealed class AvSourceInfo
    {
        public AvSourceId Id { get; }
        public uint DigitalJoin { get; }
        public string Name { get; }
        public string Subtitle { get; }
        public string SignalInfo { get; }
        public string DisplayInputCommand { get; }

        public AvSourceInfo(
            AvSourceId id,
            uint digitalJoin,
            string name,
            string subtitle,
            string signalInfo,
            string displayInputCommand)
        {
            Id = id;
            DigitalJoin = digitalJoin;
            Name = name;
            Subtitle = subtitle;
            SignalInfo = signalInfo;
            DisplayInputCommand = displayInputCommand;
        }
    }

    public sealed class LightingScenePreset
    {
        public LightingSceneId Id { get; }
        public uint DigitalJoin { get; }
        public string Name { get; }
        public ushort FrontLevel { get; }
        public ushort TableLevel { get; }
        public ushort PerimeterLevel { get; }

        public LightingScenePreset(
            LightingSceneId id,
            uint digitalJoin,
            string name,
            int frontPercent,
            int tablePercent,
            int perimeterPercent)
        {
            Id = id;
            DigitalJoin = digitalJoin;
            Name = name;
            FrontLevel = PercentToUShort(frontPercent);
            TableLevel = PercentToUShort(tablePercent);
            PerimeterLevel = PercentToUShort(perimeterPercent);
        }

        public static ushort PercentToUShort(int percent)
        {
            if (percent <= 0) return 0;
            if (percent >= 100) return ushort.MaxValue;
            return (ushort)(percent * 65535 / 100);
        }

        public static int UShortToPercent(ushort value)
        {
            return (int)System.Math.Round(value * 100.0 / 65535.0);
        }
    }

    public sealed class RoomDiagnostics
    {
        public string RoomName { get; set; } = "Executive Boardroom A";
        public string ProcessorInfo { get; set; } = "4-Series Processor (CP4)";
        public string ProcessorIpAddress { get; set; } = "192.168.1.50";
        public string ProgramVersion { get; set; } = "BoardroomAV v1.0.0";
        public string AirMediaAddress { get; set; } = "10.20.30.45 / room-a.local";
        public string AirMediaPin { get; set; } = "4829";
    }
}
