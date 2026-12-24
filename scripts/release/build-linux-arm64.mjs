import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Build the BISHENG desktop package for Linux arm64 on the deployment
 * baseline itself.
 *
 * The published sherpa-onnx Linux wrapper requires a newer glibc than the UOS
 * 20 baseline (glibc 2.28), so the Node-API wrapper is rebuilt on the target
 * machine and overlaid before packaging. The rebuild is only reproducible on
 * the deployment baseline, therefore this script is meant to run on the UOS
 * arm64 machine rather than on a CI runner.
 *
 * Usage:
 *   node scripts/release/build-linux-arm64.mjs [--skip-sherpa] [--dev]
 */

const SHERPA_VERSION = '1.13.8'
const SHERPA_ARCHIVE_URL = `https://codeload.github.com/k2-fsa/sherpa-onnx/tar.gz/refs/tags/v${SHERPA_VERSION}`
const SHERPA_ARCHIVE_SHA256 = 'b0374cc56dbc186d442ae73d5de743bb092470b640c4c50ce7b029044c0c4fa8'

const project = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const build = join(project, '.build')

function run(command, args, options = {}) {
  console.log(`> ${command} ${args.join(' ')}`)
  return execFileSync(command, args, { stdio: 'inherit', cwd: project, ...options })
}

function requireArm64Linux() {
  if (process.platform !== 'linux' || process.arch !== 'arm64') {
    throw new Error(
      'This build must run on native Linux arm64 (the sherpa wrapper is rebuilt against the deployment glibc baseline).'
    )
  }
}

/**
 * Rebuild the sherpa Node-API wrapper against the local toolchain so the
 * packaged addon loads on the deployment baseline.
 */
function rebuildSherpa() {
  const source = join(build, 'sherpa-source')
  const archive = join(build, 'sherpa-source.tar.gz')
  const nodeInclude = join(build, 'node-headers')
  const output = join(build, 'sherpa-linux-arm64')

  if (!existsSync(archive)) {
    console.log('Downloading the reviewed sherpa source archive…')
    run('curl', ['-fsSL', '-o', archive, SHERPA_ARCHIVE_URL])
  }
  const digest = createHash('sha256').update(readFileSync(archive)).digest('hex')
  if (digest !== SHERPA_ARCHIVE_SHA256) {
    throw new Error(`Unexpected sherpa source archive digest: ${digest}`)
  }
  if (!existsSync(source)) {
    mkdirSync(source, { recursive: true })
    run('tar', ['-xzf', archive, '-C', source, '--strip-components=1'])
  }
  if (!existsSync(nodeInclude)) {
    throw new Error(
      'Node headers are required to rebuild the sherpa wrapper. Point --node-include at a directory that contains node_api.h.'
    )
  }

  run('node', [
    'scripts/release/rebuild-sherpa-linux.mjs',
    source,
    nodeInclude,
    output,
    process.env.CXX || 'g++',
    archive
  ])
}

function main() {
  const args = process.argv.slice(2)
  const skipSherpa = args.includes('--skip-sherpa')
  const dev = args.includes('--dev')
  const includeIndex = args.indexOf('--node-include')
  if (includeIndex >= 0) {
    const value = args[includeIndex + 1]
    if (!value) throw new Error('--node-include requires a directory')
    mkdirSync(join(build, 'node-headers'), { recursive: true })
    run('cp', ['-R', `${value}/.`, join(build, 'node-headers')])
  }

  requireArm64Linux()

  // The office runtime is a native payload: it has to be prepared for the
  // machine that builds the package.
  run('npm', ['run', 'office:prepare'])

  if (!skipSherpa) {
    rebuildSherpa()
  } else {
    console.warn('Skipping the sherpa rebuild: the published arm64 addon keeps its upstream glibc requirement.')
  }

  run('npm', [dev ? 'run' : 'run', dev ? 'package:dev:linux:arm64' : 'package:linux:arm64'])

  console.log('Linux arm64 package built. Install it on the target system with:')
  console.log('  sudo dpkg -i dist/bisheng-linux-arm64.deb')
}

main()
