import frames from '../../engine/playground/frames.js';
import {THREE} from '../../engine/everland-engine.js';

// Same route, transforms and seat reservations as WebGL. The roof is cut away
// after the opening shot so that both rings remain selectable from above.
export async function flatCarousel(game,models,rides,queue,outside,state){
  const [plaza,mounts,cover]=await Promise.all(['../../engine/playground/plaza.webp','./mounts.webp','./cover.webp'].map(async path=>{
    const img=new Image();img.src=new URL(path,import.meta.url);await img.decode();return img;
  }));
  const {view,world}=game,hi=models.roots.indexOf(models.hero.g);
  const empty=rides.filter(r=>!r.occupiedByNPC),pos=new THREE.Vector3(),hits=[];
  const direction=a=>(Math.round(a*4/Math.PI)%8+8)%8;
  const layers=[];
  function pick(x,y){return hits.slice().reverse().find(h=>Math.abs(h.x-x)<h.r&&y>h.y-h.r*2.15&&y<h.y+h.r*.5)?.ride;}
  function draw(c,time){
    const {w,h}=view,{currentState:mode,selectedRide:ride,carouselAngle:angle,gateOpened,waveResponseTimer}=state();
    const phase=game.park.time.phase;
    const tint=()=>{c.fillStyle={morning:'#fff1a308',day:'#d3faff09',sunset:'#ff69363c',night:'#0d1e595e'}[phase];c.fillRect(0,0,w,h);};
    if(mode==='TITLE'){
      const k=Math.max(w/cover.width,h/cover.height);
      c.drawImage(cover,(w-cover.width*k)*.61,(h-cover.height*k)*.42,cover.width*k,cover.height*k);tint();return;
    }
    hits.length=layers.length=0;
    const chosen=ride?.bodyGroup.getWorldPosition(pos);
    const select=mode==='SELECT',focus=chosen||world.player;
    const scale=select?Math.min(w/18,h/17):Math.min(w/11,h/9,86);
    const x0=w/2-(select?0:focus.x)*scale,y0=h*(select?.47:ride?.61:.54)-(select?0:focus.z)*scale*.54;
    const X=x=>x0+x*scale,Y=(z,y=0)=>y0+(z*.54-y*.84)*scale;
    c.fillStyle='#92cb82';c.fillRect(0,0,w,h);c.textAlign='center';
    function sprite(i,x,y,s){const [sx,sy,sw,sh,ox,oy,unit]=frames[i];c.drawImage(plaza,sx,sy,sw,sh,x+ox*s,y+oy*s,sw*s/unit,sh*s/unit);}
    function layer(z,paint){layers.push({z,paint});}
    function oval(x,y,r,color){c.beginPath();c.ellipse(x,y,r,r*.54,0,0,Math.PI*2);c.fillStyle=color;c.fill();}
    function tag(text,x,y,color){
      c.font='bold 13px sans-serif';const width=c.measureText(text).width+20;
      c.fillStyle=color;c.beginPath();c.roundRect(x-width/2,y-15,width,24,10);c.fill();c.fillStyle='white';c.fillText(text,x,y+2);
    }
    sprite(0,x0,y0,scale);
    models.roots.forEach((g,i)=>{
      if(!i||!g.visible||i===hi)return;
      const {x,z}=g.position;layer(z,()=>sprite(i,X(x),Y(z),scale));
    });
    // Ground markings and radial inlay rotate with the actual platform.
    layer(-9.1,()=>{
      c.save();c.translate(x0,y0);c.scale(scale,scale*.54);
      c.beginPath();c.arc(0,0,10.8,Math.PI/2+.12,Math.PI*1.5);c.lineWidth=1.72;c.strokeStyle='#b5423e';c.stroke();
      for(const [r,color] of [[9,'#985333'],[8.88,'#ffca56'],[8.6,'#c87b45'],[7.8,'#e8a456']]){
        c.fillStyle=color;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();
      }
      for(let i=0;i<40;i++){
        const a=i*Math.PI/20-angle;c.beginPath();c.moveTo(0,0);c.lineTo(8.6*Math.cos(a),8.6*Math.sin(a));c.strokeStyle='#95411f52';c.lineWidth=.035;c.stroke();
        c.beginPath();c.arc(8.78*Math.cos(a),8.78*Math.sin(a),.12,0,Math.PI*2);c.fillStyle=(i+Math.floor(time*6))%3?'#fff4af':'#fa8636';c.fill();
      }
      c.restore();
    });
    layer(0,()=>{
      for(let i=0;i<16;i++){
        c.fillStyle=['#b03e40','#fff3c5','#319e9a','#fff3c5'][i%4];
        c.fillRect(x0+(i/4-2)*scale,y0-scale*2,.26*scale,scale*2);
      }
      oval(x0,y0-2*scale,2.2*scale,'#cd4343');oval(x0,y0-2.15*scale,1.8*scale,'#ffc456');
      c.font=`${scale}px sans-serif`;c.fillText('👑',x0,y0-2*scale);
    });
    for(const npc of [...outside,...queue.filter(q=>q.stage!=='SEATED').map(q=>q.mesh)]){
      const {x,z}=npc.position;
      layer(z,()=>{sprite(hi+direction(Math.atan2(-x,-z)),X(x),Y(z),scale*.68);if(waveResponseTimer>0&&outside.includes(npc))tag('👋',X(x),Y(z,2),'#a84b37');});
    }
    for(const r of rides){
      const {x,y,z}=r.bodyGroup.getWorldPosition(pos);
      const a=r.root.rotation.y+angle,active=r===ride;
      const row=active?22+empty.indexOf(r):r.id;
      const px=X(x),py=Y(z,y),s=scale*(active?1.18:1);
      layer(active?100:z,()=>{
        if(active||select&&!r.occupiedByNPC)oval(px,py,s*1.05,active?'#ffed83':'#'+r.ringMesh.material.color.getHexString());
        if(select)hits.push({ride:r,x:px,y:py,r:Math.max(14,s)});
        c.drawImage(mounts,((row%2)*8+direction(a))*128,Math.floor(row/2)*128,128,128,px-2*s,py-3.45*s,4*s,4*s);
        if(r.occupiedByNPC&&queue.some(q=>q.targetRide===r&&q.stage==='SEATED'))sprite(hi+direction(a),px,py-s*1.12,s*.56);
        if(active)tag(waveResponseTimer>0?'👋 안녕!':'내 자리',px,py-3*s,'#116454');
      });
    }
    if(!ride){const {x,z,angle:a}=world.player;
      layer(z,()=>{const px=X(x),py=Y(z,Math.hypot(x,z)<8.9?.48:0);oval(px,py,.76*scale,'#36c49e');sprite(hi+direction(a),px,py,scale);});
    }
    for(const l of layers.sort((a,b)=>a.z-b.z))l.paint();
    if(mode==='QUEUE')tag(gateOpened?'입장 ↓':'입구',X(0),Y(9.8,2.45),'#a83538');
    if(mode==='EXIT'&&!ride)tag('EXIT →',X(9.8),Y(0,2),'#066b58');
    tint();
  }
  return {draw,pick};
}
