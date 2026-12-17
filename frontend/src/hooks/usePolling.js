import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage } from '../api/client.js'

/*
  Loads data now, then again every `intervalMs` while the tab is visible.
  Used for anything "live": bike positions, free bikes per station, the ride map.

  const { data, error, loading, updatedAt, refresh } =
    usePolling(() => client.get('/stations').then((res) => res.data), 30000)

  - data:      the last successful result (kept while a new load runs)
  - error:     a readable sentence, or '' when the last load worked
  - updatedAt: a Date of the last successful load (show it as "Live · 16:24")
  - refresh(): load again right now (for a Refresh button)
  Pass intervalMs = 0 to load once with no timer.
*/
export default function usePolling(load, intervalMs = 30000) {
  const loadRef = useRef(load)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [updatedAt, setUpdatedAt] = useState(null)

  useEffect(() => {
    loadRef.current = load
  }, [load])

  // Runs one load and stores the result (or the error)
  const run = useCallback(async () => {
    try {
      const result = await loadRef.current()
      setData(result)
      setError('')
      setUpdatedAt(new Date())
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  // For a Refresh button
  const refresh = useCallback(() => {
    setLoading(true)
    return run()
  }, [run])

  useEffect(() => {
    run()
    if (!intervalMs) return undefined
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') run()
    }, intervalMs)
    return () => clearInterval(timer)
  }, [run, intervalMs])

  return { data, error, loading, updatedAt, refresh }
}
