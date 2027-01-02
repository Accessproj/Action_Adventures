'use strict';
const $=id=>document.getElementById(id), T=THREE, scene=new T.Scene(), cam=new T.PerspectiveCamera(72,1,.04,50);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true})}catch(e){$('story').textContent='This adventure needs WebGL. Please enable hardware acceleration or try Safari on iPad.';throw e}
document.body.prepend(renderer.domElement);
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.35,Math.sqrt(1900000/(innerWidth*innerHeight))));renderer.setSize(innerWidth,innerHeight);renderer.render(scene,cam)}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
onresize=resize;resize();
scene.background=new T.Color(0x9cdcff);
scene.add(new T.HemisphereLight(0xfff6df,0xded7ff,1.95));
const sun=new T.DirectionalLight(0xffefce,1.65);sun.position.set(4,9,5);scene.add(sun);
const blocks=[],actions=[],walls=[],wood=0xa27351,cream=0xffedc7,ink=0x233650,gold=0xffbf24,red=0xb94d3b,blue=0x35697a;
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,16,10),mats=new Map();
function shape(x,y,z,w,h,d,c,parent=scene,geo=cube){
 if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));
 const m=new T.Mesh(geo,mats.get(c));m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m
}
function solid(x,z,w,d,h,c,wall=false){
 const m=shape(x,h/2,z,w,h,d,c),b={x,z,w:w/2,d:d/2,m};blocks.push(b);if(wall)walls.push(b);return m
}
function action(x,z,label,run,range=2){actions.push({x,z,label,run,range})}
// Short synthesized effects, unlocked by the first gesture on iOS.
let audio,muted=false,stride=0;
try{muted=localStorage.getItem('sneakMute')==='yes'}catch{}
function unlock(){
 const Audio=window.AudioContext||window.webkitAudioContext;
 if(!Audio||muted)return;
 if(!audio)audio=new Audio();
 if(audio.state==='suspended')audio.resume()
}
document.addEventListener('pointerdown',unlock);
document.addEventListener('keydown',unlock);
function soundLabel(){$('mute').textContent=muted?'Sound off':'Sound on'}
soundLabel();
$('mute').onclick=()=>{muted=!muted;soundLabel();if(!muted){unlock();fx('find')}try{localStorage.setItem('sneakMute',muted?'yes':'no')}catch{}};
function fx(type,level=1){
 if(!audio||muted)return;
 const [from,to,duration,wave,count=1]={
 step:[125,38,.095,'sine'],drawer:[410,80,.16,'triangle'],find:[750,1380,.15,'sine'],
 bark:[405,93,.15,'sawtooth',2],wash:[120,42,.24,'triangle',6],
 tv:[230,680,.18,'triangle',3],caught:[300,67,.46,'triangle'],win:[440,1300,.37,'sine',2],
 timer:[1400,1250,.22,'sine',2],door:[175,54,.32,'triangle']
 }[type];
 for(let i=0;i<count;i++){
 const o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*(duration+.04);
 o.type=wave;o.frequency.setValueAtTime(from,t);o.frequency.exponentialRampToValueAtTime(to,t+duration);
 g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.11*level,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
 o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+duration+.01)
 }}

// Shared canvas textures keep all artwork local.
let seed=49;
function rand(){seed=seed*16807%2147483647;return seed/2147483647}
function paint(draw){
 const el=document.createElement('canvas');el.width=el.height=512;
 if(el.getContext)draw(el.getContext('2d'));
 const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=2;
 return map
}
const oak=paint(g=>{
 g.fillStyle='#74513a';g.fillRect(0,0,512,512);
 for(let j=0;j<20;j++)for(let i=-1;i<4;i++){
 const x=i*171+(j%3)*57,y=j*25.6;
 g.fillStyle='hsl(30,42%,'+(55+rand()*10)+'%)';g.fillRect(x,y,170,25);
 for(let l=0;l<34;l++){
 g.strokeStyle=rand()<.5?'#ffdba827':'#693c201d';g.beginPath();
 const h=y+rand()*25;g.moveTo(x,h);g.quadraticCurveTo(x+80,h+rand()*5-2,x+170,h);g.stroke()
 }
 }
});
const grain=paint(g=>{
 g.fillStyle='#f2e4cf';g.fillRect(0,0,512,512);
 for(let j=0;j<900;j++){g.strokeStyle=rand()>.5?'#66401921':'#ffffff42';g.beginPath();const y=rand()*512;g.moveTo(0,y);g.bezierCurveTo(180,y+12,300,y-14,512,y);g.stroke()}
});
const viewMap=paint(g=>{
 const sky=g.createLinearGradient(0,0,0,512);sky.addColorStop(0,'#78bde4');sky.addColorStop(.64,'#fff0ce');sky.addColorStop(1,'#83ae53');g.fillStyle=sky;g.fillRect(0,0,512,512);
 function oval(x,y,w,h,c){g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,7);g.fill()}
 oval(385,106,39,56,'#fff9c6');
 for(let i=0;i<18;i++)oval(i*32,340,70,60+rand()*100,'#749e86');
 g.fillStyle='#a5bf65';g.fillRect(0,377,512,135);
 for(let i=0;i<3;i++){
 const x=i*215-53;g.fillStyle=['#ffe1a7','#f4d7bd','#dae3ea'][i];g.fillRect(x,284,144,116);
 g.fillStyle='#965c4c';g.beginPath();g.moveTo(x-12,290);g.lineTo(x+72,189);g.lineTo(x+156,290);g.fill();
 for(let j=0;j<3;j++){g.fillStyle='#49697c';g.fillRect(x+14+j*44,310,22,47)}
 }
 for(let x=0;x<512;x+=15){g.fillStyle='#f7e8c8';g.fillRect(x,380,13,67)}
 for(const x of [67,470]){g.fillStyle='#705444';g.fillRect(x,195,18,283);
 for(let j=0;j<120;j++)oval(x+rand()*135-65,102+rand()*166,19,30,['#4f8655','#75a746','#98bd55'][j%3])}
});
const plane=new T.PlaneGeometry();
function sheet(x,y,z,w,h,material){
 const m=new T.Mesh(plane,material);m.scale.set(w,h,1);m.position.set(x,y,z);scene.add(m);return m
}
const outside=new T.MeshBasicMaterial({map:viewMap});
const floorMat=new T.MeshLambertMaterial({map:oak});
const shade=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:paint(g=>{
 const grad=g.createRadialGradient(256,256,40,256,256,256);grad.addColorStop(0,'#28160ec2');grad.addColorStop(.72,'#28160e51');grad.addColorStop(1,'#28160e00');g.fillStyle=grad;g.fillRect(0,0,512,512)
})});
function shadow(x,z,w,d){const m=sheet(x,.055,z,w,d,shade);m.rotation.x=-Math.PI/2;return m}
function windowView(x,z,side){
 const glass=sheet(x,1.77,z-side*.15,2.62,1.58,outside);if(side>0)glass.rotation.y=Math.PI;
 shape(x,2.75,z-side*.29,3.06,.055,.055,0x644330);
 for(const s of [-1,1])for(let j=0;j<6;j++)shape(x+s*(1.02+j*.081),1.76,z-side*(.32+.04*(j%2)),.099,1.91,.082,j%2?0xf9e8c9:0xdcc3a4)
}

