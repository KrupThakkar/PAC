const services=[
['Diagnostics','Find the cause of warning lights and performance issues.','M2 4h20v15H2zM5 12h3l2-5 4 9 2-4h3M8 22h8'],
['Oil change','Engine oil and filter service for motorcycles and scooters.','M2 10h5l4-3h6v4l5-2-5 9H9l-7-5zM10 4h6m-3 0v3M2 10V7h4'],
['Brake repair','Pad, rotor and hydraulic system inspection and repair.','M12 2a10 10 0 1 0 10 10H12zM12 9a3 3 0 1 0 0 6 3 3 0 1 0 0-6M16 2v6h6q-1-5-6-6z'],
['Tyre service','Two-wheeler tyre checks, balancing and puncture repair.','M12 2a10 10 0 1 0 .01 0M12 6a6 6 0 1 0 .01 0M12 6v6l5 3m-5-3-5 3'],
['Engine repair','Troubleshooting for leaks, overheating and loss of power.','M3 9h3l3-4h7v3h3v9h-3v3H9l-3-4H3zM1 8v10m20-8h2v6h-2M10 2h5'],
['Suspension','Front fork, rear shock and steering bearing checks.','M12 2v4M6 6h12L6 10l12 4-12 4h12m-6 0v4']]
const $=s=>document.querySelector(s)

