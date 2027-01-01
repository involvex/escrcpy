/**
 * Battery history store - persisted battery samples for sparkline history.
 *
 * @module storage/modules/battery-history
 */

import Dexie from 'dexie'
import { BaseStore } from '$/database/core/BaseStore.js'
import { db } from '$/database/core/database.js'
import { FieldTypes } from '$/database/utils/validation.js'

const batteryHistorySchema = {
  deviceId: {
    type: FieldTypes.STRING,
    required: true,
  },
  ts: {
    type: FieldTypes.NUMBER,
    required: true,
  },
  level: {
    type: FieldTypes.NUMBER,
  },
  temp: {
    type: FieldTypes.NUMBER,
  },
  charging: {
    type: FieldTypes.BOOLEAN,
  },
}

class BatteryHistoryStore extends BaseStore {
  constructor() {
    super({
      tableName: 'batteryHistory',
      schema: batteryHistorySchema,
      primaryKey: 'id',
      requiredFields: ['deviceId', 'ts'],
    })
  }

  /**
   * Persist one battery sample.
   * @param {{ deviceId: string, ts?: number, level?: number, temp?: number, charging?: boolean }} sample
   */
  async record(sample) {
    return this.add({
      deviceId: sample?.deviceId,
      ts: sample?.ts ?? Date.now(),
      level: sample?.level,
      temp: sample?.temp,
      charging: Boolean(sample?.charging),
    })
  }

  /**
   * Newest-first query, returned in chronological order for sparkline rendering.
   * @param {string} deviceId
   * @param {number} [limit]
   * @returns {Promise<Array>}
   */
  async recent(deviceId, limit = 100) {
    if (!deviceId) {
      return []
    }

    const rows = await db.batteryHistory
      .where('[deviceId+ts]')
      .between([deviceId, Dexie.minKey], [deviceId, Dexie.maxKey])
      .reverse()
      .limit(Math.max(1, Number(limit) || 100))
      .toArray()

    return rows.reverse()
  }

  /**
   * Delete samples with ts strictly older than the cutoff.
   * @param {number} ts
   * @returns {Promise<number>} deleted count
   */
  async pruneOlderThan(ts) {
    const cutoff = Number(ts)
    if (!Number.isFinite(cutoff)) {
      return 0
    }

    return db.batteryHistory.where('ts').below(cutoff).delete()
  }
}

export const batteryHistoryStore = new BatteryHistoryStore()
