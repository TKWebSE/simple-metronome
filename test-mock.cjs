const assert=require("node:assert/strict");
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const source=html.match(/<script>([\s\S]+?)<\/script>/)[1];
function env({reject=false,delay=false}={}){
 const elements={},beats=Array.from({length:4},()=>new Element());
 const listeners={}, windows={}, timers=new Map(),frames=new Map();
 const notes=[],gains=[];let index=1,resolveResume=null;
 function Element(value=""){this.value=value;this.disabled=false;this.dataset={state:"stopped"};this.attrs={};this.classes=new Set();this.handlers={};this.classList={toggle:(k,on)=>on?this.classes.add(k):this.classes.delete(k),remove:k=>this.classes.delete(k)};this.textContent="";}
 Element.prototype.addEventListener=function(n,f){this.handlers[n]=f};
 Element.prototype.setAttribute=function(n,v){this.attrs[n]=v};
 Element.prototype.closest=function(){return null};
 Element.prototype.blur=function(){this.handlers.blur?.({target:this})};
 Element.prototype.emit=function(n,args={}){this.handlers[n]?.({target:this,preventDefault(){},...args})};
 ["bpm","range","slower","faster","toggle","status","sound"].forEach(x=>elements[x]=new Element(x==="bpm"||x==="range"?"80":""));
 const document={hidden:false,getElementById:n=>elements[n],querySelectorAll:()=>beats,addEventListener:(n,f)=>listeners[n]=f};
 class Param{
  constructor(){this.value=1;this.events=[]}
  cancelScheduledValues(t){this.events.push(["cancel",t])}
  setValueAtTime(v,t){this.value=v;this.events.push(["set",v,t])}
  linearRampToValueAtTime(v,t){this.events.push(["linear",v,t])}
  exponentialRampToValueAtTime(v,t){this.events.push(["exp",v,t])}
 }
 let audio;
 class AudioContext{
  constructor(){this.state="suspended";this.currentTime=0;this.destination={};audio=this}
  resume(){if(reject)return Promise.reject(Error("denied"));if(delay)return new Promise(r=>{resolveResume=()=>{this.state="running";r()}});this.state="running";return Promise.resolve()}
  createGain(){const n={gain:new Param(),connect(x){this.output=x},disconnect(){this.disconnected=true}};gains.push(n);return n}
  createOscillator(){const osc={type:"",frequency:new Param(),connect(x){this.output=x},disconnect(){this.disconnected=true},start(t){this.when=t;this.startedAt=audio.currentTime;notes.push(this)},stop(t){this.stopCalls.push(t)},stopCalls:[]};return osc;}
 }
 const window={AudioContext,addEventListener:(n,f)=>windows[n]=f};
 const sandbox={window,document,setInterval:f=>{const id=index++;timers.set(id,f);return id},clearInterval:id=>timers.delete(id),requestAnimationFrame:f=>{const id=index++;frames.set(id,f);return id},cancelAnimationFrame:id=>frames.delete(id)};
 vm.runInNewContext(source,sandbox);
 return {elements,beats,notes,gains,timers,frames,doc:document,listeners,windows,get audio(){return audio},resolve:()=>resolveResume?.(),
 advance(t){audio.currentTime=t;for(const f of [...timers.values()])f();const current=[...frames.entries()];for(const [id,f] of current){frames.delete(id);f()}}
 };
}
(async()=>{
 const e=env(), {elements:a,notes:n}=e;
 const set=(el,v,event="change")=>{el.value=v;el.emit(event)};
 set(a.bpm,"400");assert.equal(a.bpm.value,"300");assert.equal(a.faster.disabled,true);
 set(a.bpm,"1");assert.equal(a.bpm.value,"30");assert.equal(a.slower.disabled,true);
 a.faster.emit("click");assert.equal(a.bpm.value,"31");
 a.slower.emit("click");assert.equal(a.bpm.value,"30");
 set(a.bpm,"");assert.equal(a.bpm.value,"30");
 set(a.range,"120","input");assert.equal(a.bpm.value,"120");
 a.toggle.emit("click");await new Promise(setImmediate);assert.equal(a.toggle.dataset.state,"playing");
 assert.equal(e.gains[0].gain.value,0);
 a.sound.emit("click");assert.equal(e.gains[0].gain.value,.8);
 a.sound.emit("click");assert.equal(e.gains[0].gain.value,0);
 assert.equal(n.length,1);assert.equal(n[0].frequency.value,1350);
 assert.equal(n[0].when,.065);assert.equal(n[0].stopCalls[0],.11);
 e.advance(.065);assert.ok(e.beats[0].classes.has("active"));
 for(let t=.09;t<=2.16;t+=.025)e.advance(t);
 assert.deepEqual(n.slice(0,5).map(v=>v.frequency.value),[1350,920,920,920,1350]);
 for(let i=1;i<5;i++)assert.ok(Math.abs(n[i].when-n[i-1].when-.5)<1e-9);
 for(const v of n)assert.ok(v.when>=v.startedAt && v.when-v.startedAt<.121);
 set(a.range,"60","input");
 for(let t=2.18;t<5.8;t+=.025)e.advance(t);
 assert.ok(Math.abs(n.at(-1).when-n.at(-2).when-1)<1e-8);
 // Large scheduler stall must never play a sequence of missed historical notes.
 const countBefore=n.length;e.advance(70);assert.ok(n.length-countBefore<=1);
 assert.ok(n.every(v=>v.when>=v.startedAt));
 a.toggle.emit("click");const countStop=n.length;
 assert.equal(a.toggle.dataset.state,"stopped");assert.equal(e.timers.size,0);assert.equal(e.frames.size,0);
 assert.equal(e.beats.filter(x=>x.classes.has("active")).length,0);
 assert.ok(e.gains[0].disconnected);assert.equal(e.gains[0].gain.value,0);
 assert.ok(n.every(v=>v.stopCalls.some(x=>x===undefined)));
 e.advance(80);assert.equal(n.length,countStop);
 // Keyboard and visibility.
 const event=(key,code)=>( {target:{closest:()=>null},key,code,preventDefault(){}} );
 e.listeners.keydown(event("ArrowRight","ArrowRight"));assert.equal(a.bpm.value,"61");
 e.listeners.keydown(event(" ","Space"));assert.equal(a.toggle.dataset.state,"playing");
 e.doc.hidden=true;e.listeners.visibilitychange();assert.equal(a.toggle.dataset.state,"stopped");
 // 300 BPM at true clock spacing.
 e.doc.hidden=false;set(a.range,"300","input");a.toggle.emit("click");
 const initial=n.length;for(let t=80.085;t<81.1;t+=.025)e.advance(t);
 assert.ok(n.length>=initial+4);
 assert.ok(n.slice(-4).slice(1).every((v,i)=>Math.abs(v.when-n.slice(-4)[i].when-.2)<1e-8));
 e.windows.pagehide();assert.equal(a.toggle.dataset.state,"stopped");
 // Delay and cancellation while audio is resuming.
 const d=env({delay:true});d.elements.toggle.emit("click");assert.equal(d.elements.toggle.dataset.state,"starting");
 d.elements.toggle.emit("click");d.resolve();await new Promise(setImmediate);assert.equal(d.elements.toggle.dataset.state,"stopped");assert.equal(d.notes.length,0);
 // Browser rejects startup.
 const r=env({reject:true});r.elements.toggle.emit("click");await new Promise(setImmediate);
 assert.equal(r.elements.toggle.dataset.state,"stopped");assert.match(r.elements.status.textContent,/開始できません/);
 assert.ok(!/<script src=|<link rel="stylesheet"|fetch\(/i.test(html));
 console.log("PASS: simulated Web Audio and DOM controls, 30–300 bounds, 120/60/300 BPM, accent, visual updates, timed scheduling, no stale-note bursts, immediate mute/cancel, keyboard, hide/pagehide, async start cancellation and error handling, offline source.");
})().catch(e=>{console.error(e);process.exit(1)});

