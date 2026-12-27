# Play Everland

[메인 지도](index.html)에서 구역을 선택하고 놀이기구를 누르면 미니게임을 실행할 수 있습니다. 지도 변경 이력은 [SUMMARY.md](SUMMARY.md)에 있습니다.

## 게임 목록

| 구분 | 폴더 ID |
|---|---|
| 3D 점수형 | [해피 범퍼카](games/bumper/) · C 또는 시점 버튼으로 운전석/추적 모드 전환 |
| 3D 포토 투어 | [판다월드](games/panda/) · 앨범에서 관람을 종료하면 점수와 등급이 지도에 표시됩니다. |
| 3D 체험형 | [T익스프레스](games/texpress/) · [아마존 익스프레스](games/amazon/) · [회전목마](games/carousel/) · [우주관람차](games/ferris/) |
| 3D 간식 체험 | [글로벌페어 쿠키앤캔디](games/snack-global/) · [매직랜드 간식 매점](games/snack-magic/) · [주토피아 판다 스낵바](games/snack-zootopia/) |
| 연결 테스트용 풍선 게임 | 사파리 월드 `safari` · 로스트밸리 `lostvalley` · 허리케인 `hurricane` · 굿즈 샵 `shop` · 퍼레이드 `parade` |

## 외부에서 개발한 게임 교체하기

1. `games/<id>/`의 `index.html`과 `SUMMARY.md`를 **함께** 가져갑니다. 처음 개발한다면 [공통 예제](games/_template/)를 이용합니다.
2. 완성된 HTML을 같은 폴더의 `index.html`로 저장합니다. 요약은 `SUMMARY.md`에 병합하여 과거 이력과 새 버전의 변경점, 의존성, 미완료 항목을 남깁니다. 파일명에는 버전을 넣지 않습니다.
3. 단독 실행과 지도 연결을 확인한 뒤 두 파일을 한 커밋으로 등록합니다. 예: `[amazon] v2 - 탑승 화면 개선`. 이전 버전은 Git에서 확인합니다.

등록된 ID는 자동 연결됩니다. **새 기구**를 추가할 때는 지도 `index.html`의 `RIDES`에 같은 ID와 위치, 아이콘도 등록하세요.

## 공원 시계

- 지도에 새로 입장하면 09:00입니다. 실제 운행 또는 예제 시작마다 1시간씩 흐릅니다. 대기·이동·단순 퇴장에는 시간이 들지 않습니다. 21:00 다음 탑승은 다음 날 09:00입니다.
- 간식 코너는 모의 결제를 마칠 때마다 1시간이 흐릅니다. 기존 모으기 점수는 보존하되 표시하지 않습니다. 체험을 마치면 상단 **그만하기**로 돌아옵니다.
- 지도는 `EVERLAND_START`와 시각 변경 시 `EVERLAND_TIME`에 `day`, `hour`, `phase`(morning/day/sunset/night)를 보냅니다. 초기 배경은 URL의 `phase`로도 설정할 수 있습니다.
- **실제 출발 시** `parent.postMessage({type:'EVERLAND_RIDE', round:1}, '*')`를 보냅니다. 같은 iframe에서 다시 탈 때마다 round를 1씩 올립니다. 종료 점수는 별도로 보냅니다. 출발 이벤트가 없는 구형 점수 게임은 종료 시 한 번 반영됩니다.

## 실행과 연동

프로젝트 루트에서 `python3 -m http.server 8000`을 실행하고 브라우저로 `http://localhost:8000/`에 접속합니다. 3D 모드에는 CDN(Three.js) 접속과 WebGL이 필요합니다. 아마존, 회전목마, 판다월드, 우주관람차, 주토피아 판다 스낵바는 Tailwind CSS도 사용합니다. 우주관람차와 간식 코너 3곳은 WebGL이 없으면 간편 2D 모드로 실행됩니다. 간식 코너의 2D 모드는 `games/snack-lite.js`와 Three.js가 필요하며, 화면의 목적지를 눌러 이동합니다. 사진에는 3D 풍경 대신 2D 화면이 담깁니다. 범퍼카는 3D를 지원하지 않는 환경에서 기존 2D 모드로 실행됩니다.

- 지도에서 **입장하기 → 구역 → 기구 → 게임 시작 → 그만하기**를 확인합니다. 게임만 열려면 `games/<id>/index.html`로 접속합니다.
- 지도는 iframe 로드 후 `{type:'EVERLAND_START', ride, name}`을 보냅니다. 체험형은 점수가 없어도 상단 그만하기로 돌아올 수 있습니다.
- 점수형은 예제의 `EVERLAND.end(점수, 랭크)`를 사용합니다. 랭크는 선택입니다. 지도는 `EVERLAND_END`에 결과와 최고 점수를 표시하고 `EVERLAND_QUIT`에는 지도로 복귀합니다. 게임 내부 링크로 지도를 iframe 안에 다시 열지 않습니다.
- 가능하면 CSS와 JS를 HTML에 포함하고, 터치와 마우스를 모두 지원합니다. 지도 점수 키 `everland.best.`는 게임에서 덮어쓰지 마세요.
