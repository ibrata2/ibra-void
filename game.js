import * as T from 'three';
import '@fontsource-variable/cairo';
import './style.css';
import { animateObject,buildCity } from './city.js';
import { caught, clamp, radiusFor } from './rules.js';
import { districtWidth, fallingPose, worldLimit, zoneAt, zones } from './world.js';

const el=id=>document.getElementById(id), canvas=el('city'), play=el('play'), pause=el('pause');
const map=el('map'), mapCtx=map.getContext('2d');
const scene=new T.Scene(), camera=new T.PerspectiveCamera(43,1,.2,275);
scene.background=new T.Color(0x506477);
scene.fog=new T.FogExp2(0x65778b,.007);
const sun=new T.DirectionalLight(0xffdfc0,2.05);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-41,right:41,top:41,bottom:-41,far:150});
sun.shadow.normalBias=.1;sun.shadow.bias=-.00025;
scene.add(new T.HemisphereLight(0xc9dff2,0x746456,1.85),sun,sun.target);
const keys=new Set(), drag={id:null,x:0,y:0,dx:0,dy:0}, pos=new T.Vector2(), vel=new T.Vector2(), input=new T.Vector2(), focus=new T.Vector3();
const fallRotation=new T.Quaternion(), up=new T.Vector3(0,1,0);
let renderer,city, stage=1, district, score=0, count=0, time=0, elapsed=0, prev=performance.now(), nextHud=0, mode='menu', audio, sound=false, toastTimer;
const storage='ibra-void-city';
try { stage=clamp(parseInt(localStorage.getItem(storage),10)||1,1,Number.MAX_SAFE_INTEGER-1); } catch {}

