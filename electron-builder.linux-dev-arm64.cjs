const fs = require('node:fs')
const path = require('node:path')
const { withSherpaOverlay } = require('./scripts/release/sherpa-linux-overlay.cjs')
const development = require('./electron-builder.dev.cjs')

// See electron-builder.linux-arm64.cjs: the reviewed sherpa rebuild is applied
// when it exists for this architecture.
const base = {
  ...development,
  linux: {
    ...development.linux,
    target: [{ target: 'deb', arch: ['arm64'] }]
  }
}

const overlay = path.join(__dirname, '.build', 'sherpa-linux-arm64', 'rebuild.json')

module.exports = fs.existsSync(overlay) ? withSherpaOverlay(base, 'arm64') : base
