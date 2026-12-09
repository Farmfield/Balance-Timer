import {createWidget, widget, prop, align} from '@zos/ui'
export const ORANGE = 0xff5d19
export function text(y, h, size, value, color = 0xffffff) {
  return createWidget(widget.TEXT, {x: 40, y, w: 400, h, text: value, text_size: size, color, align_h: align.CENTER_H, align_v: align.CENTER_V})
}
export function button(y, label, action, primary = false) {
  return createWidget(widget.BUTTON, {x: 90, y, w: 300, h: 60, radius: 30, text: label, text_size: 26,
    color: 0xffffff, normal_color: primary ? ORANGE : 0x1c1d21,
    press_color: primary ? 0xd87928 : 0x383a40, click_func: action})
}
export function background() {return createWidget(widget.FILL_RECT, {x: 0, y: 0, w: 480, h: 480, color: 0})}
export function updateText(w, value) {w.setProperty(prop.TEXT, value)}
