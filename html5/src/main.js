import './styles/main.css';
import { initCrestronWebXPanel } from './crestron/webxpanel.js';
import { CrestronBridge } from './crestron/bridge.js';
import { mountBoardroomApp } from './ui/app.js';

async function bootstrap() {
  const root = document.getElementById('app');
  const bridge = new CrestronBridge();
  let appHandle = null;

  const connStatus = await initCrestronWebXPanel((updatedStatus) => {
    const useSim = updatedStatus.mode === 'simulator';
    bridge.setMode(useSim);
    if (appHandle) {
      appHandle.updateConnStatus(updatedStatus);
    }
  });

  bridge.setMode(connStatus.mode === 'simulator');
  appHandle = mountBoardroomApp(root, bridge, connStatus);
}

bootstrap();
