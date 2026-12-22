import { useCallback, useState } from "react"
import { toast } from "sonner"

const WORKER_TIMEOUT_MS = 20000
const QUIET_CHECK_MS = 2000
const RELOAD_DELAY_MS = 600

function waitForNewWorker(
  worker: ServiceWorker | null | undefined
): Promise<boolean> {
  return new Promise((resolve) => {
    let done = false
    let timer = 0

    const finish = (updated: boolean) => {
      if (done) {
        return
      }
      done = true
      window.clearTimeout(timer)
      navigator.serviceWorker.removeEventListener("controllerchange", onChange)
      if (worker) {
        worker.removeEventListener("statechange", onChange)
      }
      resolve(updated)
    }

    const onChange = () => {
      if (!worker) {
        finish(true)
        return
      }
      if (worker.state === "activated" || worker.state === "redundant") {
        finish(worker.state === "activated")
      }
    }

    timer = window.setTimeout(
      () => finish(false),
      worker ? WORKER_TIMEOUT_MS : QUIET_CHECK_MS
    )
    navigator.serviceWorker.addEventListener("controllerchange", onChange)
    if (worker) {
      worker.addEventListener("statechange", onChange)
      onChange()
    }
  })
}

export function useAppUpdate() {
  const [checking, setChecking] = useState(false)

  const checkForUpdate = useCallback(async () => {
    if (checking) {
      return
    }

    if (!("serviceWorker" in navigator)) {
      toast.info("Update check is not available in this browser.")
      return
    }

    setChecking(true)

    try {
      const registration = await navigator.serviceWorker.getRegistration()

      if (!registration) {
        toast.info("Open the hosted app to check for updates.")
        return
      }

      const waiting = waitForNewWorker(
        registration.installing ?? registration.waiting
      )
      await registration.update()
      const updated = await waiting

      if (updated) {
        toast.loading("New version found. Reloading…", { id: "app-update" })
        window.setTimeout(() => window.location.reload(), RELOAD_DELAY_MS)
        return
      }

      toast.success(`You are on the latest version (v${__APP_VERSION__}).`)
    } catch {
      toast.error("Could not check for updates. Try again later.")
    } finally {
      setChecking(false)
    }
  }, [checking])

  return { checking, checkForUpdate }
}
