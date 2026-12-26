// Keep the 3D viewer independent of the main thread's scroll and pointer event rates.
;(()=>{
  const host=$('#model'),chapters=all('[data-part]'),scope=$('.scope')
  const views=[
    ['The complete assembly','Scroll to separate the disc, carrier, hub and caliper. Drag the assembly to inspect it from another angle.'],
    ['Caliper and pads','The caliper squeezes two pads against the disc. We check pad wear and make sure the pistons move freely.'],
    ['Disc, carrier and hub','The disc fits around a carrier bolted to the hub. We check disc wear and mounting hardware when a brake lever pulses.']
  ]
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
  const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)}
  let value=0,target=0,angle=0,tilt=0,turn=0,lean=0
  let width=0,height=0,frame=0,last=0,drag=null,chapter=-1,pinned=false,manual=false
  let render=null,visible=false
  const pose={}
  function mark(i){
    if(i===chapter)return
    chapter=i
    chapters.forEach((btn,n)=>btn.setAttribute('aria-pressed',String(n===i)))
    $('#partInfo h3').textContent=views[i][0]
    $('#partInfo p').textContent=views[i][1]
    enter($('#partInfo'),[{opacity:.32,transform:'translateY(9px)'},{opacity:1,transform:'none'}],330)
  }
  function settle(a,b,k){
    return Math.abs(a-b)<.001||motion.matches?b:a+(b-a)*k
  }
  function draw(time){
    frame=0
    if(!visible||!width||!height)return
    const dt=last?Math.min(time-last,65):16
    last=time
    value=settle(value,target,1-Math.exp(-dt/53))
    const k=drag?1:1-Math.exp(-dt/48)
    angle=settle(angle,turn,k)
    tilt=settle(tilt,lean,k)
    pose.open=smooth((value-.11)/.36)
    pose.split=smooth((value-.44)/.51)
    pose.yaw=.40+.23*pose.open+.41*pose.split+angle
    pose.pitch=.12-.25*pose.open+.40*pose.split+tilt
    pose.roll=-.16+.30*value
    pose.spin=.84*smooth(value)
    if(host.dataset.renderer==='canvas')pose.yaw=clamp(pose.yaw,-1.36,1.36)
    sequence.style.setProperty('--assembly',value.toFixed(4))
    scope.style.setProperty('--spin',(value*48+angle*12)+'deg')
    mark(value<.28?0:value<.71?1:2)
    if(render)render(width,height,pose)
    if(value!==target||angle!==turn||tilt!==lean)request()
    else last=0
  }
  function request(){if(visible&&!frame)frame=requestAnimationFrame(draw)}
  function sync(){
    width=host.clientWidth;height=host.clientHeight
    request()
  }
  window.setWorkshop=(position,isPinned)=>{
    pinned=isPinned
    if(!manual&&target!==position){target=position;request()}
  }
  motion.addEventListener('change',()=>{manual=false;turn=lean=0;queueScroll();request()})
  chapters.forEach((btn,i)=>btn.onclick=()=>{
    const v=[0,.48,1][i]
    if(!pinned||motion.matches){
      manual=true;target=v;request()
    }else{
      manual=false
      const start=brakeStage.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(panel).top)+1
      const range=brakeStage.offsetHeight-panel.offsetHeight-2
      window.scrollTo({top:start+range*v,behavior:'smooth'})
    }
  })
  function rotate(delta){
    turn+=delta
    if(host.dataset.renderer==='canvas')turn=clamp(turn,-1.65,1.34-(pose.yaw-angle||0))
    request()
  }
  $('#left').onclick=()=>rotate(-.45)
  $('#right').onclick=()=>rotate(.45)
  $('#resetBrake').onclick=()=>{turn=lean=0;request()}
  host.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return
    host.setPointerCapture(e.pointerId)
    drag={x:e.clientX,y:e.clientY,id:e.pointerId}
  })
  host.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    lean=clamp(lean+(e.clientY-drag.y)*.007,-.85,.85)
    rotate((e.clientX-drag.x)*.009)
    drag.x=e.clientX;drag.y=e.clientY
  })
  host.addEventListener('lostpointercapture',()=>{drag=null})
  new ResizeObserver(sync).observe(host)
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    if(visible){sync();queueScroll()}
    else last=0
  },{rootMargin:'150px 0px'}).observe(host)

  function fallback(){
    const use=()=>{
      render=window.createBrakeFallback(host)
      sync()
    }
    if(window.createBrakeFallback){use();return}
    const s=document.createElement('script')
    s.src='js/brake.js';s.onload=use
    document.body.append(s)
  }
  async function load(){
    const canvas=document.createElement('canvas')
    if(!window.WebGL2RenderingContext||location.protocol==='file:'){fallback();return}
    try{
      const source=document.body.dataset.three||'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js'
      const library=import(source).catch(()=>null)
      const machinery=await import('./machinery.js')
      const data=machinery.buildBrake()
      const three=await Promise.race([library,new Promise(resolve=>setTimeout(()=>resolve(null),1300))])
      render=machinery.createRenderer(canvas,data,three)
      host.replaceChildren(canvas)
      host.dataset.renderer=three?'three':'webgl'
      canvas.addEventListener('webglcontextlost',fallback,{once:true})
      sync()
    }catch(err){
      console.warn('3D renderer unavailable. Loading canvas view.',err)
      fallback()
    }
  }
  const ahead=new IntersectionObserver(entries=>{
    if(!entries.some(entry=>entry.isIntersecting))return
    ahead.disconnect()
    load()
  },{rootMargin:'1100px 0px'})
  ahead.observe(brakeStage)
  mark(0);queueScroll()
})()