const dynamic=[];
const rooms=['Bedroom','Lounge','Kitchen','Study','Hall','Garage','Laundry','Arcade','Garden room'];
const center=i=>[i%3*6-6,i<3?0:i<6?6:-6];
for(let i=0;i<6;i++){
 const [x,z]=center(i),color=[0x9cb9b6,0xe6d3af,0xbac9ad,0xb3b6c0,0xe7c6af,0x9aadb8][i];
 if(i!==5)sheet(x,0,z,6,6,floorMat).rotation.x=-Math.PI/2;else for(let j=0;j<12;j++)shape(x,-.05,z-2.75+j*.5,6,.1,.495,i===5?0x98a2ac:j%2?0xde9f67:0xe9ae78);
 shape(x,3.25,z,6,.12,6,cream);
 shape(x,3.1,z,1.15,.15,.65,gold);shape(x,3,z,1,.08,.54,0xffffff);
 const side=i<3?-1:1,end=z+3*side;
 if(i<3){
 solid(x-.94,end,4.12,.16,3.2,color,true);
 solid(x+2.86,end,.28,.16,3.2,color,true)
 }else solid(x,end,6,.16,3.2,color,true);
 if(i!==5){
 const offset=i<3?-.6:0;
 shape(x+offset,1.77,end-side*.1,2.8,1.75,.06,cream);
 windowView(x+offset,end,side);
 shape(x+offset,1.8,end-side*.25,.08,1.65,.06,cream);shape(x+offset,1.67,end-side*.25,2.7,.08,.06,cream);
 shape(x+offset,.93,end-side*.22,3,.12,.42,wood);
 }
 if(i%3!==1)solid(x+(i%3?3:-3),z,.16,6,3.2,color,true);
 for(const s of [-1,1]){
 if(i%3!==2)solid(x+3,z+s*2,.16,2,3.2,color,true);
 if(i<3)solid(x+s*2,3,2,.16,3.2,color,true)
 }
 if(i!==5){shape(x,.012,z,3.8,.02,3,cream);shape(x,.025,z,3.6,.02,2.8,[blue,red,blue,red,blue][i]);for(let j=-1;j<=1;j++)shape(x+j,.04,z,.55,.01,.55,gold).rotation.y=.785}
}
let state,active=false,hidden=false,timer=0,noise=0,focus,alert=0;
function say(s,time=3){$('toast').textContent=s;timer=time}
function sound(x,z){noise=1;for(const p of family)if(Math.hypot(p.x-x,p.z-z)<(state.mode==='Hard'?13:8))investigate(p,x,z)}
function cabinet(x,z,item){
 solid(x,z,1.65,.85,.94,wood);shape(x,.98,z,1.8,.11,1,cream);
 const dir=z<0?1:-1,drawer=shape(x,.68,z+dir*.44,1.5,.42,.1,0xeaa16a),handle=shape(x,.68,z+dir*.52,.43,.08,.11,ink);
 dynamic.push(drawer,handle);let open=false;
 action(x,z,()=>open?'Close drawer':'Open drawer',()=>{
 fx('drawer');open=!open;for(const m of [drawer,handle])m.position.z+=dir*(open?.32:-.32);
 if(open&&item&&!state.items.includes(item)){fx('find');state.items.push(item);say('Found '+item+'!');save()}else say(open?'Empty drawer':'Drawer closed');
 if(!state.quiet)sound(x,z)
 })
}
cabinet(-6,-2.32,'helmet');cabinet(6,-2.32,'bike key');cabinet(-6,8.32,'remote');cabinet(0,8.32,null);
for(const [x,z] of [[-8,2.3],[2,8.25],[8,2.25],[-8,8.25]]){
 solid(x,z,1.48,1,2.45,wood);
 for(const s of [-1,1]){shape(x+s*.36,1.24,z-Math.sign(z)*.51,.66,2.3,.07,0xce8857);shape(x+s*.13,1.2,z-Math.sign(z)*.58,.09,.16,.1,gold)}
 hideAt(x,z,'Hide inside','slats',x,z-.64,1.24,0)
}
const bed=solid(-8,-.85,1.5,3.4,.47,wood);bed.scale.y=.1;bed.position.y=.42;shape(-8,.58,-.85,1.55,.27,3.4,cream);shape(-8,.76,-.45,1.6,.21,2.55,red);shape(-8,.8,-2,1.2,.3,.57,cream,scene,ball);
solid(0,2,3,.95,.58,blue);shape(0,.86,2.4,3,.82,.3,blue);
for(const x of [-1.4,1.4])shape(x,.67,2,.3,.6,1,blue);
solid(0,-2.3,3,.7,.62,wood);shape(0,1.45,-2.3,2.5,1.45,.2,ink);
const screen=shape(0,1.45,-2.18,2.3,1.27,.05,0x102039);
function television(){fx('tv');screen.material=new T.MeshBasicMaterial({color:0x58ddff});sound(0,-2);say('TV on! Footsteps heading to the lounge.');setTimeout(()=>screen.material=mats.get(0x102039),7000)}
action(0,-2,()=>'Turn on TV',television);
solid(4,-2.25,1.3,1.15,2.4,cream);shape(4,1.6,-1.66,1.3,.05,.1,ink);shape(4.42,1,-1.62,.09,.63,.1,ink);
action(4,-2,()=>'Ring timer',()=>{fx('timer');sound(4,-2);say('Ding!')});
for(let j=0;j<4;j++){shape(-4,.3+j*.45,8.48,1.6,.1,.65,wood);for(let k=0;k<7;k++)shape(-4.65+k*.2,.52+j*.45,8.5,.16,.33,.45,[red,blue,gold][(j+k)%3])}
solid(-4,8.5,1.6,.65,.3,wood);
shape(6,1.4,8.86,4.8,2.8,.1,ink);
for(let j=0;j<7;j++)shape(6,.2+j*.39,8.77,4.6,.35,.1,0x689caa);
for(const x of [5.25,6.75]){
 const wheel=new T.Mesh(new T.TorusGeometry(.44,.075,8,32),mats.get(ink));wheel.position.set(x,.53,8);scene.add(wheel);
 shape(x,.53,8,.17,.17,.2,gold);shape(x+.17,.96,8,.1,1,.1,red).rotation.z=-.37
}
shape(6.16,1.05,8,1.48,.12,.12,red);shape(5.56,1.45,8,.5,.12,.25,ink);shape(7.1,1.45,8,.12,.12,.76,ink);
action(6,8,()=>'Ride out',()=>{if(state.mode==='Free Play'||state.items.includes('helmet')&&state.items.includes('bike key'))finish(true);else say('Grab your helmet and bike key first.')},2.35);
// Sliding study door. Replan patrols when the passage changes.
const panel=solid(-6,3,2,.14,2.85,wood,true),door=walls[walls.length-1];
const pulls=[-.1,.1].map(d=>shape(-5.3,1.2,3+d,.12,.31,.1,gold));
action(-6,3,()=>door.x===-6?'Open study':'Close study',()=>{
 if(Math.abs(state.z-3)<.38||family.some(p=>Math.abs(p.z-3)<.38&&p.x< -4.7)){say('Give the door some room');return}
 const shift=door.x===-6?-2:2;
 fx('door');door.x+=shift;panel.position.x=door.x;for(const m of pulls)m.position.x+=shift;
 for(const p of family)if(p.steps.length)path(p,...p.steps.at(-1));
 if(!state.quiet)sound(-6,3)
});
// North wing. The three passages line up with the striped runners.
for(let i=0;i<3;i++){
 const x=i*6-6,c=[0x92cedf,0xa796db,0x91cca0][i];
 solid(x,-9,6,.16,3.2,c,true);
 shape(x,-.05,-6,6,.1,6,0xeed4ac);
 shape(x,3.25,-6,6,.12,6,cream);
 shape(x,3.1,-6,1.4,.13,.7,cream);
 shape(x,.01,-6,4,.02,3,[blue,red,0x368669][i]);
 for(const j of [-1,1]){
  shape(x,.025,-6+j*1.3,4,.01,.09,cream);
  if(i<2)solid(x+3,-6+j*2,.16,2,3.2,c,true);
 }
 if(i!==1)solid(x+(i?3:-3),-6,.16,6,3.2,c,true);
 shape(x+1.92,.03,-3,1.38,.04,2,gold);
 shape(x+1.92,2.87,-3,1.74,.66,.2,c);
}
for(const x of [-8.2,-6.9]){
 solid(x,-8.18,1.23,1.32,1.48,cream);
 for(const [z,w,col] of [[-7.49,.92,ink],[-7.43,.72,blue]])shape(x,.67,z,w,w,.14,col,scene,ball);
 shape(x,1.27,-7.48,.83,.17,.08,ink)
}
action(-7.5,-7.5,()=>'Spin cycle',()=>{fx('wash');sound(-7,-7);say('The washer rattles!')});
function exitDoor(x,c){
 shape(x,1.32,-8.85,2.18,2.65,.12,cream);
 shape(x,1.26,-8.74,1.95,2.52,.12,c);
 shape(x,1.84,-8.66,1.49,.9,.06,0x92ddff);
 shape(x,1.6,-8.61,1.49,.4,.05,0x63b86a);
 shape(x+.68,1,-8.57,.2,.2,.19,gold,scene,ball)
}
exitDoor(-4.9,blue);exitDoor(6,0x26735b);
shape(-4.9,1.15,-8.56,2.06,.18,.15,wood);
const crank=new T.Group();scene.add(crank);shape(-4,1.48,8.06,.7,.12,.12,gold,crank);shape(-3.7,1.34,8.06,.12,.34,.12,gold,crank);shape(-3.7,1.2,7.94,.14,.14,.32,ink,crank);
action(-4,8,()=>'Take crank',()=>{
 if(!state.items.includes('crank'))state.items.push('crank');
 fx('find');say('Brass crank • Fits the laundry bolt');save()
});
action(-4.9,-8.5,()=>'Turn bolt',()=>{
 if(state.items.includes('crank')||state.mode==='Free Play')finish(true,'Ben slips out through the laundry door and meets his friends in the alley.');
 else say('Missing crank. Look on the study bookshelf.')
});
for(const x of [4,8]){
 solid(x,-8,.85,.85,.76,wood);
 for(let j=0;j<7;j++){
 const leaf=shape(x+.31*Math.sin(j),1.26,-8+.3*Math.cos(j),.39,1.55,.36,j%2?0x358559:0x68b64d,scene,ball);
 leaf.rotation.z=-.59*Math.sin(j)
 }}
