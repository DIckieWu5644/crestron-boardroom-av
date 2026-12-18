import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Copies official Crestron UMD bundles (including WebXPanel's Web Worker)
 * into public/vendor so they work cleanly in dev, preview, 4-Series Web Server
 * subpaths (https://<ip>/BoardroomAV/), and TSW touchpanels.
 */
function syncCrestronVendorPlugin() {
  const syncFiles = () => {
    const root = process.cwd();
    const vendorDir = path.join(root, 'public', 'vendor');
    const wxpTargetDir = path.join(vendorDir, 'webxpanel');
    fs.mkdirSync(wxpTargetDir, { recursive: true });

    const crComSrc = path.join(
      root,
      'node_modules',
      '@crestron',
      'ch5-crcomlib',
      'build_bundles',
      'umd',
      'cr-com-lib.js'
    );
    if (fs.existsSync(crComSrc)) {
      fs.copyFileSync(crComSrc, path.join(vendorDir, 'cr-com-lib.js'));
    }

    const wxpSrcDir = path.join(
      root,
      'node_modules',
      '@crestron',
      'ch5-webxpanel',
      'dist',
      'umd'
    );
    if (fs.existsSync(wxpSrcDir)) {
      for (const file of fs.readdirSync(wxpSrcDir)) {
        if (file.endsWith('.js')) {
          let content = fs.readFileSync(path.join(wxpSrcDir, file), 'utf8');
          // Fix Crestron WebXPanel v2.8.0 bug on unauthenticated HTTP-only VC-4 servers:
          // When JWT is empty, omit "Crestron:CSSelf:" so VC-4 accepts Standard Connection (status 0x00)
          // instead of rejecting with "Rejected with master list entry" (status 0x02).
          // When a real JWT is present (HTTPS 4-Series / Auth VC-4), behavior is 100% unchanged.
          content = content.replace(
            'n=Ee.jwt,i="Crestron:"+Ee.tokenSource+":"+n,o=i.length',
            'n=Ee.jwt,i=n?"Crestron:"+Ee.tokenSource+":"+n:"",o=i.length'
          );
          content = content.replace(
            'n=Ee.jwt,i=\\x22Crestron:\\x22+Ee.tokenSource+\\x22:\\x22+n,o=i.length',
            'n=Ee.jwt,i=n?\\x22Crestron:\\x22+Ee.tokenSource+\\x22:\\x22+n:\\x22\\x22,o=i.length'
          );
          fs.writeFileSync(path.join(wxpTargetDir, file), content, 'utf8');
        }
      }
    }
  };

  return {
    name: 'sync-crestron-vendor',
    buildStart() {
      syncFiles();
    },
    configureServer() {
      syncFiles();
    }
  };
}

export default defineConfig({
  // Relative base path is REQUIRED for Crestron 4-Series Web Server hosting and TSW panels
  base: './',
  plugins: [syncCrestronVendorPlugin()],
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    emptyOutDir: true,
    sourcemap: false,
    target: 'es2020'
  }
});
