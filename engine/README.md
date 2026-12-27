# Everland Engine 1.2.0

기존 지도와 게임을 바꾸지 않고 새 게임부터 선택적으로 도입하는 브라우저용 ES 모듈. 복사할 때 `engine/` 전체를 같은 이름으로 유지한다. 빌드나 외부 CDN이 필요 없다. Three.js r128은 `vendor/`에 MIT 라이선스와 함께 포함했다(공식 npm three@0.128.0의 three.module.js를 esbuild로 압축).

## 실행

저장소 또는 압축을 푼 루트에서 `python3 -m http.server 8000 --bind 127.0.0.1` 실행 후 브라우저로 `http://127.0.0.1:8000/engine/playground/` 접속. Windows에서는 `py -m http.server 8000 --bind 127.0.0.1`도 가능하다. 더블클릭(file://)은 모듈 보안 정책 때문에 지원하지 않는다. GitHub Pages에서는 저장소 주소 뒤에 `engine/playground/`를 붙인다. `?flat=1`은 간편 2D 강제, `?phase=night`는 밤으로 시작한다.

## 테스트 광장

- WASD/방향키, 가상 조이스틱, 게임패드 왼쪽 스틱: 이동. Shift, 달리기 버튼, RB: 달리기. 빈 바닥 클릭: 직선 이동(경로 탐색 아님). 수동 이동이 우선한다.
- 드래그, Q/R, 오른쪽 스틱: 회전. C: 1인칭/3인칭. B: 충돌 영역과 좌표. T: 위치·소지품 초기화. 시간대/화질은 유지한다.
- 하단 목적지 또는 표지판으로 이동 후 E/Space/사용 버튼/패드 A. Esc 또는 패드 B로 기립. 안내원과 대화, 선물 줍기와 원위치 반납, 계단 4칸 오르내리기, 벽 충돌을 확인한다. 벤치에 앉는 동안 선물은 사라지지 않아야 한다.
- 시계 또는 분수와 상호작용하면 1시간 진행. 광장은 독립 테스트용이며 현행 지도에 등록되지 않았다. 시간대 변경은 독립 실행에서만 가능하다.
- FPS 또는 설정 버튼: 자동/높음/보통/낮음, 렌더 해상도, 게임패드 연결 확인. 자동 모드는 1초 단위로 2회 연속 32 FPS 미만이면 한 단계 하향, 8회 연속 53 FPS 초과 시 한 단계 상향한다. 최대 270만 픽셀. 이 수치는 목표치가 아니라 전환 조건이다.
- 자동 점검: 별도 World 인스턴스로 7개 항목 검사. 화면과 입력 장치, 통신은 별도 검증 대상이다. Node 22.7 이상에서 `node engine/test.mjs`로 로직 회귀 검사를 실행할 수 있다.
- 간편 2D: 동일한 모델을 미리 그린 `plaza.webp`와 `frames.js`를 쓴다. 시점 고정, 일부 애니메이션 생략. 광장 오브젝트 모양·순서가 바뀌면 아틀라스도 갱신해야 한다. 다른 게임의 2D 화면은 별도로 제공한다.

## 외부 게임 개발 가이드

`games/<id>/index.html`에서 `<script type="module">`을 쓰고 `../../engine/everland-engine.js`만 가져온다. 별도 THREE 전역, 중복 렌더러, 두 번째 RAF를 추가하지 않는다. canvas는 CSS에서 명시적 크기와 `touch-action:none`을 준다. 조이스틱은 자식 손잡이 하나를 가진 고정 크기 요소이며 달리기는 누르는 동안 작동한다.

```js
import {create, THREE} from '../../engine/everland-engine.js';
const game = create({id:'my-game', canvas:document.querySelector('canvas'),
  stick:document.querySelector('#stick'), run:document.querySelector('#run'),
  spawn:{x:0,z:3}, bounds:[-10,10,-10,10], onTime:time=>console.log(time.phase)});
const w = game.world;
w.block(0,1,3,1,0.6);
w.add({id:'bench',x:0,z:1,range:2.1,seat:{height:.6,exits:[{x:0,z:2.5}]},
  onUse:()=>console.log('앉음'),onStand:()=>console.log('일어남')});
const bench=new THREE.Mesh(new THREE.BoxGeometry(3,.6,1),new THREE.MeshLambertMaterial({color:0xba7744}));
bench.position.set(0,.3,1);game.scene.add(bench);
game.drawFlat=ctx=>{const a=game.view.project(0,0,1),p=game.view.project(w.player.x,0,w.player.z);
  ctx.fillStyle='#cdecc7';ctx.fillRect(0,0,game.view.w,game.view.h);
  ctx.fillStyle='#ba7744';ctx.fillRect(a.x-45,a.y-9,90,18);
  ctx.fillStyle='#08615b';ctx.fillRect(p.x-7,p.y-7,14,14);};
game.start();
```

- `create({onTap:(clientX,clientY)=>boolean})`은 드래그가 아닌 캔버스 탭에만 호출합니다. `true`를 반환하면 그 탭의 기본 동작(바닥 이동 또는 1인칭 상호작용)을 생략합니다. 지정하지 않으면 이전과 같습니다. 일시정지·착석 중에는 호출하지 않습니다. `games/carousel/`의 좌석 선택이 사용 예시입니다.
- 좌표 단위는 m. Y가 위, 기본 전방은 -Z. `world.block(x,z,폭,깊이,높이)`는 XZ 축 정렬 벽이며 높이는 표시용이다. `world.platform`은 같은 인자로 바닥 높이를 지정한다. 기본 반경 .32, 오를 수 있는 단차 .32. `world.place({x,z})`는 충돌 없는 위치에만 순간 이동한다. 실제 모델과 충돌체 배치는 게임 책임이다.
- `world.add`의 target은 `id,x,z,range,enabled?,onUse?`와 선택적 `seat,onStand`로 정의한다. 가장 가까운 활성 대상 하나가 실행된다. 기립 시 지정 출구 → 착석 직전 → 스폰 순으로 검사한다. 모두 막히면 실패한다. `game.act()`는 사용, `game.act('back')`은 기립/뒤로 가기. 재고·음식·결제는 엔진이 아닌 게임 상태에 유지한다.
- `game.update(dt,elapsed)`에 캐릭터·HUD 갱신을 연결한다. 단위는 초, dt 상한 0.1초. `game.view.toggle()`로 시점 변경. `game.pause(true/false)`는 입력·루프 일시정지/복구. `game.reset()`은 플레이어·조작·시점을 복원한다. `game.dispose()`는 RAF, 입력, 리사이즈, 메시지, 연결된 장면의 지오메트리·재질·텍스처 및 렌더러를 정리한다. 게임 자체 리스너에 `{signal:game.signal}`을 넘기고, 분리한 리소스/오디오/타이머는 직접 정리한다.
- 지도는 같은 출처의 부모 창만 허용하며 `id`와 `ride`가 일치해야 한다. `EVERLAND_START/TIME`을 받으면 `game.park.time`과 조명이 자동 동기화된다. 실제 출발/결제가 확정된 시점에만 `game.park.ride()`를 1회 호출한다. 회차는 자동 증가하되 결제 중복 방지는 게임이 담당한다. 입장·대기·복귀 시 호출 금지. `game.park.quit()`은 무점수 종료, `game.park.end(score,rank)`는 점수형 종료. 단독 실행 시 종료 버튼은 별도 처리한다.
- 전환은 한 게임씩 한다. `_INBOX` 원본 보존, `games/<id>/SUMMARY.md`에 엔진 버전·변경점 기록, 단독과 지도 iframe 두 경로를 테스트한다. 차량 물리나 탑승 카메라는 게임 고유 코드로 남길 수 있다. 새 엔진 도입 전에는 기존 라이브러리와 조작 코드의 중복부터 확인한다.
