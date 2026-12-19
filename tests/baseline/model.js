// Deadline-based countdown: no JavaScript process needs to stay alive.
export const MAX_SECONDS = 23 * 3600 + 59 * 60 + 59
export function validState(value) {
  return value && value.version === 1 && ['idle', 'running', 'fired'].includes(value.state) &&
    Number.isInteger(value.durationSeconds) && value.durationSeconds > 0 && value.durationSeconds <= MAX_SECONDS &&
    Number.isFinite(value.endMs) && value.endMs >= 0 && typeof value.token === 'string' &&
    Number.isInteger(value.alarmId) && value.alarmId >= 0 &&
    (value.state !== 'running' || (value.alarmId > 0 && value.endMs > 0 && value.token.length > 0))
}
export function remainingSeconds(state, now) {
  return state.state === 'running' ? Math.max(0, Math.ceil((state.endMs - now) / 1000)) : 0
}
export function formatDuration(seconds) {
  const pad = n => ('0' + n).slice(-2)
  return (seconds >= 3600 ? Math.floor(seconds / 3600) + ':' : '') +
    pad(Math.floor(seconds / 60) % 60) + ':' + pad(seconds % 60)
}
export function createController(io) {
  const initial = () => ({version: 1, state: 'idle', durationSeconds: 300, endMs: 0, token: '', alarmId: 0})
  function read() {
    try {const state = JSON.parse(io.read()); if (validState(state)) return state} catch (_) {}
    return initial()
  }
  // The file is authoritative. A failed watch-face sync must never roll back an alarm.
  function publish(data) {
    try {io.publish(data)} catch (_) {console.log('Face Timer sync unavailable')}
  }
  function commit(state) {
    const data = JSON.stringify(state)
    io.write(data)
    publish(data)
    return state
  }
  function cancel(id) {if (id) try {io.cancel(id)} catch (_) {}}
  function start(seconds) {
    if (!Number.isInteger(seconds) || seconds < 1 || seconds > MAX_SECONDS) throw Error('Choose a duration first')
    const old = read(), now = io.now(), token = now + '-' + io.nonce()
    const next = {version: 1, state: 'running', durationSeconds: seconds, endMs: now + seconds * 1000, token, alarmId: 0}
    next.alarmId = io.schedule(Math.ceil(next.endMs / 1000), token)
    if (!Number.isInteger(next.alarmId) || next.alarmId <= 0) throw Error('Could not schedule timer')
    // Keep the previous alarm intact if saving the new countdown fails.
    try {commit(next)} catch (error) {cancel(next.alarmId); throw error}
    cancel(old.alarmId)
    return next
  }
  function stop() {
    const old = read()
    const next = commit({...old, state: 'idle', endMs: 0, alarmId: 0, token: ''})
    cancel(old.alarmId)
    return next
  }
  function finish(token) {
    const state = read()
    if (state.token !== token || state.state !== 'running' || state.endMs > io.now() + 1000) return null
    const done = commit({...state, state: 'fired', alarmId: 0})
    cancel(state.alarmId)
    return done
  }
  return {read, start, stop, finish, restart: () => start(read().durationSeconds), publish: () => publish(JSON.stringify(read()))}
}
