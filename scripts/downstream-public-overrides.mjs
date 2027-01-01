// Explicitly reviewed public files carried by the downstream product branch.
// The blob ids make this an exact allowlist. Any local edit requires a new
// review entry instead of silently weakening the upstream boundary gate.
export const PUBLIC_OVERRIDES = [
  { file: 'ops/ci/desktop-artifacts.mjs', oid: '79267027bec4160d9677d2f1e2625823ab85b3c3', reason: 'Linux deb artifact inventory for the arm64 build' },
  { file: 'scripts/release/python-runtime-links.cjs', oid: 'ac4e2dcb79eca2af80b1584eb5c83baaff2e7f8a', reason: 'shared python runtime alias set for the packaged payload' },
  { file: '.github/workflows/linux-arm64.yml', oid: '8bf3845be60ef7ca206af96a907db55289057771', reason: 'arm64 Debian package build for the UOS deployment baseline' },
  { file: 'cordis.yml', oid: '85a037023111579a8c3f0ec80ef720ba52f5f776', reason: 'enterprise runtime composition' },
  { file: 'docs/desktop-deep-links.md', oid: '28d640560366021e4b2f1cca57eb42bc4e114392', reason: 'downstream deep-link contract' },
  { file: 'docs/desktop-product-identity.md', oid: 'd0764cc748db650fca5e3bab674a88f69230c7c9', reason: 'upstream candidate: configurable product deep-link protocol documentation' },
  { file: 'docs/enterprise-workbench-offline-install.md', oid: '6398c7ad1b65465b4817a26985b52da765b2b7ad', reason: 'enterprise workbench install guide' },
  { file: 'packages/dsh-desktop-workbenches/client.js', oid: '0e89720ae31bc85c863a170a57c51375fecb3763', reason: 'downstream workbench UI integration; F009 "make my workbench" opens a conversation with the cloud workbench guide' },
  { file: 'scripts/office-runtime/lock.json', oid: '7737d5721c922f792bb2297a1f995b6e8fc6f32b', reason: 'arm64 office runtime payload for the UOS deployment baseline' },
  { file: 'scripts/office-runtime/prepare.mjs', oid: 'cf6cde1c5a83ed80d2509706377ed29041bb9a3f', reason: 'arm64 python payload link materialisation during preparation' },
  { file: 'scripts/release/rebuild-sherpa-linux.mjs', oid: 'd0c4e6aa0fb80144b4a3a812bdf9f5beb9ad5588', reason: 'arm64 sherpa wrapper rebuild against the deployment glibc baseline' },
  { file: 'scripts/release/runtime-requirements.cjs', oid: '3bbc008f80da0d3915766cfa67c84235eaa6c49c', reason: 'linux-arm64 runtime target' },
  { file: 'scripts/release/sherpa-linux-overlay.cjs', oid: 'f38a394c4f3a15efb8349a6e51df03edf6512713', reason: 'architecture aware sherpa overlay' },
  { file: 'src/main/shell/deep-links.ts', oid: '773bac89cc2bb952c2c7098fb2d5ec77eca3d12b', reason: 'enterprise deep-link routing' },
  { file: 'src/main/shell/product-identity.ts', oid: 'cb05239f6d749634d4be2fb74e2a99debdc0cc45', reason: 'upstream candidate: configurable product deep-link protocol scheme' },
  { file: 'test/desktop-gateway-heartbeat.test.ts', oid: 'bc9efc849149d9f138c9baa61410a8d2dd6351ea', reason: 'gateway heartbeat override coverage for weak arm64 machines' },
  { file: 'test/linux-packaging.test.ts', oid: 'e1dd535053182f68c9fb16b3e689b5ec5ac104cc', reason: 'BISHENG Linux packaging coverage' },
  { file: 'test/office-runtime.test.mjs', oid: 'd093773f071f65519f14c5b9212fb72373cbfcac', reason: 'arm64 office runtime target coverage' },
  { file: 'test/packaged-layout.test.mjs', oid: 'a600a0d3a071fcc42cd2c7d0398c248c0e19cc34', reason: 'BISHENG package layout coverage' },
  { file: 'test/release-ci-scheduling.test.mjs', oid: '262f34b86b6f935984b419842d16a516724cc428', reason: 'BISHENG release names and no pull-request release trigger' },
  { file: 'test/release-publish-recovery.test.mjs', oid: '276d9d3d771ed90e25a1b6a9b190f9b4f2ce97fe', reason: 'linux-arm64 publish gating coverage' },
  { file: 'test/shell/deep-links.test.ts', oid: '804387cceb609ee3d3f5cbdf6afcf5a87e5275ec', reason: 'enterprise deep-link regression coverage' },
  { file: 'test/shell/product-identity.test.ts', oid: '0638a19805e219cbe07d406fe4120ee770c8323a', reason: 'upstream candidate: product protocol scheme regression coverage' },
  { file: 'test/shell/rc4-product-boundaries.test.ts', oid: '67f7ff3c854d4b9dc6ea86c995e455e96c9e96d3', reason: 'BISHENG application update feed regression coverage' },
  { file: 'test/sherpa-linux-overlay.test.mjs', oid: 'ac12a89f4fcf3e6b0d0158a15dc21f997574c53d', reason: 'arm64 sherpa overlay coverage' },
  { file: 'test/workbench-client.test.mjs', oid: '407fb7ac1d2720f1376a7b8d82a2f25fad368c84', reason: 'downstream workbench regression coverage, incl. the F009 make-my-workbench entry' },
  { file: 'test/workspace-unread-patch.test.ts', oid: 'bf6ca467dd8faa8dbb39b77e631077de87d8ada5', reason: 'downstream workspace regression coverage' }
]

export const PUBLIC_OVERRIDE_BY_FILE = new Map(PUBLIC_OVERRIDES.map(entry => [entry.file, entry]))
