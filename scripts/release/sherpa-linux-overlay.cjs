const fs = require('node:fs')
const path = require('node:path')
const { createHash } = require('node:crypto')
const SOURCE_SHA256 = 'b0374cc56dbc186d442ae73d5de743bb092470b640c4c50ce7b029044c0c4fa8'

// The published sherpa-onnx Linux wrapper requires a newer glibc than the
// UOS 20 deployment baseline (glibc 2.28), so the Node-API wrapper is rebuilt
// against that baseline before packaging. The rebuild is per architecture: the
// ELF machine type and the platform package both differ between x64 and
// arm64.
const ARCH_TARGETS = {
  x64: { builderArch: 1, elfMachine: 62, platformPackage: 'sherpa-onnx-linux-x64', output: '.build/sherpa-linux' },
  arm64: { builderArch: 3, elfMachine: 183, platformPackage: 'sherpa-onnx-linux-arm64', output: '.build/sherpa-linux-arm64' }
}

function sherpaTarget(arch) {
  const target = ARCH_TARGETS[arch]
  if (!target) throw new Error('Unsupported sherpa overlay architecture: ' + arch)
  return target
}

function verifySherpaOverlay(projectDir, arch = 'x64') {
  const target = sherpaTarget(arch)
  const directory = path.join(projectDir, target.output)
  const metadata = JSON.parse(fs.readFileSync(path.join(directory, 'rebuild.json'), 'utf8'))
  if (metadata.version !== '1.13.8' || metadata.sourceSha256 !== SOURCE_SHA256) throw new Error('Unreviewed sherpa overlay source/version')
  const addon = fs.readFileSync(path.join(directory, 'sherpa-onnx.node'))
  if (createHash('sha256').update(addon).digest('hex') !== metadata.addonSha256) throw new Error('Sherpa overlay SHA256 mismatch')
  if (addon.length < 20 || addon.readUInt32BE(0) !== 0x7f454c46 || addon[4] !== 2 || addon.readUInt16LE(18) !== target.elfMachine) {
    throw new Error('Sherpa overlay must be ELF Linux ' + arch)
  }
  const installed = JSON.parse(fs.readFileSync(path.join(projectDir, 'node_modules', target.platformPackage, 'package.json'), 'utf8'))
  if (installed.version !== metadata.version) throw new Error('Sherpa overlay does not match installed platform package')
}

function withSherpaOverlay(base, arch = 'x64') {
  const target = sherpaTarget(arch)
  return { ...base,
    files: [...base.files, `!node_modules/${target.platformPackage}/sherpa-onnx.node`,
      { from: target.output, to: `node_modules/${target.platformPackage}`, filter: ['sherpa-onnx.node'] }],
    beforePack: async context => {
      if (context.electronPlatformName !== 'linux' || context.arch !== target.builderArch) {
        throw new Error('Sherpa overlay config requires Linux ' + arch)
      }
      if (base.beforePack) {
        const original = typeof base.beforePack === 'function' ? base.beforePack : require(path.resolve(context.packager.projectDir, base.beforePack))
        await original(context)
      }
      verifySherpaOverlay(context.packager.projectDir, arch)
    }
  }
}
module.exports = { verifySherpaOverlay, withSherpaOverlay, sherpaTarget }