const colors=[red,gold,blue],names=['Red','Yellow','Blue'];
const pattern=[2,0,1];
for(let j=0;j<3;j++){
 const x=(j-1)*1.5;
 solid(x,-8.18,1.36,1.1,2.23,ink);
 shape(x,1.55,-7.6,1.13,.95,.1,colors[pattern[j]]);
 for(let k=0;k<=j;k++)shape(x+(k-j/2)*.26,1.55,-7.52,.15,.15,.05,cream,scene,ball);
 shape(x,1,-7.54,1.2,.15,.32,colors[j])
}
action(0,-7.5,()=>'Read clue',()=>say('Garden lock • Blue, red, yellow.\nPress the colors in order.',5),3);
let progress=0;
const lamps=colors.map((c,j)=>shape(5.6+.4*j,2.82,-8.66,.25,.19,.1,ink));
function lights(){lamps.forEach((m,j)=>m.material=mats.get(j<progress?gold:ink))}
action(6,-8.5,()=>'Garden lock',()=>{
 if(state.mode==='Free Play')return finish(true,'Ben steps into the garden.');
 menu('Garden lock','Copy the arcade screens from left to right.',true);
 const status=()=>{$('story').textContent='Copy the arcade screens from left to right. '+progress+' of 3 correct.'};
 status();
 names.forEach((name,j)=>button(name,()=>{
 if(pattern[progress]!==j){progress=0;lights();fx('caught');$('story').textContent='Try again. Check the arcade next door.';return}
 progress++;lights();fx('find');status();
 if(progress===3)finish(true,'Ben opens the garden door. His friends wave from the other side of the hedge!')
 }))
});

