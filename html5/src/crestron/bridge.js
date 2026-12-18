import { JOINS } from './joins.js';

/**
 * Unified Crestron Join Bridge.
 * - On a real 4-Series processor / TSW touchpanel: uses official CrComLib.publishEvent & subscribeState.
 * - In local browser preview / demo mode: runs an accurate local mirror of RoomController.cs
 *   so every single button, slider, hold-to-ramp, warmup/cooldown timer, lighting scene,
 *   shade actuator, and PTZ camera control works identically end-to-end.
 */
export class CrestronBridge {
  constructor() {
    this.useSimulator = true;
    this.digitalListeners = new Map();
    this.analogListeners = new Map();
    this.serialListeners = new Map();

    this.sim = this._createInitialSimState();
    this._transitionTimer = null;
    this._rampTimer = null;
  }

  setMode(useSimulator) {
    this.useSimulator = useSimulator;
    if (useSimulator) {
      this._syncAllSimFeedback();
    }
  }

  subscribeDigital(join, callback) {
    const key = String(join);
    if (!this.digitalListeners.has(key)) this.digitalListeners.set(key, new Set());
    this.digitalListeners.get(key).add(callback);

    if (window.CrComLib && !this.useSimulator) {
      window.CrComLib.subscribeState('b', key, (val) => {
        if (!this.useSimulator) callback(Boolean(val));
      });
    }
    if (this.useSimulator && key in this.sim.digitalFb) {
      callback(this.sim.digitalFb[key]);
    }
  }

  subscribeAnalog(join, callback) {
    const key = String(join);
    if (!this.analogListeners.has(key)) this.analogListeners.set(key, new Set());
    this.analogListeners.get(key).add(callback);

    if (window.CrComLib && !this.useSimulator) {
      window.CrComLib.subscribeState('n', key, (val) => {
        if (!this.useSimulator) callback(Number(val) || 0);
      });
    }
    if (this.useSimulator && key in this.sim.analogFb) {
      callback(this.sim.analogFb[key]);
    }
  }

  subscribeSerial(join, callback) {
    const key = String(join);
    if (!this.serialListeners.has(key)) this.serialListeners.set(key, new Set());
    this.serialListeners.get(key).add(callback);

    if (window.CrComLib && !this.useSimulator) {
      window.CrComLib.subscribeState('s', key, (val) => {
        if (!this.useSimulator) callback(val == null ? '' : String(val));
      });
    }
    if (this.useSimulator && key in this.sim.serialFb) {
      callback(this.sim.serialFb[key]);
    }
  }

  sendDigital(join, value) {
    const key = String(join);
    const boolVal = Boolean(value);
    if (window.CrComLib && !this.useSimulator) {
      window.CrComLib.publishEvent('b', key, boolVal);
    }
    if (this.useSimulator) {
      this._handleSimDigital(key, boolVal);
    }
  }

  pulseDigital(join) {
    this.sendDigital(join, true);
    setTimeout(() => this.sendDigital(join, false), 60);
  }

  sendAnalog(join, value) {
    const key = String(join);
    const clamped = Math.max(0, Math.min(65535, Math.round(Number(value) || 0)));
    if (window.CrComLib && !this.useSimulator) {
      window.CrComLib.publishEvent('n', key, clamped);
    }
    if (this.useSimulator) {
      this._handleSimAnalog(key, clamped);
    }
  }

  sendSerial(join, value) {
    const key = String(join);
    const str = value == null ? '' : String(value);
    if (window.CrComLib && !this.useSimulator) {
      window.CrComLib.publishEvent('s', key, str);
    }
  }

  /* ================== Local Mirror of C# RoomController.cs ================== */

