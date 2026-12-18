using System;
using System.Collections.Generic;
using System.Timers;
using BoardroomAV.Core.Interfaces;
using BoardroomAV.Core.Models;

namespace BoardroomAV.Core.Controllers
{
    /// <summary>
    /// Complete single-room AV control engine for an Executive Boardroom.
    /// Manages system power lifecycle, AV source routing, display controls,
    /// audio DSP volume/ramping/mutes, lighting scenes & dimming, motorized shades,
    /// PTZ camera control & presets, and full feedback synchronization across all UIs.
    /// </summary>
    public sealed class RoomController : IDisposable
    {
        private const ushort VolumeRampStep = 1966; // ~3% per 120ms tick
        private const int RampIntervalMs = 120;

        private readonly object _syncRoot = new object();
        private readonly IUiBridge _ui;
        private readonly IDisplayDriver _display;
        private readonly IDspDriver _dsp;
        private readonly IEnvironmentDriver _env;
        private readonly ICameraDriver _camera;
        private readonly ILogger _logger;
        private readonly RoomDiagnostics _diagnostics;
        private readonly int _warmupDurationMs;
        private readonly int _cooldownDurationMs;

        private readonly Dictionary<AvSourceId, AvSourceInfo> _sources;
        private readonly Dictionary<LightingSceneId, LightingScenePreset> _lightScenes;
        private readonly string[] _cameraPresetNames =
        {
            "Wide Room",
            "Presenter",
            "Table Left",
            "Whiteboard"
        };

        private readonly Timer _transitionTimer;
        private readonly Timer _rampTimer;

        private bool _disposed;
        private SystemPowerState _powerState = SystemPowerState.Standby;
        private NavigationTab _activeTab = NavigationTab.Presentation;
        private AvSourceId _activeSource = AvSourceId.None;
        private AvSourceId _pendingSource = AvSourceId.Hdmi1Table;
        private LightingSceneId _activeLightScene = LightingSceneId.Bright;
        private bool _powerOffModalVisible;
        private bool _diagnosticsModalVisible;
        private bool _cameraSaveMode;
        private ushort _transitionProgress;
        private DateTime _transitionStartedUtc;
        private int _currentTransitionDurationMs;

        // Active ramp state (-1 = down, 0 = none, +1 = up)
        private int _programRampDirection;
        private int _micRampDirection;
        private string _lastToast = string.Empty;

        public SystemPowerState PowerState { get { lock (_syncRoot) return _powerState; } }
        public AvSourceId ActiveSource { get { lock (_syncRoot) return _activeSource; } }
        public NavigationTab ActiveTab { get { lock (_syncRoot) return _activeTab; } }
        public LightingSceneId ActiveLightScene { get { lock (_syncRoot) return _activeLightScene; } }
        public bool PowerOffModalVisible { get { lock (_syncRoot) return _powerOffModalVisible; } }
        public bool CameraSaveMode { get { lock (_syncRoot) return _cameraSaveMode; } }

