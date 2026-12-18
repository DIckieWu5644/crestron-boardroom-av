namespace BoardroomAV.Core
{
    /// <summary>
    /// Single source of truth for all Digital, Analog, and Serial join numbers
    /// shared between the Crestron 4-Series C# program and the CH5 HTML5 UI.
    /// Default UI IP IDs: 0x03 (XpanelForHtml5), 0x04 (TSW-1070 Touchpanel).
    /// </summary>
    public static class JoinMap
    {
        public static class Digital
        {
            // System Power & Lifecycle (1-19)
            public const uint SystemPowerOn = 1;
            public const uint SystemPowerOffRequest = 2;
            public const uint SystemPowerOffConfirm = 3;
            public const uint SystemPowerOffCancel = 4;
            public const uint SystemWarmingUpFb = 5;
            public const uint SystemCoolingDownFb = 6;
            public const uint SystemStandbyFb = 7;

            // Navigation Tabs (10-14)
            public const uint NavPresentation = 10;
            public const uint NavAudio = 11;
            public const uint NavEnvironment = 12;
            public const uint NavCamera = 13;
            public const uint DiagnosticsModalToggle = 14;

            // AV Sources & Display (20-39)
            public const uint SourceHdmi1 = 21;
            public const uint SourceHdmi2 = 22;
            public const uint SourceAirMedia = 23;
            public const uint SourceTeams = 24;
            public const uint SourceAppleTv = 25;
            public const uint SourceHdmi3 = 26;

            public const uint DisplayVideoMute = 30;
            public const uint DisplayFreeze = 31;
            public const uint DisplayPowerFb = 32;
            public const uint SourceSyncFb = 33;
            public const uint DisplayOnlineFb = 34;

            // Audio & Microphones (40-59)
            public const uint ProgramVolumeUp = 41;
            public const uint ProgramVolumeDown = 42;
            public const uint ProgramMuteToggle = 43;
            public const uint MicVolumeUp = 44;
            public const uint MicVolumeDown = 45;
            public const uint MicMuteToggle = 46;
            public const uint DspOnlineFb = 47;

            // Lighting & Motorized Shades (60-79)
            public const uint LightSceneBright = 61;
            public const uint LightScenePresentation = 62;
            public const uint LightSceneVideoCall = 63;
            public const uint LightSceneOff = 64;

            public const uint ShadesOpen = 71;
            public const uint ShadesStop = 72;
            public const uint ShadesClose = 73;
            public const uint ShadesHalf = 74;

            // PTZ Camera & Conferencing (80-99)
            public const uint CameraUp = 81;
            public const uint CameraDown = 82;
            public const uint CameraLeft = 83;
            public const uint CameraRight = 84;
            public const uint CameraHome = 85;
            public const uint CameraZoomIn = 86;
            public const uint CameraZoomOut = 87;
            public const uint CameraAutoTrackToggle = 88;
            public const uint CameraPrivacyToggle = 89;

            public const uint CameraPreset1 = 91;
            public const uint CameraPreset2 = 92;
            public const uint CameraPreset3 = 93;
            public const uint CameraPreset4 = 94;
            public const uint CameraSaveModeToggle = 95;
            public const uint CameraOnlineFb = 96;
        }

        public static class Analog
        {
            public const uint PowerTransitionProgress = 1; // 0 - 65535
            public const uint ActiveSourceIndex = 10;      // 0 = None, 1-5 = Source
            public const uint ProgramVolume = 20;          // 0 - 65535
            public const uint MicVolume = 21;              // 0 - 65535
            public const uint LightZoneFront = 30;         // 0 - 65535
            public const uint LightZoneTable = 31;         // 0 - 65535
            public const uint LightZonePerimeter = 32;     // 0 - 65535
            public const uint ShadePosition = 35;          // 0 (Open) - 65535 (Closed)
            public const uint CameraActivePreset = 40;     // 1 - 4
        }

        public static class Serial
        {
            public const uint RoomName = 1;
            public const uint SystemStatusText = 2;
            public const uint ActiveSourceName = 3;
            public const uint ActiveSourceSignalInfo = 4;
            public const uint AirMediaAddress = 5;
            public const uint AirMediaPin = 6;
            public const uint ProgramVolumeText = 10;
            public const uint MicVolumeText = 11;
            public const uint ActiveLightSceneName = 20;
            public const uint ShadeStatusText = 21;
            public const uint CameraStatusText = 30;
            public const uint ProcessorInfo = 40;
            public const uint ProcessorIpAddress = 41;
            public const uint ProgramVersion = 42;
            public const uint DisplayInfo = 43;
            public const uint ToastNotification = 44;
        }
    }
}
