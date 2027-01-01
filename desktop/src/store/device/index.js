import { defineStore } from 'pinia'
import dayjs from 'dayjs'
import { capitalize } from 'lodash-es'
import { name as packageName } from '$root/package.json'
import {
  applySeenState,
  getCurrentDevices,
  getHistoryDevices,
  mergeDevices,
  saveDevicesToStore,
} from './helpers/index.js'

const $electronStore = window.$preload.store

export const useDeviceStore = defineStore('app-device', () => {
  const list = ref([])
  const config = ref({})

  function init() {
    config.value = {
      ...($electronStore.get('device') || {}),
    }
    return config.value
  }

  function getLabel(device, params) {
    const data = device?.id
      ? device
      : list.value.find(item => item.id === device)

    if (!data) {
      return ''
    }

    const appName = capitalize(packageName)
    const deviceSerial = data.id.replaceAll(/[<>:"/\\|?*]/g, '_')
    const deviceName = `${data.remark || data.name}[${deviceSerial}]`
    const currentTime = dayjs().format('YYYYMMDDHHmmss')
    let value = `${deviceName}-${appName}`

    const createPreset = type => `${deviceName}-${capitalize(type)}-${appName}`

    const presets = {
      screenshot: `${deviceName}-Screenshot-${currentTime}`,
      name: deviceName,
    }

    if (typeof params === 'function') {
      value = params({
        data,
        appName,
        deviceName,
        currentTime,
      })
    }
    else if (params && typeof params === 'string') {
      value = presets[params] || createPreset(params)
    }

    return value
  }

  async function getList() {
    const historyDevices = getHistoryDevices()
    const currentDevices = await getCurrentDevices()
    const mergedDevices = applySeenState(
      mergeDevices(historyDevices, currentDevices),
      list.value,
    )
    saveDevicesToStore(mergedDevices)
    list.value = mergedDevices
    return mergedDevices
  }

  function setRemark(deviceId, value) {
    const raw = String(value ?? '').slice(0, 100)
    const cleaned = Array.from(raw).filter((c) => {
      const code = c.codePointAt(0)
      return code >= 0x20 && code !== 0x7F
    }).join('').trim()
    $electronStore.set(['device', deviceId, 'remark'], cleaned)
    init()
  }

  function setLastConnectedDevice(deviceId) {
    $electronStore.set('lastConnectedDevice', {
      id: deviceId,
      timestamp: Date.now(),
    })
  }

  function getLastConnectedDevice() {
    const lastDevice = $electronStore.get('lastConnectedDevice')
    return lastDevice
  }

  return {
    list,
    config,
    init,
    getLabel,
    getList,
    setRemark,
    setLastConnectedDevice,
    getLastConnectedDevice,
  }
})
