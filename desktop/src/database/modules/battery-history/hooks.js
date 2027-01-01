/**
 * Battery history hooks - load recent samples for a device.
 *
 * @module storage/modules/battery-history
 */

import { batteryHistoryStore } from './store.js'

/**
 * Helpers for reading persisted battery history.
 */
export function useBatteryHistory() {
  async function loadRecent(deviceId, limit = 100) {
    return batteryHistoryStore.recent(deviceId, limit)
  }

  return {
    loadRecent,
  }
}