        public RoomController(
            IUiBridge ui,
            IDisplayDriver display,
            IDspDriver dsp,
            IEnvironmentDriver env,
            ICameraDriver camera,
            ILogger logger,
            RoomDiagnostics diagnostics = null,
            int warmupDurationMs = 3000,
            int cooldownDurationMs = 2000)
        {
            _ui = ui ?? throw new ArgumentNullException(nameof(ui));
            _display = display ?? throw new ArgumentNullException(nameof(display));
            _dsp = dsp ?? throw new ArgumentNullException(nameof(dsp));
            _env = env ?? throw new ArgumentNullException(nameof(env));
            _camera = camera ?? throw new ArgumentNullException(nameof(camera));
            _logger = logger ?? throw new ArgumentNullException(nameof(logger));
            _diagnostics = diagnostics ?? new RoomDiagnostics();
            _warmupDurationMs = Math.Max(0, warmupDurationMs);
            _cooldownDurationMs = Math.Max(0, cooldownDurationMs);

            _sources = new Dictionary<AvSourceId, AvSourceInfo>
            {
                [AvSourceId.Hdmi1Table] = new AvSourceInfo(
                    AvSourceId.Hdmi1Table, JoinMap.Digital.SourceHdmi1,
                    "HDMI 1 — Table Box", "Wired Table Input",
                    "3840×2160 @ 60Hz • HDCP 2.2", "31"),
                [AvSourceId.Hdmi2Lectern] = new AvSourceInfo(
                    AvSourceId.Hdmi2Lectern, JoinMap.Digital.SourceHdmi2,
                    "HDMI 2 — Lectern", "Podium Presentation",
                    "3840×2160 @ 60Hz • RGB 4:4:4", "32"),
                [AvSourceId.AirMedia] = new AvSourceInfo(
                    AvSourceId.AirMedia, JoinMap.Digital.SourceAirMedia,
                    "AirMedia Wireless", "Crestron AM-3200",
                    "1920×1080 @ 60Hz • Wireless Cast", "33"),
                [AvSourceId.MicrosoftTeams] = new AvSourceInfo(
                    AvSourceId.MicrosoftTeams, JoinMap.Digital.SourceTeams,
                    "Microsoft Teams Room", "UC Conferencing Core",
                    "3840×2160 @ 60Hz • Dual Stream", "34"),
                [AvSourceId.AppleTvSignage] = new AvSourceInfo(
                    AvSourceId.AppleTvSignage, JoinMap.Digital.SourceAppleTv,
                    "Apple TV", "4K AirPlay & Media",
                    "3840×2160 @ 60Hz • Dolby Vision", "35"),
                [AvSourceId.Hdmi3Auxiliary] = new AvSourceInfo(
                    AvSourceId.Hdmi3Auxiliary, JoinMap.Digital.SourceHdmi3,
                    "HDMI 3 — Wall Plate", "Auxiliary 4K Input",
                    "3840×2160 @ 60Hz • HDCP 2.2", "36")
            };

            _lightScenes = new Dictionary<LightingSceneId, LightingScenePreset>
            {
                [LightingSceneId.Bright] = new LightingScenePreset(
                    LightingSceneId.Bright, JoinMap.Digital.LightSceneBright, "Bright", 100, 100, 85),
                [LightingSceneId.Presentation] = new LightingScenePreset(
                    LightingSceneId.Presentation, JoinMap.Digital.LightScenePresentation, "Presentation", 25, 55, 40),
                [LightingSceneId.VideoCall] = new LightingScenePreset(
                    LightingSceneId.VideoCall, JoinMap.Digital.LightSceneVideoCall, "Video Call", 70, 85, 65),
                [LightingSceneId.Off] = new LightingScenePreset(
                    LightingSceneId.Off, JoinMap.Digital.LightSceneOff, "All Off", 0, 0, 0)
            };

            _transitionTimer = new Timer(100) { AutoReset = true };
            _transitionTimer.Elapsed += OnTransitionTick;

            _rampTimer = new Timer(RampIntervalMs) { AutoReset = true };
            _rampTimer.Elapsed += OnRampTick;

            _ui.DigitalInputChanged += OnDigitalInputChanged;
            _ui.AnalogInputChanged += OnAnalogInputChanged;
            _ui.SerialInputChanged += OnSerialInputChanged;
            _ui.PanelOnlineChanged += OnPanelOnlineChanged;
        }

        public void Initialize()
        {
            lock (_syncRoot)
            {
                _logger.Info($"Initializing RoomController for '{_diagnostics.RoomName}'...");
                SyncAllFeedbackLocked();
            }
        }

        public void SyncAllFeedback()
        {
            lock (_syncRoot)
            {
                SyncAllFeedbackLocked();
            }
        }

        /// <summary>
        /// Console/API helper: power on system and optionally route a specific source.
        /// </summary>
        public void PowerOnSystem(AvSourceId initialSource = AvSourceId.Hdmi1Table)
        {
            lock (_syncRoot)
            {
                if (_powerState == SystemPowerState.On)
                {
                    if (initialSource != AvSourceId.None)
                        SelectSourceLocked(initialSource);
                    return;
                }

                if (_powerState == SystemPowerState.WarmingUp)
                {
                    if (initialSource != AvSourceId.None)
                        _pendingSource = initialSource;
                    return;
                }

                _pendingSource = initialSource == AvSourceId.None ? AvSourceId.Hdmi1Table : initialSource;
                _powerOffModalVisible = false;
                _display.SetPower(true);
                _dsp.SetProgramMute(false);
                _dsp.SetMicMute(false);
                _camera.SetPrivacyShutter(false);

                if (_warmupDurationMs == 0)
                {
                    CompleteWarmupLocked();
                    return;
                }

                _powerState = SystemPowerState.WarmingUp;
                _transitionProgress = 0;
                _transitionStartedUtc = DateTime.UtcNow;
                _currentTransitionDurationMs = _warmupDurationMs;
                _transitionTimer.Start();

                SetToastLocked("Starting AV system...");
                SyncAllFeedbackLocked();
            }
        }

