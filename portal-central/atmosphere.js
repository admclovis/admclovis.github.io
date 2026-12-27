// Cinematic atmosphere assembled from photo-real wingbeat frames and moving volumetric mist.
(()=>{
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const paused=()=>document.body.classList.contains('effects-off');
 if(reduced.matches)return;
 const scene=document.querySelector('.scene'),fog=document.getElementById('mist');
 if(!scene||!fog)return;
 const gl=fog.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:false,powerPreference:'low-power'});
 // Canvas2D uses the same layered, wind-driven fog on browsers without WebGL.
 function fallback(){
  let canvas=fog;
  if(gl){canvas=fog.cloneNode();fog.replaceWith(canvas);}
  const ctx=canvas.getContext('2d');if(!ctx)return;
  function billows(seed){
   const tw=512,th=180,tex=document.createElement('canvas');tex.width=tw;tex.height=th;
   const tc=tex.getContext('2d'),im=tc.createImageData(tw,th);
   function hash(x,y){return ((Math.sin(x*127.1+y*311.7+seed*370.73)*43758.5453)%1+1)%1;}
   function noise(x,y,n){let ix=Math.floor(x),iy=Math.floor(y),fx=x-ix,fy=y-iy;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);let a=hash((ix%n+n)%n,iy),b=hash(((ix+1)%n+n)%n,iy),c=hash((ix%n+n)%n,iy+1),d=hash(((ix+1)%n+n)%n,iy+1);return (a+(b-a)*fx)*(1-fy)+(c+(d-c)*fx)*fy}
   function fbm(x,y){let v=0,a=.52;for(let n=4;n<=128;n*=2){v+=a*noise(x*n,y*n,n);a*=.53;}return v;}
   for(let y=0;y<th;y++)for(let x=0;x<tw;x++){
    const nx=x/tw,ny=y/th;
    const warp=fbm(nx,ny*.57+2.6),flow=fbm(nx+.13*(warp-.5),ny*.65+.24*(warp-.5));
    const body=Math.exp(-Math.pow((ny-.55-.18*Math.sin(nx*Math.PI*2+seed)-.18*(warp-.5))/.25,2));
    const detail=Math.max(0,Math.min(1,(flow-.25)*2.05)),i=(y*tw+x)*4;
    im.data[i]=169+Math.round(52*flow);im.data[i+1]=37+Math.round(36*flow);im.data[i+2]=48+Math.round(28*flow);
    im.data[i+3]=Math.round(255*detail*body*.64);
   }
   tc.putImageData(im,0,0);return tex;
  }
  const textures=[billows(2),billows(7),billows(13)];
  let w=0,h=0,last=0,origin=performance.now();
  function resize(){const scale=Math.min(.52,820/innerWidth,480/innerHeight);w=canvas.width=Math.round(innerWidth*scale);h=canvas.height=Math.round(innerHeight*scale);}
  resize();addEventListener('resize',resize,{passive:true});
  const layers=[{width:1.25,height:.35,y:.69,speed:22,alpha:.85},{width:1.68,height:.42,y:.58,speed:-14,alpha:.66},{width:1.55,height:.26,y:.83,speed:31,alpha:.76}];
  function draw(now){
   requestAnimationFrame(draw);if(reduced.matches||paused()||document.hidden||now-last<42)return;
   last=now;const t=(now-origin)*.001;ctx.clearRect(0,0,w,h);
   layers.forEach((l,i)=>{
    const width=w*l.width,height=h*l.height,offset=((t*l.speed+w*.19*i)%width+width)%width;
    const top=h*l.y+Math.sin(t*.35+i*2)*h*.025;
    ctx.globalAlpha=l.alpha*(.90+.10*Math.sin(t*.28+i));
    ctx.drawImage(textures[i],-offset,top,width,height);
    ctx.drawImage(textures[i],width-offset,top,width,height);
   });
   ctx.globalAlpha=1;
   scene.classList.add('mist-live');
  }
  requestAnimationFrame(draw);
 }
 if(!gl){fallback();return;}
 const vertex='attribute vec2 a;void main(){gl_Position=vec4(a,0.0,1.0);}';
 const fragment=`
 precision mediump float;
 uniform vec2 u_res; uniform float u_time;
 float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);vec2 u=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),u.x),u.y);}
 float fbm(vec2 p){float v=0.,amp=.52;mat2 rot=mat2(.8,-.6,.6,.8);for(int i=0;i<5;i++){v+=amp*noise(p);p=rot*p*2.03+vec2(37.,17.);amp*=.51;}return v;}
 float strand(vec2 p,float t){
   vec2 v=vec2(fbm(p*.58+vec2(t*.20,4.)),fbm(p*.67+vec2(8.,-t*.12)));
   return fbm(p+1.55*(v-.5));
 }
 void main(){
   vec2 uv=gl_FragCoord.xy/u_res;float aspect=u_res.x/u_res.y;
   vec2 p=vec2(uv.x*aspect,uv.y);
   float t=u_time*.30;
   // Deep fog flows across the rooftops. Independent, warped noise layers create billows and curls.
   vec2 q=p*vec2(3.15,7.0)+vec2(t*.28,-t*.025);
   float clouds=strand(q,t);
   float groundCenter=.135+.035*sin(p.x*2.5+t*.18)+.09*(fbm(vec2(p.x*1.7+t*.15,3.2))-.5);
   float body=exp(-pow((uv.y-groundCenter)/.18,2.0));
   float low=smoothstep(.33,.72,clouds)*body;
   vec2 r=p*vec2(4.8,9.9)+vec2(-t*.37,t*.07)+vec2(5.1,2.7);
   float details=strand(r,t*.8);
   float curlCenter=.30+.08*sin(p.x*2.2-t*.22)+.045*(fbm(vec2(p.x*2.3-t*.15,9.))-.5);
   float curl=exp(-pow((uv.y-curlCenter)/.085,2.0))*smoothstep(.44,.73,details);
   float nearVapor=smoothstep(.30,.76,strand(p*vec2(2.3,5.3)+vec2(t*.18,4.9),t))*exp(-pow(uv.y/.14,2.0));
   float haze=exp(-pow((uv.y-.38)/.20,2.0))*smoothstep(.53,.78,fbm(p*vec2(3.7,8.)+vec2(t*.14,0.)));
   float density=clamp(low*.47+curl*.32+nearVapor*.24+haze*.11,0.,.62);
   float side=.50+.50*smoothstep(.12,.86,uv.x);
   density*=side;
   vec3 dark=vec3(.17,.064,.079);
   vec3 light=vec3(.64,.23,.25);
   vec3 rgb=mix(dark,light,clamp(.24+clouds*.72+uv.x*.16,0.,1.0));
   gl_FragColor=vec4(rgb,density);
 }`;
 function shader(type,source){const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null;}return s;}
 const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);
 if(!vs||!fs){fallback();return;}
 const program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS)){fallback();return;}
 gl.useProgram(program);
 const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
 const a=gl.getAttribLocation(program,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
 const res=gl.getUniformLocation(program,'u_res'),clock=gl.getUniformLocation(program,'u_time');
 function size(){
  const scale=Math.min(.48,800/innerWidth,480/innerHeight);
  fog.width=Math.max(2,Math.round(innerWidth*scale));fog.height=Math.max(2,Math.round(innerHeight*scale));
  gl.viewport(0,0,fog.width,fog.height);gl.uniform2f(res,fog.width,fog.height);
 }
 size();addEventListener('resize',size,{passive:true});
 let last=0,origin=performance.now(),active=true;
 fog.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;scene.classList.remove('mist-live');fallback()});
 function render(t){
  requestAnimationFrame(render);if(!active||reduced.matches||paused()||document.hidden||t-last<42)return;
  last=t;gl.uniform1f(clock,((t-origin)/1000)%3600);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
  if(!scene.classList.contains('mist-live'))scene.classList.add('mist-live');
 }
 requestAnimationFrame(render);
})();
(()=>{
 'use strict';
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),c=document.getElementById('ravens'),photo=document.querySelector('.scene-photo');
 if(!c||reduced.matches)return;const ctx=c.getContext('2d');if(!ctx)return;
 const sprite=new Image();sprite.src='assets/corvo-voo.webp';
 // Sheet: actual raven photographs in eight wing positions.
 const order=[0,1,2,3,4,6,5,7];
 const rand=(a,b)=>a+Math.random()*(b-a);
 let w=0,h=0,flock=[],last=0,ready=false,ratio=1;
 const paused=()=>document.body.classList.contains('effects-off');
 // Occlusion contour in original background-image coordinates (850 × 478 reference).
 // Erase the birds behind the character and seated raven after each rendered frame.
 const silhouette=new Path2D('M 552 47 L 551 41 Q 558 37 566 36 L 565 22 Q 564 13 588 13 Q 610 12 617 19 L 615 36 Q 628 39 632 46 Q 631 51 613 52 L 612 78 L 606 91 Q 626 98 641 109 Q 652 114 657 131 L 669 193 L 674 243 L 680 270 L 671 293 L 668 337 L 683 360 L 643 365 L 646 406 L 651 434 L 661 449 Q 667 457 650 459 L 620 458 Q 610 457 610 449 L 612 421 L 605 367 L 590 335 L 576 367 L 574 411 L 572 438 Q 570 449 564 456 L 531 459 Q 517 457 524 448 L 532 433 L 533 413 L 535 370 L 519 355 L 525 307 L 518 279 Q 509 277 507 263 L 510 215 L 514 166 Q 515 130 523 116 L 536 107 L 521 108 L 526 95 L 531 79 L 527 78 Q 524 73 536 67 Q 548 58 558 61 Q 568 66 564 79 L 560 89 L 567 85 L 570 69 L 568 51 Z');
 function behindCharacter(){
  if(!photo)return;
  // Match CSS cover, the desktop/mobile background positions and animated zoom exactly.
  const b=photo.getBoundingClientRect(),scale=Math.max(b.width/850,b.height/478);
  const mobile=matchMedia('(max-width:700px)').matches;
  const x=b.left+(b.width-850*scale)*(mobile?.79:.59),y=b.top+(b.height-478*scale)*(mobile?.10:.50);
  ctx.save();ctx.globalCompositeOperation='destination-out';ctx.translate(x,y);ctx.scale(scale,scale);
  ctx.globalAlpha=1;ctx.filter='none';ctx.fillStyle='#000';ctx.fill(silhouette);ctx.strokeStyle='#000';ctx.lineWidth=2.2;ctx.lineJoin='round';ctx.stroke(silhouette);ctx.restore();
 }
 sprite.onload=()=>{ready=true};if(sprite.complete&&sprite.naturalWidth)ready=true;
 function newBird(index,start=false){
  const mobile=w<700;
  const near=index%4===0;
  const depth=near?rand(.68,.86):rand(.32,.58);
  const direction=index%6===5?1:-1;
  const span=(mobile?40:62)*depth+rand(2,9);
  return {index,depth,dir:direction,x:start?w*(.49+index*.112)+rand(-48,55):(direction<0?w+rand(20,190):-rand(20,190)),y:h*rand(.095,.33),speed:(mobile?32:46)*depth+rand(5,15),span,phase:rand(0,Math.PI*2),rate:rand(1.5,2.4),sway:rand(8,25),time:rand(0,4),alpha:rand(.72,.97),bank:rand(-.08,.08)};
 }
 function resize(){
  w=innerWidth;h=innerHeight;ratio=Math.min(devicePixelRatio||1,1.25);
  c.width=w*ratio;c.height=h*ratio;ctx.setTransform(ratio,0,0,ratio,0,0);
  const n=w<700?3:5;flock=Array.from({length:n},(_,i)=>newBird(i,true));
 }
 function drawFrame(b,idx,t,x,y,angle){
  const columns=[0,444,887,1331,1774],col=idx%4,row=idx<4?0:1;
  const sx=columns[col],sw=columns[col+1]-sx,sy=row?480:0,sh=row?407:480,anchor=row?703:264;
  const s=b.span/sw;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.scale(b.dir<0?1:-1,1);
  // Lower contrast for distant birds and slightly subdued rimlight to match the red sky.
  ctx.globalAlpha=b.alpha;
  if(b.depth<.55)ctx.filter='brightness(.82) blur(.45px)';else ctx.filter='brightness(.98)';
  ctx.drawImage(sprite,sx,sy,sw,sh,-b.span*.5,(sy-anchor)*s,b.span,sh*s);
  ctx.restore();
 }
 function bird(b,dt){
  b.time+=dt;b.x+=b.dir*b.speed*dt*(1+.10*Math.sin(b.time*.55+b.phase));
  const t=b.time;
  const glide=Math.sin(t*.69+b.phase)>.70;
  const cycle=(t*b.rate+b.phase)%1;
  const idx=glide?6:order[Math.floor(cycle*order.length)%order.length];
  const y=b.y+Math.sin(t*.53+b.phase)*b.sway+Math.sin(t*.17+b.phase)*b.sway*.7+(glide?0:Math.sin(cycle*Math.PI*2)*2.7*b.depth);
  const bank=b.bank+Math.cos(t*.63+b.phase)*.095+(glide?.015:Math.sin(cycle*Math.PI*2)*.045);
  drawFrame(b,idx,t,b.x,y,bank);
 }
 function render(t){
  requestAnimationFrame(render);if(!ready||reduced.matches||paused()||document.hidden){last=t;return;}if(t-last<33)return;
  const dt=Math.min((t-(last||t))/1000,.045);last=t;ctx.clearRect(0,0,w,h);
  for(let i=0;i<flock.length;i++){
   let b=flock[i];bird(b,dt);
   if((b.dir<0&&b.x<-110)||(b.dir>0&&b.x>w+110))flock[i]=newBird(i);
  }
  behindCharacter();
 }
 resize();addEventListener('resize',resize,{passive:true});requestAnimationFrame(render);
})();
