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
$('mute').onclick=()=>{hush();muted=!muted;soundLabel();if(!muted){unlock();fx('find')}try{localStorage.setItem('sneakMute',muted?'yes':'no')}catch{}};
// Safari speech is started directly by the Play or Preview gesture.
const speech=globalThis.speechSynthesis;
let voices=[],prefs={};
try{prefs=JSON.parse(localStorage.getItem('sneakVoices'))||{}}catch{}
const roles=['Mom','Dad','Ben'];
let talking=null,reply=null,elapsed=0,nextChat=0,nextCall=0,chatIndex=0;
const cooldown=new Map();
function savePrefs(){try{localStorage.setItem('sneakVoices',JSON.stringify(prefs))}catch{}}
function voiceFor(role){
 if(role==='Ben'){
  const others=[voiceFor('Mom'),voiceFor('Dad')];
  const spare=voices.filter(v=>!others.includes(v));
  return voices.find(v=>v.voiceURI===prefs.Ben)||spare.find(v=>/Junior|Eddy|Reed|Oliver/i.test(v.name))||spare[0]||voices[0]
 }
 const preferred=role==='Mom'?/Samantha|Ava|Allison|Karen|Serena|Moira|Tessa|Susan|Victoria/i:/Daniel|Aaron|Alex|Fred|Tom|Oliver|Arthur|Rishi|Gordon/i;
 const available=voices.filter(v=>v.voiceURI!==prefs[role==='Dad'?'Mom':'Dad']);
 return voices.find(v=>v.voiceURI===prefs[role])||available.find(v=>preferred.test(v.name))||
  (role==='Dad'?available.find(v=>v!==voiceFor('Mom')):available[0])||voices[0]
}
function loadVoices(){
 if(!speech)return;
 voices=speech.getVoices().filter(v=>/^en([-_]|$)/i.test(v.lang)).sort((a,b)=>Number(b.localService)-Number(a.localService));
 for(const role of roles){
  const list=$(role+'Voice');
  list.replaceChildren(new Option('Auto · '+(voiceFor(role)?.name||'English'),''));
  for(const v of voices)list.add(new Option(v.name+' · '+v.lang,v.voiceURI));
  list.value=voices.some(v=>v.voiceURI===prefs[role])?prefs[role]:''
 }
}
function hush(){
 const old=talking;talking=null;reply=null;$('dialogue').textContent='';
 if(old?.utterance)speech.cancel()
}
function speak(role,text,priority=1,preview=false){
 if(talking&&talking.priority>=priority&&!preview)return false;
 hush();
 const parent=role==='Ben'?state:family[roles.indexOf(role)];
 const dist=preview?0:Math.hypot(state.x-parent.x,state.z-parent.z);
 const volume=Math.max(.33,1-dist*.045)*(preview||clear(parent.x,parent.z,state.x,state.z)?1:.79);
 const kind=priority===1?(/^Ben[?,]|^Hey, Ben/.test(text)?'call':'chat'):
  priority===5?'caught':priority===4?'clue':priority===3?'lost':'noise';
 const line={role,priority,kind,text,created:elapsed,start:elapsed,word:0,finished:false,until:elapsed+Math.max(1.6,text.length*.063),deadline:elapsed+7};
 talking=line;
 if(!preview)$('dialogue').textContent=role+' • '+text;
 if(muted||prefs.off&&!preview||!speech||!globalThis.SpeechSynthesisUtterance)return true;
 try{
  const u=new SpeechSynthesisUtterance(text),voice=voiceFor(role);
  if(voice)u.voice=voice;
  u.lang=voice?.lang||'en-US';u.volume=volume;
  u.pitch=role==='Ben'?1.28:role==='Mom'?1.09:.86;u.rate=role==='Ben'?1.04:role==='Mom'?1:.94;
  line.utterance=u;line.waiting=true;
  u.onstart=()=>{line.start=elapsed;line.started=true};
  u.onboundary=e=>{
   if(e.name==='word'||!e.name){
    line.started=true;line.word=e.charIndex||0;line.start=elapsed
   }
  };
  u.onend=()=>{line.waiting=false;line.finished=true};
  u.onerror=()=>{line.waiting=false;if(talking===line)$('voiceHelp').textContent='Speech unavailable. Try another voice. Captions are still on.'};
  speech.speak(u)
 }catch{line.waiting=false}
 return true
}
function voiceLabel(){$('voiceSwitch').textContent=prefs.off?'Voices off':'Voices on'}
voiceLabel();loadVoices();speech?.addEventListener?.('voiceschanged',loadVoices);
$('voices').onclick=()=>{
 const box=$('voiceBox');box.hidden=!box.hidden;loadVoices();
 if(!box.hidden){
  $('voiceHelp').textContent=speech?'Choose an English voice for Ben and each parent. Captions stay on.':'This browser supports captions only.';
  box.scrollIntoView?.({block:'nearest'})
 }else hush()
};
$('voiceSwitch').onclick=()=>{hush();prefs.off=!prefs.off;savePrefs();voiceLabel()};
for(const role of roles){
 $(role+'Voice').onchange=e=>{prefs[role]=e.target.value;savePrefs();loadVoices()};
 $(role+'Test').onclick=()=>{
  if(muted){$('voiceHelp').textContent='Turn Sound on to hear a preview.';return}
  speak(role,role==='Ben'?'Hey, it’s Ben! Have you seen my bike?':role==='Mom'?'Ben, can you help me set the table?':'Ben, where did you put the remote?',1,true)
 }
}
function react(p,key,text,priority,gap){
 if(p.dog||!active||elapsed<(cooldown.get(key)||0))return;
 if(speak(p.name,text,priority))cooldown.set(key,elapsed+gap)
}
function resetDialogue(){
 hush();elapsed=0;chatIndex=0;cooldown.clear();nextCall=19;nextChat=36;
 speak('Mom','Could you turn the TV down a little?');
 reply={role:'Dad',text:'Sure. Is that soup I smell?',at:3.1}
}
const chats=[
 ['Dad','Have you seen my remote?','Mom','Did you check the study?'],
 ['Mom','Did you let Pip out?','Dad','He was just in here with me.'],
 ['Dad','Are the kids still playing outside?','Mom','I can hear them from here.'],
 ['Mom','How about a walk after dinner?','Dad','Pip would love that.']
];
// Dialogue stops the world but keeps speech and facial animation running.
let exchange=null,grace=0,callNumber=0;
const calls=[
 ['Ben? Are you still in your room?', 'I’m right here, Mom!', 'Okay, just checking.', 'Can I come help?', 'Sure. I’ll meet you in the kitchen.'],
 ['Ben, did you finish your homework?', 'Almost done, Dad.', 'Okay. Let me know if you get stuck.', 'Can you help me?', 'Sure. I’ll bring a pencil to your room.'],
 ['Ben, dinner’s almost ready!', 'Thanks, Mom!', 'You’re welcome, sweetheart.', 'What’s for dinner?', 'Tomato soup. I’ll go stir it.'],
 ['Hey, Ben! Have you seen Pip?', 'Try calling him, Dad.', 'Pip! Come here, boy!', 'I’ll check my room.', 'Thanks. I’ll check the garage.']
];
function beginExchange(parent,question,options,caught=false){
 hush();release();keys.clear();focus=null;
 exchange={parent,question,options,caught,stage:'choose'};
 $('hud').hidden=true;$('conversation').hidden=false;
 $('prompt').textContent=parent.name+' • '+question;
 $('answerTitle').textContent='What should Ben say?';
 $('answers').replaceChildren();
 for(const choice of options){
  const b=document.createElement('button');
  b.textContent=choice[0]||'Stay quiet';
  b.onclick=()=>chooseAnswer(choice);
  $('answers').append(b)
 }
 speak(parent.name,question,caught?5:1)
}
function chooseAnswer(choice){
 if(exchange?.stage!=='choose')return;
 hush();exchange.choice=choice;
 $('answers').replaceChildren();$('answerTitle').textContent='';
 if(choice[0]){
  exchange.stage='ben';$('prompt').textContent='Ben • '+choice[0];
  speak('Ben',choice[0],6)
 }else parentAnswer()
}
function parentAnswer(){
 const {parent,choice}=exchange;
 exchange.stage='answer';
 $('prompt').textContent=parent.name+' • '+choice[1];
 speak(parent.name,choice[1],exchange.caught?5:2)
}
function inBedroom(){return state.x< -3&&Math.abs(state.z)<3}
function callBen(i){
 const p=family[i%2],[question,a,b,c,d]=calls[i];
 beginExchange(p,question,[
  [a,b,i===3?'pip':'continue'],
  [c,d,['kitchen','bedroom','kitchen','garage'][i]],
  [null,'Ben? I’ll check your room.','bedroom']
 ])
}
function caughtBy(p){
 const hint=!state.items.includes('helmet')?'Your helmet is in your bedroom drawer.':
  !state.items.includes('bike key')?'The bike key is in the kitchen drawer.':'Your bike is in the garage.';
 const second=state.usedChance?
  ['Can I go play outside now?','We already talked about this. Back to your room, please.','return']:
  ['Can I have one more chance?','All right. Just this once.','chance'];
 beginExchange(p,'Ben, what are you doing out here?',[
  ['Sorry. I’ll go back to my room.','Thank you, Ben.','return'],
  [!state.items.includes('helmet')?'Where’s my helmet?':!state.items.includes('bike key')?'Have you seen my bike key?':'Where’s my bike?',hint+' Now back to your room.','return'],
  second
 ],true)
}
function endExchange(){
 const {parent,choice}=exchange,action=choice[2];
 exchange=null;hush();$('conversation').hidden=true;$('hud').hidden=false;
 nextCall=Math.max(nextCall,elapsed+25);nextChat=Math.max(nextChat,elapsed+9);
 if(action==='return'){finish(false);return}
 if(action==='chance'){
  state.usedChance=true;grace=8;alert=0;
  for(const p of family){
   p.visible=false;p.memory=0;p.notice=0;
   if(!p.dog)resumeJob(p)
  }
  say('One more chance! Move out of sight.',3)
 }else if(action==='pip')investigate(family[2],parent.x,parent.z,'treat');
 else if(action!=='continue'){
  const [x,z]=center({kitchen:2,bedroom:0,garage:5}[action]);
  investigate(parent,x,z,'visit')
 }
 save()
}
function exchangeTick(dt,t){
 if(exchange.stage!=='choose'&&!talking){
  if(exchange.stage==='ben')parentAnswer();else endExchange()
 }
 if(exchange)for(const p of family){
  if(!p.dog){
   const target=gaze(p);
   if(target){
    p.look+=(clamp(target.yaw,1.38)-p.look)*Math.min(1,dt*7);
    p.pitch+=(target.pitch-p.pitch)*Math.min(1,dt*8)
   }
  }
  pose(p,t,dt,0)
 }
}