        /// <summary>
        /// Console/API helper: immediately begin system shutdown.
        /// </summary>
        public void PowerOffSystem()
        {
            lock (_syncRoot)
            {
                if (_powerState == SystemPowerState.Standby || _powerState == SystemPowerState.CoolingDown)
                    return;

                _powerOffModalVisible = false;
                _cameraSaveMode = false;
                _display.SetPower(false);
                _dsp.SetProgramMute(true);
                _dsp.SetMicMute(true);
                _camera.SetPrivacyShutter(true);
                _activeSource = AvSourceId.None;

                if (_cooldownDurationMs == 0)
                {
                    CompleteCooldownLocked();
                    return;
                }

                _powerState = SystemPowerState.CoolingDown;
                _transitionProgress = 0;
                _transitionStartedUtc = DateTime.UtcNow;
                _currentTransitionDurationMs = _cooldownDurationMs;
                _transitionTimer.Start();

                SetToastLocked("Shutting down room AV system...");
                SyncAllFeedbackLocked();
            }
        }

        private void OnPanelOnlineChanged(string panelName, bool isOnline)
        {
            _logger.Info($"[UI] Panel '{panelName}' {(isOnline ? "ONLINE" : "OFFLINE")}");
            if (isOnline)
            {
                SyncAllFeedback();
            }
        }

