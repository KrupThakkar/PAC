// A single triangle stream for Three.js and native WebGL 2. Z is the axle.
const {sin,cos,PI,hypot}=Math
const TAU=PI*2
export function buildBrake(){
  const data=[]
  const steel=0,charcoal=1,chrome=2,lime=3,ink=4,bronze=5,iron=6
  let piece=0,mat=steel
  const polar=(r,a,z)=>[r*cos(a),r*sin(a),z]
  function normal(a,b,c){
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2]
    const i=c[0]-a[0],j=c[1]-a[1],k=c[2]-a[2]
    const nx=y*k-z*j,ny=z*i-x*k,nz=x*j-y*i
    const len=hypot(nx,ny,nz)||1
    return [nx/len,ny/len,nz/len]
  }
  function vertex(p,n){data.push(p[0],p[1],p[2],n[0],n[1],n[2],mat,piece)}
  function tri(a,b,c,n=normal(a,b,c)){vertex(a,n);vertex(b,n);vertex(c,n)}
  function quad(a,b,c,d,na=normal(a,b,c),nb=na){
    vertex(a,na);vertex(b,nb);vertex(c,nb)
    vertex(c,nb);vertex(d,na);vertex(a,na)
  }
  // Revolve the cross section with separate surface normals at each machined edge.
  function lathe(x,y,profile,segments,base){
    for(let j=1;j<profile.length;j++){
      const [r,z]=profile[j-1],[s,w,tone=base]=profile[j]
      mat=tone
      const len=hypot(w-z,s-r),flat=segments<10
      const at=(a,r,z)=>[x+cos(a)*r,y+sin(a)*r,z]
      const norm=a=>[cos(a)*(z-w)/len,sin(a)*(z-w)/len,(s-r)/len]
      for(let k=0;k<segments;k++){
        const a=k*TAU/segments,b=(k+1)*TAU/segments
        const n=norm(flat?(a+b)/2:a)
        quad(at(a,r,z),at(b,r,z),at(b,s,w),at(a,s,w),n,flat?n:norm(b))
      }
    }
  }
  function ring(x,y,r,s,z,half,bevel,m,segments=64){
    const a=z+half,b=z-half,d=bevel
    lathe(x,y,[[r,a-d],[r+d,a],[s-d,a],[s,a-d],[s,b+d],[s-d,b],[r+d,b],[r,b+d],[r,a-d]],segments,m)
  }
  function bolt(x,y,z,r){
    ring(x,y,r*.36,r,z,.012,.004,chrome,16)
    lathe(x,y,[[r*.41,z+.013],[r*.77,z+.013],[r*.86,z+.008],[r*.86,z-.003]],6,iron)
    lathe(x,y,[[0,z+.012],[r*.42,z+.012]],6,ink)
  }
  // Bevel both faces of a convex forging.
  function block(points,z,half,cut,tone){
    const x=points.reduce((sum,p)=>sum+p[0],0)/points.length
    const y=points.reduce((sum,p)=>sum+p[1],0)/points.length
    mat=tone
    const pos=(p,t,b)=>[p[0]+(x-p[0])*b,p[1]+(y-p[1])*b,z+t]
    points.forEach((p,i)=>{
      const q=points[(i+1)%points.length],h=half-cut
      quad(pos(p,h,0),pos(q,h,0),pos(q,-h,0),pos(p,-h,0))
      for(const sign of [-1,1]){
        const a=pos(p,sign*half,.095),b=pos(q,sign*half,.095)
        quad(pos(p,h*sign,0),pos(q,h*sign,0),b,a)
        tri([x,y,z+sign*half],a,b)
      }
    })
  }

  // Perforated disc: each annular cell contains a through-hole with two bevels.
  const front=.022,rows=4,count=24
  for(let row=0;row<rows;row++){
    const inner=.677+row*.079,outer=inner+.079
    const r=(inner+outer)/2
    for(let i=0;i<count;i++){
      const a=TAU*i/count,b=a+TAU/count
      const [x,y]=polar(r,(a+b)/2+.026*(row-1.5),0)
      const corners=[]
      for(let n=0;n<4;n++)corners.push(polar(outer,a+(b-a)*n/4,0))
      for(let n=0;n<2;n++)corners.push(polar(outer-(outer-inner)*n/2,b,0))
      for(let n=0;n<4;n++)corners.push(polar(inner,b-(b-a)*n/4,0))
      for(let n=0;n<2;n++)corners.push(polar(inner+(outer-inner)*n/2,a,0))
      mat=steel
      for(let k=0;k<12;k++){
        const [u,v]=corners[k],[s,t]=corners[(k+1)%12]
        const angle=a-PI/3.4+k*TAU/12
        const p=angle+TAU/12
        for(const f of [front,-front]){
          quad([u,v,f],[s,t,f],[x+.023*cos(p),y+.023*sin(p),f],[x+.023*cos(angle),y+.023*sin(angle),f],[0,0,1])
        }
      }
      lathe(x,y,[[.023,front],[.018,front-.005],[.018,-front+.005,ink],[.023,-front]],12,iron)
    }
  }
  lathe(0,0,[[.993,front],[1,.015],[1,-.015,iron],[.993,-front]],96,chrome)
  lathe(0,0,[[.677,front],[.654,.019],[.65,.014],[.65,-.014,iron],[.654,-.019],[.677,-front]],96,steel)
  piece=1
  ring(0,0,.17,.33,0,.044,.01,charcoal)
  for(let i=0;i<8;i++){
    const a=i*TAU/8
    const xy=(r,t)=>[cos(a)*r-sin(a)*t,sin(a)*r+cos(a)*t]
    for(const sign of [1,-1]){
      block([[.26,.018],[.28,.102],[.368,.071],[.65,.048],[.655,-.024],[.54,-.02]].map(([r,t])=>xy(r,t*sign+(r-.26)*.13)),0,.033,.009,charcoal)
    }
    const [x,y]=xy(.646,.05)
    ring(x,y,.042,.080,0,.035,.008,charcoal,24)
    ring(x,y,.029,.061,0,.044,.005,bronze,20)
    ring(x,y,.027,.045,0,.049,.004,iron,18)
    const [u,v]=xy(.26,0)
    bolt(u,v,.048,.041)
    bolt(u,v,-.052,.04)
  }
  piece=2
  ring(0,0,.121,.21,.076,.045,.01,chrome,60)
  ring(0,0,.083,.16,.126,.028,.006,charcoal,54)
  ring(0,0,.07,.114,.11,.052,.006,chrome,54)
  ring(0,0,.17,.21,.127,.008,.002,iron,56)

  // Twin friction pads, backing plates and retaining hardware.
  for(const sign of [1,-1]){
    piece=sign===1?4:5
    const pad=[[.718,-.18],[.93,-.22],[.955,-.11],[.955,.20],[.85,.39],[.695,.34]]
    block(pad,.049*sign,.02,.004,iron)
    block(pad,.08*sign,.014,.004,bronze)
  }
  piece=3
  const shell=[[.66,-.235],[.71,-.308],[.858,-.322],[1.005,-.234],[1.084,-.053],[1.052,.227],[.914,.447],[.73,.50],[.616,.42],[.61,.29]]
  for(const sign of [1,-1]){
    block(shell,.159*sign,.066,.022,lime)
    for(const y of [-.119,.258]){
      ring(.84,y,.012,.126,.204*sign,.04,.009,lime,30)
      ring(.84,y,.02,.098,.227*sign,.021,.007,iron,24)
    }
    block([[.693,-.207],[.773,-.252],[.929,-.175],[.984,.035],[.94,.304],[.775,.42],[.665,.336]],.243*sign,.026,.015,lime)
    for(const [x,y] of [[.76,-.211],[.737,.38],[.98,.178],[.997,-.07]])bolt(x,y,.25*sign,.036)
  }
  for(const y of [-.1,.176])block([[.98,y-.049],[1.064,y-.047],[1.08,y+.046],[.992,y+.06]],0,.178,.015,lime)
  // Small cast PAC badge on the outward face.
  function label(points){
    mat=ink
    const toFace=([x,y])=>[.872-y*.00284-.0002*x,-.065+x*.00284,.2702]
    const origin=toFace(points[0])
    for(let i=1;i<points.length-1;i++)tri(origin,toFace(points[i]),toFace(points[i+1]))
  }
  const bar=(x,y,w,h)=>label([[x,y],[x+w,y],[x+w+3,y+h],[x+3,y+h]])
  bar(0,0,9,33);bar(4,12,23,8);bar(4,26,23,8);bar(20,13,9,20)
  label([[28,0],[42,34],[53,34],[39,0]])
  label([[51,0],[46,34],[56,34],[62,0]])
  bar(37,7,16,7);bar(64,0,9,34);bar(67,0,21,8);bar(67,26,21,8)
  return new Float32Array(data)
}

