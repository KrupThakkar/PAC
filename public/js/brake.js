// Canvas 2D compatibility for browsers without a working WebGL context.
window.createBrakeFallback=function(host){
const layers=[],pi=Math.PI,full=2*pi
let c,angle,roll,zoom,open,split
function layer(z,depth=1,scale=Math.min(devicePixelRatio,1.5)){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=Math.round(600*scale)
 c=canvas.getContext('2d');c.scale(scale,scale);c.translate(300,300)
 layers.push({canvas,z,depth})
}
function gradient(g,colors){
 const list=colors.split(' ')
 list.forEach((x,i)=>g.addColorStop(i/(list.length-1),'#'+x))
 return g
}
function steel(){return gradient(c.createConicGradient(.2,0,0),'474d53 94999d f2f5f6 868b90 393d43 92979b 55595d cdd2d6 ffffff 82878b 41454a 999fa4 474d53')}
function linear(r,colors){return gradient(c.createLinearGradient(-r,-r,r,r),colors)}
function disc(r,color,hole=0,x=0,y=0){
 c.beginPath();c.arc(x,y,r,0,full)
 if(hole){c.moveTo(x+hole,y);c.arc(x,y,hole,0,full)}
 c.fillStyle=color;c.fill('evenodd')
}
function repeat(n,fn){c.save();for(let i=0;i<n;i++){fn(i);c.rotate(full/n)}c.restore()}
function bolt(x,y,r){
 c.save();c.translate(x,y)
 disc(r+4,'#07090b');disc(r,steel());disc(r*.78,'#26292b')
 c.beginPath();repeat(6,()=>c.lineTo(r*.6,0));c.fillStyle='#090b0d';c.fill();c.restore()
}
layer(-10,10);disc(245,linear(220,'f0f4fa 53575c 24282d 888a90'),168)
layer(0);disc(245,'#e7eaec',168);disc(243,steel(),168)
for(let r=170;r<244;r+=.53)disc(r,Math.random()>.5?'#ffffff20':'#00000025',r-.35)
repeat(16,()=>{
 for(let i=0;i<4;i++){
 c.rotate(.035);const x=179+16*i
 disc(5.2,'#ffffff92',0,x,1);disc(4.9,'#171a1c',0,x,0);disc(3.8,'#040506',0,x,-.6)
 }
 c.beginPath();c.moveTo(171,14);c.quadraticCurveTo(193,30,224,66);c.strokeStyle='#15171acd';c.lineWidth=4;c.lineCap='round';c.stroke()
})
// Six-arm floating motorcycle rotor carrier and mounting hub.
layer(1,7)
disc(94,linear(95,'666d72 202428 090b0c 393e42'),54)
repeat(6,()=>{
 c.beginPath();c.moveTo(71,-39);c.lineTo(180,-14);c.lineTo(180,14);c.lineTo(71,39)
 c.closePath();c.fillStyle=linear(155,'686e75 181a1d 34383d 101214');c.fill()
 disc(19,'#202328',0,180,0)
})
layer(8)
repeat(6,()=>{bolt(180,0,11);bolt(74,0,8)})
layer(9,12);disc(64,steel(),54)
layer(21);disc(64,'#ddd',52);disc(63,steel(),53);disc(56,'#090a0c',45)
const shape=new Path2D('M 153 -115 Q 158 -146 190 -144 L 221 -131 Q 237 -125 244 -102 L 262 -57 Q 272 0 262 57 L 244 102 Q 237 125 221 131 L 190 144 Q 158 146 153 115 L 143 71 L 153 46 L 153 -46 L 143 -71 Z')
function caliper(z,depth,colors){
 layer(z,depth);c.rotate(-.17)
 c.fillStyle=gradient(c.createLinearGradient(160,-145,225,144),colors);c.fill(shape)
}
caliper(-55,72,'759423 283606 536907 192002')
caliper(17,24,'e7ff88 9aca13 557200 769800 324300')
caliper(41,7,'f5ffbc c3ff23 aceb00 82ad00')
caliper(48,1,'dcff66 b9fb0e caff2e 90c304')
c.strokeStyle='#e7ff86';c.lineWidth=2;c.stroke(shape)
for(const sign of [-1,1]){
 c.save();c.scale(1,sign);bolt(177,108,7)
 c.fillStyle='#172006';c.beginPath();c.roundRect(163,57,71,22,9);c.fill()
 c.fillStyle='#526309';c.fillRect(174,61,48,4);c.restore()
}
c.translate(205,0);c.rotate(pi/2);c.textAlign='center';c.fillStyle='#141a0c';c.font='italic 1000 32px Arial';c.fillText('PAC',0,10)

function displacement(index){
 if(index<2)return -130*split
 if(index<4)return 0
 if(index<6)return 135*split
 return 115*open+118*split
}
// Crop once so transparent pixels around each part are never resampled.
const bounds=[[0,0,248],[0,0,248],[0,0,202],[0,0,202],[0,0,67],[0,0,67],
 [193,-34,166],[193,-34,166],[193,-34,166],[193,-34,166]]
function offline(){
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d')
 const ratio=Math.min(devicePixelRatio,1.35)
 host.replaceChildren(canvas)
 host.dataset.renderer='canvas'
 return (w,h,pose)=>{
 const s=Math.min(w/675,h/575)
 angle=pose.yaw;roll=-pose.roll;open=pose.open;split=pose.split
 zoom=1-.16*split-.13*open
 if(canvas.width!==Math.floor(w*ratio)||canvas.height!==Math.floor(h*ratio)){
 canvas.width=w*ratio;canvas.height=h*ratio
 }
 ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height)
 ctx.scale(ratio,ratio);ctx.translate(w/2,h/2);ctx.scale(s*zoom,s*zoom);ctx.rotate(roll)
 ctx.translate(-31*open,0);ctx.scale(Math.cos(angle),1)
 const tangent=Math.tan(angle)
 for(const [index,{canvas:source,z,depth}] of layers.entries()){
 const [x,y,r]=bounds[index],k=source.width/600
 const offset=(z+displacement(index))*tangent
 // Fill the caliper's side with a single solid silhouette.
 if(index===6){
 const end=offset+102*tangent
 ctx.save();ctx.translate(offset,0);ctx.rotate(-.17)
 ctx.fillStyle='#576e13';ctx.fill(shape);ctx.restore()
 const left=Math.min(offset,end),right=Math.max(offset,end)
 ctx.fillStyle='#536912'
 ctx.beginPath()
 for(const [dx,dy] of [[left+160,-154],[right+160,-154],[right+225,-105],[right+253,38],[right+208,108],[left+208,108],[left+158,80]])ctx.lineTo(dx,dy)
 ctx.closePath();ctx.fill()
 }
 if(index<6){ctx.save();ctx.translate(offset,0);ctx.rotate(-pose.spin);ctx.translate(-offset,0)}
 ctx.drawImage(source,(300+x-r)*k,(300+y-r)*k,2*r*k,2*r*k,x-r+offset,y-r,2*r,2*r)
 if(index<6)ctx.restore()
 }
 }
}

return offline()
}