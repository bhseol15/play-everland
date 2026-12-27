const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
export function controls({canvas,stick,run,action,look,tap,signal}){
  const keys=new Set();let joy=null,drag=null,runId=null,prevA=false,prevB=false;
  const on=(el,name,fn)=>el?.addEventListener(name,fn,{signal});
  on(window,'keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey||e.target.matches('input,textarea,select,[contenteditable]'))return;
    if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault();
    keys.add(e.code);
    if(!e.repeat && ['KeyE','Space','Escape'].includes(e.code))action(e.code==='Escape'?'back':'use');
  });
  on(window,'keyup',e=>keys.delete(e.code));
  function joystick(e){
    if(e.pointerId!==joy?.id)return;
    const r=stick.getBoundingClientRect(),x=e.clientX-r.x-r.width/2,z=e.clientY-r.y-r.height/2;
    const max=r.width*.32,scale=Math.max(max,Math.hypot(x,z));
    joy.x=x/scale;joy.z=z/scale;stick.firstElementChild.style.transform=`translate(${joy.x*max}px,${joy.z*max}px)`;
  }
  function release(){joy=null;if(stick)stick.firstElementChild.style.transform='';}
  on(stick,'pointerdown',e=>{stick.setPointerCapture(e.pointerId);joy={id:e.pointerId};joystick(e);});
  on(stick,'pointermove',joystick);on(stick,'lostpointercapture',e=>{if(joy?.id===e.pointerId)release();});
  on(run,'pointerdown',e=>{run.setPointerCapture(e.pointerId);runId=e.pointerId;});on(run,'lostpointercapture',()=>runId=null);
  on(canvas,'pointerdown',e=>{if(drag||e.button!==0)return;canvas.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,d:0};});
  on(canvas,'pointermove',e=>{if(e.pointerId!==drag?.id)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.d+=Math.abs(dx)+Math.abs(dy);if(drag.d>5)look(-dx*.007,dy*.005);});
  on(canvas,'pointerup',e=>{if(e.pointerId===drag?.id && drag.d<=5)tap(e.clientX,e.clientY);});
  on(canvas,'lostpointercapture',()=>drag=null);
  function reset(){keys.clear();release();drag=null;runId=null;}
  on(window,'blur',reset);on(document,'visibilitychange',reset);
  const axis=v=>Math.abs(v||0)>.16?clamp(v,-1,1):0;
  const k=(...list)=>Number(list.some(code=>keys.has(code)));
  return {reset,read(dt){
    const pad=Array.from(navigator.getGamepads?.()||[]).find(Boolean);
    const a=!!pad?.buttons[0]?.pressed,b=!!pad?.buttons[1]?.pressed;
    if(a&&!prevA)action('use');if(b&&!prevB)action('back');prevA=a;prevB=b;
    const axes=pad?.axes||[];
    const turn=k('KeyQ')-k('KeyR')-axis(axes[2]);
    if(turn||axis(axes[3]))look(turn*dt*2,axis(axes[3])*dt*1.5);
    let x=k('KeyD','ArrowRight')-k('KeyA','ArrowLeft')+(joy?.x||0)+axis(axes[0]);
    let z=k('KeyS','ArrowDown')-k('KeyW','ArrowUp')+(joy?.z||0)+axis(axes[1]);
    const mag=Math.max(1,Math.hypot(x,z));
    return {x:x/mag,z:z/mag,run:!!(runId!==null||k('ShiftLeft','ShiftRight')||pad?.buttons[5]?.pressed),pad:!!pad};
  }};
}