        private void OnDigitalInputChanged(uint join, bool state)
        {
            lock (_syncRoot)
            {
                if (_disposed) return;

                // Hold-sensitive controls (Volume Ramp & PTZ Camera Movement)
                switch (join)
                {
                    case JoinMap.Digital.ProgramVolumeUp:
                        SetProgramRampLocked(state ? 1 : 0);
                        return;
                    case JoinMap.Digital.ProgramVolumeDown:
                        SetProgramRampLocked(state ? -1 : 0);
                        return;
                    case JoinMap.Digital.MicVolumeUp:
                        SetMicRampLocked(state ? 1 : 0);
                        return;
                    case JoinMap.Digital.MicVolumeDown:
                        SetMicRampLocked(state ? -1 : 0);
                        return;
                    case JoinMap.Digital.CameraUp:
                        HandleCameraHoldLocked(CameraDirection.Up, state);
                        return;
                    case JoinMap.Digital.CameraDown:
                        HandleCameraHoldLocked(CameraDirection.Down, state);
                        return;
                    case JoinMap.Digital.CameraLeft:
                        HandleCameraHoldLocked(CameraDirection.Left, state);
                        return;
                    case JoinMap.Digital.CameraRight:
                        HandleCameraHoldLocked(CameraDirection.Right, state);
                        return;
                    case JoinMap.Digital.CameraZoomIn:
                        HandleCameraHoldLocked(CameraDirection.ZoomIn, state);
                        return;
                    case JoinMap.Digital.CameraZoomOut:
                        HandleCameraHoldLocked(CameraDirection.ZoomOut, state);
                        return;
                }

                // Rising-edge button presses
                if (!state) return;

                switch (join)
                {
                    // System Power
                    case JoinMap.Digital.SystemPowerOn:
                        PowerOnSystem(AvSourceId.Hdmi1Table);
                        break;

                    case JoinMap.Digital.SystemPowerOffRequest:
                        if (_powerState == SystemPowerState.On || _powerState == SystemPowerState.WarmingUp)
                        {
                            _powerOffModalVisible = true;
                            SyncPowerFeedbackLocked();
                        }
                        break;

                    case JoinMap.Digital.SystemPowerOffConfirm:
                        PowerOffSystem();
                        break;

                    case JoinMap.Digital.SystemPowerOffCancel:
                        _powerOffModalVisible = false;
                        SyncPowerFeedbackLocked();
                        break;

                    // Navigation Tabs
                    case JoinMap.Digital.NavPresentation:
                        SelectTabLocked(NavigationTab.Presentation);
                        break;
                    case JoinMap.Digital.NavAudio:
                        SelectTabLocked(NavigationTab.Audio);
                        break;
                    case JoinMap.Digital.NavEnvironment:
                        SelectTabLocked(NavigationTab.Environment);
                        break;
                    case JoinMap.Digital.NavCamera:
                        SelectTabLocked(NavigationTab.Camera);
                        break;
                    case JoinMap.Digital.DiagnosticsModalToggle:
                        _diagnosticsModalVisible = !_diagnosticsModalVisible;
                        _ui.SetDigitalFeedback(JoinMap.Digital.DiagnosticsModalToggle, _diagnosticsModalVisible);
                        break;

                    // AV Sources (selecting a source from Standby automatically powers on the room!)
                    case JoinMap.Digital.SourceHdmi1:
                        SelectOrBootSourceLocked(AvSourceId.Hdmi1Table);
                        break;
                    case JoinMap.Digital.SourceHdmi2:
                        SelectOrBootSourceLocked(AvSourceId.Hdmi2Lectern);
                        break;
                    case JoinMap.Digital.SourceAirMedia:
                        SelectOrBootSourceLocked(AvSourceId.AirMedia);
                        break;
                    case JoinMap.Digital.SourceTeams:
                        SelectOrBootSourceLocked(AvSourceId.MicrosoftTeams);
                        break;
                    case JoinMap.Digital.SourceAppleTv:
                        SelectOrBootSourceLocked(AvSourceId.AppleTvSignage);
                        break;
                    case JoinMap.Digital.SourceHdmi3:
                        SelectOrBootSourceLocked(AvSourceId.Hdmi3Auxiliary);
                        break;

                    // Display Controls
                    case JoinMap.Digital.DisplayVideoMute:
                        if (_powerState == SystemPowerState.On)
                        {
                            _display.SetVideoMute(!_display.IsVideoMuted);
                            SetToastLocked(_display.IsVideoMuted ? "Display video muted (blanked)" : "Display video restored");
                            SyncDisplayAndSourceFeedbackLocked();
                        }
                        break;

                    case JoinMap.Digital.DisplayFreeze:
                        if (_powerState == SystemPowerState.On)
                        {
                            _display.SetFreeze(!_display.IsFrozen);
                            SetToastLocked(_display.IsFrozen ? "Display image frozen" : "Display image live");
                            SyncDisplayAndSourceFeedbackLocked();
                        }
                        break;

                    // Audio Mutes
                    case JoinMap.Digital.ProgramMuteToggle:
                        _dsp.SetProgramMute(!_dsp.IsProgramMuted);
                        SyncAudioFeedbackLocked();
                        break;

                    case JoinMap.Digital.MicMuteToggle:
                        _dsp.SetMicMute(!_dsp.IsMicMuted);
                        SetToastLocked(_dsp.IsMicMuted ? "Room microphones muted" : "Room microphones live");
                        SyncAudioFeedbackLocked();
                        break;

                    // Lighting Scenes
                    case JoinMap.Digital.LightSceneBright:
                        RecallLightSceneLocked(LightingSceneId.Bright);
                        break;
                    case JoinMap.Digital.LightScenePresentation:
                        RecallLightSceneLocked(LightingSceneId.Presentation);
                        break;
                    case JoinMap.Digital.LightSceneVideoCall:
                        RecallLightSceneLocked(LightingSceneId.VideoCall);
                        break;
                    case JoinMap.Digital.LightSceneOff:
                        RecallLightSceneLocked(LightingSceneId.Off);
                        break;

                    // Motorized Shades
                    case JoinMap.Digital.ShadesOpen:
                        _env.SetShadeTarget(0);
                        SetToastLocked("Opening motorized shades");
                        SyncEnvironmentFeedbackLocked();
                        break;
                    case JoinMap.Digital.ShadesStop:
                        _env.StopShades();
                        SetToastLocked("Shades stopped");
                        SyncEnvironmentFeedbackLocked();
                        break;
                    case JoinMap.Digital.ShadesClose:
                        _env.SetShadeTarget(ushort.MaxValue);
                        SetToastLocked("Closing motorized shades");
                        SyncEnvironmentFeedbackLocked();
                        break;
                    case JoinMap.Digital.ShadesHalf:
                        _env.SetShadeTarget(32768);
                        SetToastLocked("Shades moving to 50%");
                        SyncEnvironmentFeedbackLocked();
                        break;

                    // Camera Controls & Presets
                    case JoinMap.Digital.CameraHome:
                        _camera.GoHome();
                        SetToastLocked("Camera returning to Home position");
                        SyncCameraFeedbackLocked();
                        break;
                    case JoinMap.Digital.CameraAutoTrackToggle:
                        if (_camera.PrivacyShutterClosed)
                        {
                            _camera.SetPrivacyShutter(false);
                        }
                        _camera.SetAutoTracking(!_camera.AutoTrackingEnabled);
                        SetToastLocked(_camera.AutoTrackingEnabled ? "Auto-Tracking enabled" : "Manual PTZ mode");
                        SyncCameraFeedbackLocked();
                        break;
                    case JoinMap.Digital.CameraPrivacyToggle:
                        _camera.SetPrivacyShutter(!_camera.PrivacyShutterClosed);
                        SetToastLocked(_camera.PrivacyShutterClosed ? "Camera privacy shutter closed" : "Camera lens open");
                        SyncCameraFeedbackLocked();
                        break;
                    case JoinMap.Digital.CameraSaveModeToggle:
                        _cameraSaveMode = !_cameraSaveMode;
                        if (_cameraSaveMode)
                            SetToastLocked("Tap Preset 1–4 to save current camera position");
                        SyncCameraFeedbackLocked();
                        break;
                    case JoinMap.Digital.CameraPreset1:
                        HandleCameraPresetLocked(1);
                        break;
                    case JoinMap.Digital.CameraPreset2:
                        HandleCameraPresetLocked(2);
                        break;
                    case JoinMap.Digital.CameraPreset3:
                        HandleCameraPresetLocked(3);
                        break;
                    case JoinMap.Digital.CameraPreset4:
                        HandleCameraPresetLocked(4);
                        break;
                }
            }
        }