// Hiding places retain Ben's last safe standing position for stepping out.
function hideAt(x,z,label,style,px,pz,y,yaw){
 action(x,z,()=>label,()=>{
 hidden={style,x:px,z:pz,y,yaw,oldYaw:state.yaw,oldPitch:state.pitch};
 state.yaw=yaw;state.pitch=.02;fx('drawer',.45);say('Hidden • Drag to peek',1.3)
 },2.15)
}
function leaveCover(){
 state.yaw=hidden.oldYaw;state.pitch=hidden.oldPitch;hidden=false;focus=null;say('Back out',1)
}
hideAt(-7.6,-.65,'Under bed','low',-7.62,-.65,.24,-Math.PI/2);
hideAt(0,1.66,'Duck by sofa','low',0,1.46,.41,0);
function table(x,z,w,d,h){
 const top=solid(x,z,w,d,h,wood);top.scale.y=.1;top.position.y=h-.05;
 for(const s of [-1,1])for(const q of [-1,1])shape(x+s*(w/2-.12),h/2,z+q*(d/2-.12),.096,h,.096,0x74492e)
}
table(-8.25,4.51,1.02,2.45,.93);
hideAt(-8,4.6,'Under desk','low',-8.22,4.6,.36,-Math.PI/2);
table(7.94,.02,1.42,1.78,.91);
hideAt(7.68,0,'Under table','low',7.96,0,.33,Math.PI/2);
table(8.27,4.7,1.05,2.4,1.04);
hideAt(8,4.65,'Under bench','low',8.23,4.65,.39,Math.PI/2);
function pot(x,y,z,r){
 shape(x,y+r*.44,z,r,.9*r,r,0xb75a3e);
 for(let j=0;j<9;j++){
 const leaf=shape(x+Math.sin(j)*r*.45,y+r*(1.33+rand()*.7),z+Math.cos(j)*r*.42,.43*r,1.86*r,.39*r,j%2?0x487b46:0x649b55,scene,ball);
 leaf.rotation.z=Math.sin(j)*.82;leaf.rotation.x=Math.cos(j)*.69
 }}
