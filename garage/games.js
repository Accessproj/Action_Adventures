'use strict'
const $ = selector => document.querySelector(selector)
const stage = $('section'), statusLine = $('p'), controls = $('#controls')
const mode = location.search.slice(1).split('&')[0]
const memory = mode === 'memory', wash = mode === 'wash'
document.title = $('h1').textContent = memory ? 'Memory Match' : wash ? 'Car Wash' : 'Design a Car'
function button(parent, name, action, style=''){
  const b = document.createElement('button')
  b.textContent = name
  b.className = style
  b.onclick = action
  parent.append(b)
  return b
}
function shuffle(items){
  for(let i=items.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1))
    ;[items[i],items[j]] = [items[j],items[i]]
  }
  return items
}
async function matchGame(){
  $('#other').remove()
  statusLine.textContent = 'Loading photos…'
  await Promise.all(['Car_Club/cars','Plane_Club/planes'].map(path=>new Promise((resolve,reject)=>{
    const script = document.createElement('script')
    script.src = '../'+path+'.js'
    script.onload = resolve
    script.onerror = reject
    document.head.append(script)
  })))
  const options = $('#options')
  options.innerHTML = '<select aria-label="Pictures"><option>Both</option><option>Cars</option><option>Planes</option></select><select aria-label="Pairs" id="pairs"><option value="4">4 pairs</option><option value="6" selected>6 pairs</option><option value="8">8 pairs</option></select>'
  stage.className = 'board'
  let timer
  button(options,'New game',deal,'gold')
  options.onchange = deal
  function deal(){
    clearTimeout(timer)
    stage.replaceChildren()
    controls.replaceChildren()
    const count = Number($('#pairs').value), type = $('select').value
    const carCount = type==='Cars'?count:type==='Planes'?0:count/2
    function pick(list,n,folder){
      return shuffle(list.filter(row=>row[4]?.[0]?.[0])).slice(0,n).map(row=>({
        name:list===cars?row[0]+' '+row[1]:row[1],
        src:'../'+folder+'/'+row[4][0][0]
      }))
    }
    const pool = [...pick(cars,carCount,'Car_Club'),...pick(planes,count-carCount,'Plane_Club')]
    let first, locked=false, moves=0, found=0
    const tell = msg=>statusLine.textContent = msg+' · '+found+'/'+count+' pairs · Moves '+moves
    tell('Find two alike')
    shuffle([...pool,...pool]).forEach((item,i)=>{
      const card = button(stage,'?',flip,'card')
      const photo = new Image()
      photo.alt = item.name
      photo.onerror = ()=>{photo.onerror=null;photo.src=item.src}
      photo.src = item.src.replace('/photos/','/thumbnails/')
      function hide(){
        card.textContent='?'
        card.classList.remove('open')
        card.setAttribute('aria-label','Card '+(i+1))
      }
      hide()
      function flip(){
        if(locked || card.classList.contains('open')) return
        card.replaceChildren(photo)
        card.removeAttribute('aria-label')
        card.classList.add('open')
        if(!first){first={card,item,hide};tell(item.name);return}
        moves++
        if(first.item===item){
          found++
          for(const el of [card,first.card]){
            el.classList.add('done')
            el.setAttribute('aria-label',item.name+' matched')
          }
          first=null
          tell(found===count?'You found them all!':'Match!')
          if(found===count) button(controls,'Play again',deal,'gold')
        }else{
          locked=true
          tell('Try again')
          timer=setTimeout(()=>{hide();first.hide();first=null;locked=false;tell('Find two alike')},1300)
        }
      }
    })
  }
  deal()
}

