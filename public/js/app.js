const all=selector=>Array.from(document.querySelectorAll(selector))
const easeOut='cubic-bezier(.2,.76,.24,1)'
function enter(el,frames,duration){
  if(!motion.matches)el.animate(frames,{duration,easing:easeOut})
}

const menu=$('#menu'),navigation=$('#navigation')
function setMenu(open){
 menu.setAttribute('aria-expanded',String(open))
 navigation.classList.toggle('open',open)
}
menu.onclick=()=>{
 const open=menu.getAttribute('aria-expanded')==='false'
 setMenu(open)
 if(open)navigation.querySelector('a').focus()
}
document.addEventListener('click',e=>{if(!menu.contains(e.target))setMenu(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&navigation.classList.contains('open')){setMenu(false);menu.focus()}
})
document.addEventListener('focusin',e=>{
 if(!menu.contains(e.target)&&!navigation.contains(e.target))setMenu(false)
})
const contact=$('#contactNumber'),address=$('#address')
function detail(el,text,url){
 if(shop.sample){el.textContent=text;return}
 const link=document.createElement('a')
 link.textContent=text+' ↗';link.href=url
 el.append(link)
}
$('#sampleNotice').hidden=!shop.sample
detail(contact,shop.phone,'tel:'+shop.phone.replace(/[^+0-9]/g,''))
detail(address,shop.address,'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(shop.address))
$('#closed').textContent=shop.closedDay?'Closed on '+shop.closedDay:'Open daily'
document.querySelectorAll('[data-hours]').forEach(el=>el.textContent=hours)


// Only the original list is exposed to screen readers.
const brands=$('.brands')
const repeatedBrands=$('.brandSet').cloneNode(true)
repeatedBrands.setAttribute('aria-hidden','true')
$('.brandRail').append(repeatedBrands)
brands.classList.add('ready')

// Keep the six service choices, gallery and booking form in the same order.
const images=['diagnostics','oil','brakes','tyre','workshop','suspension']
const serviceRows=[],galleryPhotos=[]
let selected=-1
function showService(index){
  const i=(index+services.length)%services.length
  if(i===selected)return
  const direction=selected<0||index>selected?1:-1
  selected=i
  serviceRows.forEach((item,n)=>{
    item.querySelector('button').setAttribute('aria-expanded',String(i===n))
    item.lastElementChild.setAttribute('aria-hidden',String(i!==n))
    item.classList.toggle('chosen',i===n)
    galleryPhotos[n].classList.toggle('current',i===n)
  })
  $('#galleryBook span').textContent=services[i][0].toLowerCase()
  $('.photoIndex span').textContent='0'+(i+1)
  const current=galleryPhotos[i]
  if(i!==0||current.complete)current.loading='eager'
  enter(current,[
    {clipPath:direction>0?'inset(100% 0 0 0)':'inset(0 0 100% 0)',transform:'scale(1.07)'},
    {clipPath:'inset(0 0 0 0)',transform:'scale(1)'}
  ],490)
}
services.forEach(([name,desc,path],i)=>{
  const item=document.createElement('div')
  item.className='serviceItem'
  item.innerHTML='<button class="card" aria-controls="desc'+i+'"><span>0'+(i+1)+'</span><span>'+name+'</span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="'+path+'"/></svg></button><div class="serviceDescription" id="desc'+i+'"><div><p>'+desc+'</p></div></div>'
  item.firstElementChild.onclick=()=>showService(i)
  item.firstElementChild.onkeydown=e=>{
    if(!['ArrowDown','ArrowUp'].includes(e.key))return
    e.preventDefault()
    showService(i+(e.key==='ArrowDown'?1:-1))
    serviceRows[selected].firstElementChild.focus({preventScroll:true})
  }
  $('#cards').append(item)
  const photo=new Image()
  photo.alt=''
  photo.loading='lazy'
  photo.decoding='async'
  photo.src='assets/'+images[i]+'.webp'
  $('.photoStack').append(photo)
  serviceRows.push(item)
  galleryPhotos.push(photo)
})
showService(0)
$('#prevService').onclick=()=>showService(selected-1)
$('#nextService').onclick=()=>showService(selected+1)
$('#galleryBook').onclick=()=>book(services[selected][0])

// Technical drawing positions are percentages of the two image viewboxes.
const points={
  Motorcycle:[[32,27],[48,68],[18,71],[87,77],[44,54],[66,50]],
  Scooter:[[29,29],[63,80],[19,80],[84,86],[69,71],[76,57]]
}
const options=[
 ['Won’t start',0,'Tell us whether the starter clicks, turns slowly or stays silent.'],
 ['Oil change due',1,'Include the mileage and the date of your last oil change if you know them.'],
 ['Brakes squeal',2,'A brake check can cover pad wear, the disc and caliper movement.'],
 ['Tyre loses air',3,'Tell us which tyre loses pressure and how quickly it happens.'],
 ['Engine loses power',4,'Note whether it happens on startup, uphill or during acceleration.'],
 ['Rough over bumps',5,'Let us know if you feel it at the front, rear or both.']
]

let issue=-1
function scan(){
  enter($('.scanLine'),[
    {transform:'translateX(0)',opacity:0},
    {opacity:1,offset:.2},{opacity:1,offset:.75},
    {transform:'translateX(760%)',opacity:0}
  ],810)
}
function chooseIssue(index){
  if(index===issue)return
  issue=index
  const [,service,description]=options[index]
  $('.suggestion h3').textContent=services[service][0]
  $('.suggestion p').textContent=description
  for(const group of ['.symptoms','#pins']){
    Array.from($(group).children).forEach((button,i)=>button.setAttribute('aria-pressed',String(i===issue)))
  }
  enter($('.suggestion'),[{transform:'translateX(-8px)',opacity:.4},{transform:'none',opacity:1}],320)
  if($('#finder').getBoundingClientRect().top<innerHeight)scan()
}
function setDrawing(){
  const motorcycle=ride==='Motorcycle'
  $('#motorPlan').setAttribute('aria-hidden',String(!motorcycle))
  $('#scooterPlan').setAttribute('aria-hidden',String(motorcycle))
  $('.guideTop span').textContent=(motorcycle?'Fig. 01  /  ':'Fig. 02  /  ')+ride
  all('#pins button').forEach((pin,i)=>{
    const [x,y]=points[ride][i]
    pin.style.left=x+'%'
    pin.style.top=y+'%'
  })
}
options.forEach(([label],i)=>{
  const button=document.createElement('button')
  button.type='button'
  button.textContent=label
  button.onclick=()=>chooseIssue(i)
  $('.symptoms').append(button)
  const pin=document.createElement('button')
  pin.type='button'
  pin.setAttribute('aria-label',label)
  pin.title=label
  pin.onclick=button.onclick
  $('#pins').append(pin)
})
setDrawing()
chooseIssue(0)
function selectRide(type){
  if(type===ride)return
  ride=type
  all('[data-ride]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.ride===ride)))
  cockpit.select(ride)
  setDrawing()
  scan()
}
all('[data-ride]').forEach(button=>button.onclick=()=>selectRide(button.dataset.ride))
form.elements.kind.addEventListener('change',e=>{if(e.target.value)selectRide(e.target.value)})
$('#choose').onclick=()=>{
  const [symptom,index]=options[issue]
  book(services[index][0])
  form.elements.notes.value=symptom
}

// Reveal text only once. Restore native behavior when motion is reduced.
const reveals=new IntersectionObserver(entries=>{
  for(const item of entries)if(item.isIntersecting){
    item.target.classList.remove('waiting')
    if(item.target.classList.contains('blueprint'))scan()
    reveals.unobserve(item.target)
  }
},{rootMargin:'0px 0px -4% 0px'})
all('.reveal').forEach(el=>{
  if(el.getBoundingClientRect().top>innerHeight*.94)el.classList.add('waiting')
  reveals.observe(el)
})
all('details').forEach(details=>details.addEventListener('toggle',()=>{
  if(details.open)enter(details.querySelector('.answer'),[{transform:'translateY(-7px)',opacity:.1},{opacity:1,transform:'none'}],290)
}))
const milestones=$('#milestones')
const counters=new IntersectionObserver(entries=>{
 if(!entries.some(entry=>entry.isIntersecting))return
 counters.disconnect()
 if(motion.matches)return
 const numbers=[...milestones.querySelectorAll('[data-total]')]
 const format=new Intl.NumberFormat('en-IN')
 const start=performance.now()
 function count(now){
 const t=motion.matches?1:Math.min(1,Math.max(0,(now-start)/1020))
 for(const el of numbers){
 const total=Number(el.dataset.total)
 el.textContent=format.format(t===1?total:Math.floor(total*(1-(1-t)**3)))
 }
 if(t<1)requestAnimationFrame(count)
 }
 requestAnimationFrame(count)
},{threshold:.35})
counters.observe(milestones)



// One scroll coordinator for the hero, current section and assembly.
const heroPanel=$('.hero'),brakeStage=$('#workshop'),panel=$('.brake-story')
const readBar=$('.progress'),sequence=$('.sequence div')
const sections=all('#navigation a').map(a=>({a,el:$(a.hash)}))
let scrollFrame=0
const clamp01=n=>Math.max(0,Math.min(1,n))
function updateScroll(){
  scrollFrame=0
  const range=document.documentElement.scrollHeight-innerHeight
  const fraction=range>0?clamp01(scrollY/range):0
  const hero=heroPanel.getBoundingClientRect()
  const stage=brakeStage.getBoundingClientRect()
  const distance=stage.height-panel.offsetHeight-2
  const pinned=distance>1&&getComputedStyle(panel).position==='sticky'
  const pinTop=pinned?parseFloat(getComputedStyle(panel).top):0
  const travel=pinned?(pinTop-stage.top)/distance:(innerHeight*.85-stage.top)/(innerHeight*.7+stage.height)
  const position=motion.matches?0:clamp01(travel)
  const current=fraction>.995?sections.at(-1):sections.findLast(item=>item.el.getBoundingClientRect().top<innerHeight*.38)
  sections.forEach(({a})=>{
    if(a===current?.a){if(!a.hasAttribute('aria-current'))a.setAttribute('aria-current','location')}
    else a.removeAttribute('aria-current')
  })
  readBar.style.transform='scaleX('+fraction+')'
  if(hero.bottom>=0){
    const lift=motion.matches?0:clamp01(-hero.top/hero.height)
    heroPanel.style.setProperty('--travel',lift.toFixed(4))
  }
  if(stage.top<innerHeight&&stage.bottom>0)window.setWorkshop?.(position,pinned)
}
function queueScroll(){
  if(!scrollFrame)scrollFrame=requestAnimationFrame(updateScroll)
}
for(const event of ['scroll','resize','hashchange','pageshow','load'])window.addEventListener(event,queueScroll,{passive:true})
motion.addEventListener('change',queueScroll)
document.fonts.ready.then(queueScroll)
queueScroll()
