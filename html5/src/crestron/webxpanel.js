/**
 * Crestron CH5 WebXPanel initializer for BOTH 4-Series Hardware AND Crestron Virtual Control (VC-4).
 *
 * - Inside a physical TSW-x70 / Crestron App container: runsInContainerApp() is true,
 *   so native CrComLib handles CIP directly without WebXPanel.
 * - Hosted on a 4-Series Processor (https://<ip>/BoardroomAV/):
 *   WebXPanel connects via WSS (port 49200) to XpanelForHtml5 at IP ID 0x03.
 * - Hosted on Crestron VC-4 (http(s)://<vc4-ip>/VirtualControl/Rooms/<ROOM_ID>/XPanel/ or /VirtualControl/<ROOM_ID>/XPanel/):
 *   Automatically extracts `roomId` from the VC-4 URL path (or ?roomId= query param / project-config.json)
 *   and connects via WSS (port 49200) to that VC-4 room instance!
 */
export async function initCrestronWebXPanel(onStatusChange) {
  const status = {
    mode: 'simulator', // 'native' | 'webxpanel-connecting' | 'webxpanel-online' | 'simulator'
    host: window.location.hostname || '127.0.0.1',
    ipId: '0x03',
    port: 49200,
    roomId: '',
    cipConnected: false,
    wsConnected: false,
    detail: 'Local AV Simulator',
  };

  // Bind required Crestron native bridge callbacks onto window before WebXPanel initializes
  const CrComLib = window.CrComLib;
  if (CrComLib) {
    window.bridgeReceiveIntegerFromNative = CrComLib.bridgeReceiveIntegerFromNative;
    window.bridgeReceiveBooleanFromNative = CrComLib.bridgeReceiveBooleanFromNative;
    window.bridgeReceiveStringFromNative = CrComLib.bridgeReceiveStringFromNative;
    window.bridgeReceiveObjectFromNative = CrComLib.bridgeReceiveObjectFromNative;
  }

  // Load project-config.json (relative path works on both 4-Series & VC-4 subpaths)
  try {
    const res = await fetch('./config/project-config.json');
    if (res.ok) {
      const cfg = await res.json();
      const cs = cfg?.config?.controlSystem;
      if (cs?.ipId) status.ipId = cs.ipId;
      if (cs?.host) status.host = cs.host;
      if (cs?.port) status.port = cs.port;
      if (cs?.roomId) status.roomId = cs.roomId;
    }
  } catch {
    // Fallback to defaults if config file unavailable
  }

  // Auto-detect VC-4 roomId from VC-4 hosted pathname:
  // e.g. /VirtualControl/Rooms/BOARDROOMA/XPanel/index.html or /VirtualControl/BOARDROOMA/XPanel/index.html
  const vc4PathMatch = window.location.pathname.match(/\/VirtualControl\/(?:Rooms\/)?([^/]+)\//i);
  if (vc4PathMatch && vc4PathMatch[1] && !['config', 'webui'].includes(vc4PathMatch[1].toLowerCase())) {
    status.roomId = decodeURIComponent(vc4PathMatch[1]);
  }

  // Allow URL query overrides: ?host=192.168.128.128&ipId=0x03&roomId=BOARDROOMA&port=49200&authtoken=...&demo=1
  const params = new URLSearchParams(window.location.search);
  const forceDemo = params.get('demo') === '1';
  if (params.get('host')) status.host = params.get('host');
  if (params.get('ipId')) status.ipId = params.get('ipId');
  if (params.get('roomId')) status.roomId = params.get('roomId');
  if (params.get('port')) status.port = Number(params.get('port')) || 49200;
  const authToken = params.get('authtoken') || params.get('token') || '';

  const wxpModule = window.WebXPanel;
  const inContainer = Boolean(wxpModule && typeof wxpModule.runsInContainerApp === 'function' && wxpModule.runsInContainerApp());

  if (inContainer && !forceDemo) {
    status.mode = 'native';
    status.cipConnected = true;
    status.detail = 'Native Crestron Panel Bridge';
    onStatusChange?.({ ...status });
    return status;
  }

  // On localhost without explicit ?host=<processor>, default cleanly to Local Simulator
  const isLocalPreview =
    ['localhost', '127.0.0.1', ''].includes(window.location.hostname) &&
    !params.get('host');

  if (forceDemo || isLocalPreview || !wxpModule || typeof wxpModule.getWebXPanel !== 'function') {
    status.mode = 'simulator';
    status.detail = 'Offline Demo Simulator (Ready for 4-Series / VC-4 IPID ' + status.ipId + ')';
    onStatusChange?.({ ...status });
    return status;
  }

  try {
    const { WebXPanel, isActive, WebXPanelEvents } = wxpModule.getWebXPanel(true);
    if (!isActive) {
      status.mode = 'native';
      status.cipConnected = true;
      status.detail = 'Native Crestron Bridge';
      onStatusChange?.({ ...status });
      return status;
    }

    const roomTag = status.roomId ? ` • Room ${status.roomId}` : '';
    status.mode = 'webxpanel-connecting';
    status.detail = `Connecting to ${status.host}:${status.port} (IPID ${status.ipId}${roomTag})...`;
    onStatusChange?.({ ...status });

    WebXPanel.addEventListener(WebXPanelEvents.CONNECT_WS, () => {
      status.wsConnected = true;
      status.detail = `WebSocket open (${status.host}:${status.port}), awaiting CIP${roomTag}...`;
      onStatusChange?.({ ...status });
    });

    WebXPanel.addEventListener(WebXPanelEvents.CONNECT_CIP, () => {
      status.cipConnected = true;
      status.mode = 'webxpanel-online';
      status.detail = `${status.roomId ? 'VC-4 Online' : '4-Series Online'} • ${status.host} • IPID ${status.ipId}${roomTag}`;
      onStatusChange?.({ ...status });
    });

    WebXPanel.addEventListener(WebXPanelEvents.DISCONNECT_CIP, () => {
      status.cipConnected = false;
      status.mode = 'webxpanel-connecting';
      status.detail = `CIP Disconnected • Reconnecting (${status.ipId}${roomTag})...`;
      onStatusChange?.({ ...status });
    });

    WebXPanel.addEventListener(WebXPanelEvents.DISCONNECT_WS, () => {
      status.wsConnected = false;
      status.cipConnected = false;
      status.mode = 'webxpanel-connecting';
      status.detail = `WebSocket Disconnected • ${status.host}:${status.port}`;
      onStatusChange?.({ ...status });
    });

    const configuration = {
      host: status.host,
      ipId: status.ipId,
      port: status.port,
    };
    if (status.roomId) {
      configuration.roomId = status.roomId;
    }
    if (authToken) {
      configuration.authToken = authToken;
    } else if (params.get('tokenUrl')) {
      configuration.tokenUrl = params.get('tokenUrl');
    } else if (window.location.protocol === 'http:') {
      // On HTTP-only VC-4 servers (port 443 disabled, unauthenticated WSS on 49200),
      // WebXPanel v2.8.0 otherwise tries https://<host>/cws/websocket/getWebSocketToken and aborts CONNECT_WS.
      // Serving an empty 200 OK token over HTTP lets WebXPanel proceed directly to wss://<host>:49200.
      configuration.tokenUrl = new URL('./config/empty-token.txt', window.location.href).href;
    }

    WebXPanel.initialize(configuration);
  } catch (err) {
    console.warn('[BoardroomAV] WebXPanel init fell back to simulator:', err);
    status.mode = 'simulator';
    status.detail = 'Simulator Fallback';
    onStatusChange?.({ ...status });
  }

  return status;
}