        private void OnAnalogInputChanged(uint join, ushort value)
        {
            lock (_syncRoot)
            {
                if (_disposed) return;

                switch (join)
                {
                    case JoinMap.Analog.ProgramVolume:
                        _dsp.SetProgramVolume(value);
                        SyncAudioFeedbackLocked();
                        break;

                    case JoinMap.Analog.MicVolume:
                        _dsp.SetMicVolume(value);
                        SyncAudioFeedbackLocked();
                        break;

                    case JoinMap.Analog.LightZoneFront:
                        _env.SetLightZone(1, value);
                        _activeLightScene = LightingSceneId.Custom;
                        SyncEnvironmentFeedbackLocked();
                        break;

                    case JoinMap.Analog.LightZoneTable:
                        _env.SetLightZone(2, value);
                        _activeLightScene = LightingSceneId.Custom;
                        SyncEnvironmentFeedbackLocked();
                        break;

                    case JoinMap.Analog.LightZonePerimeter:
                        _env.SetLightZone(3, value);
                        _activeLightScene = LightingSceneId.Custom;
                        SyncEnvironmentFeedbackLocked();
                        break;

                    case JoinMap.Analog.ShadePosition:
                        _env.SetShadeTarget(value);
                        SyncEnvironmentFeedbackLocked();
                        break;
                }
            }
        }

        private void OnSerialInputChanged(uint join, string value)
        {
            // Reserved for future custom text inputs (e.g. room booking notes or dialer string)
            _logger.Info($"[UI] Serial Input Join {join}: '{value}'");
        }

        private void OnTransitionTick(object sender, ElapsedEventArgs e)
        {
            lock (_syncRoot)
            {
                if (_disposed) return;
                if (_powerState != SystemPowerState.WarmingUp && _powerState != SystemPowerState.CoolingDown)
                {
                    _transitionTimer.Stop();
                    return;
                }

                double elapsed = (DateTime.UtcNow - _transitionStartedUtc).TotalMilliseconds;
                double ratio = _currentTransitionDurationMs > 0
                    ? Math.Min(1.0, elapsed / _currentTransitionDurationMs)
                    : 1.0;

                _transitionProgress = (ushort)Math.Round(ratio * ushort.MaxValue);
                _ui.SetAnalogFeedback(JoinMap.Analog.PowerTransitionProgress, _transitionProgress);

                if (ratio >= 1.0)
                {
                    _transitionTimer.Stop();
                    if (_powerState == SystemPowerState.WarmingUp)
                        CompleteWarmupLocked();
                    else if (_powerState == SystemPowerState.CoolingDown)
                        CompleteCooldownLocked();
                }
            }
        }

        private void CompleteWarmupLocked()
        {
            _powerState = SystemPowerState.On;
            _transitionProgress = ushort.MaxValue;
            SelectSourceLocked(_pendingSource);

            // Smart automation: recall Presentation lighting when starting a session from Dark/Off
            if (_activeLightScene == LightingSceneId.Off)
            {
                RecallLightSceneLocked(LightingSceneId.Presentation);
            }

            SetToastLocked("Room AV system ready");
            SyncAllFeedbackLocked();
        }

        private void CompleteCooldownLocked()
        {
            _powerState = SystemPowerState.Standby;
            _transitionProgress = 0;
            _activeSource = AvSourceId.None;
            _activeTab = NavigationTab.Presentation;
            SetToastLocked("System in Standby");
            SyncAllFeedbackLocked();
        }

        private void SelectOrBootSourceLocked(AvSourceId sourceId)
        {
            if (_powerState == SystemPowerState.Standby)
            {
                PowerOnSystem(sourceId);
                return;
            }

            if (_powerState == SystemPowerState.WarmingUp)
            {
                _pendingSource = sourceId;
                SyncDisplayAndSourceFeedbackLocked();
                return;
            }

            if (_powerState == SystemPowerState.On)
            {
                SelectSourceLocked(sourceId);
            }
        }

        private void SelectSourceLocked(AvSourceId sourceId)
        {
            if (!_sources.TryGetValue(sourceId, out var info)) return;

            _activeSource = sourceId;
            _display.SelectInput(info.DisplayInputCommand, info.Name);

            // If switching to Microsoft Teams, automatically ensure Video Call lighting if lights are Off
            if (sourceId == AvSourceId.MicrosoftTeams && _activeLightScene == LightingSceneId.Off)
            {
                RecallLightSceneLocked(LightingSceneId.VideoCall);
            }

            SetToastLocked($"Switched display to {info.Name}");
            SyncDisplayAndSourceFeedbackLocked();
        }

        private void SelectTabLocked(NavigationTab tab)
        {
            _activeTab = tab;
            SyncNavigationFeedbackLocked();
        }

