export const phaseOf = h => h<12?'morning':h<17?'day':h<19?'sunset':'night';
export const hours = {morning:9,day:14,sunset:18,night:20};
export function connectPark({id,signal,change}){
  const phase=new URLSearchParams(location.search).get('phase');
  const time={day:1,hour:Object.hasOwn(hours,phase)?hours[phase]:9};
  let round=0,linked=false;
  function sync(){time.phase=phaseOf(time.hour);change({...time});}
  function send(type,extra={}){if(!linked)return false;parent.postMessage({type,...extra},location.origin);return true;}
  window.addEventListener('message',e=>{
    const d=e.data;
    if(parent===window||e.source!==parent||e.origin!==location.origin||location.origin==='null'||!d)return;
    if(!['EVERLAND_START','EVERLAND_TIME'].includes(d.type)||d.ride!==id)return;
    if(!Number.isInteger(d.hour)||d.hour<9||d.hour>21||!Number.isInteger(d.day)||d.day<1)return;
    linked=true;time.hour=d.hour;time.day=d.day;sync();
  },{signal});
  sync();
  return {get time(){return {...time};},get linked(){return linked;},
    setPhase(p){if(linked||!Object.hasOwn(hours,p))return false;time.hour=hours[p];sync();return true;},
    ride(){if(linked)return send('EVERLAND_RIDE',{round:++round});
      if(++time.hour>21){time.hour=9;time.day++;}sync();return true;},
    quit:()=>send('EVERLAND_QUIT'),end:(score,rank)=>send('EVERLAND_END',{score,rank})};
}
