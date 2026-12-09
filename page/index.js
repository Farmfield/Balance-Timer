import {createWidget, deleteWidget, widget, redraw} from '@zos/ui'
import {replace} from '@zos/router'
import {showToast} from '@zos/interaction'
import {controller} from '../lib/timer'
import {formatDuration, remainingSeconds} from '../lib/model'
import {background, text, button, updateText, ORANGE} from '../lib/ui'

Page({
  build() {
    controller.publish()
    let state = controller.read(), controls = [], interval = null, selected = state.durationSeconds
    const clear = () => {if (interval !== null) {clearInterval(interval); interval = null}; controls.forEach(w => deleteWidget(w)); controls = []}
    const attempt = fn => {try {state = fn(); render()} catch (e) {showToast({content: String(e.message || e)})}}
    const openFinished = () => {clear(); replace({url: 'page/ring', params: {token: state.token}})}
    const render = () => {
      clear()
      controls.push(background())
      controls.push(createWidget(widget.IMG,{x:220,y:18,w:40,h:40,src:'ui-timer.png'}))
      if (state.state === 'fired') {openFinished(); return}
      if (state.state === 'running') {
        controls.push(text(60, 42, 27, 'Timer running', 0xffffff))
        const countdown = text(143, 92, 68, formatDuration(remainingSeconds(state, Date.now())))
        controls.push(countdown, text(242, 30, 20, formatDuration(state.durationSeconds) + ' total', 0xaaa19b))
        controls.push(button(300, 'Stop', () => attempt(() => controller.stop()), true))
        controls.push(button(375, 'Restart', () => attempt(() => controller.restart())))
        interval = setInterval(() => {
          const seconds = remainingSeconds(state, Date.now())
          // The scheduled OS alarm opens the finished page. Do not race it
          // with a second page launch from this foreground interval.
          if (!seconds) {updateText(countdown, '00:00'); clearInterval(interval); interval = null; return}
          updateText(countdown, formatDuration(seconds))
        }, 1000)
      } else {
        const values = [Math.floor(selected / 3600), Math.floor(selected / 60) % 60, selected % 60]
        controls.push(text(60, 42, 27, 'Balance Timer', 0xffffff))
        // Native looping lists keep all three rollers and the controls on one
        // page. The full-screen WIDGET_PICKER covers custom Start/Stop buttons.
        ;[24, 60, 60].forEach((count, column) => {
          const initial = values[column]
          controls.push(createWidget(widget.FILL_RECT,{x:70+column*116,y:133,w:108,h:162,radius:22,color:0x1c1d21}))
          controls.push(createWidget(widget.CYCLE_LIST, {
            x: 70 + column * 116, y: 133, w: 108, h: 162, item_height: 54, item_bg_color: 0x1c1d21,
            data_array: Array.from({length: count}, (_, index) => 'roller/' + ((index + initial - 1 + count) % count) + '.png'), data_size: count,
            item_focus_change_func: (_, index, focus) => {
              if (!focus || index < 0 || index >= count) return
              // CYCLE_LIST reports the top row; the selected centre row is +1.
              values[column] = (index + initial) % count
              selected = values[0] * 3600 + values[1] * 60 + values[2]
              console.log('BT SELECT ' + selected + ' COLUMN ' + column + ' INDEX ' + index)
            }
          }))
        })
        const shade = createWidget(widget.IMG, {x: 66, y: 133, src: 'roller-shade.png'})
        shade.setEnable(false)
        controls.push(shade)
        controls.push(button(315, 'Start', () => attempt(() => controller.start(selected)), true))
        controls.push(button(386, 'Re-run last', () => attempt(() => controller.restart())))
      }
    }
    this.cleanup = clear
    render()
  },
  onReady() {this.paintTimer = setTimeout(redraw, 100)},
  onDestroy() {if (this.paintTimer) clearTimeout(this.paintTimer); if (this.cleanup) this.cleanup()}
})