const uniforms={time:{value:0},hot:{value:new T.Color()}};
const vortex=new T.Mesh(new T.PlaneGeometry(3.1,3.1),new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:'varying vec2 p; void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 p; uniform float time; uniform vec3 hot;
  void main(){
    float r=length(p),a=atan(p.y,p.x);
    if(r>1.)discard;
    float spiral=sin(12.*a+36.*r-9.*time);
    float e=(r-.665-.013*spiral)/.024, s=(r-.739)/.115, c=(r-.625)/.009, stripe=sin(a+time);
    float edge=exp(-e*e), sparks=exp(-s*s)*(.25+.18*spiral), cyan=exp(-c*c)*(.35+.65*stripe*stripe);
    float disk=1.-smoothstep(.58,.652,r);
    gl_FragColor=vec4(hot*(edge+sparks*1.3)+vec3(.18,.72,.95)*cyan,clamp(disk+edge+sparks,0.,1.));
  }`
}));
vortex.rotation.x=-Math.PI/2;vortex.renderOrder=4;scene.add(vortex);
function updateDistrict(){
  const next=zoneAt(pos.x,pos.y).district;
  if(next===district)return;
  district=next;
  sun.color.setHex(district.light);uniforms.hot.value.setHex(district.heat);
  el('district').textContent=district.name;
  el('area').textContent=district.name;
}
function loadCity(number){
  if(city){scene.remove(city.group);for(const section of city.sections)section.dispose();}
  stage=number;
  const group=new T.Group();
  const sections=zones.map(zone=>{
    const section=buildCity(stage,zone.district);
    section.group.position.set(zone.x,0,zone.z);
    group.add(section.group);
    return {...section,...zone};
  });
  city={group,sections,total:sections.reduce((total,section)=>total+section.objects.length,0)};
  scene.add(group);
  score=count=elapsed=0;
  pos.set(zones[0].x+19,zones[0].z+18);
  vel.set(0,0);focus.set(pos.x,0,pos.y);
  district=null;updateDistrict();
  el('stage').textContent=String(stage).padStart(2,'0');
  hud();
}
function setMenu(newMode){
  mode=newMode;keys.clear();drag.id=null;drag.dx=drag.dy=0;vel.set(0,0);
  el('overlay').hidden=false;el('hud').hidden=el('mission').hidden=map.hidden=true;
  pause.disabled=true;el('retry').hidden=mode!=='pause';el('help').hidden=mode==='done';
  if(mode==='done'){
    el('title').textContent='كملت المدينة';
    el('description').textContent='ابتلعت '+count+' هدف وجمعت '+score+' نقطة.';
    play.textContent='المدينة التالية';
  }else if(mode==='pause'){
    el('title').textContent='توقف مؤقت';
    el('description').textContent='باقي '+(city.total-count)+' هدف بالمدينة.';
    play.textContent='كمّل';
  }else{
    el('title').textContent='الثقب الأسود';
    el('description').textContent='تنقّل بين السوق والميناء والحي السكني ووسط المدينة. ابدأ بأغراض الشارع وكبّر الثقب حتى تبلع السيارات والبنايات.';
    play.textContent=stage===1?'ابدأ اللعب':'كمّل من المدينة '+stage;
  }
}
function begin(){
  if(mode==='done')loadCity(stage+1);
  mode='play';el('overlay').hidden=true;
  el('hud').hidden=el('mission').hidden=map.hidden=false;
  pause.disabled=false;play.blur();
}
function alert(message){
  const n=el('notice');n.textContent=message;n.hidden=false;clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>{n.hidden=true;},1600);
}
function tone(value){
  if(!sound||audio?.state!=='running')return;
  const at=audio.currentTime, osc=audio.createOscillator(), gain=audio.createGain();
  osc.frequency.setValueAtTime(175+Math.min(value*3,310),at);osc.frequency.exponentialRampToValueAtTime(95,at+.18);
  gain.gain.setValueAtTime(.035,at);gain.gain.exponentialRampToValueAtTime(.0001,at+.18);
  osc.connect(gain).connect(audio.destination);osc.start();osc.stop(at+.2);
}
function hud(){
  const radius=radiusFor(score), total=city.total, left=total-count;
  el('score').textContent=score.toLocaleString('en');
  el('diameter').textContent=(radius*2).toFixed(1)+' m';
  el('remaining').textContent=count+' / '+total;
  el('objective').textContent=left<=10?'كمّل الأهداف الباقية':radius<2.43?'ابتلع الأغراض الصغيرة':radius<4.4?'اسحب السيارات والتجهيزات':'ابتلع البنايات وأكمل المنطقة';
  const progress=el('progress');progress.max=total;progress.value=count;
  const mid=map.width/2,k=map.width/(districtWidth*2);
  mapCtx.clearRect(0,0,map.width,map.height);
  mapCtx.fillStyle='#ffffff20';
  for(const section of city.sections){
    mapCtx.fillRect(mid+(section.x-73)*k,mid+(section.z-73)*k,146*k,146*k);
    for(const o of section.objects){
      if(o.swallowed||o.fall)continue;
      const p=o.mesh.position,size=left<=10?4:1.5;
      mapCtx.fillStyle=left<=10?'#ffcd80':o.size<radius*.97?'#abc8d7ab':'#94a6b752';
      mapCtx.fillRect(mid+(p.x+section.x)*k-size/2,mid+(p.z+section.z)*k-size/2,size,size);
    }
    mapCtx.fillStyle='#ffffff20';
  }
  mapCtx.fillStyle='#86eaff';mapCtx.beginPath();mapCtx.arc(mid+pos.x*k,mid+pos.y*k,4,0,Math.PI*2);mapCtx.fill();
}
function step(dt){
  elapsed+=dt;
  const direction=(a,b)=>Number(keys.has(a)||keys.has(b));
  input.set(direction('ArrowRight','KeyD')-direction('ArrowLeft','KeyA'),direction('ArrowDown','KeyS')-direction('ArrowUp','KeyW'));
  if(drag.id!==null)input.set(drag.dx/53,drag.dy/53);
  const pad=navigator.getGamepads?.()?.[0];
  if(pad&&Math.hypot(pad.axes[0],pad.axes[1])>.2)input.set(pad.axes[0],pad.axes[1]);
  if(input.lengthSq()>1)input.normalize();
  const radius=radiusFor(score);
  vel.lerp(input.multiplyScalar(13.2+radius*.61),1-Math.exp(-12*dt));
  pos.addScaledVector(vel,dt);
  pos.set(clamp(pos.x,-worldLimit,worldLimit),clamp(pos.y,-worldLimit,worldLimit));
  updateDistrict();
  let gain=0;
  for(const section of city.sections){
    const x=pos.x-section.x, z=pos.y-section.z;
    const near=Math.max(Math.abs(x),Math.abs(z))<districtWidth/2+radius+2;
    section.group.visible=Math.max(Math.abs(x),Math.abs(z))<districtWidth/2+115;
    for(const o of section.objects){
      if(o.swallowed)continue;
      const p=o.mesh.position;
      if(!o.fall){
        if(!section.group.visible)continue;
        animateObject(o,elapsed);
        if(!near||!caught(Math.hypot(p.x-x,p.z-z),radius,o.size))continue;
        const distance=Math.hypot(x-p.x,z-p.z);
        const axis=distance>.08 ? new T.Vector3(z-p.z,0,p.x-x).normalize() : new T.Vector3(1,0,0);
        o.fall={time:0,start:p.clone(),target:new T.Vector2(x,z),axis,yaw:o.mesh.rotation.y};
      }
      const fall=o.fall;
      fall.time+=dt;
      const pose=fallingPose(fall.time,o.size,o.height,fall.start.y);
      p.set(T.MathUtils.lerp(fall.start.x,fall.target.x,pose.shift),pose.y,T.MathUtils.lerp(fall.start.z,fall.target.y,pose.shift));
      fallRotation.setFromAxisAngle(up,fall.yaw);
      o.mesh.quaternion.setFromAxisAngle(fall.axis,pose.angle).multiply(fallRotation);
      if(pose.done){
        section.group.remove(o.mesh);
        o.swallowed=true;score+=o.value;gain+=o.value;count++;
      }
    }
  }
  if(gain){
    tone(gain);
    if(radius<4.4&&radiusFor(score)>=4.4)alert('الفتحة صارت تكدر تبتلع البنايات الصغيرة');
    else if(radius<2.43&&radiusFor(score)>=2.43)alert('الفتحة صارت تكدر تبتلع السيارات');
  }
  if(count===city.total){
    try{localStorage.setItem(storage,String(stage+1));}catch{}
    setMenu('done');
  }
}
function resize(){
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
}
function frame(now){
  const dt=Math.min((now-prev)/1e3,.04);prev=now;time+=dt;
  if(mode==='play'){step(dt);if(now>=nextHud){hud();nextHud=now+100;}}
  else if(mode==='menu')for(const o of city.sections[0].objects)animateObject(o,time*.64);
  const radius=radiusFor(score);
  vortex.position.set(pos.x,.142,pos.y);vortex.scale.setScalar(radius);uniforms.time.value=time;
  const blend=1-Math.exp(-5*dt);
  focus.x=T.MathUtils.lerp(focus.x,pos.x,blend);focus.z=T.MathUtils.lerp(focus.z,pos.y-(mode==='menu'?6:1),blend);
  const zoom=(mode==='menu'?33:24+radius*3.1)*(camera.aspect<.8?1.17:1);
  camera.position.set(focus.x,zoom,focus.z+zoom*.76);camera.lookAt(focus);
  sun.position.set(focus.x-35,60,focus.z-28);sun.target.position.set(focus.x,0,focus.z);
  renderer.render(scene,camera);
}
window.addEventListener('keydown',e=>{
  if(e.code==='Escape'&&!e.repeat){if(mode==='play')setMenu('pause');else if(mode==='pause')begin();}
  if(mode==='play'&&/^(Arrow|Key[WASD]$)/.test(e.code)){keys.add(e.code);e.preventDefault();}
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('blur',()=>{if(mode==='play')setMenu('pause');});
canvas.addEventListener('pointerdown',e=>{
  if(mode!=='play'||drag.id!==null)return;
  drag.id=e.pointerId;drag.x=e.clientX;drag.y=e.clientY;canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{if(e.pointerId===drag.id){drag.dx=e.clientX-drag.x;drag.dy=e.clientY-drag.y;}});
for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>{if(e.pointerId===drag.id){drag.id=null;drag.dx=drag.dy=0;}});
play.onclick=begin;pause.onclick=()=>setMenu('pause');el('retry').onclick=()=>{loadCity(stage);begin();};
el('sound').onclick=()=>{
  sound=!sound;el('sound').setAttribute('aria-pressed',String(sound));
  if(sound&&window.AudioContext){audio??=new AudioContext();audio.resume().then(()=>tone(24)).catch(()=>{});}
};
if(document.documentElement.requestFullscreen)el('fullscreen').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{alert('ملء الشاشة غير متاح');}
};else el('fullscreen').hidden=true;
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;
  resize();new ResizeObserver(resize).observe(canvas);loadCity(stage);setMenu('menu');play.disabled=false;
  renderer.setAnimationLoop(frame);
}catch(error){
  console.error(error);play.textContent='تعذّر تشغيل اللعبة';
  el('description').textContent='تحتاج اللعبة متصفح يدعم WebGL 2 مع تشغيل تسريع الرسوميات.';
}