function dialogueTick(dt){
 elapsed+=dt;
 if(talking&&elapsed>=talking.until&&(!talking.waiting||elapsed>=talking.deadline)){
  if(talking.waiting)speech?.cancel();
  talking=null;$('dialogue').textContent=''
 }
 if(talking||exchange)return;
 const calm=family.slice(0,2).every(p=>p.task==='patrol');
 if(reply&&elapsed>=reply.at){
  const r=reply;reply=null;
  if(calm)speak(r.role,r.text);
  return
 }
 if(!calm||reply)return;
 if(elapsed>=nextCall){
  callBen(callNumber++%4);
  nextCall+=41;return
 }
 if(elapsed>=nextChat&&Math.hypot(family[0].x-family[1].x,family[0].z-family[1].z)<9){
  const [role,text,other,answer]=chats[chatIndex++%chats.length];
  speak(role,text);reply={role:other,text:answer,at:elapsed+3.1};nextChat=elapsed+34
 }
}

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
function sound(x,z,radius=9){
 noise=1;
 for(const p of family){
  const reach=radius*(state.mode==='Hard'?1.35:1)*(p.dog?1.25:1);
  if(Math.hypot(p.x-x,p.z-z)<reach*(clear(p.x,p.z,x,z)?1:.73))investigate(p,x,z)
 }
}
const clues=[];
function cabinet(x,z,item){
 solid(x,z,1.65,.85,.94,wood);shape(x,.98,z,1.8,.11,1,cream);
 const dir=z<0?1:-1,drawer=shape(x,.68,z+dir*.44,1.5,.42,.1,0xeaa16a),handle=shape(x,.68,z+dir*.52,.43,.08,.11,ink);
 dynamic.push(drawer,handle);let open=false;
 function setOpen(value){
  open=value;drawer.position.z=z+dir*(open?.76:.44);handle.position.z=z+dir*(open?.84:.52)
 }
 clues.push({kind:'drawer',x,z:z+dir*.76,dir,open:()=>open,close:()=>{setOpen(false);return true}});
 action(x,z,()=>open?'Close drawer':'Open drawer',()=>{
 fx('drawer');setOpen(!open);
 if(open&&item&&!state.items.includes(item)){fx('find');state.items.push(item);say('Found '+item+'!');save()}else say(open?'Empty drawer':'Drawer closed');
 if(!state.quiet)sound(x,z,5)
 })
}
cabinet(-6,-2.32,'helmet');cabinet(6,-2.32,'bike key');cabinet(-6,8.32,'remote');cabinet(0,8.32,null);
for(const [x,z] of [[-8,2.3],[2,8.25],[8,2.25],[-8,8.25]]){
 solid(x,z,1.48,1,2.45,wood);
 for(const s of [-1,1]){shape(x+s*.36,1.24,z-Math.sign(z)*.51,.66,2.3,.07,0xce8857);shape(x+s*.13,1.2,z-Math.sign(z)*.58,.09,.16,.1,gold)}
 hideAt(x,z,'Hide inside','slats',x,z-.64,1.24,0)
}
const bed=solid(-8,-.85,1.5,3.4,.47,wood);bed.scale.y=.1;bed.position.y=.42;shape(-8,.58,-.85,1.55,.27,3.4,cream);shape(-8,.76,-.45,1.6,.21,2.55,red);shape(-8,.8,-2,1.2,.3,.57,cream,scene,ball);
solid(0,2,3,.95,.37,blue);shape(0,.86,2.4,3,.82,.3,blue);
for(const x of [-1.4,1.4])shape(x,.67,2,.3,.6,1,blue);
solid(0,-2.3,3,.7,.62,wood);shape(0,1.45,-2.3,2.5,1.45,.2,ink);
const screen=shape(0,1.45,-2.18,2.3,1.27,.05,0x102039);
const channel=viewMap.clone();channel.repeat.set(.72,.82);
const broadcast=new T.MeshBasicMaterial({map:channel});
let tvTime=0;
function television(){fx('tv');tvTime=7;sound(0,-2);say('Volume up! The TV can be heard nearby.')}
action(0,-2,()=>screen.material===broadcast?'Turn up TV':'Turn on TV',television);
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
function slide(){
 if([state,...family].some(p=>p&&Math.abs(p.z-3)<.39&&p.x< -4.7))return false;
 const shift=door.x===-6?-2:2;
 door.x+=shift;panel.position.x=door.x;for(const m of pulls)m.position.x+=shift;
 for(const p of family)if(p.steps.length)navigate(p,...p.steps.at(-1));
 return true
}
clues.push({kind:'study door',x:-6,z:3,open:()=>door.x!==-6,close:slide});
action(-6,3,()=>door.x===-6?'Open study':'Close study',()=>{
 if(!slide()){say('Give the door some room');return}
 fx('door');
 if(!state.quiet)sound(-6,3,6)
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
 shape(.67*s,.44,1.94,1.29,.22,.88,0x4b8392,scene,ball);
 const pillow=shape(.98*s,.8,2,.55,.53,.24,s===1?0xc07645:cream,scene,ball);pillow.rotation.z=s*.27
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
action(4.53,-1.36,()=>'Call Pip',()=>{fx('bark',.5);investigate(family[2],4.55,-1.28,'treat');say('Pip comes looking for a treat!')},1.7);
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

// Kitchen hob, soup pot and spoon
shape(5.68,1.05,-2.17,.74,.04,.6,ink);
round(5.68,1.1,-2.15,.49,.06,red);
round(5.68,1.22,-2.15,.51,.23,0x587783);
round(5.68,1.34,-2.15,.46,.012,0xe59035);
for(const x of [5.39,5.97])shape(x,1.26,-2.15,.16,.06,.11,ink);
const spoon=shape(5.68,1.48,-2.15,.036,.45,.036,wood);
dynamic.push(spoon);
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
// Joint transforms are evaluated off scene. Each articulated character draws in one batch.
function actor(name,route,color,hair){
 const dog=name==='Pip',mom=name==='Mom',skin=mom?0xe7ac83:0xcc906b,fur=0xbc743b,white=0xfff1d5;
 const g=new T.Group(),parts=[],legs=[],arms=[],eyes=[],ears=[];
 function joint(parent,x,y,z){const j=new T.Group();j.position.set(x,y,z);parent.add(j);return j}
 function form(parent,x,y,z,w,h,d,c,tilt=0){
  const m=joint(parent,x,y,z);m.scale.set(w,h,d);m.rotation.x=tilt;parts.push([m,new T.Color(c)]);return m
 }
 const body=joint(g,0,dog?.43:.88,0),head=joint(body,0,dog?.17:.66,dog?.36:.015);
 const face={brows:[],corners:[],pupils:[]};
 const tail=joint(body,0,.055,-.31);
 if(dog){
  form(body,0,0,0,.36,.4,.94,fur);
  form(body,0,-.025,.23,.34,.42,.39,white);
  form(body,0,.095,.27,.335,.39,.36,fur,-.35);
  form(body,0,.12,.296,.37,.105,.365,0x14778b,-.39);
  form(body,0,.03,.48,.064,.078,.025,gold);
  form(tail,0,.09,-.185,.088,.105,.47,fur,.5);
  form(tail,0,.205,-.374,.072,.083,.19,white,.65);
  form(head,0,.05,0,.39,.37,.375,fur);
  form(head,0,.101,.147,.077,.24,.085,white);
  form(head,0,-.018,.159,.235,.16,.26,white);
  form(head,0,.016,.278,.109,.071,.047,0x211a18);
  form(head,0,-.079,.212,.094,.034,.117,0xbf5f61);
 }else{
  if(!mom)g.scale.setScalar(1.072);
  const pants=mom?0x344961:0x434854;
  form(body,0,0,0,.415,.244,.294,pants);
  form(body,0,.207,0,mom?.416:.47,.58,.298,color);
  form(body,0,.089,0,.421,.26,.292,color);
  form(body,0,.394,0,mom?.479:.514,.21,.267,color);
  form(body,0,.475,0,.16,.22,.155,skin);
  form(body,0,.45,.018,.25,.085,.216,mom?cream:0x17514b);
  for(let i=0;i<3;i++)form(body,0,.34-i*.079,.142,.018,.018,.018,cream);
  form(head,0,0,0,.334,.419,.345,skin);
  form(head,0,-.083,.029,.278,.248,.233,skin);
  form(head,0,-.028,.17,.052,.071,.056,skin);
  face.mouth=form(head,0,-.092,.16,.082,.009,.018,0x501d20);
  face.lip=form(head,0,-.099,.161,.072,.012,.014,0xac5f50);
  face.teeth=form(head,0,-.09,.169,.062,.001,.005,0xffebd5);
  for(const side of [-1,1])face.corners.push(form(head,side*.036,-.092,.156,.032,.009,.013,0x813531));
  form(head,0,.121,-.042,.365,.239,.333,hair);
  form(head,0,.019,-.099,.359,.349,.222,hair);
  form(head,-.042,.143,.082,.274,.108,.151,hair).rotation.z=.23;
  if(mom){
   form(head,0,.149,-.191,.235,.216,.234,hair);
   form(head,0,.185,-.24,.18,.142,.163,0x81462e);
  }else{
   face.beard=form(head,0,-.157,.077,.216,.097,.171,hair);
   form(head,0,-.065,.165,.122,.033,.024,hair);
  }
 }
 for(const s of [-1,1]){
  const eye=joint(head,s*(dog?.09:.067),dog?.077:.017,dog?.156:.153);eyes.push(eye);
  if(!dog)form(eye,0,0,0,.062,.039,.029,0xfff4df);
  const pupil=joint(eye,0,0,0);face.pupils.push(pupil);
  form(pupil,0,0,.012,dog?.048:.032,dog?.054:.037,.024,0x342422);
  form(pupil,-.006,.007,.024,.009,.01,.006,0xffffff);
  if(dog){
   const ear=joint(head,.169*s,.138,0);ears.push(ear);
   form(ear,0,-.114,0,.125,.281,.187,0x754024,.23).rotation.z=s*.22;
  }else{
   face.brows.push(form(head,.068*s,.06,.151,.086,.016,.021,hair));
   form(head,s*.161,-.014,0,.046,.088,.049,skin);
   form(head,s*.15,.076,.042,.042,.141,.109,hair);
   if(mom)form(head,s*.168,-.055,.01,.023,.032,.024,gold);
   else form(head,s*.109,-.1,.083,.051,.15,.1,hair).rotation.z=-s*.36;
   const arm=joint(body,.218*s,.396,0),elbow=joint(arm,0,-.277,0);arms.push({arm,elbow,s});
   arm.rotation.z=s*.115;
   form(arm,0,-.116,0,.148,.362,.157,color);
   form(elbow,0,-.103,0,.107,.294,.115,mom?color:skin);
   form(elbow,0,-.268,0,.09,.161,.097,skin);
  }
  for(const end of dog?[1,-1]:[0]){
   const hip=joint(body,s*(dog?.116:.103),dog?0:-.035,end*.261);
   const knee=joint(hip,0,dog?-.196:-.405,0),foot=joint(knee,0,dog?-.183:-.374,0);
   legs.push({hip,knee,foot,sign:end===-1?-s:s,end});
   const fabric=dog?fur:mom?0x344961:0x434854;
   form(hip,0,dog?-.071:-.18,0,dog?.117:.191,dog?.314:.51,dog?.175:.222,fabric);
   form(knee,0,dog?-.079:-.161,0,dog?.087:.164,dog?.245:.516,dog?.099:.17,dog?white:fabric);
   form(foot,0,0,dog?.029:.05,dog?.107:.154,dog?.095:.132,dog?.17:.281,dog?white:0x44322c);
   if(!dog)form(foot,0,-.036,.054,.157,.059,.288,0xdbbd93)
  }
 }
 const mesh=new T.InstancedMesh(ball,new T.MeshLambertMaterial(),parts.length);
 mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 parts.forEach(([m,c],i)=>mesh.setColorAt(i,c));scene.add(mesh);
 const mark=shadow(0,0,dog?.86:1.05,dog?1.22:.83);
 function render(){
  g.updateMatrixWorld(true);parts.forEach(([m],i)=>mesh.setMatrixAt(i,m.matrixWorld));mesh.instanceMatrix.needsUpdate=true;
  mark.position.set(g.position.x,.056,g.position.z-body.position.z);mark.rotation.z=g.rotation.y
 }
 family.push({face,g,name,route,legs,dog,tail,arms,eyes,ears,head,body,render})
}
const clamp=(v,b)=>Math.max(-b,Math.min(b,v));
// The speaker and listener share a target during conversation. Calls into
// another room use a doorway or a remembered position, never hidden coordinates.
function gaze(p){
 let x,z,y=1.55;
 const speaking=talking?.role===p.name;
 if(p.visible&&!hidden){
  x=state.x;z=state.z;y=state.quiet?.9:1.44
 }else if(talking?.kind==='chat'&&p.task==='patrol'){
  const other=family[p===family[0]?1:0];
  x=other.x;z=other.z;y=other.name==='Dad'&&other.sit>.5?1.27:1.56;
  if(!clear(p.x,p.z,x,z,high)){
   // Face the opening leading toward the other room.
   const [cx,cz]=center(Math.round(p.x/6)+1+(p.z>3?3:p.z< -3?6:0));
   if(Math.abs(x-cx)>Math.abs(z-cz)){x=cx+3*Math.sign(x-cx);z=cz}
   else{x=cx+(Math.min(cz,z)<-3?1.92:0);z=cz+3*Math.sign(z-cz)}
  }
 }else if(speaking&&talking.kind==='call'){
  if(!hidden&&clear(p.x,p.z,state.x,state.z,high)&&Math.hypot(state.x-p.x,state.z-p.z)<5&&(state.mode==='Free Play'||inBedroom())){
   x=state.x;z=state.z;y=state.quiet?.9:1.44
  }else{
   const [cx,cz]=center(Math.round(p.x/6)+1+(p.z>3?3:p.z< -3?6:0));
   x=cx>-6?cx-3:cx+3;z=cz
  }
 }else if(p.task==='inspect'&&p.clue){
  x=p.clue.x;z=p.clue.z;y=p.clue.dir?.68:1.26
 }else if(speaking&&p.target){
  [x,z]=p.target;y=1.2
 }else return null;
 const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
 return {yaw:d<.15?0:angle(Math.atan2(dx,dz)-p.g.rotation.y),
  pitch:clamp(Math.atan2((p.name==='Dad'?1.66:1.55)-p.sit*.39-y,Math.max(.6,d)),.48)}
}
// Speech synthesis supplies word timing on some devices. Estimate the
// intermediate vowels and closures from spelling when timings are sparse.
function articulation(line){
 if(!line||line.finished||line.waiting&&!line.started&&elapsed-line.created<.3)return 0;
 const age=elapsed-line.start;
 const index=line.word+Math.floor(age*14);
 const c=line.text[index]?.toLowerCase();
 if(!c)return line.waiting?.38*(1+Math.sin(age*23)):0;
 if(/[ .?!,mbp]/.test(c))return 0;
 return (/[aeiouy]/.test(c)?1:.49)*(.84+.16*Math.sin(age*30))
}
function animateFace(p,t,dt){
 const f=p.face,line=talking?.role===p.name?talking:null;
 const chat=talking?.kind==='chat'&&p.task==='patrol';
 const suspicious=p.task==='inspect'||p.task==='search'||p.task==='listen';
 function ease(key,value,rate=8){p[key]+=(value-p[key])*Math.min(1,dt*rate)}
 ease('jaw',articulation(line),22);
 ease('smile',chat?1:p.task==='patrol'?.25:0);
 ease('frown',p.visible?.93:suspicious?.67:0);
 ease('surprise',p.visible?1:line?.kind==='call'?.72:suspicious?.35:0);
 ease('tilt',suspicious?.11:chat&&!line?-.07:0);
 const j=p.jaw,w=.083+.018*p.smile-.011*p.frown-.015*j;
 f.mouth.scale.set(w,.009+.047*j,.018);f.mouth.position.y=-.092-.012*j;
 f.teeth.scale.set(w*.73,.0001+.011*j,.006);f.teeth.position.y=-.089+.004*j;
 f.lip.position.y=-.098-.034*j;f.lip.scale.x=w*.89;
 if(f.beard)f.beard.position.y=-.157-.026*j;
 const curve=.44*p.smile-.22*p.frown;
 for(let i=0;i<2;i++){
  const side=i*2-1,b=f.brows[i],corner=f.corners[i];
  corner.position.set(side*w*.47,-.092+curve*.019-.01*j,.158);corner.rotation.z=side*curve;
  b.position.y=.062+.012*p.surprise+.005*p.smile+(suspicious&&i?.011:0);
  b.rotation.z=side*(-.105+.43*p.frown-.07*p.surprise);
  f.pupils[i].position.x=.021*p.eyeTurn;
  f.pupils[i].position.y=-.009*p.pitch;
  const blink=(t+(p.name==='Dad'?1.71:.53))%3.74;
  p.eyes[i].scale.y=(.98+.18*p.surprise-.11*p.smile)*Math.min(1,.07+Math.abs(blink-.084)*12)
 }
 headTurn(p);
}
function headTurn(p){
 const twist=clamp(p.look*.31,.41)*p.attention;
 p.body.rotation.y+=twist;
 p.head.rotation.y-=twist;
 p.head.rotation.x=p.head.rotation.x*(1-p.attention)+p.pitch+.033*p.jaw;
 p.head.rotation.z+=p.tilt
}

function pose(p,t,dt,moved){
 const {dog,body,head}=p;
 const before=p.phase;
 p.phase+=moved*(dog?8.7:4.95);
 if(Math.floor(before/Math.PI)!==Math.floor(p.phase/Math.PI)){
  const distance=Math.hypot(state.x-p.x,state.z-p.z);
  if(distance<4.5&&clear(state.x,state.z,p.x,p.z))fx('step',(dog?.22:.52)*(1-distance/4.5))
 }
 p.gait+=((moved>.0001?1:0)-p.gait)*Math.min(1,dt*12);
 const swing=Math.sin(p.phase)*p.gait;
 const sniff=dog&&!p.steps.length&&!p.visible;
 body.position.y=(dog?.43:.88)+.026*Math.abs(swing)+.004*Math.sin(t*3+p.n);
 body.rotation.y=-.058*swing;
 body.position.z=-.68*p.sit;
 body.position.y-=.36*p.sit;
 for(const {hip,knee,foot,sign,end} of p.legs){
  const lift=Math.max(0,sign*Math.cos(p.phase))*p.gait;
  const bend=(end===1?-.54:.52)*lift;
  hip.rotation.x=-sign*swing*(dog?.61:.385)-bend*.5;
  hip.rotation.x-=1.53*p.sit;knee.rotation.x=bend+1.53*p.sit;foot.rotation.x=-hip.rotation.x-bend
 }
 for(const {arm,elbow,s} of p.arms){
  arm.rotation.x=s*swing*.34+.03*Math.sin(t*2);
  elbow.rotation.x=-.18-.25*Math.abs(swing)-(p.visible?.47:0);
  arm.rotation.x-=p.sit*.72;elbow.rotation.x-=p.sit*.45;
  if(s===1){
   arm.rotation.x-=p.stir*(1.53+.12*Math.sin(t*4));elbow.rotation.x-=p.stir*.66;
   arm.rotation.z=.115+p.stir*(.08+.17*Math.cos(t*4))
  }
 }
 head.rotation.y=p.look;
 head.rotation.x=sniff?.83+Math.sin(t*7)*.11:p.visible?(dog?-.38:.18):.035*Math.sin(t*2);
 head.rotation.x+=p.stir*.39;head.position.y=dog?(sniff?-.074:.17):.66;
 head.rotation.z=dog&&p.notice>0?.26:-.024*swing;
 p.ears.forEach(e=>e.rotation.x=.16*Math.sin(2*p.phase)*p.gait+(p.notice>0?-.43:0));
 p.tail.rotation.y=Math.sin(t*(p.visible||p.task==='treat'?14:6))*.64;
 p.eyes.forEach(e=>e.scale.y=(t+p.route[0])%3.9<.115?.09:1);
 if(!dog)animateFace(p,t,dt);
 p.g.position.set(p.x,0,p.z);p.render()
}
actor('Mom',[2,8,7,1,0,1],0xad4289,0x592d23);actor('Dad',[1,4,3,5,2,1],0x32937b,0x382926);actor('Pip',[4,1,7,6,0,1,2,5],gold,wood);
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
 if(d<dist){dist=d;best=cell}if(d<(p.task==="patrol"&&!p.dog?.1:.51))break;
 for(const [dx,dz] of [[.5,0],[-.5,0],[0,.5],[0,-.5]]){
 const u=a+dx,v=b+dz,k=u+','+v;
 if(Math.abs(u)>8.6||v< -8.6||v>8.6||seen.has(k)||blocked(u,v))continue;
 seen.add(k);q.push([u,v,cell])
 }}
 p.steps=[];while(best[2]){p.steps.unshift(best);best=best[2]}
}
// Shorten the grid route only when the full width of the walker fits.
function passage(x,z,a,b){
 const n=Math.ceil(Math.hypot(a-x,b-z)*16);
 for(let k=1;k<=n;k++)if(blocked(x+(a-x)*k/n,z+(b-z)*k/n,.225))return false;
 return true
}
function navigate(p,x,z){
 path(p,x,z);
 const route=p.steps;p.steps=[];
 let a=p.x,b=p.z;
 for(let i=0;i<route.length;){
  let j=i;
  while(j+1<route.length&&passage(a,b,route[j+1][0],route[j+1][1]))j++;
  [a,b]=route[j];p.steps.push([a,b]);i=j+1
 }
}
function investigate(p,x,z,task='listen'){
 if(task!=='treat'&&(p.task==='treat'||p.task==='follow'&&p.memory>0))return;
 if(task==='listen'&&p.task==='patrol')react(p,'noise',p.name==='Dad'?'What was that?':'Ben? Is that you?',2,13);
 p.task=task;p.target=[x,z];p.notice=p.dog?.21:.4;p.wait=p.dog?3.2:2.6;
 navigate(p,x,z)
}
// Position, time spent there, and what the parent faces.
const schedule={
 Mom:[[6,-1.5,16,6,-2.2],[4,-1,4,4,-2],[6.5,0,5,8,0],[6,-6,5,4,-8],[0,-6,3,0,-8],[0,0,3,0,-2],[-6,0,5,-6,-2],[0,0,2,6,0]],
 Dad:[[0,1,21,0,-2],[0,6,4,0,8],[-6,6,4,-6,8],[-6,5,3,-6,3],[6,6,6,8,5],[6,0,4,4,-2],[0,0,2,0,2]]
};
function resumeJob(p){
 const job=schedule[p.name][p.job];
 p.task='patrol';p.target=null;p.clue=null;
 navigate(p,job[0],job[1])
}
function routine(p,dt){
 const list=schedule[p.name],job=list[p.job];
 const atWork=p.task==='patrol'&&!p.steps.length&&Math.hypot(p.x-job[0],p.z-job[1])<.58;
 const ready=atWork&&p.job===0&&Math.cos(p.g.rotation.y)<-.96;
 const blend=(v,on)=>Math.max(0,Math.min(1,v+(on?1:-1)*dt*2.4));
 p.sit=blend(p.sit,ready&&p.name==='Dad');
 p.stir=blend(p.stir,ready&&p.name==='Mom');
 if(p.task==='inspect'){
  const c=p.clue;
  if(!c.open()){p.task='search';p.wait=1.8;return}
  if(p.steps.length||p.notice>0)return;
  if(Math.hypot(p.x-c.x,p.z-c.z)<1.65&&c.close()){
   if(Math.hypot(state.x-p.x,state.z-p.z)<6)fx(c.dir?'drawer':'door',.55);
   p.task='search';p.wait=3.5;p.target=null
  }else if((p.wait-=dt)<=0)resumeJob(p);
  return
 }
 if(p.task==='patrol'||p.task==='listen'){
  for(const c of clues){
   if(!c.open()||family.some(q=>q.task==='inspect'&&q.clue===c))continue;
   const dx=c.x-p.x,dz=c.z-p.z;
   if(Math.hypot(dx,dz)>4.6||c.dir&&dz*c.dir>.15)continue;
   if(Math.abs(angle(Math.atan2(dx,dz)-p.g.rotation.y-p.look))>1.08||!clear(p.x,p.z,c.x,c.z,high))continue;
   p.clue=c;p.task='inspect';p.target=[c.x,c.z];p.notice=.55;p.wait=2.5;
   navigate(p,c.x,c.z+(c.dir||Math.sign(p.z-c.z)||1)*.85);
   const location=rooms[Math.round(c.x/6)+1+(c.z>3?3:0)].toLowerCase();
   react(p,'clue'+c.x+','+c.z,c.dir?'Who left this drawer open in the '+location+'?':'I thought I closed the study door.',4,8);
   say(p.name+' noticed the open '+c.kind+'!',2.3);return
  }
 }
 if(p.steps.length||p.visible||p.notice>0||p.task==='follow')return;
 if(p.task!=='patrol'){if((p.wait-=dt)<=0)resumeJob(p);return}
 if(!atWork){resumeJob(p);return}
 if((p.remaining-=dt)<=0){
  p.job=(p.job+1)%list.length;p.remaining=list[p.job][2];resumeJob(p)
 }
}

