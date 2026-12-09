import {setLaunchParam} from './lib/timer'
App({onCreate(param) {setLaunchParam(param); console.log('BT APP OPEN')}, onDestroy() {console.log('BT APP CLOSED')}})
