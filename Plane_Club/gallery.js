const $=id=>document.getElementById(id)
const key=c=>c[1]
let favorites=new Set(),onlySaved=false,plane=planes[0],photo=0,voice=null
try{favorites=new Set(JSON.parse(localStorage.getItem('plane-club-stars')||'[]'))}catch(e){}
const brands=[...new Set(planes.map(c=>c[0]))]
for(const b of brands)$('brands').add(new Option(b,b))
function pressed(id,state){$(id).setAttribute('aria-pressed',String(state))}
function browse(reset=true){
 const filter=$('brands').value
 const visible=planes.filter(c=>onlySaved?favorites.has(key(c)):!filter||filter===c[0])
 pressed('all',!onlySaved);pressed('saved',onlySaved)
 $('brands').hidden=onlySaved
 $('count').textContent=visible.length+(visible.length===1?' plane':' planes')
 const list=$('list'),scroll=list.scrollTop
 list.replaceChildren()
 if(!visible.length)list.textContent='Tap the heart beside a plane to save it here.'
 for(const b of brands){
  const group=visible.filter(c=>c[0]===b)
  if(!group.length)continue
  const heading=document.createElement('h2'),grid=document.createElement('div')
  heading.textContent=b;grid.className='grid';list.append(heading,grid)
  for(const c of group){
   const tile=document.createElement('button'),img=new Image(),name=document.createElement('span')
   tile.className='tile';tile.id='plane'+planes.indexOf(c);tile.setAttribute('aria-label',key(c))
   img.alt='';img.loading='lazy';const fullPhoto=c[4][0][0]
   img.onerror=()=>{img.onerror=null;img.src=fullPhoto}
   img.src=fullPhoto.replace(/^photos\//,'thumbnails/')
   name.textContent=c[1]
   tile.append(img,name);tile.onclick=()=>choose(c);grid.append(tile)
   pressed(tile.id,c===plane)
  }
 }
 list.scrollTop=reset?0:scroll
}
function showPhoto(n){
 const images=plane[4]
 photo=(n+images.length)%images.length
 $('big').src=images[photo][0];$('big').alt=key(plane)+' photo '+(photo+1)
 $('position').textContent=(photo+1)+' of '+images.length
 $('pager').hidden=$('picture').disabled=images.length===1
}
function stopVoice(){
 if(voice){voice=null;window.speechSynthesis.cancel()}
 $('label').textContent='Read aloud'
}
function choose(c,keepVoice=false){
 if(!keepVoice)stopVoice()
 plane=c
 $('make').textContent=({'Passenger jets':'Passenger jet','Propeller planes':'Propeller plane','WWII Military':'World War II','Modern Military':'Modern military','Early Military Jets':'Early military jet','Private Jets':'Private jet'})[c[0]]||c[0];$('model').textContent=c[1]
 $('years').textContent='First flight · '+c[2]+(c[6]?' · '+c[6]:'')
 $('hint').textContent=c[3]
 document.querySelectorAll('.tile').forEach(t=>pressed(t.id,t.id==='plane'+planes.indexOf(c)))
 updateHeart();showPhoto(0)
}
function updateHeart(){
 const on=favorites.has(key(plane))
 pressed('heart',on);$('heart').textContent=on?'♥':'♡'
 $('heart').setAttribute('aria-label',on?'Remove from favorites':'Add to favorites')
}
$('heart').onclick=()=>{
 const k=key(plane)
 if(favorites.has(k))favorites.delete(k);else favorites.add(k)
 try{localStorage.setItem('plane-club-stars',JSON.stringify([...favorites]))}catch(e){}
 updateHeart();if(onlySaved)browse(false)
}
$('next').onclick=$('picture').onclick=()=>showPhoto(photo+1)
$('prev').onclick=()=>showPhoto(photo-1)
$('brands').onchange=()=>{browse();if($('brands').value)choose(planes.find(c=>c[0]===$('brands').value))}
$('all').onclick=()=>{onlySaved=false;$('brands').value='';browse()}
$('saved').onclick=()=>{onlySaved=true;browse();const first=planes.find(c=>favorites.has(key(c)));if(first&&!favorites.has(key(plane)))choose(first)}
$('listen').onclick=()=>{
 if(voice){stopVoice();return}
 if(!window.speechSynthesis){$('label').textContent='Voice unavailable';return}
 const u=new SpeechSynthesisUtterance(plane[5]+(plane[6]?', '+plane[6]:'')+'. First flight in '+plane[2]+'. '+plane[3])
 voice=u;u.lang='en-US';u.rate=.86
 u.onend=()=>{if(voice===u)stopVoice()}
 u.onerror=()=>{if(voice===u){voice=null;$('label').textContent='Try again'}}
 $('label').textContent='Stop';window.speechSynthesis.speak(u)
}
browse();choose(planes.find(c=>c[0]===brands[0]))
$('list').scrollTop=0

// Keep the last working catalog on screen while checking GitHub Pages.
let checking=false
async function refreshCatalog(){
 if(checking || document.hidden || location.protocol==='file:')return
 checking=true
 const controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),15000)
 try{
  const response=await fetch('planes.js?check='+Date.now(),{cache:'no-store',signal:controller.signal})
  if(!response.ok)return
  const data=await response.text()
  const updated=JSON.parse(data.replace(/^\s*const\s+planes\s*=\s*/,'').replace(/;\s*$/,''))
  if(!Array.isArray(updated)||!updated.length||!updated.every(c=>Array.isArray(c)&&c.slice(0,3).every(v=>typeof v==='string')&&Array.isArray(c[4])&&c[4].length&&c[4].every(p=>typeof p[0]==='string'&&p[0].startsWith('photos/'))))return
  if(JSON.stringify(updated)===JSON.stringify(planes))return
  const filter=$('brands').value, previous=key(plane), image=plane[4][photo][0]
  planes.splice(0,planes.length,...updated)
  brands.splice(0,brands.length,...[...new Set(planes.map(c=>c[0]))])
  $('brands').options.length=1
  for(const b of brands)$('brands').add(new Option(b,b))
  $('brands').value=brands.includes(filter)?filter:''
  const selected=planes.find(c=>key(c)===previous)||planes.find(c=>c[0]===brands[0])
  browse(false)
  choose(selected,true)
  showPhoto(Math.max(0,selected[4].findIndex(p=>p[0]===image)))
 }catch(error){console.warn('Keeping the current Plane Club catalog.',error)}
 finally{clearTimeout(timeout);checking=false}
}
window.addEventListener('pageshow',refreshCatalog)
window.addEventListener('online',refreshCatalog)
document.addEventListener('visibilitychange',refreshCatalog)
setInterval(refreshCatalog,60000)
refreshCatalog()