        private void RecallLightSceneLocked(LightingSceneId sceneId)
        {
            if (!_lightScenes.TryGetValue(sceneId, out var preset)) return;
            _activeLightScene = sceneId;
            _env.RecallLightScene(preset);
            SetToastLocked($"Lighting scene: {preset.Name}");
            SyncEnvironmentFeedbackLocked();
        }

        private void HandleCameraHoldLocked(CameraDirection direction, bool pressed)
        {
            if (pressed)
            {
                if (_camera.PrivacyShutterClosed)
                {
                    SetToastLocked("Open privacy shutter to move camera");
                    return;
                }
                if (_camera.AutoTrackingEnabled)
                {
                    _camera.SetAutoTracking(false);
                }
                _camera.Move(direction);
                SyncCameraFeedbackLocked();
            }
            else
            {
                _camera.StopMove();
            }
        }

        private void HandleCameraPresetLocked(int presetNumber)
        {
            string presetName = _cameraPresetNames[presetNumber - 1];
            if (_cameraSaveMode)
            {
                _camera.SavePreset(presetNumber);
                _cameraSaveMode = false;
                SetToastLocked($"Saved Camera Preset {presetNumber} ({presetName})");
            }
            else
            {
                if (_camera.PrivacyShutterClosed)
                {
                    _camera.SetPrivacyShutter(false);
                }
                _camera.RecallPreset(presetNumber);
                SetToastLocked($"Camera Preset {presetNumber}: {presetName}");
            }
            SyncCameraFeedbackLocked();
        }

        private void SetProgramRampLocked(int direction)
        {
            _programRampDirection = direction;
            if (direction != 0)
            {
                StepVolumeLocked(isMic: false, direction);
                if (!_rampTimer.Enabled) _rampTimer.Start();
            }
            else if (_micRampDirection == 0)
            {
                _rampTimer.Stop();
            }
        }

        private void SetMicRampLocked(int direction)
        {
            _micRampDirection = direction;
            if (direction != 0)
            {
                StepVolumeLocked(isMic: true, direction);
                if (!_rampTimer.Enabled) _rampTimer.Start();
            }
            else if (_programRampDirection == 0)
            {
                _rampTimer.Stop();
            }
        }

        private void OnRampTick(object sender, ElapsedEventArgs e)
        {
            lock (_syncRoot)
            {
                if (_disposed) return;
                if (_programRampDirection != 0)
                    StepVolumeLocked(isMic: false, _programRampDirection);
                if (_micRampDirection != 0)
                    StepVolumeLocked(isMic: true, _micRampDirection);
            }
        }

        private void StepVolumeLocked(bool isMic, int direction)
        {
            int current = isMic ? _dsp.MicVolume : _dsp.ProgramVolume;
            int next = current + (direction * VolumeRampStep);
            if (next < 0) next = 0;
            if (next > ushort.MaxValue) next = ushort.MaxValue;

            if (isMic)
                _dsp.SetMicVolume((ushort)next);
            else
                _dsp.SetProgramVolume((ushort)next);

            SyncAudioFeedbackLocked();
        }

        private void SetToastLocked(string message)
        {
            _lastToast = message ?? string.Empty;
            _ui.SetSerialFeedback(JoinMap.Serial.ToastNotification, _lastToast);
        }

        private void SyncAllFeedbackLocked()
        {
            SyncPowerFeedbackLocked();
            SyncNavigationFeedbackLocked();
            SyncDisplayAndSourceFeedbackLocked();
            SyncAudioFeedbackLocked();
            SyncEnvironmentFeedbackLocked();
            SyncCameraFeedbackLocked();
            SyncDiagnosticsFeedbackLocked();
        }

        private void SyncPowerFeedbackLocked()
        {
            _ui.SetDigitalFeedback(JoinMap.Digital.SystemPowerOn, _powerState == SystemPowerState.On);
            _ui.SetDigitalFeedback(JoinMap.Digital.SystemPowerOffRequest, _powerOffModalVisible);
            _ui.SetDigitalFeedback(JoinMap.Digital.SystemWarmingUpFb, _powerState == SystemPowerState.WarmingUp);
            _ui.SetDigitalFeedback(JoinMap.Digital.SystemCoolingDownFb, _powerState == SystemPowerState.CoolingDown);
            _ui.SetDigitalFeedback(JoinMap.Digital.SystemStandbyFb, _powerState == SystemPowerState.Standby);
            _ui.SetAnalogFeedback(JoinMap.Analog.PowerTransitionProgress, _transitionProgress);

            string statusText = _powerState switch
            {
                SystemPowerState.Standby => "Standby — Touch to Start",
                SystemPowerState.WarmingUp => "Warming Up Display & AV Matrix...",
                SystemPowerState.On => "System Active",
                SystemPowerState.CoolingDown => "Cooling Down Display...",
                _ => "Ready"
            };
            _ui.SetSerialFeedback(JoinMap.Serial.SystemStatusText, statusText);
        }

