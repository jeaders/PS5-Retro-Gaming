import { useEffect, useState } from 'react'

/**
 * Stato reale del dispositivo (niente dati finti):
 *  - connessione di rete (navigator.onLine + Network Information API)
 *  - batteria (Battery Status API, dove supportata)
 */

export interface DeviceState {
  online: boolean
  effectiveType: string
  downlink: number
  batteryLevel: number | null
  charging: boolean
}

interface NetworkInformation {
  effectiveType?: string
  downlink?: number
  addEventListener?: (t: string, l: () => void) => void
  removeEventListener?: (t: string, l: () => void) => void
}

interface BatteryManager extends EventTarget {
  level: number
  charging: boolean
}

/**
 * True quando il dispositivo è pilotato col dito (puntatore "coarse"):
 * smartphone e tablet. Serve a scegliere i comandi a schermo al posto della
 * tastiera.
 */
export function useCoarsePointer(): boolean {
  const [coarse, setCoarse] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches,
  )

  useEffect(() => {
    const mq = window.matchMedia('(pointer: coarse)')
    const onChange = () => setCoarse(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return coarse
}

export function useDevice(): DeviceState {
  const [state, setState] = useState<DeviceState>({
    online: navigator.onLine,
    effectiveType: '—',
    downlink: 0,
    batteryLevel: null,
    charging: false,
  })

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: NetworkInformation }).connection

    const readNetwork = () =>
      setState((s) => ({
        ...s,
        online: navigator.onLine,
        effectiveType: conn?.effectiveType ?? '—',
        downlink: conn?.downlink ?? 0,
      }))

    readNetwork()
    window.addEventListener('online', readNetwork)
    window.addEventListener('offline', readNetwork)
    conn?.addEventListener?.('change', readNetwork)

    let battery: BatteryManager | null = null
    const readBattery = () =>
      setState((s) =>
        battery ? { ...s, batteryLevel: battery.level, charging: battery.charging } : s,
      )

    const nav = navigator as Navigator & { getBattery?: () => Promise<BatteryManager> }
    nav.getBattery?.().then((b) => {
      battery = b
      readBattery()
      b.addEventListener('levelchange', readBattery)
      b.addEventListener('chargingchange', readBattery)
    })

    return () => {
      window.removeEventListener('online', readNetwork)
      window.removeEventListener('offline', readNetwork)
      conn?.removeEventListener?.('change', readNetwork)
      if (battery) {
        battery.removeEventListener('levelchange', readBattery)
        battery.removeEventListener('chargingchange', readBattery)
      }
    }
  }, [])

  return state
}
