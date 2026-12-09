import { useEffect, useRef } from 'react'
import { useUser } from '../context/UserContext'

/**
 * Calls load() again as soon as a new request arrives (WebSocket notification).
 *
 * Example (Trades page): useNewRequests(load, ['TRADE_REQUEST'])
 *   → a friend sends a trade proposal: the list updates straight away,
 *     without waiting for the next useAutoRefresh round.
 *
 * @param {Function} load - the function that downloads the data again
 * @param {string[]} [types] - only these kinds of notification
 *   ('FRIENDSHIP_REQUEST', 'CHALLENGE_REQUEST', 'TRADE_REQUEST'). Not given = all of them.
 * @returns {void}
 */
export function useNewRequests(load, types) {
  const { subscribe } = useUser()
  // useRef keeps the LAST version of load (it can change at every render)
  const latest = useRef(load)
  latest.current = load
  // A string, not the array: a new array at every render would subscribe again every time
  const typesKey = types?.join(',') ?? ''

  useEffect(
    () =>
      // subscribe() gives back the function that unsubscribes: React calls it when the page closes
      subscribe((notification) => {
        if (!typesKey || typesKey.split(',').includes(notification.type)) latest.current()
      }),
    [subscribe, typesKey],
  )
}
