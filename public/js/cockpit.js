// Hero instrument panel. The motor runs only for a start-up sweep or a user gesture.
const motion=matchMedia('(prefers-reduced-motion: reduce)')
let ride='Motorcycle'
const cockpit=(()=>{
  const hero=$('.hero'), stage=$('.showroom'), tach=$('#tach')
  const rev=$('#rev'), sound=$('#sound'), rpm=$('#rpm')
  const sin=Math.sin,cos=Math.cos
  const radians=degrees=>degrees*Math.PI/180
  const point=(degrees,r)=>[r*cos(radians(degrees)),r*sin(radians(degrees))].map(v=>v.toFixed(2)).join(' ')
  const mark=(d,r1,r2)=>'M'+point(d,r1)+'L'+point(d,r2)
  const start=178,end=359,red=315
  const arc=(radius,a=start,b=end)=>'M'+point(a,radius)+'A'+[radius,radius,0,(b-a>180?1:0),1,point(b,radius)].join(' ')
  const dial=[]
  const path=(d,color,width,options='')=>dial.push('<path fill="none" stroke="'+color+'" stroke-width="'+width+'" d="'+d+'" '+options+'/>')
  path(arc(442),'#ffffff35',1)
  path(arc(431),'#ffffff24',1,'stroke-dasharray="1 5"')
  path(arc(398),'#ffffff45',1)
  path(arc(376),'#ffffff25',1)
  path(arc(362),'#ffffff38',1,'stroke-dasharray="2 9"')
  path(arc(284),'#d9fbc132',1)
  path(arc(411,red,end),'#c1ff34',7)
  for(let i=0;i<=120;i++){
    const angle=start+(end-start)*i/120
    const major=i%10===0
    const middle=i%5===0
    const tone=angle>=red?'#c1ff34':(major?'#e7eade':middle?'#ecf0dfb5':'#dcdfd480')
    path(mark(angle,426,major?392:middle?405:414),tone,major?4:2)
    if(major){
      const [x,y]=point(angle,345).split(' ')
      dial.push('<text x="'+x+'" y="'+y+'" '+(angle>=red?'class="limit"':'')+'>'+i/10+'</text>')
    }
  }
  path(arc(386),'#d4e3b924',12)
  path(arc(386),'#c1ff34',12,'pathLength="1" stroke-dasharray="1" stroke-dashoffset=".9" id="sweep"')
  path(mark(start,232,437),'#d6ff6b',3,'id="needle"')
  tach.innerHTML=dial.join('')
  const sweep=$('#sweep'),needle=$('#needle')
  const lineBox=$('.raceLines')
  for(let i=0;i<22;i++){
    const line=document.createElement('b')
    line.style.setProperty('--lineY',10+(i*39%83)+'%')
    line.style.setProperty('--length',6+i*11%30+'%')
    line.style.setProperty('--duration',.34+i*7%15/45+'s')
    line.style.setProperty('--wait',-i*.075+'s')
    lineBox.append(line)
  }

  // Four-stroke firing pulses and exhaust resonances, deliberately silent by default.
  let audio,level,pulses,filter,soundOn=false
  const Audio=window.AudioContext||window.webkitAudioContext
  if(!Audio)sound.hidden=true
  function prime(){
    if(!soundOn||!Audio)return
    try{
      if(!audio){
        audio=new Audio()
        level=audio.createGain()
        level.gain.value=0
        filter=audio.createBiquadFilter()
        filter.type='lowpass'
        filter.frequency.value=320
        filter.Q.value=1.1
        pulses=[1,1.012].map(speed=>{
          const source=audio.createOscillator()
          const re=new Float32Array(44),im=new Float32Array(44)
          for(let i=1;i<44;i++){
            const accent=i===3||i===6?1.7:i%2===0? .67:1
            im[i]=accent/Math.pow(i,.65)
            re[i]=.26*sin(i*3.7)/Math.sqrt(i)
          }
          source.setPeriodicWave(audio.createPeriodicWave(re,im))
          source.connect(filter)
          source.frequency.value=32*speed
          source.start()
          return source
        })
        filter.connect(level).connect(audio.destination)
      }
      audio.resume().catch(disableAudio)
    }catch{disableAudio()}
  }
  function disableAudio(){
    soundOn=false
    if(audio)audio.close().catch(()=>{})
    audio=null
    sound.hidden=true
  }
  function silence(){
    if(!audio)return
    const old=audio
    clearTimeout(old.gainTimer)
    level.gain.setTargetAtTime(0,audio.currentTime,.025)
    old.gainTimer=setTimeout(()=>{
      if(old===audio&&(!soundOn||!active))old.suspend().catch(()=>{})
    },230)
  }
  sound.onclick=()=>{
    soundOn=!soundOn
    sound.setAttribute('aria-pressed',String(soundOn))
    sound.title=soundOn?'Mute engine sound':'Enable engine sound'
    if(soundOn)burst()
    else silence()
  }
  const clamp=value=>Math.min(1,Math.max(0,value))
  let held=false,active=false,frame=0,prevTime=0,power=0,showUntil=0,pointer=null
  let intro=!motion.matches,started=0,inView=true
  const formatNumber=new Intl.NumberFormat('en-IN')
  const draw=amount=>{
    const fraction=ride==='Scooter'? .12+.57*amount:.10+.87*amount
    const speed=Math.round(fraction*1200)*10
    sweep.setAttribute('stroke-dashoffset',1-fraction)
    needle.setAttribute('transform','rotate('+(end-start)*fraction+')')
    stage.style.setProperty('--light',amount.toFixed(3))
    rev.style.setProperty('--turn',(-45+319*amount)+'deg')
    rpm.textContent=formatNumber.format(speed)
    if(audio&&soundOn&&active){
      const time=audio.currentTime
      const base=ride==='Scooter'?speed/120:speed/60
      pulses.forEach((source,i)=>source.frequency.setTargetAtTime(base*(1+i*.012),time,.017))
      filter.frequency.setTargetAtTime(300+amount*960,time,.025)
      level.gain.setTargetAtTime(.07+.08*amount,time,.025)
    }
  }
  function requestTick(){
    if(!frame&&inView&&!document.hidden)frame=requestAnimationFrame(tick)
  }
  function tick(now){
    frame=0
    if(!inView||document.hidden)return
    if(!started)started=now
    const dt=now-(prevTime||now-16)
    prevTime=now
    const elapsed=now-started
    let desired=held||now<showUntil?1:0
    if(intro){
      desired=clamp((elapsed-140)/610)
      if(elapsed>800){intro=false;desired=0}
    }
    if(desired>.98)desired-=.018*(1+sin(now/51))
    power+=(desired-power)*(1-Math.exp(-dt/(desired>power?144:180)))
    if(!desired&&power<.004)power=0
    const running=active&&(desired>0||power>.07)
    hero.classList.toggle('revving',running&&!motion.matches)
    if(!motion.matches)draw(power)
    else if(active){
      draw(power)
      sweep.setAttribute('stroke-dashoffset',1-(running? .75:.1))
      needle.setAttribute('transform','rotate('+(running?136:18)+')')
      rev.style.setProperty('--turn','0deg')
      stage.style.setProperty('--light',running?'1':'0')
    }
    if(held||now<showUntil||intro||power>0)requestTick()
    else stop()
  }
  function stop(){
    cancelAnimationFrame(frame);frame=0
    held=false;active=false;intro=false;prevTime=0;power=0;showUntil=0;pointer=null
    hero.classList.remove('revving')
    rev.classList.remove('lit')
    silence();draw(0)
  }
  function burst(){
    intro=false;active=true
    rev.classList.add('lit')
    showUntil=performance.now()+450
    prime();requestTick()
  }
  function release(){held=false;pointer=null}
  rev.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isPrimary)return
    pointer=e.pointerId;rev.setPointerCapture(pointer)
    held=true;burst()
  })
  for(const name of ['lostpointercapture','pointerup','pointercancel']){
    rev.addEventListener(name,e=>{if(e.pointerId===pointer)release()})
  }
  rev.addEventListener('contextmenu',e=>e.preventDefault())
  rev.addEventListener('keydown',e=>{
    if(![' ','Enter'].includes(e.key))return
    e.preventDefault()
    if(!e.repeat){held=true;burst()}
  })
  rev.addEventListener('keyup',e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release()}})
  rev.onclick=e=>{if(!e.detail&&!held)burst()}
  rev.onblur=release
  window.addEventListener('blur',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  motion.addEventListener('change',stop)
  new IntersectionObserver(([entry])=>{
    inView=entry.isIntersecting
    if(!inView)stop()
  }).observe(hero)
  hero.addEventListener('pointermove',e=>{
    if(!motion.matches&&e.pointerType==='mouse'&&innerWidth>900){
      stage.style.setProperty('--yaw',((e.clientX/innerWidth-.5)*16).toFixed(1)+'px')
    }
  })
  hero.addEventListener('pointerleave',()=>stage.style.setProperty('--yaw','0px'))
  function select(kind){
    hero.dataset.vehicle=kind
    $('.bikeShot').setAttribute('aria-hidden',String(kind!=='Motorcycle'))
    $('.scooterShot').setAttribute('aria-hidden',String(kind!=='Scooter'))
    if(!motion.matches&&inView){
      started=0;intro=true;requestTick()
    }else draw(0)
  }
  draw(0)
  if(intro)requestTick()
  return {select,stop}
})()