const statuses=['Requested','Scheduled','In progress','Completed','Cancelled']
const todayIST=()=>new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Kolkata'})
function clockLabel(time){
 const [hour,minutes]=time.split(':')
 return (+hour%12||12)+(minutes==='00'?'':':'+minutes)+(+hour<12?' AM':' PM')
}
const hours=clockLabel(shop.opens)+' – '+clockLabel(shop.closes)
document.body.insertAdjacentHTML('beforeend',String.raw`<dialog id="serviceDialog" aria-labelledby="bookingTitle"><form id="booking"><button type="button" class="close" aria-label="Close">×</button><img class="badge" src="/brand/mark.svg" alt="PAC"><h3 id="bookingTitle">Request service</h3>
<div class="fields">
<label>Customer name<input required name="customer" pattern=".*\S.*" maxlength="60" autocomplete="name"></label>
<label>Phone<input required type="tel" minlength="7" name="phone" autocomplete="tel" maxlength="20"></label>
<label class="full">Two-wheeler type<select required name="kind"><option value="">Select motorcycle or scooter</option><option>Motorcycle</option><option>Scooter</option></select></label><label class="full">Make and model<input required name="vehicle" pattern=".*\S.*" placeholder="e.g. Honda Activa" maxlength="60"></label>
<label><span id="dateLabel">Preferred date</span><input required type="date" name="date"></label>
<label><span id="timeLabel">Preferred time (9 AM – 6 PM)</span><input type="time" name="time"></label>
<label class="full">Service<select name="service"></select></label>
<label class="full">Notes<textarea name="notes" maxlength="500" placeholder="Tell us about your motorcycle or scooter"></textarea></label></div>
<fieldset id="internal" hidden disabled><label>Status<select name="status"></select></label><label>Technician<input name="tech" maxlength="60"></label><label>Estimate (₹)<input type="number" name="quote" step="0.01" min="0"></label></fieldset>
<p id="disclaimer">We’ll call to confirm your date and time.</p>
<div class="submitRow"><p class="error" role="alert"></p><button type="submit">Request service ↗</button></div></form>
<div id="success" tabindex="-1" hidden><small>Request received</small><h3></h3><p>We’ll call you to confirm your visit.</p><p id="summary"></p><button id="done">Done</button> <button id="download" class="textLink">Save receipt ↓</button></div></dialog>`)
const form=$('#booking'),dialog=$('#serviceDialog'),internal=!!$('#dashboard')
let editing=null,receipt=''
for(const [name] of services)form.elements.service.add(new Option(name,name))
for(const status of statuses)form.elements.status.add(new Option(status,status))
const bookingOpens=shop.bookingOpens||shop.opens
const bookingCloses=shop.bookingCloses||shop.closes
const bookingWindowLabel=clockLabel(bookingOpens)+' – '+clockLabel(bookingCloses)
form.elements.time.min=internal?shop.opens:bookingOpens
form.elements.time.max=internal?shop.closes:bookingCloses
form.elements.time.required=!internal
async function api(path,body){
 if(location.protocol==='file:')throw Error('Run npm start and open http://localhost:3000 to use this feature.')
 let res,result
 try{
  res=await fetch('/api/'+path,{signal:AbortSignal.timeout(20000),...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})})
  result=await res.json()
 }catch{throw Error('Could not reach the workshop. Please check your connection.')}
 if(!res.ok){
  if(res.status===401&&path==='orders'&&internal)lock()
  throw Object.assign(Error(result.error||'Request failed'),{status:res.status})
 }
 return result
}
function submit(el,fn){
 el.onsubmit=async e=>{
  e.preventDefault()
  const button=el.querySelector('[type=submit]'),error=el.querySelector('.error')
  if(button.disabled)return
  error.textContent=''
  const data=Object.fromEntries(new FormData(el))
  const busyControls=[button,...el.querySelectorAll('button[type=button]')]
  busyControls.forEach(b=>b.disabled=true)
  try{await fn(data)}
  catch(e){error.textContent=e.message}
  finally{busyControls.forEach(b=>b.disabled=false)}
 }
}
function book(service,job){
 form.reset()
 form.hidden=false
 $('#success').hidden=true
 editing=job?.id||null
 $('#internal').disabled=$('#internal').hidden=!internal
 $('#disclaimer').hidden=internal
 $('#dateLabel').textContent=internal?'Visit date':'Preferred date'
 $('#timeLabel').textContent=internal?'Appointment time (IST)':'Preferred time ('+bookingWindowLabel+')'
 form.elements.time.min=internal?shop.opens:bookingOpens
 form.elements.time.max=internal?shop.closes:bookingCloses
 form.elements.time.required=!internal
 form.querySelector('.error').textContent=''
 $('#bookingTitle').textContent=internal?(job?'Order #'+job.id:'New order'):'Request service'
 form.querySelector('[type=submit]').textContent=internal?'Save order':'Request service ↗'
 form.elements.date.min=internal?'':todayIST()
 if(!internal){form.elements.kind.value=ride;if(typeof cockpit!=='undefined')cockpit.stop()}
 if(service)form.elements.service.value=service
 if(job)for(const field of form.elements){
  if(field.name&&Object.hasOwn(job,field.name))field.value=job[field.name]
 }
 dialog.setAttribute('aria-labelledby','bookingTitle')
 dialog.showModal()
 dialog.scrollTop=0
}
document.querySelectorAll('[data-book]').forEach(btn=>btn.onclick=()=>book(btn.dataset.book))
$('#serviceDialog .close').onclick=$('#done').onclick=()=>dialog.close()
dialog.oncancel=e=>{if(form.querySelector('[type=submit]').disabled)e.preventDefault()}
function showReceipt(result,data){
 const title='Request #'+result.id
 const visit='Visit: '+data.date+(data.time?' · '+clockLabel(data.time)+' IST':'')
 $('#success h3').textContent=title
 $('#success h3').id='receiptTitle'
 dialog.setAttribute('aria-labelledby','receiptTitle')
 $('#success small').textContent=internal?'Order created':'Request received'
 $('#success p').textContent=internal?'Saved to work orders.':'We’ll call you to confirm your visit.'
 $('#summary').textContent=data.kind+' · '+data.vehicle+' — '+data.service+' ('+visit+')'
 receipt=['Prakash Auto Center',title,data.kind+' · '+data.vehicle,data.service,visit,internal?data.status:'Pending phone confirmation'].join('\n')
 form.hidden=true
 $('#success').hidden=false
 $('#success').focus()
 dialog.scrollTop=0
}
$('#download').onclick=()=>{
 const link=document.createElement('a')
 link.href=URL.createObjectURL(new Blob([receipt],{type:'text/plain;charset=utf-8'}))
 link.download='Prakash-'+$('#success h3').textContent.replace(' #','-')+'.txt'
 link.click()
 setTimeout(()=>URL.revokeObjectURL(link.href),1000)
}
submit(form,async data=>{
 const result=await api(internal?'orders':'request',{...data,id:editing})
 if(editing)dialog.close()
 else showReceipt(result,data)
 if(internal)await loadOrders()
})