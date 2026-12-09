import { readToken } from './token'
import { refreshToken } from './client'

/**
 * Real-time notifications: the backend tells the app as soon as someone sends
 * a friend request, a challenge or a trade proposal to this user.
 *
 * CONNECTED: WebSocket /private/notifications/ws
 *   protocols: "echoeswars.notifications.v1" + "bearer.<token>"
 *              (a browser cannot add the Authorization header to a WebSocket:
 *              the token travels in the list of protocols)
 *   messages:  { type, requestId, senderId }
 *              type = 'FRIENDSHIP_REQUEST' | 'CHALLENGE_REQUEST' | 'TRADE_REQUEST'
 *
 * Rules of the backend:
 *   - it only sends: the app never writes on the socket (the backend would close it);
 *   - it closes the socket when the token expires (15 minutes).
 * When the socket closes, the app renews the token if needed and opens it again.
 */

const PROTOCOL = 'echoeswars.notifications.v1'

// Seconds to wait before opening the socket again: longer and longer if it keeps failing
const RETRY_SECONDS = [2, 5, 10, 30, 60]

/** ws://localhost:8080/api/v1/private/notifications/ws (wss:// if the backend is on https) */
function socketUrl() {
  return `${import.meta.env.VITE_API_URL.replace(/^http/, 'ws')}/private/notifications/ws`
}

/**
 * true if the token expires within 30 seconds (or cannot be read).
 * The token is a JWT: the middle part is JSON in base64 with "exp" (expiry, in seconds).
 * @param {string} token
 * @returns {boolean}
 */
function expiresSoon(token) {
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return !payload.exp || payload.exp * 1000 - Date.now() < 30_000
  } catch {
    return true
  }
}

/**
 * Opens the notification socket and keeps it open.
 *
 * Example:
 *   const stop = listenToNotifications({ onNotification: (n) => console.log(n.type) })
 *   stop() // closes it (e.g. on log out)
 *
 * @param {object} handlers
 * @param {(notification: object) => void} handlers.onNotification - a new request has arrived
 * @param {() => void} [handlers.onReconnect] - the socket is open again after a break:
 *   something may have arrived in the meantime, so the counters should be checked again
 * @returns {() => void} the function that closes the socket for good
 */
export function listenToNotifications({ onNotification, onReconnect }) {
  let socket = null
  let timer = null
  let stopped = false
  let failures = 0
  let openedBefore = false

  async function open() {
    if (stopped) return
    // An expired token would be refused: renew it first (same refresh as the other calls)
    if (readToken() && expiresSoon(readToken())) await refreshToken()
    const token = readToken()
    if (stopped || !token) return // logged out: nothing to listen to

    socket = new WebSocket(socketUrl(), [PROTOCOL, `bearer.${token}`])

    socket.onopen = () => {
      failures = 0
      if (openedBefore) onReconnect?.()
      openedBefore = true
    }

    socket.onmessage = (event) => {
      try {
        onNotification(JSON.parse(event.data))
      } catch {
        // a message that is not JSON: ignored
      }
    }

    // Closed by the backend (token expired), by the network or because it was refused: try again
    socket.onclose = () => {
      socket = null
      if (stopped) return
      const seconds = RETRY_SECONDS[Math.min(failures, RETRY_SECONDS.length - 1)]
      failures++
      timer = setTimeout(open, seconds * 1000)
    }
  }

  open()

  return () => {
    stopped = true
    clearTimeout(timer)
    const current = socket
    if (current?.readyState === WebSocket.CONNECTING) {
      // Still connecting (e.g. React in development opens and closes every effect once more):
      // closing now prints an error in the console, so it closes as soon as it is open
      current.onopen = () => current.close()
    } else {
      current?.close()
    }
  }
}
