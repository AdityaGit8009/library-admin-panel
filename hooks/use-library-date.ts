"use client"

import { useSyncExternalStore } from "react"
import { localDate } from "@/lib/library/calendar"

function subscribe(onChange: () => void) {
  let timer: number
  function schedule() {
    const now = new Date()
    const midnight = new Date(now)
    midnight.setHours(24, 0, 0, 0)
    timer = window.setTimeout(refresh, midnight.getTime() - now.getTime())
  }
  function refresh() {
    window.clearTimeout(timer)
    onChange()
    schedule()
  }
  function refreshOnVisible() {
    if (document.visibilityState === "visible") refresh()
  }
  schedule()
  window.addEventListener("focus", refresh)
  document.addEventListener("visibilitychange", refreshOnVisible)
  return () => {
    window.clearTimeout(timer)
    window.removeEventListener("focus", refresh)
    document.removeEventListener("visibilitychange", refreshOnVisible)
  }
}

export function useLibraryDate() {
  return useSyncExternalStore(subscribe, localDate, () => "")
}