pot(-8.28,.94,5.38,.33);pot(-2.4,0,-2.28,.68);pot(-2.37,0,8.27,.76);
pot(4.05,0,-4.1,.72);pot(4.83,0,-4.15,.58);
hideAt(4.55,-4.24,'Behind leaves','leaves',4.45,-3.39,.69,0);
const tube=new T.CylinderGeometry(.5,.5,1,20);
function round(x,y,z,w,h,c){return shape(x,y,z,w,h,w,c,scene,tube)}
for(const z of [-.53,.53]){
 round(7.96,.936,z,.46,.035,cream);round(7.96,.96,z,.34,.02,0x94bac6);
 round(8.38,1.03,z,.15,.23,blue)
}
round(7.96,1,.02,.46,.15,wood);
for(let j=0;j<5;j++)shape(7.96+.14*Math.sin(j*2),1.13,.02+.13*Math.cos(j*2),.2,.21,.2,j%2?red:gold,scene,ball);
function lamp(x,y,z){
 round(x,y+.04,z,.35,.08,ink);round(x,y+.34,z,.05,.58,ink);
 const shade=round(x,y+.68,z,.46,.36,cream);
 dynamic.push(shade);const lit=new T.MeshBasicMaterial({color:0xffdf91});
 action(x,z,()=>shade.material===lit?'Lamp off':'Lamp on',()=>{
 shade.material=shade.material===lit?mats.get(cream):lit;fx('drawer',.25)
 },1.85)
}
lamp(-8.26,.94,3.65);lamp(1.98,0,-2.25);
for(let j=0;j<4;j++)shape(-8.25,.96+j*.065,4.21,.61,.061,.44,[ink,red,cream,blue][j]).rotation.y=.1*j;
for(const s of [-1,1]){
 shape(.67*s,.65,1.94,1.29,.22,.88,0x4b8392,scene,ball);
 const pillow=shape(.98*s,.97,2,.55,.53,.24,s===1?0xc07645:cream,scene,ball);pillow.rotation.z=s*.27
}
for(let j=0;j<8;j++)shape(-8,.87,-1.5+j*.29,1.58,.025,.036,cream);
for(const x of [-8.64,-7.36])for(const z of [-2.35,.62])shape(x,.24,z,.11,.48,.11,wood);
shape(-8,.68,-2.56,1.62,1.35,.12,wood);
for(let j=0;j<3;j++)shape(-7.51,1.55+j*.13,-8.19,.87,.125,.65,[cream,blue,cream][j]);
solid(-8.16,-4.5,1.23,1.3,1.23,0xa78459);
for(let j=0;j<9;j++)shape(-8.16,.1+j*.14,-4.5,1.28,.048,1.35,0xd3ac78);
hideAt(-8,-4.5,'Laundry basket','slats',-7.5,-4.5,.83,-Math.PI/2);

for(const x of [-1.6,0,1.6]){
 round(x,.59,-6.95,.58,.13,red);solid(x,-6.95,.14,.14,.58,ink);round(x,.075,-6.95,.49,.08,ink)
}
solid(-2.25,4.41,1.05,1.8,.62,wood);
shape(-2.25,.7,4.41,1.07,.16,1.82,0x608781);
for(let i=0;i<3;i++){
 const z=3.83+i*.57;
 shape(-2.77,1.89,z,.21,.09,.09,gold);
 shape(-2.61,1.46,z,.28,.88,.48,[red,blue,0xb59854][i],scene,ball)
}
hideAt(-2.22,4.4,'Behind coats','slats',-2.45,4.4,1.2,-Math.PI/2);
solid(8.29,7.67,1.06,1.43,1.18,red);
for(let j=0;j<5;j++)shape(7.74,.16+j*.22,7.67,.06,.059,1.18,ink);
shape(8.29,1.2,7.67,1.14,.07,1.5,ink);
action(7.77,7.67,()=>'Rattle tools',()=>{fx('wash');sound(8,8);say('Clang! The tools hit the floor.')});
for(let j=0;j<4;j++){
 shape(8.3,1.1,4+j*.35,.72,.09,.12,j%2?ink:red);
 shape(8.54,1.11,4+j*.35,.11,.12,.3,0x94a2a3)
}
function distraction(x,z,label,effect,message){
 action(x,z,()=>label,()=>{fx(effect);sound(x,z);say(message)},1.85)
}
round(-1.98,.79,4.93,.22,.14,gold);
distraction(-1.98,4.93,'Ring bell','timer','Ding! Someone may check the hall.');
const radio=solid(-2.26,-4.58,.96,1.08,1.02,wood);
shape(-2.26,1.26,-4.58,.69,.45,.43,ink);
for(const x of [-2.46,-2.06])shape(x,1.27,-4.35,.24,.24,.06,cream,scene,ball);
distraction(-2.24,-4.42,'Play radio','tv','The radio crackles to life.');
round(4.53,.09,-1.36,.45,.17,gold);
action(4.53,-1.36,()=>'Call Pip',()=>{fx('bark',.5);investigate(family[2],4.55,-1.28);say('Pip comes looking for a treat!')},1.7);
// Framed landscape prints and a kitchen clock.
for(const [x,z,turn] of [[-8.87,-.45,1],[8.87,.05,-1],[-8.87,6.64,1],[8.87,5,-1]]){
 shape(x,1.96,z,.08,1.15,1.69,0x644531);
 shape(x+turn*.05,1.96,z,.03,1.03,1.55,cream);
 const print=sheet(x+turn*.08,1.96,z,1.38,.87,outside);
 print.rotation.y=turn*Math.PI/2
}
for(const [r,c,y] of [[.75,ink,2.27],[.66,cream,2.27]]){
 const face=round(4.65,y,2.87,r,.05,c);face.rotation.x=Math.PI/2;
 if(c===cream)face.position.z-=.04
}
for(let j=0;j<12;j++)shape(4.65+.27*Math.sin(j*Math.PI/6),2.27+.27*Math.cos(j*Math.PI/6),2.79,.033,.034,.02,ink);
shape(4.65,2.38,2.78,.025,.25,.02,ink);shape(4.56,2.27,2.78,.2,.032,.02,ink);

