// Ground plane is XZ. Positions always represent the player's feet in metres.
export const distance = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
export class World {
  constructor({bounds=[-12,12,-10,10],spawn={x:0,z:0},radius=.32,stepHeight=.32}={}) {
    if(!Number.isFinite(radius)||radius<=0)throw new RangeError('radius must be positive');
    this.bounds=bounds; this.radius=radius; this.stepHeight=stepHeight;
    this.spawn={...spawn}; this.blocks=[]; this.surfaces=[]; this.targets=new Map();
    this.reset();
  }
  reset(){this.seat=null;this.destination=null;this.player={...this.spawn,y:this.height(this.spawn),angle:0};this.blocked=false;}
  block(x,z,w,d,h=1){const b={x,z,w,d,h}; this.blocks.push(b); return b;}
  platform(x,z,w,d,h){this.surfaces.push({x,z,w,d,h});}
  height(p){let y=0;for(const b of this.surfaces) if(Math.abs(p.x-b.x)<=b.w/2 && Math.abs(p.z-b.z)<=b.d/2)y=Math.max(y,b.h);return y;}
  free(p){
    const [l,r,t,b]=this.bounds,rad=this.radius;
    if(!(p.x>=l+rad && p.x<=r-rad && p.z>=t+rad && p.z<=b-rad))return false;
    return !this.blocks.some(o=>Math.hypot(Math.max(0,Math.abs(o.x-p.x)-o.w/2),Math.max(0,Math.abs(o.z-p.z)-o.d/2))<rad);
  }
  place(p){if(this.seat || !this.free(p))return false; Object.assign(this.player,{x:p.x,z:p.z,y:this.height(p)});this.destination=null;return true;}
  move(dx,dz){
    this.blocked=false;
    if(this.seat || !(dx||dz) || !Number.isFinite(dx)||!Number.isFinite(dz))return;
    // Small steps prevent tunnelling. Resolve axes separately to slide along a wall.
    const n=Math.ceil(Math.hypot(dx,dz)/Math.min(.1,this.radius*.5));
    const p=this.player;p.angle=Math.atan2(dx,dz);
    for(let i=0;i<n;i++)for(const axis of ['x','z']){
      const v=(axis==='x'?dx:dz)/n;if(!v)continue;
      const q={...p,[axis]:p[axis]+v},y=this.height(q);
      if(this.free(q) && y<=p.y+this.stepHeight+1e-6){p[axis]=q[axis];p.y=y;}else this.blocked=true;
    }
  }
  add(target){if(this.targets.has(target.id))throw Error('Duplicate target: '+target.id);this.targets.set(target.id,target);return target;}
  nearby(){let best=null,d=Infinity;for(const t of this.targets.values()){
    const n=distance(this.player,t);if(n<d && n<=(t.range??2) && t.enabled?.()!==false){best=t;d=n;}
  }return best;}
  interact(){
    // A seat may take over the use button (eat, drink...). Standing stays on 'back'.
    if(this.seat){if(!this.seat.seat.onUse)return this.stand();this.seat.seat.onUse(this);return true;}
    const t=this.nearby(); if(!t)return false;
    this.destination=null;
    if(t.seat){this.seat=t;this.beforeSeat={...this.player};Object.assign(this.player,{x:t.x,z:t.z,y:t.seat.height??.6,angle:t.seat.angle??0});}
    t.onUse?.(this);return true;
  }
  stand(){
    if(!this.seat)return false;
    const t=this.seat;
    const exit=[...(t.seat.exits||[]),this.beforeSeat,this.spawn].find(p=>this.free(p));
    if(!exit)return false;
    this.seat=null;this.place(exit);this.player.angle=Math.atan2(exit.x-t.x,exit.z-t.z);t.onStand?.(this);return true;
  }
}
