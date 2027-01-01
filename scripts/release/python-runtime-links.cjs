// Python standalone ships a fixed set of relative aliases (bin/python, the
// libpython soname link, the pkgconfig files and the man page). The runtime
// manifest accepts exactly those links and rejects every other one.
//
// The aliases differ per architecture build: the aarch64 payload also carries
// terminfo aliases (share/terminfo/1/1178 and friends) that the x86_64
// payload does not. Those extra links have to be materialised as regular
// files while the payload is prepared, otherwise the packaging gate rejects
// the package with "Unexpected runtime symlink or special file".
const fs = require('node:fs')
const path = require('node:path')

const PYTHON_PAYLOAD = 'office-runtime/primary-runtime/dependencies/python/'

/**
 * The relative aliases the runtime manifest accepts for a non-Windows payload.
 * The paths are relative to the packaged Resources directory.
 */
function pythonAllowedLinks(platform, pythonVersion) {
  if (platform === 'win32') return {}
  const minor = pythonVersion.split('.').slice(0, 2).join('.')
  return {
    [PYTHON_PAYLOAD + 'bin/2to3']: '2to3-' + minor,
    [PYTHON_PAYLOAD + 'share/man/man1/python3.1']: 'python' + minor + '.1',
    [PYTHON_PAYLOAD + 'bin/python']: 'python' + minor,
    [PYTHON_PAYLOAD + 'bin/python3']: 'python' + minor,
    [PYTHON_PAYLOAD + 'bin/python3-config']: 'python' + minor + '-config',
    [PYTHON_PAYLOAD + 'lib/libpython' + minor + '.so']: 'libpython' + minor + '.so.1.0',
    [PYTHON_PAYLOAD + 'lib/pkgconfig/python3.pc']: 'python-' + minor + '.pc',
    [PYTHON_PAYLOAD + 'lib/pkgconfig/python3-embed.pc']: 'python-' + minor + '-embed.pc'
  }
}

/**
 * Replace every symlink below `root` that is not part of the accepted alias
 * set with a regular copy of its target. Links whose target is missing are
 * removed, because a dangling link would break the packaged payload.
 *
 * `root` is the Python payload directory; the alias set is keyed by the
 * packaged path, so the prefix is stripped before the comparison.
 */
function materialiseUnexpectedLinks(root, allowedLinks, prefix = PYTHON_PAYLOAD) {
  const materialised = []
  const walk = directory => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const physical = path.join(directory, entry.name)
      if (entry.isSymbolicLink()) {
        const relative = prefix + path.relative(root, physical).split(path.sep).join('/')
        if (Object.hasOwn(allowedLinks, relative)) continue
        let target
        try {
          target = fs.realpathSync(physical)
        } catch {
          fs.unlinkSync(physical)
          materialised.push(relative + ' (dangling link removed)')
          continue
        }
        if (!fs.statSync(target).isFile()) continue
        fs.unlinkSync(physical)
        fs.copyFileSync(target, physical)
        materialised.push(relative)
        continue
      }
      if (entry.isDirectory()) walk(physical)
    }
  }
  walk(root)
  return materialised
}

module.exports = { PYTHON_PAYLOAD, pythonAllowedLinks, materialiseUnexpectedLinks }
