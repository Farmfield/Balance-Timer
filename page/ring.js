import {Vibrator, SystemSounds, VIBRATOR_SCENE_TIMER} from '@zos/sensor'
import {redraw, deleteWidget, createWidget, widget} from '@zos/ui'
import {setPageBrightTime} from '@zos/display'
import {replace} from '@zos/router'
import {showToast} from '@zos/interaction'
import {controller, getLaunchToken} from '../lib/timer'
import {formatDuration} from '../lib/model'
import {background, text, button, ORANGE} from '../lib/ui'

Page({
  onCreate(param) {
    this.token = getLaunchToken()
    try {this.token = (typeof param === 'string' ? JSON.parse(param) : param).token || this.token} catch (_) {}
  },
  build() {
    this.backdrop = background()
    createWidget(widget.IMG,{x:220,y:18,w:40,h:40,src:'ui-timer.png'})
    const before = controller.read(), token = this.token || getLaunchToken() || before.token
    const justFinished = controller.finish(token)
    const state = justFinished || (before.state === 'fired' && before.token === token ? before : null)
    if (!state) {replace({url: 'page/index'}); return}
    console.log('BT ALERT ' + state.token)
    setPageBrightTime({brightTime: 60000})
    let vibrator = null, sound = null
    const silence = () => {if (vibrator) try {vibrator.stop()} catch (_) {}; if (sound) try {sound.stop()} catch (_) {}}
    this.cleanup = silence
    if (justFinished) {
      try {vibrator = new Vibrator(); vibrator.start({mode: VIBRATOR_SCENE_TIMER}); console.log('BT VIBRATION STARTED')} catch (e) {console.log('BT VIBRATION UNAVAILABLE ' + String(e))}
      try {sound = new SystemSounds(); if (sound.getEnabled()) sound.start(sound.getSourceType().ALARM, 20)} catch (_) {console.log('BT SYSTEM SOUND UNAVAILABLE')}
    }
    // Bound unattended ringing; the finished screen retains Restart afterwards.
    const timeout = setTimeout(silence, 60000)
    this.cleanup = () => {clearTimeout(timeout); silence()}
    text(70, 50, 30, 'Timer finished', 0xffffff)
    text(155, 80, 64, formatDuration(state.durationSeconds))
    text(239, 30, 21, 'Ready for another round?', 0xbfb8b2)
    const run = fn => {try {fn(); silence(); replace({url: 'page/index'})} catch (e) {showToast({content: String(e.message || e)})}}
    button(300, 'Restart', () => run(() => controller.restart()), true)
    button(375, 'Done', () => run(() => controller.stop()))
  },
  onReady() {this.paintTimer = setTimeout(redraw, 100)},
  onDestroy() {if (this.paintTimer) clearTimeout(this.paintTimer); if (this.cleanup) this.cleanup(); if (this.backdrop) deleteWidget(this.backdrop)}
})