// Bake fixed boxes and spheres into instanced batches to reduce iPad draw calls.
for(const b of blocks){
 if(b===door)continue;
 if(!walls.includes(b)){shadow(b.x,b.z,b.w*3.4,b.d*3.6);continue}
 const w=b.w*2,d=b.d*2;
 for(const [y,h] of [[.11,.22],[3.09,.12]])shape(b.x,y,b.z,w+.06,h,d+.06,0xf4eada)
}
for(const c of [wood,0xce8857,0xeaa16a])if(mats.has(c))mats.get(c).map=grain;
const fixed=new Map(),moving=new Set([screen,panel,...pulls,...lamps,...dynamic]);
for(const m of scene.children){
 if(!m.isMesh||moving.has(m)||![cube,ball,tube].includes(m.geometry))continue;
 const id=m.geometry.id+'-'+(m.material.map?'wood':'plain');
 if(!fixed.has(id))fixed.set(id,[]);
 fixed.get(id).push(m)
}
for(const list of fixed.values()){
 const mesh=new T.InstancedMesh(list[0].geometry,new T.MeshLambertMaterial({map:list[0].material.map}),list.length);
 list.forEach((m,i)=>{m.updateMatrix();mesh.setMatrixAt(i,m.matrix);mesh.setColorAt(i,m.material.color);scene.remove(m)});
 scene.add(mesh)
}

