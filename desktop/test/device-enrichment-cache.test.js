import { describe, expect, it } from 'vitest'
import {
  createDeviceEnrichmentCache,
  DEVICE_ENRICHMENT_TTL_MS,
} from '../electron/middleware/adb/helpers/device-cache/index.js'

describe('createDeviceEnrichmentCache', () => {
  it('returns undefined for unknown ids', () => {
    const cache = createDeviceEnrichmentCache()
    expect(cache.get('missing')).toBeUndefined()
  })

  it('stores serial permanently and screen size while fresh', () => {
    let now = 1_000
    const cache = createDeviceEnrichmentCache({
      ttlMs: 100,
      now: () => now,
    })

    cache.set('dev-1', {
      serialNo: 'ABC',
      screenWidth: 1080,
      screenHeight: 2400,
    })

    expect(cache.get('dev-1')).toMatchObject({
      serialNo: 'ABC',
      screenWidth: 1080,
      screenHeight: 2400,
      screenFresh: true,
    })

    now = 1_101
    expect(cache.get('dev-1')).toMatchObject({
      serialNo: 'ABC',
      screenWidth: 1080,
      screenHeight: 2400,
      screenFresh: false,
    })
  })

  it('keeps a previously cached serial when a later write omits it', () => {
    const cache = createDeviceEnrichmentCache()
    cache.set('dev-1', { serialNo: 'ABC', screenWidth: 1, screenHeight: 2 })
    cache.set('dev-1', { screenWidth: 3, screenHeight: 4 })

    expect(cache.get('dev-1')).toMatchObject({
      serialNo: 'ABC',
      screenWidth: 3,
      screenHeight: 4,
      screenFresh: true,
    })
  })

  it('prunes ids that are no longer present', () => {
    const cache = createDeviceEnrichmentCache()
    cache.set('keep', { serialNo: 'A' })
    cache.set('drop', { serialNo: 'B' })

    cache.prune(['keep'])

    expect(cache.get('keep')?.serialNo).toBe('A')
    expect(cache.get('drop')).toBeUndefined()
  })

  it('invalidates a single id', () => {
    const cache = createDeviceEnrichmentCache()
    cache.set('dev-1', { serialNo: 'ABC' })
    cache.invalidate('dev-1')
    expect(cache.get('dev-1')).toBeUndefined()
  })

  it('uses a 5 minute default TTL', () => {
    expect(DEVICE_ENRICHMENT_TTL_MS).toBe(5 * 60 * 1000)
  })
})