  _createInitialSimState() {
    return {
      powerState: 'standby', // standby | warming | on | cooling
      powerOffModal: false,
      diagnosticsModal: false,
      activeTab: 'presentation',
      activeSource: 0,
      pendingSource: 1,
      displayPower: false,
      displayVideoMute: false,
      displayFreeze: false,
      programVolume: Math.round(62 * 65535 / 100),
      programMuted: false,
      micVolume: Math.round(70 * 65535 / 100),
      micMuted: false,
      programRampDir: 0,
      micRampDir: 0,
      activeLightScene: 'bright',
      lightFront: Math.round(80 * 65535 / 100),
      lightTable: Math.round(85 * 65535 / 100),
      lightPerimeter: Math.round(65 * 65535 / 100),
      shadePosition: 0,
      cameraPreset: 1,
      cameraAutoTrack: true,
      cameraPrivacy: false,
      cameraSaveMode: false,
      transitionProgress: 0,
      lastToast: '',
      digitalFb: {},
      analogFb: {},
      serialFb: {},
    };
  }

  _emitDigital(join, val) {
    const key = String(join);
    const boolVal = Boolean(val);
    this.sim.digitalFb[key] = boolVal;
    const set = this.digitalListeners.get(key);
    if (set) set.forEach((cb) => cb(boolVal));
  }

  _emitAnalog(join, val) {
    const key = String(join);
    const numVal = Math.max(0, Math.min(65535, Math.round(Number(val) || 0)));
    this.sim.analogFb[key] = numVal;
    const set = this.analogListeners.get(key);
    if (set) set.forEach((cb) => cb(numVal));
  }

  _emitSerial(join, val) {
    const key = String(join);
    const strVal = val == null ? '' : String(val);
    this.sim.serialFb[key] = strVal;
    const set = this.serialListeners.get(key);
    if (set) set.forEach((cb) => cb(strVal));
  }

  _toast(msg) {
    this.sim.lastToast = msg;
    this._emitSerial(JOINS.serial.TOAST_NOTIFICATION, msg);
  }

  _startTransition(targetState, durationMs) {
    clearInterval(this._transitionTimer);
    this.sim.powerState = targetState;
    this.sim.transitionProgress = 0;
    const started = Date.now();
    this._syncAllSimFeedback();

    this._transitionTimer = setInterval(() => {
      const ratio = Math.min(1, (Date.now() - started) / durationMs);
      this.sim.transitionProgress = Math.round(ratio * 65535);
      this._emitAnalog(JOINS.analog.POWER_TRANSITION_PROGRESS, this.sim.transitionProgress);
      if (ratio >= 1) {
        clearInterval(this._transitionTimer);
        if (targetState === 'warming') {
          this.sim.powerState = 'on';
          this.sim.activeSource = this.sim.pendingSource || 1;
          this.sim.displayPower = true;
          if (this.sim.activeLightScene === 'off') {
            this._applyLightScene('presentation');
          }
          this._toast('Room AV system ready');
        } else {
          this.sim.powerState = 'standby';
          this.sim.activeSource = 0;
          this.sim.activeTab = 'presentation';
          this.sim.displayPower = false;
          this._toast('System in Standby');
        }
        this._syncAllSimFeedback();
      }
    }, 60);
  }

  _applyLightScene(scene) {
    const presets = {
      bright: { name: 'Bright', f: 100, t: 100, p: 85 },
      presentation: { name: 'Presentation', f: 25, t: 55, p: 40 },
      videocall: { name: 'Video Call', f: 70, t: 85, p: 65 },
      off: { name: 'All Off', f: 0, t: 0, p: 0 },
    };
    const pr = presets[scene];
    if (!pr) return;
    this.sim.activeLightScene = scene;
    this.sim.lightFront = Math.round(pr.f * 65535 / 100);
    this.sim.lightTable = Math.round(pr.t * 65535 / 100);
    this.sim.lightPerimeter = Math.round(pr.p * 65535 / 100);
    this._toast(`Lighting scene: ${pr.name}`);
  }