const family=[];
function actor(name,route,color,hair){
 const g=new T.Group(),dog=name==='Pip',legs=[],arms=[],eyes=[];
 scene.add(g);
 const part=(x,y,z,w,h,d,c,round=false)=>shape(x,y,z,w,h,d,c,g,round?ball:cube);
 part(0,1,0,.62,.76,.46,color,true);part(0,1.59,0,.56,.59,.53,0xffbe89,true);part(0,1.8,-.05,.61,.35,.57,hair,true);
 for(const s of [-1,1]){
 const leg=new T.Group();leg.position.set(.14*s,.71,0);g.add(leg);legs.push(leg);
 shape(0,-.31,0,.2,.62,.23,ink,leg);shape(0,-.61,.05,.24,.17,.36,hair,leg,ball);
 if(!dog){
 const arm=new T.Group();g.add(arm);arms.push(arm);arm.position.set(.32*s,1.28,0);
 shape(0,-.25,0,.19,.61,.23,color,arm,ball);shape(0,-.55,0,.16,.2,.16,0xffbe89,arm,ball)
 }
 eyes.push(part(.11*s,1.6,.245,.058,.075,.06,ink,true));
 if(dog||name==='Mom')part(.27*s,1.62,-.02,.15,.46,.36,hair,true)
 }
 part(0,1.46,.245,.14,.035,.04,ink);
 if(dog){g.scale.set(.68,.49,.8);part(0,.75,-.35,.58,.63,1,hair,true);part(0,1.48,.32,.27,.23,.27,ink,true);for(let s of [-1,1])legs.push(part(.14*s,.35,-.62,.19,.7,.2,hair))}
 const tail=new T.Group();
 if(dog){g.add(tail);tail.position.set(0,.91,-.74);shape(0,.22,-.28,.13,.13,.8,hair,tail,ball).rotation.x=.65}
 family.push({g,name,route,legs,dog,tail,arms,eyes,phase:0})
}
actor('Mom',[2,8,7,1,0,1],0xad4289,0x592d23);actor('Dad',[3,4,5,2,1,4],0x32937b,0x382926);actor('Pip',[4,1,7,6,0,1,2,5],gold,wood);
function blocked(x,z,r=.24){return blocks.some(b=>Math.abs(x-b.x)<b.w+r&&Math.abs(z-b.z)<b.d+r)}
function clear(x,z,a,b,list=walls){
 const n=Math.ceil(Math.hypot(a-x,b-z)*14);
 for(let i=1;i<n;i++)if(list.some(o=>Math.abs(x+(a-x)*i/n-o.x)<=o.w&&Math.abs(z+(b-z)*i/n-o.z)<=o.d))return false;
 return true
}
// Route around furniture on a half-metre grid.
function path(p,x,z){
 const q=[[Math.round(p.x*2)/2,Math.round(p.z*2)/2,null]],seen=new Set();let best=q[0],dist=Infinity;
 for(let i=0;i<q.length;i++){
 const cell=q[i],[a,b]=cell,d=Math.hypot(a-x,b-z);
 if(d<dist){dist=d;best=cell}if(d<.51)break;
 for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
 const u=a+dx,v=b+dz,k=u+','+v;
 if(Math.abs(u)>8.6||v< -8.6||v>8.6||seen.has(k)||blocked(u,v))continue;
 seen.add(k);q.push([u,v,cell])
 }}
 p.steps=[];while(best[2]){p.steps.unshift(best);best=best[2]}
}
function investigate(p,x,z){path(p,x,z);p.wait=0;p.search=true}
function resetActors(){
 family.forEach(p=>{const [x,z]=center(p.route[0]);Object.assign(p,{x,z,n:0,steps:[],wait:3,search:false});p.g.position.set(x,0,z);p.g.rotation.y=-Math.PI/2})
}
const slot='greatSneak1';
let saved;
try{saved=JSON.parse(localStorage.getItem(slot))}catch{}
function save(){saved={...state,items:[...state.items],...(hidden?{yaw:hidden.oldYaw,pitch:hidden.oldPitch}:{})};try{localStorage.setItem(slot,JSON.stringify(saved))}catch{}}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;$('modes').append(b)}
const intro=$('story').textContent;
function menu(title,story,resume=false){
 active=false;keys.clear();release();$('hud').hidden=true;$('menu').hidden=false;$('title').textContent=title;$('story').textContent=story;$('modes').replaceChildren();
 if(resume)button('Resume',play);
 else if(saved)button('Continue · '+saved.mode,()=>start(saved));
 for(const mode of ['Free Play','Easy','Normal','Hard'])button(mode,()=>start({mode,x:-5,z:1,yaw:.5,pitch:-.15,quiet:false,items:[]}))
}
function start(data){progress=0;lights();state={...data,items:[...data.items]};if(blocked(state.x,state.z)){state.x=-5;state.z=1}resetActors();hidden=false;noise=alert=0;save();play();say(state.mode==='Free Play'?'Explore anywhere. Nobody can catch you!':'Three exits! Open Bag for a map and clues.',4)}
function play(){active=true;$('menu').hidden=true;$('hud').hidden=false;focus=null;view()}
function finish(win,ending){
 fx(win?'win':'caught');
 if(win){saved=null;try{localStorage.removeItem(slot)}catch{}}
 else{Object.assign(state,{x:-5,z:1,yaw:.5,pitch:-.15});save()}
 menu(win?'Made it!':'Spotted!',win?ending||'Ben rolls out of the garage. His friends cheer as he joins the sunset race!':'Back to your bedroom. You kept your finds. Continue to try again.')
}
function pause(){if(active){save();menu('Paused','Resume here or start a new adventure.',true)}}
$('pause').onclick=pause;
$('full').onclick=()=>{if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{$('full').textContent='Use Home Screen'});else $('full').textContent='Add to Home Screen in Safari'};
$('bag').onclick=()=>{if(!active)return;menu('Backpack',(state.items.join(' • ')||'Empty')+'\n\nLaundry   |   Arcade   |   Garden room\nBedroom   |   Lounge   |   Kitchen\nStudy   |   Hall   |   Garage\n\nBike • Helmet and key from drawers.\nLaundry • Find the study crank.\nGarden • Read the arcade screens.',true);if(state.items.includes('remote'))button('Use TV remote',()=>{play();television()})};
$('quiet').onclick=()=>state.quiet=!state.quiet;
$('use').onclick=()=>{if(hidden){leaveCover()}else if(focus)focus.run();else say('Move closer and face an object.')};
const keys=new Set();let mx=0,mz=0,stickId,lookId,lx,lz;
function release(){mx=mz=0;stickId=lookId=null;$('nub').style.transform=''}
onkeydown=e=>{
 if(!active||e.repeat)return;keys.add(e.code);
 const id={KeyE:'use',KeyC:'quiet',KeyB:'bag',Escape:'pause'}[e.code];if(id)$(id).click()
};
onkeyup=e=>keys.delete(e.code);onblur=pause;
function moveStick(e){
 const b=$('stick').getBoundingClientRect(),x=e.clientX-b.left-b.width/2,z=e.clientY-b.top-b.height/2,r=Math.max(40,Math.hypot(x,z));
 mx=x/r;mz=z/r;$('nub').style.transform='translate('+mx*39+'px,'+mz*39+'px)'
}
$('stick').onpointerdown=e=>{e.currentTarget.setPointerCapture(e.pointerId);stickId=e.pointerId;moveStick(e)};
$('hud').onpointerdown=e=>{if(e.target===$('hud')&&lookId===null){e.currentTarget.setPointerCapture(e.pointerId);lookId=e.pointerId;lx=e.clientX;lz=e.clientY}};
onpointermove=e=>{
 if(e.pointerId===stickId)moveStick(e);
 if(e.pointerId===lookId){state.yaw-=(e.clientX-lx)*.006;state.pitch-=(e.clientY-lz)*.005;lx=e.clientX;lz=e.clientY}
};
onpointerup=onpointercancel=e=>{if(e.pointerId===stickId){stickId=null;mx=mz=0;$('nub').style.transform=''}if(e.pointerId===lookId)lookId=null};
function view(){
 state.pitch=Math.max(-1,Math.min(.85,state.pitch));
 $('hud').className=hidden?hidden.style:'';
 if(hidden){
 const diff=state.yaw-hidden.yaw;
 state.yaw=hidden.yaw+Math.max(-1.12,Math.min(1.12,diff));
 state.pitch=Math.max(-.26,Math.min(.35,state.pitch));
 cam.position.set(hidden.x,hidden.y,hidden.z)
 }else cam.position.set(state.x,state.quiet?.9:1.44,state.z);cam.rotation.set(state.pitch,state.yaw,0,'YXZ')
}
const key=k=>Number(keys.has(k));
let bark=0,autosave=0;
function tick(dt,t){
 const s=state,free=s.mode==='Free Play',easy=s.mode==='Easy',hard=s.mode==='Hard';
 timer-=dt;if(timer<=0)$('toast').textContent='';
 noise-=dt;bark-=dt;
 s.yaw+=(key('ArrowLeft')-key('ArrowRight'))*dt*2;s.pitch+=(key('ArrowUp')-key('ArrowDown'))*dt;
 const a=mx+key('KeyD')-key('KeyA'),b=mz+key('KeyS')-key('KeyW'),speed=(hidden?0:s.quiet?1.55:3.25)*dt/Math.max(1,Math.hypot(a,b)),c=Math.cos(s.yaw),u=Math.sin(s.yaw);
 const x=s.x+speed*(a*c+b*u),z=s.z+speed*(b*c-a*u);
 const prevX=s.x,prevZ=s.z;
 if(!blocked(x,s.z))s.x=x;if(!blocked(s.x,z))s.z=z;
 stride+=Math.hypot(s.x-prevX,s.z-prevZ);
 if(stride>.94){stride=0;fx('step',s.quiet?.16:.76)}
 crank.visible=!s.items.includes("crank");view();focus=null;let best=.46;
 if(!hidden)for(const o of actions){if(o.label()==="Take crank"&&!crank.visible)continue;
 const dx=o.x-s.x,dz=o.z-s.z,d=Math.hypot(dx,dz),score=-(dx*u+dz*c)/d-.08*d;
 if(d<o.range&&score>best&&clear(s.x,s.z,o.x,o.z)){focus=o;best=score}
 }
 $('use').textContent=hidden?'Step out':focus?focus.label():'Look closer';
 $('quiet').classList.toggle('on',s.quiet);$('dot').style.background=focus?'gold':'transparent';
 let seen='',near=false;
 for(const p of family){
 if(p.steps.length){
 const [tx,tz]=p.steps[0],dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*(p.dog?1.5:easy?.8:hard?1.65:1.1));
 if(d){p.x+=dx/d*step;p.z+=dz/d*step;const delta=Math.atan2(dx,dz)-p.g.rotation.y;
 p.g.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*10);
 p.phase+=step*(p.dog?10:6)}

 if(d<=step){p.steps.shift();if(!p.steps.length){p.wait=p.search?3:2;p.search=false}}
 }else if((p.wait-=dt)<=0){p.n=(p.n+1)%p.route.length;path(p,...center(p.route[p.n]))}
 else p.g.rotation.y+=dt*.65;
 const swing=p.steps.length?Math.sin(p.phase):0;
 p.legs.forEach((l,i)=>l.rotation.x=swing*(i===0||i===3?.49:-.49));
 p.arms.forEach((arm,i)=>arm.rotation.x=-p.legs[i].rotation.x*.85+.04*Math.sin(t*3));
 p.tail.rotation.y=Math.sin(t*(p.search?16:8))*.86;
 p.eyes.forEach(eye=>eye.scale.y=(t+p.route[0])%4<.12?.012:.075);
 p.g.position.set(p.x,.04*Math.abs(swing)+.009*Math.sin(t*3),p.z);
 const dx=s.x-p.x,dz=s.z-p.z,d=Math.hypot(dx,dz);
 if(free||hidden||d> (easy?4:hard?8:6)||!clear(p.x,p.z,s.x,s.z,blocks.filter(o=>o.m.scale.y>1.35)))continue;
 if(d<3)near=true;
 if(p.dog){if(d<2&&!s.quiet&&bark<=0){fx('bark');bark=7;sound(s.x,s.z);say('Pip barks! Sneak past him.')}continue}
 if(d<1||(Math.sin(p.g.rotation.y)*dx+Math.cos(p.g.rotation.y)*dz)>d*(s.quiet?.78:.56))seen=p.name;
 else if(d<2.4&&!s.quiet&&(a||b)&&!p.search)investigate(p,s.x,s.z)
 }
 alert=Math.max(0,alert+dt*(seen?(hard?1.65:easy?.43:.85):-1));
 if(alert>=1){finish(false);return}
 $('eye').textContent=hidden?'Hidden':free?'Free Play':seen?seen+' sees you '+Math.ceil(alert*100)+'%':noise>0?'Noise!':near?'Nearby':'Clear';
 $('eye').style.background=seen?'#bf3434':near?'#915600':'#154255';
 const room=rooms[Math.round(s.x/6)+1+(s.z>3?3:s.z< -3?6:0)];
 const hint=s.z< -3?(s.x< -3?'Turn bolt':s.x>3?'Garden lock':'Read screens'):s.items.includes('crank')?'Laundry bolt':s.items.includes('helmet')&&s.items.includes('bike key')?'Garage bike':easy?(s.items.includes('helmet')?'Kitchen drawer':'Bedroom drawer'):'Bag • Routes';
 $('goal').textContent=room+' · '+(free?'Explore':hint);
 if((autosave+=dt)>3){save();autosave=0}
}
let last=0;
function frame(ms){if(active){tick(Math.min(.05,(ms-last)/1000),ms/1000);renderer.render(scene,cam)}else if(ms<3000)renderer.render(scene,cam);last=ms;requestAnimationFrame(frame)}
resetActors();cam.position.set(-4.1,1.55,1.9);cam.lookAt(-6.9,1,-1.8);renderer.render(scene,cam);
if(renderer.domElement?.toDataURL)document.body.style.background='center / cover url('+renderer.domElement.toDataURL()+')';
menu('The Great Sneak',intro);requestAnimationFrame(frame)
