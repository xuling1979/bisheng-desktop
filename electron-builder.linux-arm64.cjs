const fs = require('node:fs')
const path = require('node:path')
const { withSherpaOverlay } = require('./scripts/release/sherpa-linux-overlay.cjs')
const build = require('./package.json').build

// UOS 20 (Debian 12 based, glibc 2.28) and other enterprise Linux baselines
// need the sherpa wrapper rebuilt for their own architecture, so the arm64
// build uses the same overlay as x64 but pins the arm64 target package.
//
// The overlay is produced on the deployment baseline itself (see
// scripts/release/build-linux-arm64.mjs), so it is only applied when the
// reviewed rebuild output exists. Without it the published arm64 package is
// used unchanged, which keeps a plain CI build possible but leaves the speech
// addon on the upstream glibc requirement.
const base = {
  ...build,
  // The arm64 CI runner has the same memory budget as the other platforms
  // but a slower compressor; keep the peak packaging footprint small.
  compression: 'normal',
  linux: {
    ...build.linux,
    target: [{ target: 'deb', arch: ['arm64'] }]
  }
}

const overlay = path.join(__dirname, '.build', 'sherpa-linux-arm64', 'rebuild.json')

module.exports = fs.existsSync(overlay) ? withSherpaOverlay(base, 'arm64') : base