const paints = ['#f44f46','#ffb819','#23c797','#3588f7','#995fe6','#fc77ab','#354860']
const choices = {
  Body:['Sport','SUV','Pickup'],
  Paint:['Red','Gold','Mint','Blue','Purple','Pink','Slate'],
  Wheels:['Classic','Star','Rally'],
  Decal:['Plain','Stripe','Bolt','Number 7']
}
const design = {}
const query = new URLSearchParams(location.search)
for(const [key,values] of Object.entries(choices)){
  const n = Number(query.get(key))
  design[key] = values[n] ? n : 0
}
function draw(){
  const {Body:b, Paint:p, Wheels:w, Decal:d} = design
  $('#other').href = '?'+(wash?'design':'wash')+'&'+new URLSearchParams(design)
  $('#other').textContent = wash?'Design a Car':'Go to Car Wash ›'
  const roof = ['M110 142 L221 75 Q236 66 260 66 H343 Q375 66 402 89 L461 142',
    'M76 142 L94 70 Q97 54 118 54 H345 Q365 54 378 69 L451 142',
    'M208 142 V73 Q208 54 231 54 H341 Q363 54 377 73 L431 142'][b]
  const glass = ['M161 132 L234 85 H284 V132Z M301 85 H345 Q367 85 386 101 L424 132Z',
    'M98 132 L113 74 H195 V132Z M211 74 H290 V132 H211Z M306 74 H348 L412 132 H306Z',
    'M229 132 V74 H279 V132Z M295 74 H342 L395 132Z'][b]
  function wheel(x){
    return `<g transform="translate(${x} 220)" stroke="#152f48" stroke-width="6">
      <circle r="48" fill="#263950"/><circle r="32" fill="${['#fff7d5','#b6dcf7','#ffbc36'][w]}"/>
      ${w===1?'<path fill="white" stroke-width="3" d="M0-28 7-9 27-9 11 4 17 23 0 12-17 23-11 4-27-9-7-9Z"/>':
      w===2?Array.from({length:8},(_,i)=>`<circle transform="rotate(${45*i})" cy="-21" r="2"/>`).join(''):''}
      <circle r="9" fill="#97aec4"/></g>`
  }
  stage.innerHTML = `<svg viewBox="0 0 600 300" xmlns="http://www.w3.org/2000/svg" aria-label="Car in the garage">
  <defs>
    <linearGradient id="window" x2="1" y2="1"><stop stop-color="#ecffff"/><stop offset=".5" stop-color="#88dbf4"/><stop offset=".51" stop-color="#60b7e0"/><stop offset="1" stop-color="#499aca"/></linearGradient>
    <linearGradient id="shine" x2="0" y2="1"><stop stop-color="white" stop-opacity=".28"/><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".24"/></linearGradient>
  </defs>
  <rect width="600" height="300" fill="${wash?'#7cd5df':'#ffce6f'}"/>
  <path stroke="white" opacity=".38" stroke-width="12" d="M0 35H600 M0 62H600 M0 89H600 M0 116H600 M0 143H600 M0 170H600"/>
  <path fill="none" stroke="#244561" stroke-width="29" d="M20 224V15H580V224"/>
  <path stroke="#fffce4" stroke-width="8" stroke-linecap="round" d="M65 15H221 M379 15H535"/>
  <path fill="#6787a1" d="M0 208H600V300H0Z"/>
  <ellipse cx="300" cy="260" rx="260" ry="18" fill="#203a57" opacity=".5"/>
  <g stroke="#152f48" stroke-width="6" stroke-linejoin="round" fill="${paints[p]}">
    <path d="${roof}Z"/>
    <path fill="url(#window)" stroke-width="4" d="${glass}"/>
    <path id="body" d="M65 136 H445 Q530 141 550 166 L560 211 Q560 228 535 228 H66 Q43 228 43 210 V156 Q43 136 65 136Z"/>
    <use href="#body" fill="url(#shine)"/>
    <path stroke="white" opacity=".55" stroke-linecap="round" d="M76 148H420"/>
    <path fill="#fff3a3" d="M500 157 Q550 157 552 184 H520Z"/>
    <rect x="44" y="155" width="32" height="31" rx="8" fill="#f32d45"/>
    <path stroke-linecap="round" stroke-width="12" d="M42 210H79 M523 210H561"/>
    <path stroke-linecap="round" d="M235 159h18 M326 159h18"/>
    ${['','<path stroke="white" stroke-width="11" d="M81 176H495 M201 196H399"/>','<path fill="#ffe04c" stroke-width="3" d="M228 176L340 164 317 180 386 174 268 215 292 191 220 203Z"/>','<circle cx="292" cy="182" r="32" fill="white"/><path fill="none" stroke-width="9" d="M277 168h28l-18 34"/>'][d]}
  </g>
  ${wheel(146)}${wheel(455)}
  <g id="spots"></g></svg>`
}
function customize(){
  function refresh(){
    draw()
    for(const b of controls.querySelectorAll('button[data-key]'))
      b.setAttribute('aria-pressed',design[b.dataset.key]===Number(b.value))
    statusLine.textContent = choices.Paint[design.Paint]+' '+choices.Body[design.Body]+' · '+choices.Wheels[design.Wheels]+' wheels'
  }
  for(const [key,values] of Object.entries(choices)){
    const row=document.createElement('div')
    row.className='row'
    row.innerHTML='<span>'+key+'</span>'
    controls.append(row)
    values.forEach((label,i)=>{
      const b=button(row,label,()=>{design[key]=i;refresh()})
      b.dataset.key=key
      b.value=i
      if(key==='Paint'){
        b.className='swatch'
        b.style.background=paints[i]
        b.setAttribute('aria-label',label)
        b.title=label
        b.textContent=''
      }
    })
  }
  button($('#options'),'Surprise me',()=>{
    for(const key in choices) design[key]=Math.floor(Math.random()*choices[key].length)
    refresh()
  })
  refresh()
}

