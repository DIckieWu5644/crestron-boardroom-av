import { JOINS } from '../crestron/joins.js';

const ICONS = {
  logo: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="14" rx="2"/><path d="M8 21h8M12 18v3"/></svg>`,
  sources: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>`,
  audio: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5L6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`,
  room: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>`,
  camera: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M23 7l-7 5 7 5V7z"/><rect x="1" y="5" width="15" height="14" rx="2"/></svg>`,
  tech: `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  power: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>`,
  hdmi: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16v6l-2 3H6l-2-3V7z"/><line x1="8" y1="11" x2="16" y2="11"/></svg>`,
  wireless: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg>`,
  teams: `<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  apple: `<svg width="21" height="21" viewBox="0 0 24 24" fill="currentColor" aria-label="Apple"><path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.96 6.32c.67-.81 1.12-1.94 1-3.07-.96.04-2.13.64-2.82 1.45-.61.7-.115 1.85-1 2.95 1.07.08 2.16-.52 2.82-1.33z"/></svg>`,
  mic: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>`,
  speaker: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`,
  arrowUp: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="18 15 12 9 6 15"/></svg>`,
  arrowDown: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="6 9 12 15 18 9"/></svg>`,
  arrowLeft: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="15 18 9 12 15 6"/></svg>`,
  arrowRight: `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="9 18 15 12 9 6"/></svg>`,
};

const SOURCES = [
  { id: 1, join: JOINS.digital.SOURCE_HDMI1, name: 'HDMI 1 — Table Box', sub: 'Wired Laptop Input', icon: ICONS.hdmi },
  { id: 2, join: JOINS.digital.SOURCE_HDMI2, name: 'HDMI 2 — Lectern', sub: 'Podium Presentation', icon: ICONS.hdmi },
  { id: 6, join: JOINS.digital.SOURCE_HDMI3, name: 'HDMI 3 — Wall Plate', sub: 'Auxiliary 4K Input', icon: ICONS.hdmi },
  { id: 3, join: JOINS.digital.SOURCE_AIRMEDIA, name: 'AirMedia Wireless', sub: 'Crestron AM-3200 Cast', icon: ICONS.wireless },
  { id: 4, join: JOINS.digital.SOURCE_TEAMS, name: 'Microsoft Teams', sub: 'UC Conferencing Core', icon: ICONS.teams },
  { id: 5, join: JOINS.digital.SOURCE_APPLETV, name: 'Apple TV', sub: '4K AirPlay & Media', icon: ICONS.apple },
];

const LIGHT_SCENES = [
  { key: 'bright', join: JOINS.digital.LIGHT_SCENE_BRIGHT, name: 'Bright', meta: '100% Full Illumination' },
  { key: 'presentation', join: JOINS.digital.LIGHT_SCENE_PRESENTATION, name: 'Presentation', meta: '25% Front • 55% Table' },
  { key: 'videocall', join: JOINS.digital.LIGHT_SCENE_VIDEOCALL, name: 'Video Call', meta: '70% Key • Balanced' },
  { key: 'off', join: JOINS.digital.LIGHT_SCENE_OFF, name: 'All Off', meta: '0% Dark Room' },
];

const CAM_PRESETS = [
  { num: 1, join: JOINS.digital.CAMERA_PRESET_1, name: 'Wide Room', sub: 'Full Conference Table' },
  { num: 2, join: JOINS.digital.CAMERA_PRESET_2, name: 'Presenter', sub: 'Lectern & Display Wall' },
  { num: 3, join: JOINS.digital.CAMERA_PRESET_3, name: 'Table Left', sub: 'Executive Seating' },
  { num: 4, join: JOINS.digital.CAMERA_PRESET_4, name: 'Whiteboard', sub: 'Collaboration Wall' },
];

function pctFromU16(val) {
  return Math.round((Math.max(0, Math.min(65535, Number(val) || 0)) * 100) / 65535);
}

function progDbLabelFromU16(val) {
  const pct = pctFromU16(val);
  const db = Math.round((pct / 100) * 50 - 40);
  return `${db > 0 ? '+' : ''}${db} dB`;
}

function bindHoldButton(el, onState) {
  let held = false;
  const start = (e) => {
    e.preventDefault();
    if (held) return;
    held = true;
    onState(true);
  };
  const stop = () => {
    if (!held) return;
    held = false;
    onState(false);
  };
  el.addEventListener('pointerdown', start);
  el.addEventListener('pointerup', stop);
  el.addEventListener('pointercancel', stop);
  el.addEventListener('pointerleave', stop);
}

export function mountBoardroomApp(root, bridge, initialConnStatus) {
  const ui = {
    connStatus: initialConnStatus,
    toastTimer: null,
  };

  root.innerHTML = `
    <div class="shell">
      <!-- Top Status Bar -->
      <header class="topbar">
        <div class="brand-group">
          <div class="brand-mark">${ICONS.logo}</div>
          <div class="brand-titles">
            <div class="room-title" data-serial="roomName">Executive Boardroom A</div>
            <div class="room-subtitle">
              <span data-serial="systemStatus">Standby — Touch to Start</span>
            </div>
          </div>
        </div>

        <div class="topbar-center">
          <div class="active-source-pill" id="top-source-pill">
            <span class="pulse-dot" id="top-sync-dot"></span>
            <span data-serial="activeSourceName">No Source Selected</span>
          </div>
        </div>

        <div class="topbar-right">
          <button class="conn-pill" id="btn-conn-status" title="Connection & System Diagnostics">
            <span class="pulse-dot amber" id="conn-dot"></span>
            <span id="conn-label">SIMULATOR</span>
          </button>
          <div class="clock-box tabular">
            <div class="clock-time" id="clock-time">--:--</div>
            <div class="clock-date" id="clock-date">---</div>
          </div>
          <button class="power-off-btn" id="btn-power-off">
            ${ICONS.power}
            <span>Power Off</span>
          </button>
        </div>
      </header>

      <!-- Main 3-Zone Workspace -->
      <div class="workspace-grid">
        <!-- Left Navigation Rail -->
        <nav class="nav-rail" aria-label="Room Controls">
          <button class="nav-btn active" data-nav="presentation" id="nav-presentation">
            ${ICONS.sources}<span>Sources</span>
          </button>
          <button class="nav-btn" data-nav="audio" id="nav-audio">
            ${ICONS.audio}<span>Audio</span>
          </button>
          <button class="nav-btn" data-nav="environment" id="nav-environment">
            ${ICONS.room}<span>Room</span>
          </button>
          <button class="nav-btn" data-nav="camera" id="nav-camera">
            ${ICONS.camera}<span>Camera</span>
          </button>
          <div class="nav-spacer"></div>
          <button class="nav-btn tech-btn" id="nav-diagnostics">
            ${ICONS.tech}<span>System</span>
          </button>
        </nav>

        <!-- Center Stage -->
        <main class="main-stage">
          <!-- TAB 1: PRESENTATION & SOURCES -->
          <section id="tab-presentation">
            <div class="section-header">
              <div>
                <h1 class="section-title">Presentation &amp; Source Routing</h1>
                <p class="section-desc">Select an AV input to route to the Primary 4K Boardroom Display</p>
              </div>
              <span class="badge-chip" id="display-power-badge">Display: Standby</span>
            </div>

            <div class="source-grid" style="margin-top: 16px;">
              ${SOURCES.map((s) => `
                <button class="source-card" id="src-card-${s.id}" data-source-join="${s.join}">
                  <div class="source-top">
                    <div class="source-icon-box">${s.icon}</div>
                    <span class="source-status-tag" id="src-tag-${s.id}">Standby</span>
                  </div>
                  <div>
                    <div class="source-name">${s.name}</div>
                    <div class="source-sub">${s.sub}</div>
                  </div>
                </button>
              `).join('')}
            </div>

            <div class="airmedia-banner hidden" id="airmedia-banner" style="margin-top: 14px;">
              <div>
                <div style="font-size: 15px; font-weight: 700; color: var(--text-primary);">Crestron AirMedia Wireless Presentation</div>
                <div style="font-size: 13px; color: var(--text-secondary); margin-top: 4px;">
                  Connect your laptop or mobile device to <strong style="color: var(--accent-blue);" data-serial="airmediaAddress">10.20.30.45</strong> and enter the PIN:
                </div>
              </div>
              <div class="airmedia-pin tabular" data-serial="airmediaPin">4829</div>
            </div>

            <div class="display-panel" style="margin-top: 14px;">
              <div>
                <div class="display-meta-title">
                  <span>Primary 4K Laser Display</span>
                </div>
                <div class="display-meta-signal" data-serial="activeSourceSignal">Display in Standby</div>
              </div>
              <div class="display-actions">
                <button class="action-toggle" id="btn-video-mute">Video Mute</button>
                <button class="action-toggle" id="btn-display-freeze">Freeze Image</button>
              </div>
            </div>
          </section>

          <!-- TAB 2: AUDIO & MICROPHONES -->
          <section id="tab-audio" class="hidden">
            <div class="section-header">
              <div>
                <h1 class="section-title">Audio DSP &amp; Conferencing Mics</h1>
                <p class="section-desc">Program Audio (−40 dB to +10 dB) &amp; Conference Microphone Gain</p>
              </div>
              <span class="badge-chip" id="dsp-status-badge">DSP Online</span>
            </div>

            <div class="audio-grid" style="margin-top: 16px;">
              <!-- Program Audio Card -->
              <div class="glass-card">
                <div class="channel-header">
                  <div>
                    <div style="font-size: 16px; font-weight: 700;">Program Audio</div>
                    <div style="font-size: 12px; color: var(--text-secondary);">Range: −40 dB to +10 dB</div>
                  </div>
                  <div class="channel-readout tabular" id="audio-prog-readout">62% (-9 dB)</div>
                </div>
                <div class="level-meter" id="meter-prog">${'<div class="meter-seg"></div>'.repeat(20)}</div>
                <div class="slider-row">
                  <button class="step-btn" id="btn-prog-down" aria-label="Program Volume Down">−</button>
                  <input type="range" min="0" max="65535" value="40632" class="av-slider" id="slider-prog-main" />
                  <button class="step-btn" id="btn-prog-up" aria-label="Program Volume Up">+</button>
                </div>
                <button class="big-mute-btn" id="btn-prog-mute-main">
                  ${ICONS.speaker} <span id="lbl-prog-mute-main">Program Audio Active</span>
                </button>
              </div>

              <!-- Conference Mic Card -->
              <div class="glass-card">
                <div class="channel-header">
                  <div>
                    <div style="font-size: 16px; font-weight: 700;">Conference Microphones</div>
                    <div style="font-size: 12px; color: var(--text-secondary);">Ceiling Array &amp; Table Mics</div>
                  </div>
                  <div class="channel-readout tabular" id="audio-mic-readout">70% (-6 dB)</div>
                </div>
                <div class="level-meter" id="meter-mic">${'<div class="meter-seg"></div>'.repeat(20)}</div>
                <div class="slider-row">
                  <button class="step-btn" id="btn-mic-down" aria-label="Mic Gain Down">−</button>
                  <input type="range" min="0" max="65535" value="45874" class="av-slider" id="slider-mic-main" />
                  <button class="step-btn" id="btn-mic-up" aria-label="Mic Gain Up">+</button>
                </div>
                <button class="big-mute-btn" id="btn-mic-mute-main">
                  ${ICONS.mic} <span id="lbl-mic-mute-main">Microphones Live</span>
                </button>
              </div>
            </div>
          </section>

          <!-- TAB 3: LIGHTING & MOTORIZED SHADES -->
          <section id="tab-environment" class="hidden">
            <div class="section-header">
              <div>
                <h1 class="section-title">Architectural Lighting &amp; Shades</h1>
                <p class="section-desc">Scene presets, individual zone dimming, and motorized solar shades</p>
              </div>
              <span class="badge-chip">Scene: <strong style="color: #d97706; margin-left:4px;" data-serial="lightSceneName">Bright</strong></span>
            </div>

            <div class="scene-grid" style="margin-top: 16px;">
              ${LIGHT_SCENES.map((sc) => `
                <button class="scene-btn" id="scene-${sc.key}" data-scene-join="${sc.join}">
                  <span class="scene-name">${sc.name}</span>
                  <span class="scene-meta">${sc.meta}</span>
                </button>
              `).join('')}
            </div>

            <div class="env-split" style="margin-top: 16px;">
              <div class="glass-card">
                <div style="font-size: 15px; font-weight: 700;">Individual Lighting Zones</div>
                <div class="zone-item">
                  <div class="zone-header"><span>Zone 1 — Front Display Wall</span><span class="zone-pct tabular" id="pct-light-front">80%</span></div>
                  <input type="range" min="0" max="65535" value="52428" class="av-slider amber" id="slider-light-front" />
                </div>
                <div class="zone-item">
                  <div class="zone-header"><span>Zone 2 — Conference Table</span><span class="zone-pct tabular" id="pct-light-table">85%</span></div>
                  <input type="range" min="0" max="65535" value="55704" class="av-slider amber" id="slider-light-table" />
                </div>
                <div class="zone-item">
                  <div class="zone-header"><span>Zone 3 — Perimeter Accent Cove</span><span class="zone-pct tabular" id="pct-light-perimeter">65%</span></div>
                  <input type="range" min="0" max="65535" value="42597" class="av-slider amber" id="slider-light-perimeter" />
                </div>
              </div>

              <div class="glass-card">
                <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
                  <span style="font-size: 15px; font-weight: 700; white-space:nowrap;">Motorized Shades</span>
                  <span style="font-size: 12px; color: var(--text-secondary); white-space:nowrap;" data-serial="shadeStatus">Fully Open (0%)</span>
                </div>
                <div class="shade-visual">
                  <div class="shade-curtain" id="shade-curtain" style="height: 0%;"></div>
                </div>
                <div class="shade-controls">
                  <button class="shade-btn" id="btn-shade-open">Open (0%)</button>
                  <button class="shade-btn" id="btn-shade-half">50% Preset</button>
                  <button class="shade-btn" id="btn-shade-stop">Stop</button>
                  <button class="shade-btn" id="btn-shade-close">Close (100%)</button>
                </div>
              </div>
            </div>
          </section>

          <!-- TAB 4: PTZ CAMERA CONTROL -->
          <section id="tab-camera" class="hidden">
            <div class="section-header">
              <div>
                <h1 class="section-title">PTZ Camera &amp; Framing</h1>
                <p class="section-desc">VISCA-over-IP Pan/Tilt/Zoom, Speaker Auto-Tracking, and Privacy Shutter</p>
              </div>
              <span class="badge-chip" id="cam-status-chip" data-serial="cameraStatus">Preset 1: Wide Room</span>
            </div>

            <div class="camera-grid" style="margin-top: 16px;">
              <div class="glass-card ptz-pad-wrap">
                <div style="width:100%; font-size:15px; font-weight:700;">Manual Pan / Tilt / Zoom</div>
                <div class="ptz-ring">
                  <div></div>
                  <button class="ptz-btn" id="btn-cam-up" aria-label="Tilt Up">${ICONS.arrowUp}</button>
                  <div></div>
                  <button class="ptz-btn" id="btn-cam-left" aria-label="Pan Left">${ICONS.arrowLeft}</button>
                  <button class="ptz-btn home" id="btn-cam-home">HOME</button>
                  <button class="ptz-btn" id="btn-cam-right" aria-label="Pan Right">${ICONS.arrowRight}</button>
                  <div></div>
                  <button class="ptz-btn" id="btn-cam-down" aria-label="Tilt Down">${ICONS.arrowDown}</button>
                  <div></div>
                </div>
                <div class="zoom-row">
                  <button class="action-toggle" style="justify-content:center;" id="btn-cam-zoom-out">Zoom Out −</button>
                  <button class="action-toggle" style="justify-content:center;" id="btn-cam-zoom-in">Zoom In +</button>
                </div>
              </div>

              <div class="glass-card">
                <div style="display:flex; justify-content:space-between; align-items:center;">
                  <span style="font-size: 15px; font-weight: 700;">Camera Presets &amp; Privacy</span>
                  <button class="action-toggle" style="padding:8px 12px; font-size:12px;" id="btn-cam-save-mode">Save Preset</button>
                </div>

                <div class="preset-grid">
                  ${CAM_PRESETS.map((p) => `
                    <button class="preset-btn" id="cam-preset-${p.num}" data-preset-join="${p.join}">
                      <div style="font-size:11px; color:var(--accent-blue); font-weight:700;">PRESET ${p.num}</div>
                      <div style="font-size:15px; font-weight:700; color:var(--text-primary); margin-top:4px;">${p.name}</div>
                      <div style="font-size:11px; color:var(--text-secondary); margin-top:2px;">${p.sub}</div>
                    </button>
                  `).join('')}
                </div>

                <div class="cam-preview-box">
                  <div>
                    <div style="font-size:13px; font-weight:700;">Intelligent Framing</div>
                    <div style="font-size:11px; color:var(--text-secondary);">Auto-tracks active speaker</div>
                  </div>
                  <button class="action-toggle" id="btn-cam-autotrack">Auto-Track: ON</button>
                </div>

                <div class="cam-preview-box">
                  <div>
                    <div style="font-size:13px; font-weight:700;">Lens Privacy Shutter</div>
                    <div style="font-size:11px; color:var(--text-secondary);">Physically parks lens away</div>
                  </div>
                  <button class="action-toggle" id="btn-cam-privacy">Shutter: Open</button>
                </div>
              </div>
            </div>
          </section>
        </main>

        <!-- Persistent Right Rail — Apple Vertical Volume Fader -->
        <aside class="right-rail">
          <div class="rail-card volume-card">
            <div class="rail-label">
              <span>Volume</span>
              <span class="rail-value tabular" id="rail-prog-db">-9 dB</span>
            </div>

            <div class="vslider-stage">
              <div class="vslider-scale tabular">
                <span>+10 dB</span>
                <span>0 dB</span>
                <span>-15 dB</span>
                <span>-40 dB</span>
              </div>

              <div class="vslider-track" id="vslider-prog-track" role="slider" aria-label="Program Volume Vertical Slider" aria-valuemin="0" aria-valuemax="65535" aria-valuenow="40632">
                <div class="vslider-fill" id="vslider-prog-fill" style="height: 62%;">
                  <div class="vslider-cap-line"></div>
                </div>
                <div class="vslider-icon">${ICONS.speaker}</div>
              </div>

              <div class="vslider-side-btns">
                <button class="vslider-step" id="rail-prog-up" aria-label="Volume Up">+</button>
                <div class="tabular" style="font-size:11px; font-weight:700; color:var(--text-secondary); text-align:center;" id="rail-prog-pct">62%</div>
                <button class="vslider-step" id="rail-prog-down" aria-label="Volume Down">−</button>
              </div>
            </div>

            <button class="big-mute-btn" id="rail-prog-mute">
              ${ICONS.speaker} <span id="rail-prog-mute-lbl">Mute Audio</span>
            </button>
          </div>

          <div class="rail-card">
            <div class="rail-label">
              <span>Room Microphones</span>
              <span class="rail-value tabular" id="rail-mic-pct">70%</span>
            </div>
            <button class="big-mute-btn" id="rail-mic-mute">
              ${ICONS.mic} <span id="rail-mic-mute-lbl">Mics Live</span>
            </button>
          </div>

          <div class="rail-card">
            <div class="rail-label"><span>Room Status</span></div>
            <div style="font-size:12px; color:var(--text-secondary); display:flex; flex-direction:column; gap:5px;">
              <div>Lighting: <strong style="color:#d97706;" data-serial="lightSceneName">Bright</strong></div>
              <div>Shades: <strong style="color:var(--text-primary);" data-serial="shadeStatus">Fully Open (0%)</strong></div>
              <div>Camera: <strong style="color:var(--accent-blue);" id="rail-cam-short">Preset 1</strong></div>
            </div>
          </div>
        </aside>
      </div>
    </div>

    <!-- CONNECTING / SELF-SIGNED CERT HELPER OVERLAY (Shown only while WebXPanel is awaiting CIP) -->
    <div class="overlay-full hidden" id="overlay-connecting" style="top: 66px; z-index: 50;">
      <div class="progress-box" style="max-width: 540px; text-align: left;">
        <div style="display:flex; align-items:center; gap:12px;">
          <span class="pulse-dot amber" style="width:12px; height:12px;"></span>
          <div style="font-size:19px; font-weight:700; color:var(--text-primary);">Connecting to Crestron Control System...</div>
        </div>
        <div style="font-size:13px; color:var(--text-secondary); margin-top:10px; line-height:1.55;" id="connecting-detail">
          Establishing secure WebSocket (WSS) to port 49200...
        </div>
        <div style="margin-top:16px; padding:14px; border-radius:12px; background:var(--accent-blue-soft); border:1px solid rgba(0,122,255,0.22); font-size:12.5px; color:var(--text-primary); line-height:1.6;">
          <strong style="color:var(--accent-blue-deep);">首次访问提示 (Self-Signed Certificate):</strong><br/>
          Crestron 4-Series / VC-4 的 <code style="font-weight:700;">49200</code> 端口默认使用自签名 HTTPS 证书。若长时间停留在连接中，请点击下方按钮在新标签页点击「高级 → 继续前往」信任证书，然后返回本页刷新即可立即上线。
        </div>
        <div style="display:flex; flex-wrap:wrap; gap:10px; margin-top:18px;">
          <a id="btn-trust-cert" href="#" target="_blank" rel="noopener" class="standby-start-btn" style="padding:11px 18px; font-size:13px; margin-top:0; text-decoration:none; border-radius:12px;">
            1. 信任 49200 端口证书
          </a>
          <button class="btn-secondary" id="btn-retry-conn" style="padding:11px 18px; font-size:13px;">
            2. 刷新重连
          </button>
        </div>
      </div>
    </div>

    <!-- STANDBY WELCOME OVERLAY -->
    <div class="overlay-full" id="overlay-standby">
      <div class="standby-card">
        <div class="brand-mark" style="width:60px; height:60px; border-radius:18px;">${ICONS.logo}</div>
        <div class="standby-clock tabular" id="standby-clock">--:--</div>
        <div class="standby-room" data-serial="roomName">Executive Boardroom A</div>
        <div style="font-size:14px; color:var(--text-secondary);">Crestron 4-Series / VC-4 Room AV Control • Ready for Meeting</div>

        <button class="standby-start-btn" id="btn-standby-start">
          ${ICONS.power} <span>Start Room AV System</span>
        </button>

        <div class="quick-launch-row">
          <button class="quick-pill" data-quick-source="${JOINS.digital.SOURCE_HDMI1}">HDMI 1 — Table</button>
          <button class="quick-pill" data-quick-source="${JOINS.digital.SOURCE_HDMI2}">HDMI 2 — Lectern</button>
          <button class="quick-pill" data-quick-source="${JOINS.digital.SOURCE_HDMI3}">HDMI 3 — Wall Plate</button>
          <button class="quick-pill" data-quick-source="${JOINS.digital.SOURCE_AIRMEDIA}">AirMedia Wireless</button>
          <button class="quick-pill" data-quick-source="${JOINS.digital.SOURCE_TEAMS}">Microsoft Teams</button>
          <button class="quick-pill" data-quick-source="${JOINS.digital.SOURCE_APPLETV}">Apple TV</button>
        </div>
      </div>
    </div>

    <!-- WARMUP / COOLDOWN OVERLAY -->
    <div class="overlay-full hidden" id="overlay-transition">
      <div class="progress-box">
        <div style="font-size:19px; font-weight:700; color:var(--text-primary);" id="transition-title">Warming Up System...</div>
        <div style="font-size:13px; color:var(--text-secondary); margin-top:6px;" data-serial="systemStatus">Initializing 4K Display &amp; Audio DSP</div>
        <div class="progress-track">
          <div class="progress-fill" id="transition-bar" style="width:0%;"></div>
        </div>
        <div class="tabular" style="font-size:12px; color:var(--accent-blue); font-weight:700; margin-top:10px;" id="transition-pct">0%</div>
      </div>
    </div>

    <!-- POWER OFF CONFIRM MODAL -->
    <div class="modal-backdrop hidden" id="modal-poweroff">
      <div class="modal-card">
        <div style="font-size:19px; font-weight:700;">Shut Down Room AV System?</div>
        <p style="font-size:14px; color:var(--text-secondary); line-height:1.5; margin:10px 0 0;">
          This will power off the 4K display, mute program &amp; conference audio, and close the camera privacy shutter.
        </p>
        <div class="modal-actions">
          <button class="btn-secondary" id="btn-poweroff-cancel">Cancel</button>
          <button class="btn-danger" id="btn-poweroff-confirm">Confirm Power Off</button>
        </div>
      </div>
    </div>

    <!-- SYSTEM DIAGNOSTICS MODAL -->
    <div class="modal-backdrop hidden" id="modal-diagnostics">
      <div class="modal-card wide">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <div>
            <div style="font-size:19px; font-weight:700;">System Diagnostics &amp; 4-Series Status</div>
            <div style="font-size:12px; color:var(--text-secondary); margin-top:2px;">Crestron CH5 HTML5 + SIMPL# Pro C# Join Bridge</div>
          </div>
          <button class="btn-secondary" style="padding:8px 14px;" id="btn-diag-close">Close</button>
        </div>

        <div class="diag-grid">
          <div class="diag-item">
            <div class="diag-key">Control Processor</div>
            <div class="diag-val" data-serial="processorInfo">CP4 4-Series</div>
          </div>
          <div class="diag-item">
            <div class="diag-key">Processor IP / WebXPanel IPID</div>
            <div class="diag-val tabular"><span data-serial="processorIp">192.168.1.50</span> • <span id="diag-ipid">0x03</span></div>
          </div>
          <div class="diag-item">
            <div class="diag-key">C# SIMPL# Pro Program</div>
            <div class="diag-val" data-serial="programVersion">BoardroomAV v1.0.0</div>
          </div>
          <div class="diag-item">
            <div class="diag-key">UI Bridge Mode</div>
            <div class="diag-val" id="diag-conn-detail">Local Simulator</div>
          </div>
          <div class="diag-item" style="grid-column: span 2;">
            <div class="diag-key">Display Subsystem</div>
            <div class="diag-val" data-serial="displayInfo">4K Laser Display • Online</div>
          </div>
        </div>
      </div>
    </div>

    <!-- TOAST -->
    <div class="toast" id="toast"></div>
  `;

  /* ==================== CLOCK ==================== */
  const updateClock = () => {
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    const dateStr = now.toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' });
    const elTime = root.querySelector('#clock-time');
    const elDate = root.querySelector('#clock-date');
    const elStandby = root.querySelector('#standby-clock');
    if (elTime) elTime.textContent = timeStr;
    if (elDate) elDate.textContent = dateStr;
    if (elStandby) elStandby.textContent = timeStr;
  };
  updateClock();
  setInterval(updateClock, 1000);

  /* ==================== CONNECTION BADGE ==================== */
  const renderConnStatus = (st) => {
    ui.connStatus = st;
    const dot = root.querySelector('#conn-dot');
    const lbl = root.querySelector('#conn-label');
    const detail = root.querySelector('#diag-conn-detail');
    const ipid = root.querySelector('#diag-ipid');
    if (ipid) ipid.textContent = st.ipId || '0x03';
    if (detail) detail.textContent = st.detail;

    if (st.mode === 'webxpanel-online' || st.mode === 'native') {
      dot.className = 'pulse-dot';
      if (st.mode === 'native') {
        lbl.textContent = 'TSW NATIVE';
      } else if (st.roomId) {
        lbl.textContent = `VC-4 • ${st.roomId} • ${st.ipId}`;
      } else {
        lbl.textContent = `4-SERIES • ${st.ipId}`;
      }
    } else if (st.mode === 'webxpanel-connecting') {
      dot.className = 'pulse-dot amber';
      lbl.textContent = st.roomId ? `CONNECTING ${st.roomId}` : `CONNECTING ${st.ipId}`;
    } else {
      dot.className = 'pulse-dot amber';
      lbl.textContent = 'SIMULATOR';
    }

    const connOverlay = root.querySelector('#overlay-connecting');
    const connDetailEl = root.querySelector('#connecting-detail');
    const trustBtn = root.querySelector('#btn-trust-cert');
    if (connOverlay) {
      connOverlay.classList.toggle('hidden', st.mode !== 'webxpanel-connecting');
      if (connDetailEl) connDetailEl.textContent = st.detail;
      if (trustBtn && st.host) {
        const port = st.port || 49200;
        trustBtn.href = `https://${st.host}:${port}/`;
        trustBtn.textContent = `1. 信任 https://${st.host}:${port} 证书`;
      }
    }
  };
  renderConnStatus(initialConnStatus);

  root.querySelector('#btn-retry-conn')?.addEventListener('click', () => window.location.reload());

  /* ==================== HELPER: METER RENDER ==================== */
  const updateMeter = (containerId, levelU16, isMuted) => {
    const pct = pctFromU16(levelU16);
    const activeCount = Math.round((pct / 100) * 20);
    const segs = root.querySelectorAll(`#${containerId} .meter-seg`);
    segs.forEach((seg, idx) => {
      seg.className = 'meter-seg';
      if (isMuted) {
        if (idx < activeCount) seg.classList.add('muted');
      } else if (idx < activeCount) {
        seg.classList.add('lit');
        if (idx >= 17) seg.classList.add('peak');
        else if (idx >= 13) seg.classList.add('high');
      }
    });
  };

  /* ==================== VERTICAL VOLUME FADER INTERACTION ==================== */
  const D = JOINS.digital;
  const A = JOINS.analog;

  const vTrack = root.querySelector('#vslider-prog-track');
  let vDragging = false;
  const updateVerticalFromPointer = (clientY) => {
    const rect = vTrack.getBoundingClientRect();
    const ratio = 1 - Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    const u16 = Math.round(ratio * 65535);
    bridge.sendAnalog(A.PROGRAM_VOLUME, u16);
  };
  vTrack.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    vDragging = true;
    vTrack.setPointerCapture?.(e.pointerId);
    updateVerticalFromPointer(e.clientY);
  });
  vTrack.addEventListener('pointermove', (e) => {
    if (!vDragging) return;
    updateVerticalFromPointer(e.clientY);
  });
  const endVDrag = (e) => {
    if (!vDragging) return;
    vDragging = false;
    vTrack.releasePointerCapture?.(e.pointerId);
  };
  vTrack.addEventListener('pointerup', endVDrag);
  vTrack.addEventListener('pointercancel', endVDrag);

  /* ==================== OUTBOUND UI -> CRESTRON EVENTS ==================== */
  root.querySelector('#btn-standby-start').addEventListener('click', () => bridge.pulseDigital(D.SYSTEM_POWER_ON));
  root.querySelectorAll('[data-quick-source]').forEach((btn) => {
    btn.addEventListener('click', () => bridge.pulseDigital(btn.dataset.quickSource));
  });

  root.querySelector('#btn-power-off').addEventListener('click', () => bridge.pulseDigital(D.SYSTEM_POWER_OFF_REQUEST));
  root.querySelector('#btn-poweroff-cancel').addEventListener('click', () => bridge.pulseDigital(D.SYSTEM_POWER_OFF_CANCEL));
  root.querySelector('#btn-poweroff-confirm').addEventListener('click', () => bridge.pulseDigital(D.SYSTEM_POWER_OFF_CONFIRM));

  root.querySelector('#nav-presentation').addEventListener('click', () => bridge.pulseDigital(D.NAV_PRESENTATION));
  root.querySelector('#nav-audio').addEventListener('click', () => bridge.pulseDigital(D.NAV_AUDIO));
  root.querySelector('#nav-environment').addEventListener('click', () => bridge.pulseDigital(D.NAV_ENVIRONMENT));
  root.querySelector('#nav-camera').addEventListener('click', () => bridge.pulseDigital(D.NAV_CAMERA));

  let localDiagOpen = false;
  const toggleDiag = () => {
    localDiagOpen = !localDiagOpen;
    root.querySelector('#modal-diagnostics').classList.toggle('hidden', !localDiagOpen);
    bridge.pulseDigital(D.DIAGNOSTICS_MODAL_TOGGLE);
  };
  root.querySelector('#nav-diagnostics').addEventListener('click', toggleDiag);
  root.querySelector('#btn-conn-status').addEventListener('click', toggleDiag);
  root.querySelector('#btn-diag-close').addEventListener('click', toggleDiag);

  root.querySelectorAll('[data-source-join]').forEach((btn) => {
    btn.addEventListener('click', () => bridge.pulseDigital(btn.dataset.sourceJoin));
  });

  root.querySelector('#btn-video-mute').addEventListener('click', () => bridge.pulseDigital(D.DISPLAY_VIDEO_MUTE));
  root.querySelector('#btn-display-freeze').addEventListener('click', () => bridge.pulseDigital(D.DISPLAY_FREEZE));

  // Audio sliders & hold buttons
  const bindSlider = (selector, analogJoin) => {
    const el = root.querySelector(selector);
    el.addEventListener('input', () => bridge.sendAnalog(analogJoin, Number(el.value)));
  };
  bindSlider('#slider-prog-main', A.PROGRAM_VOLUME);
  bindSlider('#slider-mic-main', A.MIC_VOLUME);
  bindSlider('#slider-light-front', A.LIGHT_ZONE_FRONT);
  bindSlider('#slider-light-table', A.LIGHT_ZONE_TABLE);
  bindSlider('#slider-light-perimeter', A.LIGHT_ZONE_PERIMETER);

  bindHoldButton(root.querySelector('#btn-prog-up'), (s) => bridge.sendDigital(D.PROGRAM_VOL_UP, s));
  bindHoldButton(root.querySelector('#btn-prog-down'), (s) => bridge.sendDigital(D.PROGRAM_VOL_DOWN, s));
  bindHoldButton(root.querySelector('#rail-prog-up'), (s) => bridge.sendDigital(D.PROGRAM_VOL_UP, s));
  bindHoldButton(root.querySelector('#rail-prog-down'), (s) => bridge.sendDigital(D.PROGRAM_VOL_DOWN, s));
  bindHoldButton(root.querySelector('#btn-mic-up'), (s) => bridge.sendDigital(D.MIC_VOL_UP, s));
  bindHoldButton(root.querySelector('#btn-mic-down'), (s) => bridge.sendDigital(D.MIC_VOL_DOWN, s));

  root.querySelector('#btn-prog-mute-main').addEventListener('click', () => bridge.pulseDigital(D.PROGRAM_MUTE_TOGGLE));
  root.querySelector('#rail-prog-mute').addEventListener('click', () => bridge.pulseDigital(D.PROGRAM_MUTE_TOGGLE));
  root.querySelector('#btn-mic-mute-main').addEventListener('click', () => bridge.pulseDigital(D.MIC_MUTE_TOGGLE));
  root.querySelector('#rail-mic-mute').addEventListener('click', () => bridge.pulseDigital(D.MIC_MUTE_TOGGLE));

  // Lighting & Shades
  root.querySelectorAll('[data-scene-join]').forEach((btn) => {
    btn.addEventListener('click', () => bridge.pulseDigital(btn.dataset.sceneJoin));
  });
  root.querySelector('#btn-shade-open').addEventListener('click', () => bridge.pulseDigital(D.SHADES_OPEN));
  root.querySelector('#btn-shade-half').addEventListener('click', () => bridge.pulseDigital(D.SHADES_HALF));
  root.querySelector('#btn-shade-stop').addEventListener('click', () => bridge.pulseDigital(D.SHADES_STOP));
  root.querySelector('#btn-shade-close').addEventListener('click', () => bridge.pulseDigital(D.SHADES_CLOSE));

  // Camera PTZ
  bindHoldButton(root.querySelector('#btn-cam-up'), (s) => bridge.sendDigital(D.CAMERA_UP, s));
  bindHoldButton(root.querySelector('#btn-cam-down'), (s) => bridge.sendDigital(D.CAMERA_DOWN, s));
  bindHoldButton(root.querySelector('#btn-cam-left'), (s) => bridge.sendDigital(D.CAMERA_LEFT, s));
  bindHoldButton(root.querySelector('#btn-cam-right'), (s) => bridge.sendDigital(D.CAMERA_RIGHT, s));
  bindHoldButton(root.querySelector('#btn-cam-zoom-in'), (s) => bridge.sendDigital(D.CAMERA_ZOOM_IN, s));
  bindHoldButton(root.querySelector('#btn-cam-zoom-out'), (s) => bridge.sendDigital(D.CAMERA_ZOOM_OUT, s));
  root.querySelector('#btn-cam-home').addEventListener('click', () => bridge.pulseDigital(D.CAMERA_HOME));
  root.querySelector('#btn-cam-autotrack').addEventListener('click', () => bridge.pulseDigital(D.CAMERA_AUTO_TRACK_TOGGLE));
  root.querySelector('#btn-cam-privacy').addEventListener('click', () => bridge.pulseDigital(D.CAMERA_PRIVACY_TOGGLE));
  root.querySelector('#btn-cam-save-mode').addEventListener('click', () => bridge.pulseDigital(D.CAMERA_SAVE_MODE_TOGGLE));
  root.querySelectorAll('[data-preset-join]').forEach((btn) => {
    btn.addEventListener('click', () => bridge.pulseDigital(btn.dataset.presetJoin));
  });

  /* ==================== INBOUND CRESTRON FEEDBACK -> UI ==================== */
  const stateCache = {
    warming: false,
    cooling: false,
    progLevel: 40632,
    progMuted: false,
    micLevel: 45874,
    micMuted: false,
  };

  const syncTransitionOverlay = () => {
    const ov = root.querySelector('#overlay-transition');
    const title = root.querySelector('#transition-title');
    if (stateCache.warming || stateCache.cooling) {
      ov.classList.remove('hidden');
      title.textContent = stateCache.warming ? 'Warming Up Boardroom AV...' : 'Shutting Down Room AV...';
    } else {
      ov.classList.add('hidden');
    }
  };

  bridge.subscribeDigital(D.SYSTEM_STANDBY_FB, (isStandby) => {
    root.querySelector('#overlay-standby').classList.toggle('hidden', !isStandby);
  });

  bridge.subscribeDigital(D.SYSTEM_WARMING_UP_FB, (val) => {
    stateCache.warming = val;
    syncTransitionOverlay();
  });

  bridge.subscribeDigital(D.SYSTEM_COOLING_DOWN_FB, (val) => {
    stateCache.cooling = val;
    syncTransitionOverlay();
  });

  bridge.subscribeAnalog(A.POWER_TRANSITION_PROGRESS, (val) => {
    const pct = pctFromU16(val);
    root.querySelector('#transition-bar').style.width = `${pct}%`;
    root.querySelector('#transition-pct').textContent = `${pct}%`;
  });

  bridge.subscribeDigital(D.SYSTEM_POWER_OFF_REQUEST, (visible) => {
    root.querySelector('#modal-poweroff').classList.toggle('hidden', !visible);
  });

  bridge.subscribeDigital(D.DIAGNOSTICS_MODAL_TOGGLE, (visible) => {
    if (ui.connStatus?.mode !== 'webxpanel-connecting') {
      localDiagOpen = visible;
      root.querySelector('#modal-diagnostics').classList.toggle('hidden', !visible);
    }
  });

  // Tabs (guarantee at least Presentation tab remains visible if all joins initially false)
  const tabState = { presentation: true, audio: false, environment: false, camera: false };
  const syncTabsDom = () => {
    const anyActive = Object.values(tabState).some(Boolean);
    const activeName = anyActive
      ? Object.keys(tabState).find((k) => tabState[k])
      : 'presentation';
    for (const name of Object.keys(tabState)) {
      const isAct = name === activeName;
      root.querySelector(`#nav-${name}`).classList.toggle('active', isAct);
      root.querySelector(`#tab-${name}`).classList.toggle('hidden', !isAct);
    }
  };
  const bindTabFb = (join, tabName) => {
    bridge.subscribeDigital(join, (active) => {
      tabState[tabName] = active;
      syncTabsDom();
    });
  };
  bindTabFb(D.NAV_PRESENTATION, 'presentation');
  bindTabFb(D.NAV_AUDIO, 'audio');
  bindTabFb(D.NAV_ENVIRONMENT, 'environment');
  bindTabFb(D.NAV_CAMERA, 'camera');

  // Sources
  SOURCES.forEach((src) => {
    bridge.subscribeDigital(src.join, (active) => {
      const card = root.querySelector(`#src-card-${src.id}`);
      const tag = root.querySelector(`#src-tag-${src.id}`);
      card.classList.toggle('active', active);
      tag.textContent = active ? 'ON DISPLAY' : 'Standby';
      if (src.id === 3) {
        root.querySelector('#airmedia-banner').classList.toggle('hidden', !active);
      }
    });
  });

  bridge.subscribeDigital(D.DISPLAY_POWER_FB, (on) => {
    root.querySelector('#display-power-badge').textContent = on ? 'Display: Power ON (4K)' : 'Display: Standby';
  });

  bridge.subscribeDigital(D.DISPLAY_VIDEO_MUTE, (muted) => {
    const btn = root.querySelector('#btn-video-mute');
    btn.classList.toggle('active-warn', muted);
    btn.textContent = muted ? 'Video Muted (Blanked)' : 'Video Mute';
    root.querySelector('#top-source-pill').classList.toggle('muted', muted);
  });

  bridge.subscribeDigital(D.DISPLAY_FREEZE, (frozen) => {
    const btn = root.querySelector('#btn-display-freeze');
    btn.classList.toggle('active-azure', frozen);
    btn.textContent = frozen ? 'Image Frozen' : 'Freeze Image';
  });

  // Audio Feedback (includes vertical Control Center volume fader + -40..+10 dB display)
  const refreshAudioUi = () => {
    const progPct = pctFromU16(stateCache.progLevel);
    const progDbText = progDbLabelFromU16(stateCache.progLevel);

    root.querySelector('#slider-prog-main').value = stateCache.progLevel;
    root.querySelector('#rail-prog-pct').textContent = stateCache.progMuted ? 'MUTED' : `${progPct}%`;
    const railDbEl = root.querySelector('#rail-prog-db');
    railDbEl.textContent = stateCache.progMuted ? 'MUTED' : progDbText;
    railDbEl.classList.toggle('muted', stateCache.progMuted);

    // Update Vertical Volume Fader
    const vFill = root.querySelector('#vslider-prog-fill');
    vFill.style.height = `${progPct}%`;
    vTrack.setAttribute('aria-valuenow', String(stateCache.progLevel));
    vTrack.classList.toggle('muted', stateCache.progMuted);
    vTrack.classList.toggle('low-level', progPct < 18);

    updateMeter('meter-prog', stateCache.progLevel, stateCache.progMuted);

    root.querySelector('#btn-prog-mute-main').classList.toggle('muted', stateCache.progMuted);
    root.querySelector('#rail-prog-mute').classList.toggle('muted', stateCache.progMuted);
    root.querySelector('#lbl-prog-mute-main').textContent = stateCache.progMuted ? 'Program Audio MUTED' : 'Program Audio Active';
    root.querySelector('#rail-prog-mute-lbl').textContent = stateCache.progMuted ? 'Unmute Audio' : 'Mute Audio';
    root.querySelector('#audio-prog-readout').classList.toggle('muted', stateCache.progMuted);

    const micPct = pctFromU16(stateCache.micLevel);
    root.querySelector('#slider-mic-main').value = stateCache.micLevel;
    const railMicEl = root.querySelector('#rail-mic-pct');
    railMicEl.textContent = stateCache.micMuted ? 'MUTED' : `${micPct}%`;
    railMicEl.classList.toggle('muted', stateCache.micMuted);
    updateMeter('meter-mic', stateCache.micLevel, stateCache.micMuted);

    root.querySelector('#btn-mic-mute-main').classList.toggle('muted', stateCache.micMuted);
    root.querySelector('#rail-mic-mute').classList.toggle('muted', stateCache.micMuted);
    root.querySelector('#lbl-mic-mute-main').textContent = stateCache.micMuted ? 'Microphones MUTED' : 'Microphones Live';
    root.querySelector('#rail-mic-mute-lbl').textContent = stateCache.micMuted ? 'Mics MUTED' : 'Mics Live';
    root.querySelector('#audio-mic-readout').classList.toggle('muted', stateCache.micMuted);
  };

  bridge.subscribeAnalog(A.PROGRAM_VOLUME, (v) => { stateCache.progLevel = v; refreshAudioUi(); });
  bridge.subscribeDigital(D.PROGRAM_MUTE_TOGGLE, (m) => { stateCache.progMuted = m; refreshAudioUi(); });
  bridge.subscribeAnalog(A.MIC_VOLUME, (v) => { stateCache.micLevel = v; refreshAudioUi(); });
  bridge.subscribeDigital(D.MIC_MUTE_TOGGLE, (m) => { stateCache.micMuted = m; refreshAudioUi(); });

  // Lighting & Shades Feedback
  LIGHT_SCENES.forEach((sc) => {
    bridge.subscribeDigital(sc.join, (active) => {
      root.querySelector(`#scene-${sc.key}`).classList.toggle('active', active);
    });
  });

  bridge.subscribeAnalog(A.LIGHT_ZONE_FRONT, (v) => {
    root.querySelector('#slider-light-front').value = v;
    root.querySelector('#pct-light-front').textContent = `${pctFromU16(v)}%`;
  });
  bridge.subscribeAnalog(A.LIGHT_ZONE_TABLE, (v) => {
    root.querySelector('#slider-light-table').value = v;
    root.querySelector('#pct-light-table').textContent = `${pctFromU16(v)}%`;
  });
  bridge.subscribeAnalog(A.LIGHT_ZONE_PERIMETER, (v) => {
    root.querySelector('#slider-light-perimeter').value = v;
    root.querySelector('#pct-light-perimeter').textContent = `${pctFromU16(v)}%`;
  });

  bridge.subscribeAnalog(A.SHADE_POSITION, (v) => {
    root.querySelector('#shade-curtain').style.height = `${pctFromU16(v)}%`;
  });
  bridge.subscribeDigital(D.SHADES_OPEN, (a) => root.querySelector('#btn-shade-open').classList.toggle('active', a));
  bridge.subscribeDigital(D.SHADES_HALF, (a) => root.querySelector('#btn-shade-half').classList.toggle('active', a));
  bridge.subscribeDigital(D.SHADES_CLOSE, (a) => root.querySelector('#btn-shade-close').classList.toggle('active', a));

  // Camera Feedback
  CAM_PRESETS.forEach((p) => {
    bridge.subscribeDigital(p.join, (active) => {
      root.querySelector(`#cam-preset-${p.num}`).classList.toggle('active', active);
      if (active) {
        root.querySelector('#rail-cam-short').textContent = `Preset ${p.num} (${p.name})`;
      }
    });
  });

  bridge.subscribeDigital(D.CAMERA_SAVE_MODE_TOGGLE, (armed) => {
    const btn = root.querySelector('#btn-cam-save-mode');
    btn.classList.toggle('active-warn', armed);
    btn.textContent = armed ? 'Select Preset to Save...' : 'Save Preset';
    root.querySelectorAll('.preset-btn').forEach((el) => el.classList.toggle('save-armed', armed));
  });

  bridge.subscribeDigital(D.CAMERA_AUTO_TRACK_TOGGLE, (on) => {
    const btn = root.querySelector('#btn-cam-autotrack');
    btn.classList.toggle('active-azure', on);
    btn.textContent = on ? 'Auto-Track: ON' : 'Auto-Track: OFF';
  });

  bridge.subscribeDigital(D.CAMERA_PRIVACY_TOGGLE, (closed) => {
    const btn = root.querySelector('#btn-cam-privacy');
    btn.classList.toggle('active-warn', closed);
    btn.textContent = closed ? 'Shutter: CLOSED' : 'Shutter: Open';
  });

  // Serial Join Bindings
  const bindSerial = (join, attrName) => {
    bridge.subscribeSerial(join, (txt) => {
      root.querySelectorAll(`[data-serial="${attrName}"]`).forEach((el) => {
        el.textContent = txt;
      });
    });
  };
  const S = JOINS.serial;
  bindSerial(S.ROOM_NAME, 'roomName');
  bindSerial(S.SYSTEM_STATUS_TEXT, 'systemStatus');
  bindSerial(S.ACTIVE_SOURCE_NAME, 'activeSourceName');
  bindSerial(S.ACTIVE_SOURCE_SIGNAL_INFO, 'activeSourceSignal');
  bindSerial(S.AIRMEDIA_ADDRESS, 'airmediaAddress');
  bindSerial(S.AIRMEDIA_PIN, 'airmediaPin');
  bindSerial(S.ACTIVE_LIGHT_SCENE_NAME, 'lightSceneName');
  bindSerial(S.SHADE_STATUS_TEXT, 'shadeStatus');
  bindSerial(S.CAMERA_STATUS_TEXT, 'cameraStatus');
  bindSerial(S.PROCESSOR_INFO, 'processorInfo');
  bindSerial(S.PROCESSOR_IP_ADDRESS, 'processorIp');
  bindSerial(S.PROGRAM_VERSION, 'programVersion');
  bindSerial(S.DISPLAY_INFO, 'displayInfo');

  bridge.subscribeSerial(S.PROGRAM_VOLUME_TEXT, (txt) => {
    root.querySelector('#audio-prog-readout').textContent = txt;
  });
  bridge.subscribeSerial(S.MIC_VOLUME_TEXT, (txt) => {
    root.querySelector('#audio-mic-readout').textContent = txt;
  });

  // Toast Notification
  bridge.subscribeSerial(S.TOAST_NOTIFICATION, (msg) => {
    if (!msg) return;
    const el = root.querySelector('#toast');
    el.textContent = msg;
    el.classList.add('visible');
    clearTimeout(ui.toastTimer);
    ui.toastTimer = setTimeout(() => el.classList.remove('visible'), 2600);
  });

  return { updateConnStatus: renderConnStatus };
}
