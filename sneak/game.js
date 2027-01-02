'use strict';
const $=id=>document.getElementById(id), T=THREE, scene=new T.Scene(), cam=new T.PerspectiveCamera(72,1,.04,50);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:true})}catch(e){$('story').textContent='This adventure needs WebGL. Please enable hardware acceleration or try Safari on iPad.';throw e}
document.body.prepend(renderer.domElement);
function resize(){cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.4));renderer.setSize(innerWidth,innerHeight);renderer.render(scene,cam)}
onresize=resize;resize();
scene.background=new T.Color(0x9cdcff);
scene.add(new T.HemisphereLight(0xfff6df,0xded7ff,1.95));
const sun=new T.DirectionalLight(0xffefce,1.65);sun.position.set(4,9,5);scene.add(sun);
const blocks=[],actions=[],walls=[],wood=0xb36942,cream=0xffedc7,ink=0x233650,gold=0xffbf24,red=0xe84d42,blue=0x218baf;
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(.5,16,10),mats=new Map();
function shape(x,y,z,w,h,d,c,parent=scene,geo=cube){
 if(!mats.has(c))mats.set(c,new T.MeshLambertMaterial({color:c}));
 const m=new T.Mesh(geo,mats.get(c));m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m
}
function solid(x,z,w,d,h,c,wall=false){
 const m=shape(x,h/2,z,w,h,d,c),b={x,z,w:w/2,d:d/2,m};blocks.push(b);if(wall)walls.push(b);return m
}
function action(x,z,label,run,range=2){actions.push({x,z,label,run,range})}
const rooms=['Bedroom','Lounge','Kitchen','Study','Hall','Garage'];
const center=i=>[i%3*6-6,i<3?0:6];
for(let i=0;i<6;i++){
 const [x,z]=center(i),color=[0x77bfbc,0xffcb82,0xa9d792,0xc8aedb,0xf5ae91,0x91b6ca][i];
 for(let j=0;j<12;j++)shape(x,-.05,z-2.75+j*.5,6,.1,.495,i===5?0x98a2ac:j%2?0xde9f67:0xe9ae78);
 shape(x,3.25,z,6,.12,6,cream);
 shape(x,3.1,z,1.15,.15,.65,gold);shape(x,3,z,1,.08,.54,0xffffff);
 const side=i<3?-1:1,end=z+3*side;
 solid(x,end,6,.16,3.2,color,true);
 if(i!==5){
 shape(x,1.77,end-side*.1,2.8,1.75,.06,cream);
 shape(x,1.77,end-side*.15,2.6,1.55,.06,0x79d5ff);
 shape(x+.78,2.18,end-side*.19,.43,.43,.05,gold,scene,ball);
 for(let j=-2;j<=2;j++)shape(x+j*.49,1.18,end-side*.2,.63,.52+.21*Math.cos(j*4),.06,0x51a975,scene,ball);
 shape(x,1.8,end-side*.25,.08,1.65,.06,cream);shape(x,1.67,end-side*.25,2.7,.08,.06,cream);
 shape(x,.93,end-side*.22,3,.12,.42,wood);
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
 let open=false;
 action(x,z,()=>open?'Close drawer':'Open drawer',()=>{
 open=!open;for(const m of [drawer,handle])m.position.z+=dir*(open?.32:-.32);
 if(open&&item&&!state.items.includes(item)){state.items.push(item);say('Found '+item+'!');save()}else say(open?'Empty drawer':'Drawer closed');
 if(!state.quiet)sound(x,z)
 })
}
cabinet(-6,-2.32,'helmet');cabinet(6,-2.32,'bike key');cabinet(-6,8.32,'remote');cabinet(0,8.32,null);
for(const [x,z] of [[-8,2.3],[2,8.25],[8,-2.25],[-8,8.25]]){
 solid(x,z,1.48,1,2.45,wood);
 for(const s of [-1,1]){shape(x+s*.36,1.24,z-Math.sign(z)*.51,.66,2.3,.07,0xce8857);shape(x+s*.13,1.2,z-Math.sign(z)*.58,.09,.16,.1,gold)}
 action(x,z,()=>hidden?'Step out':'Hide inside',()=>{hidden=!hidden;say(hidden?'Hidden • Tap Step out to leave':'Back out')})
}
solid(-8, -.85,1.5,3.4,.47,wood);shape(-8,.58,-.85,1.55,.27,3.4,cream);shape(-8,.76,-.45,1.6,.21,2.55,red);shape(-8,.8,-2,1.2,.3,.57,cream,scene,ball);
solid(0,2,3,.95,.58,blue);shape(0,.86,2.4,3,.82,.3,blue);
for(const x of [-1.4,1.4])shape(x,.67,2,.3,.6,1,blue);
solid(0,-2.3,3,.7,.62,wood);shape(0,1.45,-2.3,2.5,1.45,.2,ink);
const screen=shape(0,1.45,-2.18,2.3,1.27,.05,0x102039);
function television(){screen.material=new T.MeshBasicMaterial({color:0x58ddff});sound(0,-2);say('TV on! Footsteps heading to the lounge.');setTimeout(()=>screen.material=mats.get(0x102039),7000)}
action(0,-2,()=>'Turn on TV',television);
solid(4,-2.25,1.3,1.15,2.4,cream);shape(4,1.6,-1.66,1.3,.05,.1,ink);shape(4.42,1,-1.62,.09,.63,.1,ink);
action(4,-2,()=>'Ring timer',()=>{sound(4,-2);say('Ding!')});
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
 door.x+=shift;panel.position.x=door.x;for(const m of pulls)m.position.x+=shift;
 for(const p of family)if(p.steps.length)path(p,...p.steps.at(-1));
 if(!state.quiet)sound(-6,3)
});
const family=[];
function actor(name,route,color,hair){
 const g=new T.Group(),dog=name==='Pip',legs=[];
 scene.add(g);
 const part=(x,y,z,w,h,d,c,round=false)=>shape(x,y,z,w,h,d,c,g,round?ball:cube);
 part(0,1,0,.62,.76,.46,color,true);part(0,1.59,0,.56,.59,.53,0xffbe89,true);part(0,1.8,-.05,.61,.35,.57,hair,true);
 for(const s of [-1,1]){
 legs.push(part(.14*s,.36,0,.22,.71,.26,ink));
 part(.34*s,1,0,.15,.63,.24,color,true);part(.11*s,1.6,.245,.058,.075,.06,ink,true);
 if(dog||name==='Mom')part(.27*s,1.62,-.02,.15,.46,.36,hair,true)
 }
 part(0,1.46,.245,.14,.035,.04,ink);
 if(dog){g.scale.set(.68,.49,.8);part(0,.75,-.35,.58,.63,1,hair,true);part(0,1.48,.32,.27,.23,.27,ink,true);for(let s of [-1,1])legs.push(part(.14*s,.35,-.62,.19,.7,.2,hair))}
 family.push({g,name,route,legs,dog})
}
actor('Mom',[2,1,0,1],0xad4289,0x592d23);actor('Dad',[3,4,5,4],0x32937b,0x382926);actor('Pip',[4,1,2,5],gold,wood);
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
 if(Math.abs(u)>8.6||v< -2.6||v>8.6||seen.has(k)||blocked(u,v))continue;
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
function save(){saved={...state,items:[...state.items]};try{localStorage.setItem(slot,JSON.stringify(saved))}catch{}}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;$('modes').append(b)}
const intro=$('story').textContent;
function menu(title,story,resume=false){
 active=false;keys.clear();release();$('hud').hidden=true;$('menu').hidden=false;$('title').textContent=title;$('story').textContent=story;$('modes').replaceChildren();
 if(resume)button('Resume',play);
 else if(saved)button('Continue · '+saved.mode,()=>start(saved));
 for(const mode of ['Free Play','Easy','Normal','Hard'])button(mode,()=>start({mode,x:-5,z:1,yaw:.5,pitch:-.15,quiet:false,items:[]}))
}
function start(data){state={...data,items:[...data.items]};if(blocked(state.x,state.z)){state.x=-5;state.z=1}resetActors();hidden=false;noise=alert=0;save();play();say(state.mode==='Free Play'?'Explore anywhere. Nobody can catch you!':'Find your helmet and bike key. Check drawers!',4)}
function play(){active=true;$('menu').hidden=true;$('hud').hidden=false;focus=null;view()}
function finish(win){
 if(win){saved=null;try{localStorage.removeItem(slot)}catch{}}
 else{Object.assign(state,{x:-5,z:1,yaw:.5,pitch:-.15});save()}
 menu(win?'Made it!':'Spotted!',win?'Ben rolls out of the garage. His friends cheer as he joins the sunset race!':'Back to your bedroom. You kept your finds. Continue to try again.')
}
function pause(){if(active){save();menu('Paused','Resume here or start a new adventure.',true)}}
$('pause').onclick=pause;
$('full').onclick=()=>{if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{$('full').textContent='Use Home Screen'});else $('full').textContent='Add to Home Screen in Safari'};
$('bag').onclick=()=>{if(!active)return;menu('Backpack',state.items.join(' • ')||'Empty. Search the drawers.',true);if(state.items.includes('remote'))button('Use TV remote',()=>{play();television()})};
$('quiet').onclick=()=>state.quiet=!state.quiet;
$('use').onclick=()=>{if(hidden){hidden=false;say('Back out')}else if(focus)focus.run();else say('Move closer and face an object.')};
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
$('stick').onpointerdown=e=>{stickId=e.pointerId;moveStick(e)};
$('hud').onpointerdown=e=>{if(e.target===$('hud')){lookId=e.pointerId;lx=e.clientX;lz=e.clientY}};
onpointermove=e=>{
 if(e.pointerId===stickId)moveStick(e);
 if(e.pointerId===lookId){state.yaw-=(e.clientX-lx)*.006;state.pitch-=(e.clientY-lz)*.005;lx=e.clientX;lz=e.clientY}
};
onpointerup=onpointercancel=e=>{if(e.pointerId===stickId){stickId=null;mx=mz=0;$('nub').style.transform=''}if(e.pointerId===lookId)lookId=null};
function view(){
 state.pitch=Math.max(-1,Math.min(.85,state.pitch));
 cam.position.set(state.x,state.quiet?.9:1.44,state.z);cam.rotation.set(state.pitch,state.yaw,0,'YXZ')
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
 if(!blocked(x,s.z))s.x=x;if(!blocked(s.x,z))s.z=z;
 view();focus=null;let best=.46;
 for(const o of actions){
 const dx=o.x-s.x,dz=o.z-s.z,d=Math.hypot(dx,dz),score=-(dx*u+dz*c)/d-.08*d;
 if(d<o.range&&score>best&&clear(s.x,s.z,o.x,o.z)){focus=o;best=score}
 }
 $('use').textContent=hidden?'Step out':focus?focus.label():'Look closer';
 $('quiet').classList.toggle('on',s.quiet);$('dot').style.background=focus?'gold':'transparent';
 let seen='',near=false;
 for(const p of family){
 if(p.steps.length){
 const [tx,tz]=p.steps[0],dx=tx-p.x,dz=tz-p.z,d=Math.hypot(dx,dz),step=Math.min(d,dt*(p.dog?1.5:easy?.8:hard?1.65:1.1));
 if(d){p.x+=dx/d*step;p.z+=dz/d*step;p.g.rotation.y=Math.atan2(dx,dz)}
 p.legs.forEach((l,i)=>l.rotation.x=Math.sin(t*8+i*Math.PI)*.35);
 if(d<=step){p.steps.shift();if(!p.steps.length){p.wait=p.search?3:2;p.search=false}}
 }else if((p.wait-=dt)<=0){p.n=(p.n+1)%p.route.length;path(p,...center(p.route[p.n]))}
 else p.g.rotation.y+=dt*.65;
 p.g.position.set(p.x,0,p.z);
 const dx=s.x-p.x,dz=s.z-p.z,d=Math.hypot(dx,dz);
 if(free||hidden||d> (easy?4:hard?8:6)||!clear(p.x,p.z,s.x,s.z,blocks.filter(o=>o.m.scale.y>1.35)))continue;
 if(d<3)near=true;
 if(p.dog){if(d<2&&!s.quiet&&bark<=0){bark=7;sound(s.x,s.z);say('Pip barks! Sneak past him.')}continue}
 if(d<1||(Math.sin(p.g.rotation.y)*dx+Math.cos(p.g.rotation.y)*dz)>d*(s.quiet?.78:.56))seen=p.name;
 else if(d<2.4&&!s.quiet&&(a||b)&&!p.search)investigate(p,s.x,s.z)
 }
 alert=Math.max(0,alert+dt*(seen?(hard?1.65:easy?.43:.85):-1));
 if(alert>=1){finish(false);return}
 $('eye').textContent=hidden?'Hidden':free?'Free Play':seen?seen+' sees you '+Math.ceil(alert*100)+'%':noise>0?'Noise!':near?'Nearby':'Clear';
 $('eye').style.background=seen?'#bf3434':near?'#915600':'#154255';
 const room=rooms[Math.round(s.x/6)+1+(s.z>3?3:0)];
 $('goal').textContent=room+' · '+(free?'Explore':!s.items.includes('helmet')?(easy?'Bedroom drawer':'Find helmet'):!s.items.includes('bike key')?(easy?'Kitchen drawer':'Find bike key'):'Ride out • Garage');
 if((autosave+=dt)>3){save();autosave=0}
}
let last=0;
function frame(ms){if(active){tick(Math.min(.05,(ms-last)/1000),ms/1000);renderer.render(scene,cam)}else if(ms<3000)renderer.render(scene,cam);last=ms;requestAnimationFrame(frame)}
resetActors();cam.position.set(-4.1,1.55,1.9);cam.lookAt(-6.9,1,-1.8);renderer.render(scene,cam);
if(renderer.domElement?.toDataURL)document.body.style.background='center / cover url('+renderer.domElement.toDataURL()+')';
menu('The Great Sneak',intro);requestAnimationFrame(frame)
