/**
 * In-memory cache for expensive per-device enrichment (serial + screen size).
 * Serial is kept for the life of a connected id; screen size expires with TTL
 * because `wm size` override can change while a device stays online.
 */

export const DEVICE_ENRICHMENT_TTL_MS = 5 * 60 * 1000

/**
 * @param {{ ttlMs?: number, now?: () => number }} [options]
 */
export function createDeviceEnrichmentCache({
  ttlMs = DEVICE_ENRICHMENT_TTL_MS,
  now = Date.now,
} = {}) {
  const store = new Map()

  function isScreenFresh(entry) {
    return Boolean(entry) && (now() - entry.ts) <= ttlMs
  }

  function snapshot(entry) {
    if (!entry) {
      return undefined
    }

    return {
      serialNo: entry.serialNo,
      screenWidth: entry.screenWidth,
      screenHeight: entry.screenHeight,
      ts: entry.ts,
      screenFresh: isScreenFresh(entry),
    }
  }

  return {
    get(id) {
      return snapshot(store.get(id))
    },

    set(id, value = {}) {
      const previous = store.get(id)
      store.set(id, {
        serialNo: value.serialNo ?? previous?.serialNo,
        screenWidth: value.screenWidth ?? null,
        screenHeight: value.screenHeight ?? null,
        ts: now(),
      })
    },

    prune(validIds) {
      const keep = new Set(validIds || [])
      for (const id of store.keys()) {
        if (!keep.has(id)) {
          store.delete(id)
        }
      }
    },

    invalidate(id) {
      store.delete(id)
    },
  }
}