// Rotation and explosion are GPU uniforms. No per-frame mesh upload or allocations.
const vert=`
precision highp float;
in vec3 position, normal;
in vec2 kind;
uniform vec4 view;
uniform vec4 travel;
out vec3 N, P, localP;
flat out float m;
mat2 turn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 vec3 p=position,n=normal;
 float group=kind.y;
 m=kind.x;
 localP=p;
 if(group<3.){
   p.xy=turn(travel.z)*p.xy;
   n.xy=turn(travel.z)*n.xy;
 }
 if(group==0.)p.z-=.62*travel.y;
 if(group==2.)p.z+=.60*travel.y;
 if(group==3.)p+=vec3(.24*travel.x,.10*travel.x,.22*travel.x+.72*travel.y);
 if(group==4.)p+=vec3(.085,.04,.29)*travel.x;
 if(group==5.)p+=vec3(.085,.04,-.23)*travel.x;
 p.xz=turn(-view.z)*p.xz;
 n.xz=turn(-view.z)*n.xz;
 p.yz=turn(view.w)*p.yz;
 n.yz=turn(view.w)*n.yz;
 p.xy=turn(travel.w)*p.xy;
 n.xy=turn(travel.w)*n.xy;
 N=n;P=p;
 gl_Position=vec4((p.xy-vec2(.045+.16*travel.x,.035))*view.xy,-.38*p.z,1.);
}`
const frag=`
precision highp float;
in vec3 N, P, localP;
flat in float m;
out vec4 pixel;
float band(float v,float w){return 1.-smoothstep(0.,w,abs(v));}
void main(){
 vec3 n=normalize(N);
 if(n.z<0.)n=-n;
 vec3 v=normalize(vec3(-.055*P.xy,1.));
 vec3 r=reflect(-v,n);
 float radial=length(localP.xy);
 vec2 u=localP.xy/max(.001,radial);
 float diffuse=.43+.56*max(0.,dot(n,normalize(vec3(-.6,.88,.5))))+.14*max(0.,n.y);
 float strip=band(r.y+.6*r.x+.10,.25)*.82+band(r.x-.65,.07)*.63+band(r.x+.55,.36)*.6;
 float spec=pow(max(dot(r,normalize(vec3(.45,.68,.4))),0.),38.);
 vec3 col;
 if(m==0.){
   vec2 l=vec2(.91,.43);
   float grain=sin(radial*1220.)*.017+sin(radial*568.)*.018;
   float a=abs(dot(u,l));
   float satin=.39+.29*a+.18*band(a-.91,.095)+.22*band(a-.25,.17)-.17*band(a-.57,.18);
   satin+=.16*sin(6.*P.x-2.*P.y)+.09*strip+grain;
   col=vec3(.945,.975,1.)*satin;
 }else if(m==3.){
   col=vec3(.785,1.,.048)*(.21+.76*diffuse+.1*P.y)+vec3(1.,1.,.77)*(.13*strip+spec*.48);
 }else if(m==4.){
   col=vec3(.025,.032,.026);
 }else{
   vec3 base=m==1.?vec3(.2,.22,.235):m==2.?vec3(.83,.87,.90):m==5.?vec3(.83,.54,.22):vec3(.33,.36,.38);
   float shift=band(P.x+.5*P.y-.21,.26);
   col=base*(diffuse*.6+.53*strip+.48*shift)+vec3(.81,.89,1.)*(spec*.6+.032*P.y);
 }
 col+=vec3(.16,.20,.07)*pow(1.-max(n.z,0.),4.);
 pixel=vec4(col,1.);
}`
const glOptions={alpha:true,antialias:true,preserveDrawingBuffer:false}
export function createRenderer(canvas,data,three){
  const gl=canvas.getContext('webgl2',glOptions)
  if(!gl)throw Error('WebGL unavailable')
  const view=new Float32Array(4),travel=new Float32Array(4)
  let render,resize
  if(three){
    const T=three
    const renderer=new T.WebGLRenderer({canvas,context:gl,...glOptions})
    const scene=new T.Scene(),camera=new T.Camera()
    const geometry=new T.BufferGeometry()
    const buffer=new T.InterleavedBuffer(data,8)
    geometry.setAttribute('position',new T.InterleavedBufferAttribute(buffer,3,0))
    geometry.setAttribute('normal',new T.InterleavedBufferAttribute(buffer,3,3))
    geometry.setAttribute('kind',new T.InterleavedBufferAttribute(buffer,2,6))
    const material=new T.RawShaderMaterial({vertexShader:vert,fragmentShader:frag,
      uniforms:{view:{value:view},travel:{value:travel}},side:T.DoubleSide,glslVersion:T.GLSL3})
    const mesh=new T.Mesh(geometry,material)
    mesh.frustumCulled=false
    scene.add(mesh)
    render=()=>renderer.render(scene,camera)
    resize=(w,h)=>renderer.setSize(w,h,false)
  }else{
    const program=gl.createProgram()
    for(const [type,text] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const shader=gl.createShader(type)
      gl.shaderSource(shader,'#version 300 es\n'+text)
      gl.compileShader(shader)
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
      gl.attachShader(program,shader)
      gl.deleteShader(shader)
    }
    gl.linkProgram(program)
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW)
    for(const [name,len,start] of [['position',3,0],['normal',3,3],['kind',2,6]]){
      const index=gl.getAttribLocation(program,name)
      gl.enableVertexAttribArray(index)
      gl.vertexAttribPointer(index,len,gl.FLOAT,false,32,start*4)
    }
    gl.enable(gl.DEPTH_TEST)
    const v=gl.getUniformLocation(program,'view'),t=gl.getUniformLocation(program,'travel')
    render=()=>{
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
      gl.uniform4fv(v,view);gl.uniform4fv(t,travel)
      gl.drawArrays(gl.TRIANGLES,0,data.length/8)
    }
    resize=(w,h)=>{canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}
  }
  const ratio=Math.min(window.devicePixelRatio||1,1.5)
  return (w,h,pose)=>{
    const cw=Math.round(w*ratio),ch=Math.round(h*ratio)
    if(canvas.width!==cw||canvas.height!==ch)resize(cw,ch)
    const fit=Math.min(w*.86,h*.91)*(1-.14*pose.open-.055*pose.split)
    view.set([fit/w,fit/h,pose.yaw,pose.pitch])
    travel.set([pose.open,pose.split,pose.spin,pose.roll])
    render()
  }
}