  _stepRamp() {
    const step = 1966;
    if (this.sim.programRampDir !== 0) {
      this.sim.programVolume = Math.max(0, Math.min(65535, this.sim.programVolume + this.sim.programRampDir * step));
      if (this.sim.programVolume > 0) this.sim.programMuted = false;
    }
    if (this.sim.micRampDir !== 0) {
      this.sim.micVolume = Math.max(0, Math.min(65535, this.sim.micVolume + this.sim.micRampDir * step));
    }
    this._syncAllSimFeedback();
  }

  _setRamp(kind, dir) {
    if (kind === 'prog') this.sim.programRampDir = dir;
    else this.sim.micRampDir = dir;

    if (dir !== 0) {
      this._stepRamp();
      if (!this._rampTimer) {
        this._rampTimer = setInterval(() => this._stepRamp(), 120);
      }
    } else if (this.sim.programRampDir === 0 && this.sim.micRampDir === 0) {
      clearInterval(this._rampTimer);
      this._rampTimer = null;
    }
  }

  _handleSimDigital(join, state) {
    const D = JOINS.digital;

    // Hold controls
    if (join === D.PROGRAM_VOL_UP) return this._setRamp('prog', state ? 1 : 0);
    if (join === D.PROGRAM_VOL_DOWN) return this._setRamp('prog', state ? -1 : 0);
    if (join === D.MIC_VOL_UP) return this._setRamp('mic', state ? 1 : 0);
    if (join === D.MIC_VOL_DOWN) return this._setRamp('mic', state ? -1 : 0);

    const ptzMap = {
      [D.CAMERA_UP]: 'Tilt Up',
      [D.CAMERA_DOWN]: 'Tilt Down',
      [D.CAMERA_LEFT]: 'Pan Left',
      [D.CAMERA_RIGHT]: 'Pan Right',
      [D.CAMERA_ZOOM_IN]: 'Zoom In',
      [D.CAMERA_ZOOM_OUT]: 'Zoom Out',
    };
    if (join in ptzMap) {
      if (state) {
        if (this.sim.cameraPrivacy) {
          this._toast('Open privacy shutter to move camera');
          return;
        }
        this.sim.cameraAutoTrack = false;
        this._toast(`Camera ${ptzMap[join]}...`);
        this._syncAllSimFeedback();
      }
      return;
    }

    if (!state) return;

    const sourceByJoin = {
      [D.SOURCE_HDMI1]: 1,
      [D.SOURCE_HDMI2]: 2,
      [D.SOURCE_AIRMEDIA]: 3,
      [D.SOURCE_TEAMS]: 4,
      [D.SOURCE_APPLETV]: 5,
      [D.SOURCE_HDMI3]: 6,
    };

    const sourceNames = {
      1: 'HDMI 1 — Table Box',
      2: 'HDMI 2 — Lectern',
      3: 'AirMedia Wireless',
      4: 'Microsoft Teams Room',
      5: 'Apple TV',
      6: 'HDMI 3 — Wall Plate',
    };

    if (join === D.SYSTEM_POWER_ON) {
      if (this.sim.powerState === 'standby') {
        this.sim.pendingSource = 1;
        this.sim.displayPower = true;
        this.sim.programMuted = false;
        this.sim.micMuted = false;
        this.sim.cameraPrivacy = false;
        this._toast('Starting AV system...');
        this._startTransition('warming', 1600);
      }
    } else if (join === D.SYSTEM_POWER_OFF_REQUEST) {
      if (this.sim.powerState === 'on' || this.sim.powerState === 'warming') {
        this.sim.powerOffModal = true;
        this._syncAllSimFeedback();
      }
    } else if (join === D.SYSTEM_POWER_OFF_CANCEL) {
      this.sim.powerOffModal = false;
      this._syncAllSimFeedback();
    } else if (join === D.SYSTEM_POWER_OFF_CONFIRM) {
      this.sim.powerOffModal = false;
      this.sim.cameraSaveMode = false;
      this.sim.displayVideoMute = false;
      this.sim.displayFreeze = false;
      this.sim.programMuted = true;
      this.sim.micMuted = true;
      this.sim.cameraPrivacy = true;
      this._toast('Shutting down room AV system...');
      this._startTransition('cooling', 1200);
    } else if (join === D.NAV_PRESENTATION) {
      this.sim.activeTab = 'presentation';
      this._syncAllSimFeedback();
    } else if (join === D.NAV_AUDIO) {
      this.sim.activeTab = 'audio';
      this._syncAllSimFeedback();
    } else if (join === D.NAV_ENVIRONMENT) {
      this.sim.activeTab = 'environment';
      this._syncAllSimFeedback();
    } else if (join === D.NAV_CAMERA) {
      this.sim.activeTab = 'camera';
      this._syncAllSimFeedback();
    } else if (join === D.DIAGNOSTICS_MODAL_TOGGLE) {
      this.sim.diagnosticsModal = !this.sim.diagnosticsModal;
      this._syncAllSimFeedback();
    } else if (join in sourceByJoin) {
      const idx = sourceByJoin[join];
      if (this.sim.powerState === 'standby') {
        this.sim.pendingSource = idx;
        this.sim.displayPower = true;
        this.sim.programMuted = false;
        this.sim.micMuted = false;
        this.sim.cameraPrivacy = false;
        this._toast(`Starting AV system (${sourceNames[idx]})...`);
        this._startTransition('warming', 1600);
      } else if (this.sim.powerState === 'on') {
        this.sim.activeSource = idx;
        this.sim.displayVideoMute = false;
        this.sim.displayFreeze = false;
        this._toast(`Switched display to ${sourceNames[idx]}`);
        this._syncAllSimFeedback();
      }
    } else if (join === D.DISPLAY_VIDEO_MUTE && this.sim.powerState === 'on') {
      this.sim.displayVideoMute = !this.sim.displayVideoMute;
      this._toast(this.sim.displayVideoMute ? 'Display video muted (blanked)' : 'Display video restored');
      this._syncAllSimFeedback();
    } else if (join === D.DISPLAY_FREEZE && this.sim.powerState === 'on') {
      this.sim.displayFreeze = !this.sim.displayFreeze;
      this._toast(this.sim.displayFreeze ? 'Display image frozen' : 'Display image live');
      this._syncAllSimFeedback();
    } else if (join === D.PROGRAM_MUTE_TOGGLE) {
      this.sim.programMuted = !this.sim.programMuted;
      this._syncAllSimFeedback();
    } else if (join === D.MIC_MUTE_TOGGLE) {
      this.sim.micMuted = !this.sim.micMuted;
      this._toast(this.sim.micMuted ? 'Room microphones muted' : 'Room microphones live');
      this._syncAllSimFeedback();
    } else if (join === D.LIGHT_SCENE_BRIGHT) {
      this._applyLightScene('bright');
      this._syncAllSimFeedback();
    } else if (join === D.LIGHT_SCENE_PRESENTATION) {
      this._applyLightScene('presentation');
      this._syncAllSimFeedback();
    } else if (join === D.LIGHT_SCENE_VIDEOCALL) {
      this._applyLightScene('videocall');
      this._syncAllSimFeedback();
    } else if (join === D.LIGHT_SCENE_OFF) {
      this._applyLightScene('off');
      this._syncAllSimFeedback();
    } else if (join === D.SHADES_OPEN) {
      this.sim.shadePosition = 0;
      this._toast('Opening motorized shades');
      this._syncAllSimFeedback();
    } else if (join === D.SHADES_HALF) {
      this.sim.shadePosition = 32768;
      this._toast('Shades moving to 50%');
      this._syncAllSimFeedback();
    } else if (join === D.SHADES_CLOSE) {
      this.sim.shadePosition = 65535;
      this._toast('Closing motorized shades');
      this._syncAllSimFeedback();
    } else if (join === D.SHADES_STOP) {
      this._toast('Shades stopped');
      this._syncAllSimFeedback();
    } else if (join === D.CAMERA_HOME) {
      this.sim.cameraPreset = 1;
      this._toast('Camera returning to Home position');
      this._syncAllSimFeedback();
    } else if (join === D.CAMERA_AUTO_TRACK_TOGGLE) {
      if (this.sim.cameraPrivacy) this.sim.cameraPrivacy = false;
      this.sim.cameraAutoTrack = !this.sim.cameraAutoTrack;
      this._toast(this.sim.cameraAutoTrack ? 'Auto-Tracking enabled' : 'Manual PTZ mode');
      this._syncAllSimFeedback();
    } else if (join === D.CAMERA_PRIVACY_TOGGLE) {
      this.sim.cameraPrivacy = !this.sim.cameraPrivacy;
      if (this.sim.cameraPrivacy) this.sim.cameraAutoTrack = false;
      this._toast(this.sim.cameraPrivacy ? 'Camera privacy shutter closed' : 'Camera lens open');
      this._syncAllSimFeedback();
    } else if (join === D.CAMERA_SAVE_MODE_TOGGLE) {
      this.sim.cameraSaveMode = !this.sim.cameraSaveMode;
      if (this.sim.cameraSaveMode) this._toast('Tap Preset 1–4 to save current camera position');
      this._syncAllSimFeedback();
    } else if ([D.CAMERA_PRESET_1, D.CAMERA_PRESET_2, D.CAMERA_PRESET_3, D.CAMERA_PRESET_4].includes(join)) {
      const num = Number(join) - 90;
      const names = ['Wide Room', 'Presenter', 'Table Left', 'Whiteboard'];
      if (this.sim.cameraSaveMode) {
        this.sim.cameraPreset = num;
        this.sim.cameraSaveMode = false;
        this._toast(`Saved Camera Preset ${num} (${names[num - 1]})`);
      } else {
        this.sim.cameraPrivacy = false;
        this.sim.cameraPreset = num;
        this._toast(`Camera Preset ${num}: ${names[num - 1]}`);
      }
      this._syncAllSimFeedback();
    }
  }

