// Original ambient soundscape, enabled by default. Unlock audio on the first gesture
// if the visitor's browser requires interaction for audible autoplay.
(()=>{
  const control=document.getElementById('sound-toggle'),label=document.getElementById('sound-label');
  const AudioContextClass=window.AudioContext||window.webkitAudioContext;
  if(!control||!AudioContextClass){if(control)control.hidden=true;return;}
  const files={ambient:'assets/ambient.mp3',click:'assets/click.mp3',ravens:'assets/corvos-ambiente.mp3'};
  const data={},decoded={};
  function load(key){return data[key]??=(fetch(files[key]).then(r=>{if(!r.ok)throw Error('Audio indisponível');return r.arrayBuffer()}).catch(()=>null));}
  let enabled=true;
  try{enabled=sessionStorage.getItem('clovis-som')!=='off'}catch{}
  let ctx=null,master=null,ambient=null,ambientPending=false,lastType=0,ravenTimer=null,ravenSource=null,ravenGeneration=0;
  const rand=(min,max)=>min+Math.random()*(max-min);
  function render(){
    const running=ctx?.state==='running';
    control.setAttribute('aria-pressed',String(enabled));
    control.setAttribute('aria-label',enabled?'Silenciar sons do portal':'Ativar sons do portal');
    label.textContent=enabled?(running?'Som ligado':'Som ativo'):'Ativar som';
    control.title=enabled&&!running?'Som ativado. Se o navegador bloquear a reprodução automática, clique ou toque na página para iniciar.':'';
  }
  function context(){
    if(!ctx){
      ctx=new AudioContextClass();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
      ctx.addEventListener('statechange',()=>{
        render();
        if(ctx.state==='running'&&enabled&&!document.hidden){volume(1);startAmbient();scheduleRavens(true);}
        else cancelRavens();
      });
    }
    if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{});
    return ctx;
  }
  async function buffer(key){
    if(!decoded[key])decoded[key]=(async()=>{
      const bytes=await load(key);if(!bytes||!ctx)return null;
      try{return await ctx.decodeAudioData(bytes.slice(0))}catch{return null;}
    })();
    return decoded[key];
  }
  function volume(value,time=.16){
    if(!ctx||!master)return;
    const now=ctx.currentTime;master.gain.cancelScheduledValues(now);master.gain.setTargetAtTime(value,now,time/3);
  }
  async function startAmbient(){
    if(!ctx||ambient||ambientPending)return;
    ambientPending=true;
    try{
      const b=await buffer('ambient');if(!b||!enabled||document.hidden||ambient)return;
      const source=ctx.createBufferSource(),gain=ctx.createGain();
      source.buffer=b;source.loop=true;gain.gain.value=.57;source.connect(gain).connect(master);
      source.start();ambient=source;
    }finally{ambientPending=false}
  }
  async function play(key,level,variation=0,pan=0){
    if(!enabled||document.hidden)return null;
    try{
      context();const b=await buffer(key);if(!b||!enabled||document.hidden)return null;
      const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=b;
      gain.gain.value=level;source.playbackRate.value=1+(Math.random()-.5)*variation;
      source.connect(gain);
      if(pan&&ctx.createStereoPanner){const stereo=ctx.createStereoPanner();stereo.pan.value=pan;gain.connect(stereo).connect(master)}
      else gain.connect(master);
      source.start();return source;
    }catch{return null}
  }
  function cancelRavens(){
    ravenGeneration++;clearTimeout(ravenTimer);ravenTimer=null;
    if(ravenSource){try{ravenSource.stop()}catch{}ravenSource=null}
  }
  function scheduleRavens(first=false){
    if(!enabled||document.hidden||ctx?.state!=='running'||ravenTimer!==null)return;
    ravenTimer=setTimeout(async()=>{
      ravenTimer=null;
      if(!enabled||document.hidden||ctx?.state!=='running')return;
      const generation=ravenGeneration,near=Math.random()<.34;
      // Different pans, volumes and pitches imply birds crossing the rooftop at varied distances.
      const bird=await play('ravens',near?rand(.49,.66):rand(.25,.42),.16,rand(-.82,.82));
      if(generation!==ravenGeneration||!enabled||document.hidden){try{bird?.stop()}catch{}return}
      ravenSource=bird;
      if(bird)bird.onended=()=>{if(ravenSource===bird)ravenSource=null};
      scheduleRavens(false);
    },first?rand(1600,3000):rand(10500,21500));
  }
  function activate(){
    if(!enabled||document.hidden)return;
    try{context();volume(1);startAmbient();scheduleRavens(true)}catch{}
    render();
  }
  function enable(){
    enabled=true;try{sessionStorage.setItem('clovis-som','on')}catch{}
    activate();
  }
  function disable(){
    enabled=false;try{sessionStorage.setItem('clovis-som','off')}catch{}
    cancelRavens();volume(0,.2);render();
  }
  control.addEventListener('click',()=>{
    if(enabled)disable();else{enable();play('click',.43,.10);}
  });
  // Autoplay is attempted immediately. Respect mute; otherwise unlock once the
  // visitor interacts anywhere (including the decorative background).
  function unlock(e){
    if(!enabled||e.target.closest?.('#sound-toggle'))return;
    if(ctx?.state!=='running')activate();
  }
  document.addEventListener('pointerdown',unlock,{capture:true,passive:true});
  document.addEventListener('touchend',unlock,{capture:true,passive:true});
  document.addEventListener('keydown',unlock,true);
  document.addEventListener('click',e=>{
    const target=e.target.closest?.('button,a,input[type="checkbox"],select');
    if(!target||target===control||target.disabled||target.getAttribute('aria-disabled')==='true')return;
    if(enabled){activate();play('click',.43,.10)}
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(!enabled)return;
    if(document.hidden){cancelRavens();volume(0,.25)}else activate();
  });
  render();activate();
})();