function washCar(){
  const steps=['Scrub the mud','Rinse the bubbles','Dry the drops','Buff the stars']
  const marks=[
    '<path fill="#92512c" stroke="#60331d" d="M-30 5Q-40-13-19-16Q-11-39 6-24Q33-34 26-9Q43 12 20 17Q10 37-9 22Q-37 29-30 5Z"/><circle fill="#cc8551" cx="-11" cy="-9" r="6"/>',
    '<g fill="#defcff" stroke="#399bd4"><circle cx="-14" cy="6" r="19"/><circle cx="15" cy="11" r="16"/><circle cy="-10" r="21"/></g><circle cx="-6" cy="-16" r="6" fill="white"/>',
    '<path fill="#339fee" stroke="#075090" d="M0-31Q-44 22 0 28Q44 22 0-31Z"/><path stroke="white" fill="none" d="M-10 5Q-13 13-4 17"/>',
    '<path fill="#ffdf42" stroke="white" d="M0-32L9-9 31 0 9 9 0 32-9 9-31 0-9-9Z"/>'
  ]
  const points=[[253,101],[339,101],[92,171],[177,176],[260,186],[345,180],[429,169],[510,175]]
  let step=0, left, active=false
  draw()
  function report(){
    statusLine.textContent = (step+1)+'/4 · '+steps[step]+' · '+left+' left'
  }
  function start(){
    active=true
    controls.replaceChildren()
    left=points.length
    report()
    $('#spots').innerHTML=points.map(([x,y],i)=>`<g transform="translate(${x} ${y})" stroke-width="4" class="spot" role="button" tabindex="0" aria-label="${steps[step]} ${i+1}"><circle r="39" fill="transparent"/>${marks[step]}</g>`).join('')
  }
  function clean(target){
    const spot=target?.closest('.spot')
    if(!active || !spot || !stage.contains(spot)) return
    const keyboard=spot===document.activeElement
    spot.innerHTML=marks[step+1]||''
    spot.removeAttribute('class')
    spot.removeAttribute('tabindex')
    spot.removeAttribute('role')
    spot.removeAttribute('aria-label')
    if(--left){
      report()
      if(keyboard) $('.spot').focus()
      return
    }
    active=false
    step++
    const done=step===steps.length
    statusLine.textContent=done?'Sparkling clean!':'Ready to '+steps[step].toLowerCase()+'!'
    const next=button(controls,done?'Wash again':steps[step],()=>{if(done) step=0;start()},'gold')
    if(keyboard) next.focus()
  }
  stage.onpointerdown=e=>clean(e.target)
  stage.onpointermove=e=>{if(e.buttons&1) clean(document.elementFromPoint(e.clientX,e.clientY))}
  stage.onclick=e=>clean(e.target)
  stage.onkeydown=e=>{
    if(e.key==='Enter'||e.key===' '){e.preventDefault();clean(e.target)}
  }
  start()
  controls.textContent='Tap or swipe over each muddy spot.'
}
if(memory) matchGame().catch(()=>statusLine.textContent='Could not load the photo catalogs. Please reload.')
else if(wash) washCar()
else customize()
