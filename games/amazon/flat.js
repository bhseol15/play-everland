import frames from '../../engine/playground/frames.js';

// A top-down view of the same spline. All timings, splashes and seats belong to the ride loop.
export function flatRiver(view,plaza,curve,fleet,state){
  const ctx=view.ctx,atlas=new Image(),tau=Math.PI*2;
  atlas.src=new URL('../../engine/playground/plaza.webp',import.meta.url);
  const index=name=>plaza.roots.findIndex(g=>g.name===name);
  const hero=index('hero'),guide=index('guide');
  const route=curve.getSpacedPoints(280);
  const line=new Path2D();route.forEach(p=>line.lineTo(p.x,p.z));line.closePath();
  const banks=[];
  for(let i=14;i<268;i+=3){
    const p=route[i],q=route[i+1],ang=Math.atan2(q.z-p.z,q.x-p.x);
    for(const side of [-1,1]){
      const d=side*(5.4+1.3*Math.sin(i*5));
      banks.push({x:p.x-Math.sin(ang)*d,z:p.z+Math.cos(ang)*d,tree:1+i%5});
    }
  }
  function oval(x,y,w,h,color){
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,tau);ctx.fill();
  }
  function sprite(i,x,y,s){
    if(!atlas.naturalWidth)return;
    const [u,v,w,h,a,b,k]=frames[i];
    ctx.drawImage(atlas,u,v,w,h,x+a*s,y+b*s,w*s/k,h*s/k);
  }
  // Tint only the yellow cap and mint jacket. Cache each pose rather than filtering every frame.
  const cache=new Map(),colors=['','#ec5461','#ed77b6','#49a8ed','#af81de','#26b782','#ff8639','#32c8df','#f98299'];
  function bear(x,y,size,direction,guest){
    const frame=(Math.round(direction*8/tau)%8+8)%8;
    if(!guest||!atlas.naturalWidth)return sprite(hero+frame,x,y,size);
    const [u,v,w,h,a,b,k]=frames[hero+frame],key=guest*8+frame;
    if(!cache.has(key)){
      const tile=document.createElement('canvas');tile.width=w;tile.height=h;
      const c=tile.getContext('2d');c.drawImage(atlas,u,v,w,h,0,0,w,h);
      const pixels=c.getImageData(0,0,w,h),d=pixels.data,rgb=parseInt(colors[guest].slice(1),16);
      for(let i=0;i<d.length;i+=4){
        if(!d[i+3]||!(d[i+1]>d[i]*1.12||d[i+1]>d[i+2]*1.6&&d[i+1]>d[i]*.65))continue;
        const light=Math.max(d[i],d[i+1])/245;
        d[i]=(rgb>>16)*light;d[i+1]=(rgb>>8&255)*light;d[i+2]=(rgb&255)*light;
      }
      c.putImageData(pixels,0,0);cache.set(key,tile);
    }
    ctx.drawImage(cache.get(key),x+a*size,y+b*size,w*size/k,h*size/k);
  }
  function raft(boat,x,y,s,t,bubbles,focus){
    const r=s*2.55;
    for(let i=0;i<3;i++){
      const a=(t*.8+i/3)%1;
      oval(x,y,r*(1.05+a*.24),r*(.74+a*.18),`rgba(217,255,255,${.26*(1-a)})`);
    }
    oval(x,y+r*.13,r,r*.72,'#112740');oval(x,y,r,r*.72,boat.cfg.hex);
    oval(x,y,r*.8,r*.57,'#182c42');
    if(s<12)return;
    const seats=boat.npcMeshes.map((m,i)=>{
      const a=i*tau/8-boat.group.rotation.y+state.lookYaw;
      return {i,m,a,bx:x+Math.cos(a)*r*.65,by:y+Math.sin(a)*r*.46+s*.26};
    });
    seats.sort((a,b)=>a.by-b.by);
    for(const {i,m,a,bx,by} of seats){
      const me=focus&&i===state.selectedSeat;
      if(me)oval(bx,by,s*.52,s*.23,'#ffdf56');
      const raised=state.riders[i]?.armRaiseTimer>0;
      bear(bx,by-(raised?.18*s:0),s*.59,-Math.PI/2-a,me?0:i+1);
      if(me&&boat.backpack.visible){
        const px=bx-Math.cos(a)*s*.38,py=by-(state.bagPlacement==='feet'?.14:.62)*s;
        ctx.fillStyle='#f87f2a';ctx.fillRect(px-.18*s,py,.36*s,.31*s);
        if(boat.vinylMesh.visible)oval(px,py+(state.vinylState==='loose'?Math.sin(t*11)*s*.1:0),s*.44,s*.21,'#b2eeff99');
      }
      if(focus)for(const b of bubbles)if(b.mesh===m){
        b.el.style.display='block';b.el.style.left=Math.min(view.w-90,Math.max(90,bx))+'px';b.el.style.top=(by-1.85*s)+'px';
      }
    }
    oval(x,y,s*.52,s*.34,'#ffd658');oval(x,y,s*.39,s*.24,'#284157');
  }
  return (t,phase,bubbles)=>{
    const {w,h,dpr}=view,stage=state.stage;
    const queue=stage==='waiting',dryer=stage==='dryer'||stage==='result';
    const aboard=['prep','riding','disembark'].includes(stage),ride=stage==='riding';
    const active=fleet[state.assignedBoatIdx],pos=active.group.position;
    const s=stage==='title'?Math.min(w/86,h/72):queue?Math.min(w/11,h/14,65):Math.min(w/7.6,h/8.6,86);
    const yaw=state.lookYaw,cos=Math.cos(yaw),sin=Math.sin(yaw);
    const side=w>=900&&!queue&&!ride&&stage!=='title';
    const cx=side?(w-450)/2:w*.5,cy=h*(queue?.69:ride?.56:stage==='title'||side?.5:.29);
    const x=queue?0:dryer?-22:aboard?pos.x:0,z=queue?34-state.queueVisualProgress*19:dryer?26:aboard?pos.z:0;
    function screen(p){return [cx+((p.x-x)*cos-(p.z-z)*sin)*s,cy+((p.x-x)*sin+(p.z-z)*cos)*s*.72];}
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const cave=ride&&state.currentZoneIdx===2;
    ctx.fillStyle=cave?'#10182a':'#46895a';ctx.fillRect(0,0,w,h);
    ctx.save();ctx.translate(cx,cy);ctx.scale(s,s*.72);ctx.rotate(yaw);ctx.translate(-x,-z);
    if(queue||dryer){
      ctx.fillStyle='#f4d49b';ctx.fillRect(-2.3,10,4.6,34);ctx.fillRect(-25,23,41,5);
      for(const dx of [-2.1,2.1]){ctx.fillStyle='#9a592d';ctx.fillRect(dx,12,.13,27);}
    }
    for(const [width,col] of [[8.8,'#704834'],[8.1,'#81dacf'],[7.6,cave?'#153966':'#108eb9']]){
      ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke(line);
    }
    ctx.strokeStyle='#a6f6ff66';ctx.lineWidth=.08;ctx.setLineDash([.7,1.7]);ctx.lineDashOffset=-t*2;
    for(const a of [-2,-.8,1,2.4]){ctx.save();ctx.translate(a,a*.34);ctx.stroke(line);ctx.restore();}
    ctx.restore();
    if(queue||dryer){
      const items=plaza.scenery.filter(g=>g.name!=='ground').map(g=>({g,p:screen(g.position)}));
      items.sort((a,b)=>a.p[1]-b.p[1]);
      for(const {g,p} of items)sprite(plaza.roots.indexOf(g),...p,s);
    }
    if(queue){
      for(let i=4;i>0;i--){const p=screen({x:i%2?-.38:.38,z:z-i*1.8});bear(...p,s*.75,Math.PI-yaw,i);}
      const [gx,gy]=screen({x:3.3,z:22});
      oval(gx,gy,s*1.5,s*.81,'#914322');sprite(guide,gx,gy-Math.abs(Math.sin(t*7))*s*.24,s);
      bear(cx,cy,s*.9,Math.PI-yaw,0);
    }else if(dryer){
      oval(cx,cy,s*2.4,s*.85,'#243a4b');bear(cx,cy,s*1.12,-yaw,0);
      if(state.dryerOn)for(let i=0;i<28;i++)oval(cx+Math.sin(t*3+i)*s,cy-((t+i*.43)%2.5)*s,3,8,'#ffcb78');
    }else{
      for(const b of banks){
        const [bx,by]=screen(b);if(bx< -s*2||bx>w+s*2||by< -s||by>h+s*5)continue;
        if(cave||state.jamType==='rock'){
          oval(bx,by,1.6*s,s,cave?'#28314b':'#88422c');
          if(cave)for(const d of [-.12,.12])oval(bx+d*s,by,s*.065,s*.09,'#ffdc5d');
        }else sprite(b.tree,bx,by+s*1.7,s*.8);
      }
      if(ride&&state.currentZoneIdx===3)for(let i=0;i<28;i++){
        const a=(i*.37+t*1.7)%1;oval(w*i/28,h*a,2,18,'#d2faff66');
      }
      for(const b of fleet){
        const [bx,by]=screen(b.group.position);
        if(Math.abs(bx-cx)<w/2+3*s&&Math.abs(by-cy)<h+3*s)raft(b,bx,by,s,t,bubbles,b===active&&aboard);
      }
    }
    ctx.fillStyle=cave?'#0c0b3b47':{morning:'#fff1a308',day:'#d3faff08',sunset:'#ed66473d',night:'#0f22587d'}[phase];ctx.fillRect(0,0,w,h);
  };
}
