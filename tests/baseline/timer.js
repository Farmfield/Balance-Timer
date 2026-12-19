import {readFileSync, writeFileSync} from '@zos/fs'
import {ShareTypedStorage} from '@zos/storage'
import {set, cancel, REPEAT_ONCE} from '@zos/alarm'
import {createController} from './model'

let shared
export const controller = createController({
  read: () => readFileSync({path: 'timer-state.json', options: {encoding: 'utf8'}}),
  write: data => writeFileSync({path: 'timer-state.json', data, options: {encoding: 'utf8'}}),
  publish: data => {
    if (!shared) shared = new ShareTypedStorage('balance21-timer')
    shared.putString('timer', data)
  },
  now: () => Date.now(), nonce: () => Math.random().toString(36).slice(2, 8),
  schedule: (time, token) => {
    const id = set({url: 'page/ring', time, param: JSON.stringify({token}), store: true, repeat_type: REPEAT_ONCE})
    console.log('BT SCHEDULE ' + id + ' AT ' + time + ' TOKEN ' + token)
    return id
  },
  cancel: id => cancel({id})
})
let launchToken = ''
export function setLaunchParam(param) {
  launchToken = ''
  try {launchToken = (typeof param === 'string' ? JSON.parse(param) : param).token || ''} catch (_) {}
}
export function getLaunchToken() {return launchToken}
