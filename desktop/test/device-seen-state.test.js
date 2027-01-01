import { describe, expect, it } from 'vitest'
import {
  applySeenState,
  isOnlineDeviceStatus,
  nextSeenState,
} from '../src/store/device/helpers/index.js'

describe('isOnlineDeviceStatus', () => {
  it('treats device and emulator as online', () => {
    expect(isOnlineDeviceStatus('device')).toBe(true)
    expect(isOnlineDeviceStatus('emulator')).toBe(true)
    expect(isOnlineDeviceStatus('offline')).toBe(false)
    expect(isOnlineDeviceStatus('unauthorized')).toBe(false)
  })
})

describe('nextSeenState', () => {
  it('does not count the first online sighting as a reconnect', () => {
    expect(nextSeenState(undefined, { status: 'device', now: 100 })).toEqual({
      lastSeenAt: 100,
      reconnectCount: 0,
    })
  })

  it('keeps reconnect count at zero for persisted history devices seen online after restart', () => {
    // Callers pass in-memory prev only; restart starts with an empty list.
    expect(nextSeenState(undefined, { status: 'emulator', now: 200 })).toEqual({
      lastSeenAt: 200,
      reconnectCount: 0,
    })
  })

  it('updates lastSeenAt while the device stays online', () => {
    const prev = { status: 'device', lastSeenAt: 100, reconnectCount: 0 }
    expect(nextSeenState(prev, { status: 'device', now: 150 })).toEqual({
      lastSeenAt: 150,
      reconnectCount: 0,
    })
  })

  it('keeps the previous lastSeenAt when the device goes offline', () => {
    const prev = { status: 'device', lastSeenAt: 100, reconnectCount: 0 }
    expect(nextSeenState(prev, { status: 'offline', now: 180 })).toEqual({
      lastSeenAt: 100,
      reconnectCount: 0,
    })
  })

  it('increments once on a previously seen offline-to-online transition', () => {
    const prev = { status: 'offline', lastSeenAt: 100, reconnectCount: 0 }
    expect(nextSeenState(prev, { status: 'device', now: 220 })).toEqual({
      lastSeenAt: 220,
      reconnectCount: 1,
    })
  })

  it('starts first offline sightings with no lastSeenAt', () => {
    expect(nextSeenState(undefined, { status: 'offline', now: 50 })).toEqual({
      lastSeenAt: null,
      reconnectCount: 0,
    })
  })
})

describe('applySeenState', () => {
  it('attaches in-session seen state using previous list entries', () => {
    const previous = [{ id: 'a', status: 'offline', lastSeenAt: 10, reconnectCount: 0 }]
    const devices = [
      { id: 'a', status: 'device' },
      { id: 'b', status: 'device' },
    ]

    expect(applySeenState(devices, previous, 30)).toEqual([
      { id: 'a', status: 'device', lastSeenAt: 30, reconnectCount: 1 },
      { id: 'b', status: 'device', lastSeenAt: 30, reconnectCount: 0 },
    ])
  })
})
