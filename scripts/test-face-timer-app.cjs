// Exercise the selected app's real bundled pages, controller and storage adapter.
const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('assert/strict');
const {rollup}=require('rollup');
const project=path.resolve(__dirname,'..'),baseline=path.join(project,'tests','baseline');
async function bundle(entry){const b=await rollup({input:path.join(project,entry+'.js'),external:id=>id.startsWith('@zos/')});try{return(await b.generate({format:'cjs'})).output[0].code}finally{await b.close()}}
async function main(){
 const code={};for(const entry of ['app','page/index','page/ring'])code[entry]=await bundle(entry);
 const config=JSON.parse(fs.readFileSync(path.join(project,'app.json')));assert.equal(config.app.appId,1139772);assert.ok(config.permissions.includes('device:os.alarm'));
 let now=Date.UTC(2026,11,5,12),id=0,owner=0,definition,app,failAlarm=false,failWrite=false,failPublish=false,soundAvailable=true;
 const files=new Map(),shared=new Map(),alarms=new Map(),intervals=new Map(),timeouts=new Map(),widgets=new Set(),routes=[],toasts=[],audio=[],vibration=[];
 let page=null;
 const keys=new Proxy({},{get:(_,key)=>key});
 const ui={widget:keys,prop:keys,align:keys,redraw(){},createWidget(kind,props){const w={kind,...props,owner,setProperty(p,v){if(p==='MORE')Object.assign(w,v);else w[p.toLowerCase()]=v},setEnable(value){w.enabled=value}};widgets.add(w);return w},deleteWidget(w){assert.ok(widgets.delete(w),'Delete an existing widget')}};
 const modules={
  '@zos/ui':ui,
  '@zos/fs':{readFileSync:({path})=>{if(!files.has(path))throw Error('missing');return files.get(path)},writeFileSync:({path,data})=>{if(failWrite)throw Error('disk failed');files.set(path,data)}},
  '@zos/storage':{ShareTypedStorage:class{constructor(namespace){assert.equal(namespace,'balance21-timer');this.namespace=namespace}putString(key,value){assert.equal(key,'timer');if(failPublish)throw Error('mirror unavailable');shared.set(key,value)}}},
  '@zos/alarm':{REPEAT_ONCE:0,set:option=>{if(failAlarm)return 0;assert.equal(option.url,'page/ring');assert.equal(option.store,true);assert.equal(option.repeat_type,0);const n=++id;alarms.set(n,option);return n},cancel:({id})=>alarms.delete(id)?0:-1},
  '@zos/router':{replace:route=>routes.push(route)},'@zos/interaction':{showToast:option=>toasts.push(option.content)},
  '@zos/display':{setPageBrightTime:({brightTime})=>{assert.equal(brightTime,60000);return 0}},
  '@zos/sensor':{VIBRATOR_SCENE_TIMER:5,Vibrator:class{start(o){vibration.push(['start',o.mode])}stop(){vibration.push(['stop'])}},SystemSounds:class{constructor(){if(!soundAvailable)throw Error('unsupported')}getEnabled(){return true}getSourceType(){return{ALARM:1}}start(type,repeats){audio.push(['start',type,repeats])}stop(){audio.push(['stop'])}}}
 };
 class Clock extends Date{static now(){return now}}
 const context=vm.createContext({Date:Clock,console:{log(){}},require:name=>{assert.ok(modules[name],name);return modules[name]},module:{exports:{}},exports:{},App:o=>app=o,Page:o=>definition=o,
  setInterval:(callback,ms)=>{assert.equal(ms,1000);const n=++id;intervals.set(n,{callback,owner});return n},clearInterval:n=>intervals.delete(n),setTimeout:(callback,ms)=>{const n=++id;timeouts.set(n,{callback,ms,owner});return n},clearTimeout:n=>timeouts.delete(n)});
 function close(){if(page&&page.onDestroy)page.onDestroy();for(const w of [...widgets])if(w.owner===owner)widgets.delete(w);for(const[n,t]of [...timeouts])if(t.owner===owner)timeouts.delete(n);page=null}
 const run=which=>vm.runInContext('(function(){\n'+code[which]+'\n})()',context,{filename:which+'.js'});
 function open(which='page/index',param){close();owner++;run(which);page=Object.assign({},definition);if(page.onCreate)page.onCreate(param);page.build();if(page.onReady)page.onReady()}
 const state=()=>JSON.parse(files.get('timer-state.json'));
 const button=name=>{const w=[...widgets].find(w=>w.kind==='BUTTON'&&w.text===name);assert.ok(w,'Button '+name);w.click_func()};
 const advance=ms=>{now+=ms;for(const t of [...intervals.values()])t.callback()};
 const text=value=>assert.ok([...widgets].some(w=>w.kind==='TEXT'&&w.text===value),'Visible text '+value);
 const sharedMatches=()=>assert.equal(shared.get('timer'),files.get('timer-state.json'),'Watch-face state matches saved app state');
 run('app');app.onCreate();open();
 assert.equal([...widgets].filter(w=>w.kind==='CYCLE_LIST').length,3);assert.equal([...widgets].find(w=>w.src==='roller-shade.png').enabled,false);
 for(const w of widgets)if(w.kind==='CYCLE_LIST')for(const asset of w.data_array)assert.ok(fs.existsSync(path.join(project,'assets/active-max',asset)),asset);
 button('Start');text('05:00');assert.equal(state().durationSeconds,300);assert.equal(alarms.size,1);sharedMatches();
 const first=state();advance(61000);text('03:59');button('Restart');text('05:00');assert.equal(state().endMs,now+300000);assert.ok(!alarms.has(first.alarmId));assert.equal(alarms.size,1);sharedMatches();
 button('Stop');assert.equal(state().state,'idle');assert.equal(alarms.size,0);assert.equal(intervals.size,0);sharedMatches();
 // H/M/S selection, including wrapping minute index from initial value 5.
 let rollers=[...widgets].filter(w=>w.kind==='CYCLE_LIST');rollers[0].item_focus_change_func(rollers[0],1,true);rollers[1].item_focus_change_func(rollers[1],57,true);rollers[2].item_focus_change_func(rollers[2],3,true);
 button('Start');assert.equal(state().durationSeconds,3723);text('1:02:03');button('Stop');
 button('Re-run last');assert.equal(state().durationSeconds,3723);text('1:02:03');button('Stop');
 // Set 00:00:08 using the current initial values (01:02:03).
 rollers=[...widgets].filter(w=>w.kind==='CYCLE_LIST');rollers[0].item_focus_change_func(rollers[0],23,true);rollers[1].item_focus_change_func(rollers[1],58,true);rollers[2].item_focus_change_func(rollers[2],5,true);
 button('Start');assert.equal(state().durationSeconds,8);const short=state(),alarm=alarms.get(short.alarmId);assert.equal(alarm.time,Math.ceil(short.endMs/1000));
 close();app.onDestroy();assert.equal(intervals.size,0);assert.ok(alarms.has(short.alarmId),'Closing app preserves scheduled alert');advance(9000);
 run('app');app.onCreate(alarm.param);soundAvailable=false;open('page/ring');text('Timer finished');text('00:08');assert.equal(state().state,'fired');assert.ok(vibration.some(v=>v[0]==='start'&&v[1]===5));sharedMatches();
 button('Restart');assert.equal(state().state,'running');assert.equal(state().endMs,now+8000);assert.equal(state().durationSeconds,8);assert.equal(alarms.size,1);sharedMatches();
 open();text('00:08');advance(3000);text('00:05');const current=state();
 open('page/ring',{token:short.token});assert.equal(state().token,current.token);assert.equal(routes.at(-1).url,'page/index','Stale alarm redirects to main page');assert.equal(state().state,'running');
 now=current.endMs+1000;open('page/ring');text('Timer finished');button('Done');assert.equal(state().state,'idle');assert.equal(alarms.size,0);assert.equal(state().durationSeconds,8);sharedMatches();
 open();failAlarm=true;button('Start');assert.equal(state().state,'idle');assert.equal(alarms.size,0);assert.match(toasts.at(-1),/schedule/);failAlarm=false;
 failWrite=true;button('Start');assert.equal(state().state,'idle');assert.equal(alarms.size,0);assert.match(toasts.at(-1),/disk failed/);failWrite=false;
 button('Start');const previous=state();
 failWrite=true;button('Restart');failWrite=false;
 assert.deepEqual(state(),previous);assert.deepEqual([...alarms.keys()],[previous.alarmId]);
 failPublish=true;button('Restart');const replacement=state();
 assert.notEqual(replacement.token,previous.token);assert.deepEqual([...alarms.keys()],[replacement.alarmId]);
 open();text('00:08');now=replacement.endMs;open('page/ring',alarms.get(replacement.alarmId).param);
 text('Timer finished');assert.equal(state().state,'fired');assert.equal(alarms.size,0);
 button('Restart');open();button('Stop');assert.equal(state().state,'idle');assert.equal(alarms.size,0);
 failPublish=false;open();sharedMatches();
 close();assert.equal(intervals.size,0);assert.equal(timeouts.size,0);
 const comparison={};for(const f of ['app.js','lib/model.js','lib/timer.js']){assert.ok(fs.readFileSync(path.join(project,f)).equals(fs.readFileSync(path.join(baseline,path.basename(f)))),f+' must retain proven core');comparison[f]='byte-identical'}
 const report={project:'.',version:config.app.version.name,appId:config.app.appId,coreComparison:comparison,passed:['Real redesigned page/controller execution','Three roller selections and assets','Start/countdown/Stop','Restart resets full duration','Re-run last duration','App close preserves alarm and deadline','OS alarm page with unsupported sound fallback','Restart and Done from finished screen','Stale alarm rejection','Scheduling/storage failure handling','Alarm survives shared storage failure','Watch-face JSON protocol','Interval/timeout/widget cleanup'],scope:'Node runtime with mocked Zepp native APIs; not a new physical watch or firmware-simulator test'};
 fs.writeFileSync(path.join(project,'functional-test-results.json'),JSON.stringify(report,null,2)+'\n');
 console.log('PASS '+report.project+' v'+report.version+': '+report.passed.join('; ')+'.');
}
main().catch(e=>{console.error(e);process.exitCode=1});