        private void SyncNavigationFeedbackLocked()
        {
            _ui.SetDigitalFeedback(JoinMap.Digital.NavPresentation, _activeTab == NavigationTab.Presentation);
            _ui.SetDigitalFeedback(JoinMap.Digital.NavAudio, _activeTab == NavigationTab.Audio);
            _ui.SetDigitalFeedback(JoinMap.Digital.NavEnvironment, _activeTab == NavigationTab.Environment);
            _ui.SetDigitalFeedback(JoinMap.Digital.NavCamera, _activeTab == NavigationTab.Camera);
            _ui.SetDigitalFeedback(JoinMap.Digital.DiagnosticsModalToggle, _diagnosticsModalVisible);
        }

        private void SyncDisplayAndSourceFeedbackLocked()
        {
            foreach (var kvp in _sources)
            {
                _ui.SetDigitalFeedback(kvp.Value.DigitalJoin, _activeSource == kvp.Key);
            }

            _ui.SetAnalogFeedback(JoinMap.Analog.ActiveSourceIndex, (ushort)_activeSource);
            _ui.SetDigitalFeedback(JoinMap.Digital.DisplayVideoMute, _display.IsVideoMuted);
            _ui.SetDigitalFeedback(JoinMap.Digital.DisplayFreeze, _display.IsFrozen);
            _ui.SetDigitalFeedback(JoinMap.Digital.DisplayPowerFb, _display.IsPowerOn);
            _ui.SetDigitalFeedback(JoinMap.Digital.SourceSyncFb, _activeSource != AvSourceId.None && _display.IsPowerOn);
            _ui.SetDigitalFeedback(JoinMap.Digital.DisplayOnlineFb, _display.IsOnline);

            if (_sources.TryGetValue(_activeSource, out var activeInfo))
            {
                _ui.SetSerialFeedback(JoinMap.Serial.ActiveSourceName, activeInfo.Name);
                _ui.SetSerialFeedback(JoinMap.Serial.ActiveSourceSignalInfo,
                    _display.IsVideoMuted ? "VIDEO MUTED (Display Blanked)" : activeInfo.SignalInfo);
            }
            else
            {
                _ui.SetSerialFeedback(JoinMap.Serial.ActiveSourceName, "No Source Selected");
                _ui.SetSerialFeedback(JoinMap.Serial.ActiveSourceSignalInfo, "Display in Standby");
            }

            _ui.SetSerialFeedback(JoinMap.Serial.DisplayInfo, _display.StatusSummary);
        }

        private void SyncAudioFeedbackLocked()
        {
            _ui.SetAnalogFeedback(JoinMap.Analog.ProgramVolume, _dsp.ProgramVolume);
            _ui.SetDigitalFeedback(JoinMap.Digital.ProgramMuteToggle, _dsp.IsProgramMuted);
            _ui.SetAnalogFeedback(JoinMap.Analog.MicVolume, _dsp.MicVolume);
            _ui.SetDigitalFeedback(JoinMap.Digital.MicMuteToggle, _dsp.IsMicMuted);
            _ui.SetDigitalFeedback(JoinMap.Digital.DspOnlineFb, _dsp.IsOnline);

            int progPct = LightingScenePreset.UShortToPercent(_dsp.ProgramVolume);
            // Map 0%..100% linearly to -40 dB .. +10 dB
            int progDb = (int)Math.Round((progPct / 100.0) * 50.0 - 40.0);
            string progSign = progDb > 0 ? "+" : "";
            _ui.SetSerialFeedback(JoinMap.Serial.ProgramVolumeText,
                _dsp.IsProgramMuted ? "MUTED" : $"{progPct}% ({progSign}{progDb} dB)");

            int micPct = LightingScenePreset.UShortToPercent(_dsp.MicVolume);
            int micDb = (int)Math.Round((micPct / 100.0) * 60.0 - 48.0);
            string micSign = micDb > 0 ? "+" : "";
            _ui.SetSerialFeedback(JoinMap.Serial.MicVolumeText,
                _dsp.IsMicMuted ? "MIC MUTED" : $"{micPct}% ({micSign}{micDb} dB)");
        }

