import assert from 'node:assert/strict';
import {checks,config,setup,stations} from './playground/stations.js';
import {World,THREE} from './everland-engine.js';
import {View} from './core/view.js';
import {phaseOf} from './core/park.js';
assert.equal(THREE.REVISION,'128');
for(const {label,ok} of checks()){assert.ok(ok,label);console.log('PASS',label);}
const w=new World(config);setup(w);
for(const s of stations)assert.ok(w.place({x:s.go[0],z:s.go[1]}),s.id);
assert.deepEqual([9,11,12,16,17,18,19,21].map(phaseOf),['morning','morning','day','day','sunset','sunset','night','night']);
const fake=Object.assign(Object.create(View.prototype),{resize(){},level:2});
fake.setQuality('auto');fake.sample(16);fake.sample(16);assert.equal(fake.tier,1);
for(let i=0;i<8;i++)fake.sample(60);assert.equal(fake.tier,2);
fake.setQuality('high');fake.sample(8);fake.sample(8);assert.equal(fake.tier,2);
console.log('PASS 각 지점, 시계 경계, 자동 화질 하향·상향, 수동 화질');
let used=0;const s=new World();s.add({id:'b',x:0,z:0,seat:{onUse:()=>used++,exits:[{x:1,z:0}]}});
assert.ok(s.interact()&&s.seat);assert.ok(s.interact()&&s.seat);assert.equal(used,1);assert.ok(s.stand()&&!s.seat);
console.log('PASS 착석 중 사용 동작');