  _handleSimAnalog(join, val) {
    const A = JOINS.analog;
    if (join === A.PROGRAM_VOLUME) {
      this.sim.programVolume = val;
      if (val > 0) this.sim.programMuted = false;
    } else if (join === A.MIC_VOLUME) {
      this.sim.micVolume = val;
    } else if (join === A.LIGHT_ZONE_FRONT) {
      this.sim.lightFront = val;
      this.sim.activeLightScene = 'custom';
    } else if (join === A.LIGHT_ZONE_TABLE) {
      this.sim.lightTable = val;
      this.sim.activeLightScene = 'custom';
    } else if (join === A.LIGHT_ZONE_PERIMETER) {
      this.sim.lightPerimeter = val;
      this.sim.activeLightScene = 'custom';
    } else if (join === A.SHADE_POSITION) {
      this.sim.shadePosition = val;
    }
    this._syncAllSimFeedback();
  }

  _syncAllSimFeedback() {
    const D = JOINS.digital;
    const A = JOINS.analog;
    const S = JOINS.serial;
    const s = this.sim;

    this._emitDigital(D.SYSTEM_POWER_ON, s.powerState === 'on');
    this._emitDigital(D.SYSTEM_POWER_OFF_REQUEST, s.powerOffModal);
    this._emitDigital(D.SYSTEM_WARMING_UP_FB, s.powerState === 'warming');
    this._emitDigital(D.SYSTEM_COOLING_DOWN_FB, s.powerState === 'cooling');
    this._emitDigital(D.SYSTEM_STANDBY_FB, s.powerState === 'standby');
    this._emitAnalog(A.POWER_TRANSITION_PROGRESS, s.transitionProgress);

    this._emitDigital(D.NAV_PRESENTATION, s.activeTab === 'presentation');
    this._emitDigital(D.NAV_AUDIO, s.activeTab === 'audio');
    this._emitDigital(D.NAV_ENVIRONMENT, s.activeTab === 'environment');
    this._emitDigital(D.NAV_CAMERA, s.activeTab === 'camera');
    this._emitDigital(D.DIAGNOSTICS_MODAL_TOGGLE, s.diagnosticsModal);

    this._emitDigital(D.SOURCE_HDMI1, s.activeSource === 1);
    this._emitDigital(D.SOURCE_HDMI2, s.activeSource === 2);
    this._emitDigital(D.SOURCE_AIRMEDIA, s.activeSource === 3);
    this._emitDigital(D.SOURCE_TEAMS, s.activeSource === 4);
    this._emitDigital(D.SOURCE_APPLETV, s.activeSource === 5);
    this._emitDigital(D.SOURCE_HDMI3, s.activeSource === 6);
    this._emitAnalog(A.ACTIVE_SOURCE_INDEX, s.activeSource);

    this._emitDigital(D.DISPLAY_VIDEO_MUTE, s.displayVideoMute);
    this._emitDigital(D.DISPLAY_FREEZE, s.displayFreeze);
    this._emitDigital(D.DISPLAY_POWER_FB, s.displayPower);
    this._emitDigital(D.SOURCE_SYNC_FB, s.activeSource > 0 && s.displayPower);
    this._emitDigital(D.DISPLAY_ONLINE_FB, true);
    this._emitDigital(D.DSP_ONLINE_FB, true);
    this._emitDigital(D.CAMERA_ONLINE_FB, true);

    this._emitAnalog(A.PROGRAM_VOLUME, s.programVolume);
    this._emitDigital(D.PROGRAM_MUTE_TOGGLE, s.programMuted);
    this._emitAnalog(A.MIC_VOLUME, s.micVolume);
    this._emitDigital(D.MIC_MUTE_TOGGLE, s.micMuted);

    this._emitDigital(D.LIGHT_SCENE_BRIGHT, s.activeLightScene === 'bright');
    this._emitDigital(D.LIGHT_SCENE_PRESENTATION, s.activeLightScene === 'presentation');
    this._emitDigital(D.LIGHT_SCENE_VIDEOCALL, s.activeLightScene === 'videocall');
    this._emitDigital(D.LIGHT_SCENE_OFF, s.activeLightScene === 'off');
    this._emitAnalog(A.LIGHT_ZONE_FRONT, s.lightFront);
    this._emitAnalog(A.LIGHT_ZONE_TABLE, s.lightTable);
    this._emitAnalog(A.LIGHT_ZONE_PERIMETER, s.lightPerimeter);

    const shadePct = Math.round(s.shadePosition * 100 / 65535);
    this._emitAnalog(A.SHADE_POSITION, s.shadePosition);
    this._emitDigital(D.SHADES_OPEN, shadePct <= 5);
    this._emitDigital(D.SHADES_HALF, shadePct >= 45 && shadePct <= 55);
    this._emitDigital(D.SHADES_CLOSE, shadePct >= 95);

    this._emitDigital(D.CAMERA_AUTO_TRACK_TOGGLE, s.cameraAutoTrack);
    this._emitDigital(D.CAMERA_PRIVACY_TOGGLE, s.cameraPrivacy);
    this._emitDigital(D.CAMERA_SAVE_MODE_TOGGLE, s.cameraSaveMode);
    this._emitDigital(D.CAMERA_PRESET_1, s.cameraPreset === 1);
    this._emitDigital(D.CAMERA_PRESET_2, s.cameraPreset === 2);
    this._emitDigital(D.CAMERA_PRESET_3, s.cameraPreset === 3);
    this._emitDigital(D.CAMERA_PRESET_4, s.cameraPreset === 4);
    this._emitAnalog(A.CAMERA_ACTIVE_PRESET, s.cameraPreset);

    // Serials
    const srcMeta = {
      1: ['HDMI 1 — Table Box', '3840×2160 @ 60Hz • HDCP 2.2'],
      2: ['HDMI 2 — Lectern', '3840×2160 @ 60Hz • RGB 4:4:4'],
      3: ['AirMedia Wireless', '1920×1080 @ 60Hz • Wireless Cast'],
      4: ['Microsoft Teams Room', '3840×2160 @ 60Hz • Dual Stream'],
      5: ['Apple TV', '3840×2160 @ 60Hz • Dolby Vision'],
      6: ['HDMI 3 — Wall Plate', '3840×2160 @ 60Hz • HDCP 2.2'],
    };
    const [srcName, srcSig] = srcMeta[s.activeSource] || ['No Source Selected', 'Display in Standby'];

    const progPct = Math.round(s.programVolume * 100 / 65535);
    const progDb = Math.round((progPct / 100) * 50 - 40);
    const progSign = progDb > 0 ? '+' : '';
    const micPct = Math.round(s.micVolume * 100 / 65535);
    const micDb = Math.round((micPct / 100) * 60 - 48);

    const sceneLabel = {
      bright: 'Bright',
      presentation: 'Presentation',
      videocall: 'Video Call',
      off: 'All Off',
      custom: 'Custom',
    }[s.activeLightScene] || 'Custom';

    const camPresetNames = ['Wide Room', 'Presenter', 'Table Left', 'Whiteboard'];
    const camText = s.cameraPrivacy
      ? 'Privacy Shutter CLOSED'
      : `Preset ${s.cameraPreset}: ${camPresetNames[s.cameraPreset - 1]} • ${s.cameraAutoTrack ? 'Auto-Track ON' : 'Manual PTZ'}`;

    const statusText = {
      standby: 'Standby — Touch to Start',
      warming: 'Warming Up Display & AV Matrix...',
      on: 'System Active',
      cooling: 'Cooling Down Display...',
    }[s.powerState];

    this._emitSerial(S.ROOM_NAME, 'Executive Boardroom A');
    this._emitSerial(S.SYSTEM_STATUS_TEXT, statusText);
    this._emitSerial(S.ACTIVE_SOURCE_NAME, srcName);
    this._emitSerial(S.ACTIVE_SOURCE_SIGNAL_INFO, s.displayVideoMute ? 'VIDEO MUTED (Display Blanked)' : srcSig);
    this._emitSerial(S.AIRMEDIA_ADDRESS, '10.20.30.45 / boardroom-a.local');
    this._emitSerial(S.AIRMEDIA_PIN, '4829');
    this._emitSerial(S.PROGRAM_VOLUME_TEXT, s.programMuted ? 'MUTED' : `${progPct}% (${progSign}${progDb} dB)`);
    this._emitSerial(S.MIC_VOLUME_TEXT, s.micMuted ? 'MIC MUTED' : `${micPct}% (${micDb > 0 ? '+' : ''}${micDb} dB)`);
    this._emitSerial(S.ACTIVE_LIGHT_SCENE_NAME, sceneLabel);
    this._emitSerial(S.SHADE_STATUS_TEXT, shadePct <= 5 ? 'Fully Open (0%)' : shadePct >= 95 ? 'Fully Closed (100%)' : `Partially Closed (${shadePct}%)`);
    this._emitSerial(S.CAMERA_STATUS_TEXT, camText);
    this._emitSerial(S.PROCESSOR_INFO, 'CP4 4-Series • FW 2.8003');
    this._emitSerial(S.PROCESSOR_IP_ADDRESS, '192.168.1.50');
    this._emitSerial(S.PROGRAM_VERSION, 'BoardroomAV v1.0.0 (.NET 6 / 4-Series)');
    this._emitSerial(S.DISPLAY_INFO, `4K Laser Display • Online • ${s.displayPower ? 'Power ON' : 'Standby'} • 1,240 hrs`);
  }
}