function resetActors(){
 tvTime=0;
 for(const c of clues)if(c.open()&&c.kind==='drawer')c.close();
 family.forEach(p=>{
  const [x,z]=center(p.route[0]);
  Object.assign(p,{x,z,n:0,steps:[],wait:3,task:'patrol',target:null,notice:0,phase:0,gait:0,look:0,speed:0,memory:0,replan:0,visible:false});
  Object.assign(p,{job:0,remaining:0,clue:null,sit:0,stir:0,jaw:0,smile:0,surprise:0,frown:0,tilt:0,attention:0,pitch:0,eyeTurn:0});
 if(!p.dog){
  const [x,z,seconds]=schedule[p.name][0];
  Object.assign(p,{x,z,remaining:seconds,sit:p.name==='Dad'?1:0,stir:p.name==='Mom'?1:0});
  p.g.rotation.y=Math.PI
 }else p.g.rotation.y=-Math.PI/2;
 pose(p,0,0,0)
 })
}
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const high=blocks.filter(b=>b.m.scale.y>1.3),medium=blocks.filter(b=>b.m.scale.y>.78);
function observe(p,s,dt,easy,hard,free){
 p.replan-=dt;p.memory-=dt;
 const dx=s.x-p.x,dz=s.z-p.z,d=Math.hypot(dx,dz);
 const bearing=angle(Math.atan2(dx,dz)-p.g.rotation.y-p.look);
 const sight=!hidden&&d<(easy?4:hard?8:6)&&clear(p.x,p.z,s.x,s.z,p.dog||s.quiet?medium:high);
 p.visible=!free&&sight&&p.task!=='treat'&&(d<.98||Math.abs(bearing)<(s.quiet?.73:1.04));
 if(p.visible){
  if(p.task!=='follow'||p.replan<=0){
   if(p.task!=='follow'){
    p.notice=.2;
    react(p,'caught',p.name==='Mom'?'Ben!':'Hey, Ben!',5,6)
   }
   p.target=[s.x,s.z];p.task='follow';p.replan=.42;
   if(d>1.06)navigate(p,s.x,s.z);else p.steps=[];
  }
  p.memory=1.3;p.wait=2.9;
  if(p.dog&&d<2.4&&!s.quiet&&bark<=0){
   fx('bark');bark=7;sound(p.x,p.z);say('Pip barks! Sneak past him.')
  }
 }else if(p.task==='follow'&&p.memory<=0){
  p.task='search';p.wait=3;
  const [lx,lz]=p.target;
  const lastRoom=rooms[Math.round(lx/6)+1+(lz>3?3:lz< -3?6:0)].toLowerCase();
  react(p,'lost','Ben? I just saw you in the '+lastRoom+'.',3,10)
 }else if(!free&&!hidden&&p.task==='patrol'&&!s.quiet&&walking&&d<(p.dog?4:2.65)&&clear(p.x,p.z,s.x,s.z)){
  investigate(p,s.x,s.z)
 }
 return !free&&sight&&d<3
}
function advance(p,dt,t,easy,hard){
 const dog=p.dog,watch=p.notice>0;
 p.notice-=dt;
 if(!dog)routine(p,dt);
 if(p.sit>.08&&(p.task!=="patrol"||p.job!==0)){p.moved=0;return}
 if(dog&&!p.steps.length&&!p.visible&&!watch&&(p.wait-=dt)<=0){
  p.task='patrol';p.target=null;p.n=(p.n+1)%p.route.length;
  navigate(p,...center(p.route[p.n]));p.wait=dog?1.65:2.7
 }
 const busy=!dog&&p.task==='patrol'&&!p.steps.length;
 const job=busy?schedule[p.name][p.job]:null;
 const aim=p.steps[0]||(busy?[job[3],job[4]]:p.target);
 const turn=aim?angle(Math.atan2(aim[0]-p.x,aim[1]-p.z)-p.g.rotation.y):0;
 const focus=dog?null:gaze(p);
 const look=focus?focus.yaw:p.visible?angle(Math.atan2(state.x-p.x,state.z-p.z)-p.g.rotation.y):
  busy?.14*Math.sin(t*.98):!p.steps.length?Math.sin(t*1.8+p.n)*(p.task==='patrol'?.47:.92):turn;
 const limit=focus?1.38:.87;
 p.look+=(clamp(look,limit)-p.look)*Math.min(1,dt*7);
 p.eyeTurn+=((focus?clamp(look-p.look,.5):0)-p.eyeTurn)*Math.min(1,dt*14);
 p.attention+=((focus?1:0)-p.attention)*Math.min(1,dt*8);
 p.pitch+=((focus?focus.pitch:0)-p.pitch)*Math.min(1,dt*8);
 const maxTurn=(dog?5.8:3.8)*dt;
 p.g.rotation.y+=Math.max(-maxTurn,Math.min(maxTurn,turn));
 let moved=0;
 if(p.steps.length&&!watch){
  const [x,z]=aim,d=Math.hypot(x-p.x,z-p.z);
  const pace=(dog?1.43:easy?.83:hard?1.54:1.07)*(p.task==='follow'?1.47:p.task==='patrol'?1:1.16);
  const target=pace*Math.max(0,Math.cos(turn))*(p.steps.length===1?Math.min(1,.23+d*2):1);
  p.speed+=(target-p.speed)*Math.min(1,dt*7);
  if(d>.001&&Math.abs(turn)<1.34){
   const step=Math.min(d,dt*p.speed),ux=(x-p.x)/d,uz=(z-p.z)/d;
   let nx=p.x+step*ux,nz=p.z+step*uz;
   for(const other of family){
    if(other===p||Math.hypot(other.x-nx,other.z-nz)>.73)continue;
    const side=(other.x-p.x)*uz-(other.z-p.z)*ux>0?-1:1;
    if((other.x-p.x)*ux+(other.z-p.z)*uz>0){
     const a=nx+side*uz*step*.86,b=nz-side*ux*step*.86;
     if(!blocked(a,b)&&passage(a,b,x,z)){nx=a;nz=b}
    }
   }
   if(!blocked(nx,nz,.205)){moved=Math.hypot(nx-p.x,nz-p.z);p.x=nx;p.z=nz}
   else navigate(p,...p.steps.at(-1))
  }
  if(Math.hypot(p.x-x,p.z-z)<.045)p.steps.shift()
 }else p.speed=0;
 p.moved=moved
}
// Keep personal space at shared destinations and in narrow doorways.
function separate(){
 for(let i=0;i<family.length;i++)for(const q of family.slice(i+1)){
  const p=family[i],dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz),gap=p.dog||q.dog?.57:.64;
  if(d>=gap)continue;
  const u=d?dx/d:1,v=d?dz/d:0;
  function shift(a,amount){
   const x=a.x+u*amount,z=a.z+v*amount;
   if(blocked(x,z,.21))return false;
   a.x=x;a.z=z;return true
  }
  if(!shift(p,(d-gap)/2))shift(q,gap-d);
  else if(!shift(q,(gap-d)/2))shift(p,(d-gap)/2);
  for(const a of [p,q]){
   if(a.steps.length===1&&Math.hypot(a.steps[0][0]-a.x,a.steps[0][1]-a.z)<gap)a.steps=[]
  }
 }
}
const slot='greatSneak1';
let saved;
try{saved=JSON.parse(localStorage.getItem(slot))}catch{}
function save(){saved={...state,items:[...state.items],...(hidden?{yaw:hidden.oldYaw,pitch:hidden.oldPitch}:{})};try{localStorage.setItem(slot,JSON.stringify(saved))}catch{}}
function button(label,fn){const b=document.createElement('button');b.textContent=label;b.onclick=fn;$('modes').append(b)}
const intro=$('story').textContent;
function menu(title,story,resume=false){
 hush();$('conversation').hidden=true;$('voiceBox').hidden=true;active=false;keys.clear();release();$('hud').hidden=true;$('menu').hidden=false;$('title').textContent=title;$('story').textContent=story;$('modes').replaceChildren();
 if(resume)button('Resume',play);
 else if(saved)button('Continue · '+saved.mode,()=>start(saved));
 for(const mode of ['Free Play','Easy','Normal','Hard'])button(mode,()=>start({mode,x:-5,z:1,yaw:.5,pitch:-.15,quiet:false,items:[]}))
}
function start(data){exchange=null;grace=callNumber=0;$('conversation').hidden=true;if(door.x!==-6){door.x=-6;panel.position.x=-6;for(const m of pulls)m.position.x=-5.3}progress=0;lights();state={...data,items:[...data.items]};if(blocked(state.x,state.z)){state.x=-5;state.z=1}resetActors();hidden=false;bark=stride=noise=alert=0;save();play();resetDialogue();say(state.mode==='Free Play'?'Explore anywhere. Nobody can catch you!':'Three exits! Open Bag for a map and clues.',4)}
function play(){hush();active=true;$('menu').hidden=true;$('hud').hidden=false;focus=null;view();
 if(exchange){
  $('conversation').hidden=false;$('hud').hidden=true;
  const {stage,parent,question,choice,caught}=exchange;
  if(stage==='choose')speak(parent.name,question,caught?5:1);
  else if(stage==='ben')speak('Ben',choice[0],6);
  else parentAnswer()
 }
}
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
 if(!active||e.repeat)return;
 if(exchange){if(e.code==='Escape')pause();return}keys.add(e.code);
 const id={KeyE:'use',KeyC:'quiet',KeyB:'bag',Escape:'pause'}[e.code];if(id)$(id).click()
};
onkeyup=e=>keys.delete(e.code);onblur=()=>{if(active)pause();else hush()};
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
let walking=false,bark=0,autosave=0;
function tick(dt,t){
 dialogueTick(dt);
 if(exchange){exchangeTick(dt,t);return}
 grace=Math.max(0,grace-dt);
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
 let seen='',near=false,checking='';
 walking=Math.hypot(s.x-prevX,s.z-prevZ)>.001;
 for(const p of family){
  if(observe(p,s,dt,easy,hard,free||grace>0||inBedroom()))near=true;
  advance(p,dt,t,easy,hard);
  if(p.visible&&!p.dog)seen=p.name;
  if(!free&&!p.dog&&p.task!=='patrol'&&!p.visible&&Math.hypot(p.x-s.x,p.z-s.z)<5)checking=p.name+(p.task==='visit'?' walking':p.task==='listen'?' heard it':p.task==='inspect'?' checking':' searching')
 }
 tvTime-=dt;channel.offset.x=.14+.14*Math.sin(t*.36);
 screen.material=tvTime>0||family[1].sit>.3?broadcast:mats.get(0x102039);
 spoon.rotation.z=family[0].stir*.29*Math.cos(t*4);spoon.rotation.x=.38+family[0].stir*.24*Math.sin(t*4);
 separate();for(const p of family)pose(p,t,dt,p.moved);
 alert=Math.max(0,alert+dt*(seen?(hard?1.65:easy?.43:.85):-1));
 if(alert>=1){caughtBy(family.find(p=>p.name===seen));return}
 $('eye').textContent=hidden?'Hidden':grace>0?'Move away • '+Math.ceil(grace):free?'Free Play':inBedroom()?'Safe':seen?seen+' sees you '+Math.ceil(alert*100)+'%':noise>0?'Noise!':checking|| (near?'Nearby':'Clear');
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
