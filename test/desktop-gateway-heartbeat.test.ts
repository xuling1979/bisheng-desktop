import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { composeEntries, loadOverlayPatches } from '@deepseek-ai/dsh-app-boot'
import { projectRoot } from './patch-path'

describe('Desktop gateway heartbeat', () => {
  // The runtime composes the base bundle (which inserts typert-gateway) with
  // the desktop overlay, so the guard has to mirror both layers.
  const base = loadOverlayPatches('test', join(projectRoot, 'node_modules/@deepseek-ai/dsh-base/cordis.patch.yml'))
  const desktop = loadOverlayPatches('test', join(projectRoot, 'build/dsh-desktop.patch.yml'))

  it('widens the gateway WebSocket heartbeat for weak arm64 machines', () => {
    const entries = composeEntries([base, desktop]).filter((entry) => entry.id === 'typert-gateway')
    expect(entries).toHaveLength(1)
    expect(entries[0]).toMatchObject({
      name: '@deepseek-ai/dsh-api-gateway',
      config: { websocketHeartbeatIntervalMs: 15_000 }
    })
  })
})
