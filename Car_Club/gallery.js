const $=id=>document.getElementById(id)
const key=c=>c[0]+' '+c[1]
let favorites=new Set(),onlySaved=false,car=cars.find(c=>key(c)==='Ford Escape')||cars[0],photo=0,voice=null
try{favorites=new Set(JSON.parse(localStorage.getItem('club-stars')||'[]'))}catch(e){}
const brands=[...new Set(cars.map(c=>c[0]))].sort()
for(const b of brands)$('brands').add(new Option(b,b))
function pressed(id,state){$(id).setAttribute('aria-pressed',String(state))}
function browse(reset=true){
 const filter=$('brands').value
 const visible=cars.filter(c=>onlySaved?favorites.has(key(c)):!filter||filter===c[0])
 pressed('all',!onlySaved);pressed('saved',onlySaved)
 $('brands').hidden=onlySaved
 $('count').textContent=visible.length+(visible.length===1?' car':' cars')
 const list=$('list'),scroll=list.scrollTop
 list.replaceChildren()
 if(!visible.length)list.textContent='Tap the heart beside a car to save it here.'
 for(const b of brands){
  const group=visible.filter(c=>c[0]===b)
  if(!group.length)continue
  const heading=document.createElement('h2'),grid=document.createElement('div')
  heading.textContent=b;grid.className='grid';list.append(heading,grid)
  for(const c of group){
   const tile=document.createElement('button'),img=new Image(),name=document.createElement('span')
   tile.className='tile';tile.id='car'+cars.indexOf(c);tile.setAttribute('aria-label',key(c))
   img.alt='';img.loading='lazy';img.src=c[4][0][0];name.textContent=c[1]
   tile.append(img,name);tile.onclick=()=>choose(c);grid.append(tile)
   pressed(tile.id,c===car)
  }
 }
 list.scrollTop=reset?0:scroll
}
function showPhoto(n){
 const images=car[4]
 photo=(n+images.length)%images.length
 $('big').src=images[photo][0];$('big').alt=key(car)+' photo '+(photo+1)
 $('position').textContent=(photo+1)+' of '+images.length
 $('pager').hidden=$('picture').disabled=images.length===1
}
function stopVoice(){
 if(voice){voice=null;window.speechSynthesis.cancel()}
 $('label').textContent='Read aloud'
}
function choose(c){
 stopVoice()
 car=c
 $('make').textContent=c[0];$('model').textContent=c[1]
 $('years').textContent=c[2] ? c[2].replace('-',' – ')+(c[2].includes('-')?'':' – '+new Date().getFullYear()) : ''
 document.querySelectorAll('.tile').forEach(t=>pressed(t.id,t.id==='car'+cars.indexOf(c)))
 updateHeart();showPhoto(0)
}
function updateHeart(){
 const on=favorites.has(key(car))
 pressed('heart',on);$('heart').textContent=on?'♥':'♡'
 $('heart').setAttribute('aria-label',on?'Remove from favorites':'Add to favorites')
}
$('heart').onclick=()=>{
 const k=key(car)
 if(favorites.has(k))favorites.delete(k);else favorites.add(k)
 try{localStorage.setItem('club-stars',JSON.stringify([...favorites]))}catch(e){}
 updateHeart();if(onlySaved)browse(false)
}
$('next').onclick=$('picture').onclick=()=>showPhoto(photo+1)
$('prev').onclick=()=>showPhoto(photo-1)
$('brands').onchange=()=>{browse();if($('brands').value)choose(cars.find(c=>c[0]===$('brands').value))}
$('all').onclick=()=>{onlySaved=false;$('brands').value='';browse()}
$('saved').onclick=()=>{onlySaved=true;browse();const first=cars.find(c=>favorites.has(key(c)));if(first&&!favorites.has(key(car)))choose(first)}
$('listen').onclick=()=>{
 if(voice){stopVoice();return}
 if(!window.speechSynthesis){$('label').textContent='Voice unavailable';return}
 const u=new SpeechSynthesisUtterance(key(car)+(car[2]?', from '+$('years').textContent.replace(' – ',' to '):'')+'.')
 voice=u;u.lang='en-US';u.rate=.86
 u.onend=()=>{if(voice===u)stopVoice()}
 u.onerror=()=>{if(voice===u){voice=null;$('label').textContent='Try again'}}
 $('label').textContent='Stop';window.speechSynthesis.speak(u)
}
browse();choose(car)
$('list').scrollTop=Math.max(0,$('car'+cars.indexOf(car)).offsetTop-$('list').getBoundingClientRect().top-60)
