import { useEffect, useRef } from 'react'

/**
 * ⏱ "Almost real time": calls load() again every few seconds.
 *
 * The backend tells the app only about NEW requests (WebSocket, see useNewRequests).
 * For everything else (credits, matches, a request accepted or cancelled)
 * the app asks again by itself (polling). To keep it light:
 *   - it asks only while the browser tab is VISIBLE (no requests in the background);
 *   - when the user comes back to the tab, it asks straight away.
 *
 * Example: useAutoRefresh(load, 20) → load() every 20 seconds.
 *
 * @param {Function} load - the function that downloads the data again
 * @param {number} [seconds=20] - how often
 * @returns {void}
 */
export function useAutoRefresh(load, seconds = 20) {
  // useRef keeps the LAST version of load (it can change at every render)
  const latest = useRef(load)
  latest.current = load

  // [seconds] = the timer starts again only if the interval changes
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === 'visible') latest.current()
    }
    const timer = setInterval(refresh, seconds * 1000)
    document.addEventListener('visibilitychange', refresh) // back on the tab → refresh now
    return () => {
      clearInterval(timer) // the page closes: stop asking
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [seconds])
}
