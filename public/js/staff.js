const login=$('#login')
let jobs=[],challenge='',staff=false,version=0
$('#filter').add(new Option('All statuses',''))
for(const s of statuses)$('#filter').add(new Option(s,s))
function lock(){
 staff=false;jobs=[];version++
 $('#office').hidden=true;login.hidden=false;$('#rows').replaceChildren();$('#metrics').replaceChildren()
 $('#query').value='';$('#filter').value=''
 dialog.close();form.reset();resetLogin()
 $('#todayStats').textContent=''
 $('#today').setAttribute('aria-pressed','false')
 receipt=''

}
function resetLogin(){
 challenge='';login.reset();login.querySelector('.error').textContent=''
 $('#credentials').hidden=$('#credentials').disabled=false
 $('#verification').hidden=$('#verification').disabled=true
 login.querySelector('[type=submit]').textContent='Send code ↗'
}
$('#restart').onclick=resetLogin
async function loadOrders(quiet=false){
 const ticket=++version
 $('#notice').textContent='';$('#retry').hidden=true
 try{
 const list=await api('orders')
 if(ticket!==version)return
 jobs=list;staff=true;login.hidden=true;$('#office').hidden=false

 render()
 }catch(e){
  if(ticket!==version)return
  if(quiet&&e.status===401)return
  $('#notice').textContent=e.message;$('#retry').hidden=false
 }
}

$('#refresh').onclick=$('#retry').onclick=()=>loadOrders()
$('#logout').onclick=async()=>{
 try{await api('logout',{});lock()}
 catch(e){$('#notice').textContent='Sign-out failed. Please retry.'}
}

submit(login,async data=>{
 if(!challenge){
 const result=await api('login',data)
 challenge=result.challenge
 login.elements.password.value=''
 $('#credentials').hidden=$('#credentials').disabled=true
 $('#verification').hidden=$('#verification').disabled=false
 login.querySelector('[type=submit]').textContent='Verify and sign in ↗'
 login.elements.code.focus()
 }else{
 await api('verify',{challenge,code:data.code})
 resetLogin();await loadOrders()
 }
})

function render(){
 const body=$('#rows'),q=$('#query').value.trim().toLowerCase(),filter=$('#filter').value
 const today=todayIST(),onlyToday=$('#today').getAttribute('aria-pressed')==='true'
 const current=jobs.filter(job=>job.date===today)
 const active=current.filter(job=>['Scheduled','In progress'].includes(job.status))
 $('#todayStats').textContent=new Date().toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Kolkata'})+' · '+active.length+' scheduled or in progress today'
 const pool=onlyToday?current:jobs
 $('#metrics').replaceChildren()
 for(const [i,status] of statuses.entries()){
  const tile=document.createElement('button'),count=document.createElement('strong')
  tile.textContent=status;count.textContent=pool.filter(j=>j.status===status).length
  tile.dataset.state=i;tile.setAttribute('aria-pressed',String(filter===status))
  tile.onclick=()=>{$('#filter').value=filter===status?'':status;render();$('#metrics').children[i].focus({preventScroll:true})}
  tile.append(count);$('#metrics').append(tile)
 }
 body.replaceChildren()
 const visible=pool.filter(j=>(!filter||j.status===filter)&&[j.customer,j.kind,j.vehicle,j.phone,'#'+j.id,j.tech,j.service].join(' ').toLowerCase().includes(q))
 if(onlyToday)visible.sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'))
 const labels=Array.from(document.querySelectorAll('th'),th=>th.textContent)
 for(const j of visible){
  const row=body.insertRow()
  function cell(text){
   const col=row.insertCell()
   col.dataset.label=labels[col.cellIndex]
   col.textContent=text
   return col
  }
  cell('#'+j.id)
  cell(new Date(j.date+'T00:00:00Z').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})+(j.time?' · '+clockLabel(j.time):''))
  const customer=cell(j.customer)
  const phone=document.createElement('a');phone.href='tel:'+j.phone.replace(/[^+0-9]/g,'');phone.textContent=j.phone;customer.append(phone)
  cell([j.kind,j.vehicle].filter(Boolean).join(' · '))
  cell(j.service);cell(j.tech||'Unassigned')
  cell(j.quote?'₹'+Number(j.quote).toLocaleString('en-IN',{maximumFractionDigits:2}):'—')
  const chip=document.createElement('span')
  chip.dataset.state=statuses.indexOf(j.status);chip.textContent=j.status
  cell('').append(chip)
  const edit=document.createElement('button');edit.textContent='Edit';edit.onclick=()=>book(null,j);edit.setAttribute('aria-label','Edit order '+j.id);cell('').append(edit)
 }
 if(!body.rows.length){
  const empty=body.insertRow().insertCell()
  empty.colSpan=9;empty.textContent=jobs.length?'No matching orders.':'No requests yet. New bookings will appear here.'
 }
}
$('#today').onclick=()=>{
 $('#today').setAttribute('aria-pressed',String($('#today').getAttribute('aria-pressed')!=='true'))
 render()
}
$('#query').oninput=$('#filter').onchange=render
loadOrders(true)
setInterval(()=>{if(staff&&!document.hidden)loadOrders()},60000)
window.addEventListener('pageshow',e=>{if(e.persisted){lock();loadOrders(true)}})
document.addEventListener('visibilitychange',()=>{if(staff&&!document.hidden)loadOrders()})
