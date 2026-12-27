import {THREE as T} from '../../engine/everland-engine.js';
import {plaza} from '../../engine/playground/plaza.js';

// Keep the large wheel and the original parade route clear of plaza scenery.
export function station(scene){
    const models=plaza(new T.Group()), {roots,hero,guide,drops}=models;
    const places={shop:[8.6,9],bench:[-7,12],fountain:[-9,7],parcel:[6,11],ground:[0,9]};
    for(const g of roots){
        const p=g.position;
        if(places[g.name]){
            p.set(places[g.name][0],0,places[g.name][1]);
            if(g.name==='shop')g.rotation.y=-.85;
        }else if(g.name==='tree'){
            if(p.z>14)p.z-=5;
            if(Math.abs(p.x)<7 && p.z>0)p.x+=p.x<0?-12:12;
            if(Math.abs(p.z)<6)p.x+=Math.sign(p.x)*11;
        }else if(g.name==='flowers'||g.name==='lamp'){
            p.x=Math.sign(p.x)*Math.max(5.7,Math.abs(p.x)+3);p.z+=8;
        }else continue;
        scene.add(g);
    }
    const jackets=new Map();
    function bear({shirt,cap=false}={}){
        const g=(cap?guide:hero).g.clone();g.rotation.y=0;
        if(shirt){
            const coat=g.getObjectByName('jacket');
            if(!jackets.has(shirt)){
                const mat=coat.material.clone();mat.color.setHex(shirt);jackets.set(shirt,mat);
            }
            coat.material=jackets.get(shirt);
        }
        const [legL,legR,armL,armR,shadow]=['leftFoot','rightFoot','leftArm','rightArm','shadow'].map(n=>g.getObjectByName(n));
        g.userData={legL,legR,armL,armR,shadow,body:legL.parent,walkPhase:0};
        pose(g,'stand');return g;
    }
    const player=bear();hero.equip(player);scene.add(player);player.visible=false;
    return {player,bear,models,animate(t){
        drops.forEach(([drop,curve],i)=>curve.getPoint((t*.84+i*.27)%1,drop.position));
    }};
}

export function pose(g,mode){
    const u=g.userData;
    if(u.pose===mode)return;
    u.pose=mode;
    const sit=mode==='sit';
    g.scale.setScalar(sit?.61:.78);
    u.shadow.visible=!sit;u.body.position.y=sit?.63:0;u.body.rotation.set(0,0,0);
    for(const leg of [u.legL,u.legR]){leg.position.set(leg.position.x,sit?.035:.16,sit?.46:.06);leg.rotation.x=0;}
    u.armL.rotation.x=u.armR.rotation.x=sit?-.52:0;
}