        private void SyncEnvironmentFeedbackLocked()
        {
            foreach (var kvp in _lightScenes)
            {
                _ui.SetDigitalFeedback(kvp.Value.DigitalJoin, _activeLightScene == kvp.Key);
            }

            _ui.SetAnalogFeedback(JoinMap.Analog.LightZoneFront, _env.FrontLightLevel);
            _ui.SetAnalogFeedback(JoinMap.Analog.LightZoneTable, _env.TableLightLevel);
            _ui.SetAnalogFeedback(JoinMap.Analog.LightZonePerimeter, _env.PerimeterLightLevel);

            string sceneName = _lightScenes.TryGetValue(_activeLightScene, out var preset)
                ? preset.Name
                : "Custom";
            _ui.SetSerialFeedback(JoinMap.Serial.ActiveLightSceneName, sceneName);

            _ui.SetAnalogFeedback(JoinMap.Analog.ShadePosition, _env.ShadePosition);
            int shadePct = LightingScenePreset.UShortToPercent(_env.ShadePosition);
            _ui.SetDigitalFeedback(JoinMap.Digital.ShadesOpen, shadePct <= 5);
            _ui.SetDigitalFeedback(JoinMap.Digital.ShadesHalf, shadePct >= 45 && shadePct <= 55);
            _ui.SetDigitalFeedback(JoinMap.Digital.ShadesClose, shadePct >= 95);

            string shadeText = shadePct <= 5 ? "Fully Open (0%)"
                : shadePct >= 95 ? "Fully Closed (100%)"
                : $"Partially Closed ({shadePct}%)";
            _ui.SetSerialFeedback(JoinMap.Serial.ShadeStatusText, shadeText);
        }

        private void SyncCameraFeedbackLocked()
        {
            _ui.SetDigitalFeedback(JoinMap.Digital.CameraAutoTrackToggle, _camera.AutoTrackingEnabled);
            _ui.SetDigitalFeedback(JoinMap.Digital.CameraPrivacyToggle, _camera.PrivacyShutterClosed);
            _ui.SetDigitalFeedback(JoinMap.Digital.CameraSaveModeToggle, _cameraSaveMode);
            _ui.SetDigitalFeedback(JoinMap.Digital.CameraOnlineFb, _camera.IsOnline);

            _ui.SetDigitalFeedback(JoinMap.Digital.CameraPreset1, _camera.ActivePreset == 1);
            _ui.SetDigitalFeedback(JoinMap.Digital.CameraPreset2, _camera.ActivePreset == 2);
            _ui.SetDigitalFeedback(JoinMap.Digital.CameraPreset3, _camera.ActivePreset == 3);
            _ui.SetDigitalFeedback(JoinMap.Digital.CameraPreset4, _camera.ActivePreset == 4);
            _ui.SetAnalogFeedback(JoinMap.Analog.CameraActivePreset, (ushort)_camera.ActivePreset);

            string presetName = (_camera.ActivePreset >= 1 && _camera.ActivePreset <= 4)
                ? _cameraPresetNames[_camera.ActivePreset - 1]
                : "Manual";

            string camStatus = _camera.PrivacyShutterClosed
                ? "Privacy Shutter CLOSED"
                : $"Preset {_camera.ActivePreset}: {presetName} • {(_camera.AutoTrackingEnabled ? "Auto-Track ON" : "Manual PTZ")}";

            _ui.SetSerialFeedback(JoinMap.Serial.CameraStatusText, camStatus);
        }

        private void SyncDiagnosticsFeedbackLocked()
        {
            _ui.SetSerialFeedback(JoinMap.Serial.RoomName, _diagnostics.RoomName);
            _ui.SetSerialFeedback(JoinMap.Serial.AirMediaAddress, _diagnostics.AirMediaAddress);
            _ui.SetSerialFeedback(JoinMap.Serial.AirMediaPin, _diagnostics.AirMediaPin);
            _ui.SetSerialFeedback(JoinMap.Serial.ProcessorInfo, _diagnostics.ProcessorInfo);
            _ui.SetSerialFeedback(JoinMap.Serial.ProcessorIpAddress, _diagnostics.ProcessorIpAddress);
            _ui.SetSerialFeedback(JoinMap.Serial.ProgramVersion, _diagnostics.ProgramVersion);
            _ui.SetSerialFeedback(JoinMap.Serial.ToastNotification, _lastToast);
        }

        public void Dispose()
        {
            lock (_syncRoot)
            {
                if (_disposed) return;
                _disposed = true;

                _transitionTimer.Stop();
                _transitionTimer.Elapsed -= OnTransitionTick;
                _transitionTimer.Dispose();

                _rampTimer.Stop();
                _rampTimer.Elapsed -= OnRampTick;
                _rampTimer.Dispose();

                _ui.DigitalInputChanged -= OnDigitalInputChanged;
                _ui.AnalogInputChanged -= OnAnalogInputChanged;
                _ui.SerialInputChanged -= OnSerialInputChanged;
                _ui.PanelOnlineChanged -= OnPanelOnlineChanged;

                _display.Dispose();
                _dsp.Dispose();
                _env.Dispose();
                _camera.Dispose();
            }
        }
    }
}
