import {World} from '../core/world.js';
export const config={spawn:{x:0,z:4},bounds:[-11.8,11.8,-10.2,10.5]};
export const stations=[
  {id:'bench',label:'벤치',action:'앉기',x:-5.4,z:1,top:1.8,go:[-5.4,2.45],range:2.25,seat:{height:.64,exits:[{x:-5.4,z:2.5},{x:-3.1,z:1}]}},
  {id:'guide',label:'안내원',action:'대화',x:4.45,z:.72,top:2.48,go:[4.45,2.25]},
  {id:'parcel',label:'선물',action:'줍기',x:-4.2,z:6.2,top:2.05,go:[-2.7,6.2]},
  {id:'steps',label:'계단',x:5.9,z:6.1,top:1.55,go:[5.9,7.93]},
  {id:'wall',label:'충돌벽',x:0,z:8.75,top:1.56,go:[0,7.64]}
];
export function setup(w,notify=()=>{}){
  const state={carrying:false,talks:0};
  for(const b of [[-5.4,1,3.4,1,1.4],[4.45,.72,.94,.88,2],[-4.2,6.2,1.23,1.13,1.45],[0,8.75,3.65,.4,1.1],[6.4,-6.8,5.9,4.5,3.9],[-7.35,-7.35,4.6,1.5,3],[-6.3,-.76,5.3,1],[4.3,-3.6,3.3,1],[-8,5.2,2.5,2.5],[8.7,3.4,1.8,3.5],[3,9.8,3.3,1],[-5,-6,4.3,1]])w.block(...b);
  for(const [x,z] of [[-3.4,-3],[3.3,-3],[-7.66,1],[7.8,.5],[-7,7.6],[7.9,7.6],[-10.3,-4],[-8,-2],[-11,6],[-9,8],[10.3,-3],[10,5],[9.4,8],[4,-10],[-3.4,-9]])w.block(x,z,.5,.5,3);
  for(let i=0;i<4;i++)w.platform(5.9,7-i*.6,3,.601,.25*(i+1));
  for(let i=0;i<16;i++)w.block(1.98*Math.sin(i*Math.PI/8),-2.4+1.98*Math.cos(i*Math.PI/8),.6,.6,.7);
  w.add({...stations[0],onUse:()=>notify('벤치에 앉았어요. E 또는 일어나기를 눌러 보세요.'),onStand:()=>notify('다시 걸을 수 있어요.')});
  w.add({...stations[1],onUse:()=>{state.talks++;notify(`안녕하세요! ${state.talks}번째 인사예요. 선물을 찾아보세요.`);}});
  w.add({...stations[2],onUse:()=>{state.carrying=!state.carrying;notify(state.carrying?'선물을 들었어요. 원래 자리에서 반납할 수 있어요.':'선물을 반납했어요.');}});
  w.add({id:'fountain',x:0,z:-2.4,range:3.55,action:'시계 +1h',onUse:()=>notify('clock')});
  return state;
}
export function checks(){
  const out=[];
  function test(label,fn){const w=new World(config),s=setup(w);let ok=false;try{ok=!!fn(w,s);}catch(e){console.error(e);}out.push({label,ok});}
  test('이동 · 경계 제한',w=>{w.move(1,0);if(Math.abs(w.player.x-1)>.001)return false;w.move(30,0);return w.blocked&&w.player.x<11.8;});
  test('충돌벽 관통 방지',w=>{w.move(0,12);return w.blocked&&w.player.z>8&&w.player.z<8.5;});
  test('착석 · 기립 · 재착석',w=>{w.place({x:-5.4,z:2.5});if(!w.interact()||!w.seat)return false;w.move(0,3);if(w.player.z!==1||!w.stand()||!w.free(w.player))return false;return w.interact()&&w.seat;});
  test('기립 위치가 막히면 우회',w=>{w.place({x:-5.4,z:2.4});w.interact();w.block(-5.4,2.5,.5,.5);return w.stand()&&w.free(w.player)&&w.player.x===-3.1;});
  test('안내원 근접 판정', (w,s)=>{if(w.interact())return false;w.place({x:4.45,z:2.25});return w.interact()&&s.talks===1;});
  test('선물 소지 상태 유지', (w,s)=>{w.place({x:-2.7,z:6.2});w.interact();w.move(0,-1);if(!s.carrying)return false;w.move(0,1);return w.interact()&&!s.carrying;});
  test('계단 높이 · 단차 제한',w=>{w.place({x:5.9,z:7.93});w.move(0,-2.75);if(w.player.y!==1)return false;w.move(0,-1);w.move(0,1);return w.blocked&&w.player.y===0;});
  return out;
}
