    // =========================================================================
    import {create,THREE} from '../../engine/everland-engine.js';
    import {plaza} from '../../engine/playground/plaza.js';
    import {flatCarousel} from './flat.js';
    const $=id=>document.getElementById(id);
    // =========================================================================
    class CarouselAudio {
      constructor() {
        this.ctx = null;
        this.muted = false;
        this.isPlayingMusic = false;
        this.musicTimer = null;
        this.beatIndex = 0;
        this.masterGain = null;
        this.musicGain = null;
      }

      init() {
        try {
          if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = this.muted ? 0 : 0.7;
            this.masterGain.connect(this.ctx.destination);

            this.musicGain = this.ctx.createGain();
            this.musicGain.gain.value = 0.45;
            this.musicGain.connect(this.masterGain);
          }
          if (this.ctx && this.ctx.state === 'suspended') {
            this.ctx.resume().catch(() => {});
          }
        } catch (e) {
          // 오디오 초기화 실패 시 무음으로 정상 진행
        }
      }

      setMuted(m) {
        this.muted = m;
        try {
          if (this.masterGain && this.ctx) {
            this.masterGain.gain.setTargetAtTime(m ? 0 : 0.7, this.ctx.currentTime, 0.05);
          }
          if (m && 'speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
        } catch (e) {}
      }

      midiToFreq(midi) {
        return 440 * Math.pow(2, (midi - 69) / 12);
      }

      playBell(freq, duration, volume = 0.22) {
        try {
          if (!this.ctx || !this.musicGain) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, now);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(volume, now + 0.015);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

          osc.connect(gain);
          gain.connect(this.musicGain);
          osc.start(now);
          osc.stop(now + duration + 0.04);
        } catch (e) {}
      }

      playChord(freqs, duration, volume = 0.11) {
        try {
          if (!this.ctx || !this.musicGain) return;
          const now = this.ctx.currentTime;
          for (let i = 0; i < freqs.length; i++) {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freqs[i], now);

            gain.gain.setValueAtTime(0.001, now);
            gain.gain.linearRampToValueAtTime(volume, now + 0.03);
            gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

            osc.connect(gain);
            gain.connect(this.musicGain);
            osc.start(now);
            osc.stop(now + duration + 0.04);
          }
        } catch (e) {}
      }

      startMusic() {
        this.init();
        if (this.isPlayingMusic) return;
        this.isPlayingMusic = true;
        this.beatIndex = 0;

        try {
          if (this.musicGain && this.ctx) {
            this.musicGain.gain.cancelScheduledValues(this.ctx.currentTime);
            this.musicGain.gain.setValueAtTime(0.01, this.ctx.currentTime);
            this.musicGain.gain.linearRampToValueAtTime(0.48, this.ctx.currentTime + 1.2);
          }
        } catch (e) {}

        const melody = [
          72, 76, 79,   84, 83, 81,   79, 76, 74,   76, null, 72,
          77, 81, 84,   79, 76, 72,   74, 78, 81,   79, null, null,
          84, 83, 84,   83, 79, 76,   81, 79, 76,   77, 81, 84,
          79, 76, 72,   74, 76, 74,   72, null, 79, 84, null, null
        ];
        const chords = [
          [48, 60, 64], [48, 60, 64], [43, 59, 62], [48, 60, 64],
          [53, 60, 65], [48, 60, 64], [50, 62, 66], [43, 59, 62],
          [48, 60, 64], [52, 59, 64], [45, 60, 64], [53, 60, 65],
          [48, 60, 64], [43, 59, 65], [48, 60, 64], [48, 60, 64]
        ];

        this.musicTimer = setInterval(() => {
          if (!this.isPlayingMusic || !this.ctx) return;
          const idx = this.beatIndex % melody.length;
          const bar = Math.floor(idx / 3);
          const beatInBar = idx % 3;
          const chord = chords[bar % chords.length];

          if (beatInBar === 0) {
            this.playChord([this.midiToFreq(chord[0])], 0.48, 0.16);
          } else {
            this.playChord([this.midiToFreq(chord[1]), this.midiToFreq(chord[2])], 0.26, 0.09);
          }

          const note = melody[idx];
          if (note !== null) {
            this.playBell(this.midiToFreq(note), 0.72, 0.2);
          }
          this.beatIndex++;
        }, 340);
      }

      stopMusic() {
        if (!this.isPlayingMusic) return;
        this.isPlayingMusic = false;
        if (this.musicTimer) {
          clearInterval(this.musicTimer);
          this.musicTimer = null;
        }
        try {
          if (this.musicGain && this.ctx) {
            this.musicGain.gain.setTargetAtTime(0.001, this.ctx.currentTime, 0.35);
          }
        } catch (e) {}
      }

      playBeltClick() {
        try {
          this.init();
          if (!this.ctx || !this.masterGain) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'square';
          osc.frequency.setValueAtTime(520, now);
          osc.frequency.exponentialRampToValueAtTime(1100, now + 0.06);
          gain.gain.setValueAtTime(0.16, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.1);
        } catch (e) {}
      }

      playShutter() {
        try {
          this.init();
          if (!this.ctx || !this.masterGain) return;
          const now = this.ctx.currentTime;
          const len = Math.floor(this.ctx.sampleRate * 0.07);
          const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
          const data = buf.getChannelData(0);
          for (let i = 0; i < len; i++) {
            data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
          }
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          const gain = this.ctx.createGain();
          gain.gain.setValueAtTime(0.32, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
          src.connect(gain);
          gain.connect(this.masterGain);
          src.start(now);
        } catch (e) {}
      }

      playWaveChime() {
        try {
          this.init();
          if (!this.ctx || !this.masterGain) return;
          [784, 987.77, 1174.66, 1567.98].forEach((f, i) => {
            const now = this.ctx.currentTime + i * 0.05;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, now);
            gain.gain.setValueAtTime(0.13, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + 0.32);
          });
        } catch (e) {}
      }

      speak(text) {
        if (this.muted || !('speechSynthesis' in window)) return;
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text);
          u.lang = 'ko-KR';
          u.rate = 1.03;
          u.pitch = 1.06;
          u.volume = 0.85;
          window.speechSynthesis.speak(u);
        } catch (e) {}
      }
    }

    const audio = new CarouselAudio();

    // =========================================================================
    // 2. 게임 상태 및 전역 상수
    // =========================================================================
    const STATE = {
      TITLE: 'TITLE',
      QUEUE: 'QUEUE',
      SELECT: 'SELECT',
      BELT: 'BELT',
      INSPECT: 'INSPECT',
      RIDE: 'RIDE',
      EXIT: 'EXIT',
      REPORT: 'REPORT'
    };

    const RIDE_DURATION = 120; // 2분
    let currentState = STATE.TITLE;
    const inPark = window.parent !== window;
    let parkPhase = new URLSearchParams(location.search).get('phase') || 'morning';
    let isNight = parkPhase === 'night';
    let speedMultiplier = 1;
    let rideTimeRemaining = RIDE_DURATION;
    let happinessPoints = 0;
    let waveCount = 0;
    let capturedPhotos = [];

    // Three.js 핵심 객체
    let carouselGroup;
    let entranceGateMesh;
    let marqueeBulbs = [];   // 2단 체이싱 황금 전구 (MeshBasicMaterial)
    let fairyBulbs = [];     // 꼬마전구 (MeshBasicMaterial)
    let starsPoints;
    let rides = [];
    let ridingNPCs = [];     // 착석한 탑승객 NPC (회전판 위 서 있는 인원 0명)
    let queueNPCs = [];      // 원형 대기열 NPC 17명 (앞줄 4 + 뒷줄 13)
    let outsideNPCs = [];    // 광장 관람객 NPC
    let castNPC = null;
    const CAST_BOOTH_POS = new THREE.Vector3(3.8, 0, 11.4); // 회전판 밖 제어대

    // 원형 대기줄 기하 상수 (입구 게이트 = Math.PI/2, x=0, z=+9.8)
    const QUEUE_RADIUS = 10.8;
    const QUEUE_GATE_ANGLE = Math.PI / 2;
    const QUEUE_ARC_START = Math.PI / 2 + 0.16;
    const QUEUE_ARC_END = Math.PI / 2 + 3.12; // 약 170도 호(arc)
    const PLAYER_QUEUE_ANGLE = Math.PI / 2 + 0.90; // 플레이어 앞 4명, 뒤 13명

    let selectedRide = null;
    let hoveredRide = null;
    let selectedRideCache = { name: '', motionLabel: '' };
    let castInspectStage = 'IDLE'; // 'IDLE' | 'APPROACH' | 'EXITING' | 'DONE'
    let castInspectTimer = 0;
    let unboardPromptShown = false;

    // 회전목마 물리 (반시계 방향 단일 회전)
    let carouselAngle = 0;
    let carouselSpeed = 0.36;
    let targetCarouselSpeed = 0.36;
    let motionPhase = 0;

    // 플레이어 이동 & 시선
    let waveResponseTimer = 0;
    let queueTimer = 0;
    let gateOpened = false;

    // 재사용 임시 벡터 (GC 부하 감소)
    const _tmpVec1 = new THREE.Vector3();
    const _tmpVec2 = new THREE.Vector3();

    // DOM 캐싱
    const dom = {
      seatbeltVisual: document.getElementById('seatbelt-visual'),
      titleScreen: document.getElementById('title-screen'),
      topHud: document.getElementById('top-hud'),
      phaseIcon: document.getElementById('phase-icon'),
      phaseTitle: document.getElementById('phase-title'),
      phaseSub: document.getElementById('phase-sub'),
      rideTimerBox: document.getElementById('ride-timer-box'),
      rideTimerText: document.getElementById('ride-timer-text'),
      rideProgressBar: document.getElementById('ride-progress-bar'),
      btnTimeToggle: document.getElementById('btn-time-toggle'),
      timeIcon: document.getElementById('time-icon'),
      timeLabel: document.getElementById('time-label'),
      btnSpeedToggle: document.getElementById('btn-speed-toggle'),
      btnMuteToggle: document.getElementById('btn-mute-toggle'),
      castBanner: document.getElementById('cast-banner'),
      castText: document.getElementById('cast-text'),
      centerPrompt: document.getElementById('center-prompt'),
      promptBadge: document.getElementById('prompt-badge'),
      promptTitle: document.getElementById('prompt-title'),
      promptDesc: document.getElementById('prompt-desc'),
      promptBtn: document.getElementById('prompt-btn'),
      ridingBar: document.getElementById('riding-bar'),
      hudHappiness: document.getElementById('hud-happiness'),
      hudPhotos: document.getElementById('hud-photos'),
      btnWave: document.getElementById('btn-wave'),
      btnPhoto: document.getElementById('btn-photo'),
      moveControls: document.getElementById('move-controls'),
      btnAutoWalk: document.getElementById('btn-auto-walk'),
      resultModal: document.getElementById('result-modal'),
      resRideName: document.getElementById('res-ride-name'),
      resRideMotion: document.getElementById('res-ride-motion'),
      resWaves: document.getElementById('res-waves'),
      resHappiness: document.getElementById('res-happiness'),
      resGallery: document.getElementById('res-gallery'),
      resNoPhoto: document.getElementById('res-no-photo'),
      photoLightbox: document.getElementById('photo-lightbox'),
      lightboxImg: document.getElementById('lightbox-img'),
      lightboxCaption: document.getElementById('lightbox-caption'),
      flashOverlay: document.getElementById('flash-overlay'),
      effectLayer: document.getElementById('effect-layer'),
      toastBox: document.getElementById('toast-box'),
      toastMsg: document.getElementById('toast-msg')
    };

    // =========================================================================
    // 3. UI 헬퍼
    // =========================================================================
    let castBannerTimeout = null;
    function showCastAnnouncement(text, speakIt = true) {
      dom.castText.textContent = text;
      dom.castBanner.classList.remove('opacity-0', '-translate-y-2');
      dom.castBanner.classList.add('opacity-100', 'translate-y-0');
      if (speakIt) audio.speak(text);

      clearTimeout(castBannerTimeout);
      castBannerTimeout = setTimeout(() => {
        dom.castBanner.classList.add('opacity-0', '-translate-y-2');
        dom.castBanner.classList.remove('opacity-100', 'translate-y-0');
      }, 6000);
    }

    let toastTimeout = null;
    function showToast(msg) {
      dom.toastMsg.textContent = msg;
      dom.toastBox.classList.remove('opacity-0');
      dom.toastBox.classList.add('opacity-100');
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => {
        dom.toastBox.classList.add('opacity-0');
        dom.toastBox.classList.remove('opacity-100');
      }, 2400);
    }

    function setPhaseHUD(icon, title, sub) {
      clearTimeout(castBannerTimeout);clearTimeout(toastTimeout);
      dom.castBanner.classList.add('opacity-0');dom.toastBox.classList.add('opacity-0');
      dom.castText.textContent='';dom.toastMsg.textContent='';
      dom.phaseIcon.textContent = icon;
      dom.phaseTitle.textContent = title;
      dom.phaseSub.textContent = sub;
    }

    function showPrompt(title, desc, btnText, onClick, badgeText = null, badgeColorClass = '', showButton = true) {
      if (badgeText) {
        dom.promptBadge.textContent = badgeText;
        dom.promptBadge.className = `inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-1.5 ${badgeColorClass}`;
        dom.promptBadge.classList.remove('hidden');
      } else {
        dom.promptBadge.classList.add('hidden');
      }
      dom.promptTitle.textContent = title;
      dom.promptDesc.textContent = desc;
      if (showButton) {
        dom.promptBtn.textContent = btnText;
        dom.promptBtn.onclick = onClick;
        dom.promptBtn.classList.remove('hidden');
      } else {
        dom.promptBtn.classList.add('hidden');
        dom.promptBtn.onclick = null;
      }
      dom.centerPrompt.classList.remove('hidden');
    }

    function hidePrompt() {
      dom.centerPrompt.classList.add('hidden');
      dom.promptBtn.onclick = null;
    }

    function updateRidingHUD() {
      dom.hudHappiness.textContent = `💖 ${happinessPoints}`;
      dom.hudPhotos.textContent = `📷 ${capturedPhotos.length}/6`;
    }

    // =========================================================================
    // 4. 프로시저럴 원목/골드 바닥 텍스처
    // =========================================================================
    function createPlatformTexture() {
      const c = document.createElement('canvas');
      c.width = 512;
      c.height = 512;
      const ctx = c.getContext('2d');
      const cx = 256, cy = 256;

      ctx.fillStyle = '#7c4a21';
      ctx.fillRect(0, 0, 512, 512);

      const sectors = 24;
      for (let i = 0; i < sectors; i++) {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, 256, (i / sectors) * Math.PI * 2, ((i + 1) / sectors) * Math.PI * 2);
        ctx.closePath();
        ctx.fillStyle = i % 2 === 0 ? '#8c5326' : '#6e3e19';
        ctx.fill();
      }

      [88, 150, 212, 246].forEach((r, idx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = idx % 2 === 0 ? '#f5c542' : '#fef3c7';
        ctx.lineWidth = idx === 3 ? 6 : 3;
        ctx.stroke();
      });

      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    // =========================================================================
    // 5. 공유 지오메트리/머티리얼 캐시 (60fps 성능 최적화)
    // =========================================================================
    let sharedGeo = {};
    let sharedMat = {};

    function initSharedResources() {
      sharedGeo = {
        bulbSmall: new THREE.SphereGeometry(0.09, 6, 6),
        bulbMarquee: new THREE.SphereGeometry(0.12, 6, 6),
        stanchionPost: new THREE.CylinderGeometry(0.055, 0.075, 1.05, 8),
        stanchionKnob: new THREE.SphereGeometry(0.09, 6, 6),
        fencePost: new THREE.CylinderGeometry(0.07, 0.09, 1.15, 8),
        fenceCap: new THREE.SphereGeometry(0.11, 6, 6),
        pole: new THREE.CylinderGeometry(0.055, 0.055, 5.85, 8),
        horseTorso: new THREE.BoxGeometry(0.56, 0.56, 1.28),
        horseSaddle: new THREE.BoxGeometry(0.62, 0.16, 0.58),
        horseNeck: new THREE.BoxGeometry(0.32, 0.68, 0.36),
        horseHead: new THREE.BoxGeometry(0.28, 0.3, 0.56),
        horseEar: new THREE.ConeGeometry(0.05, 0.18, 5),
        horseMane: new THREE.BoxGeometry(0.13, 0.62, 0.2),
        horseTail: new THREE.BoxGeometry(0.15, 0.58, 0.15),
        horseLeg: new THREE.CylinderGeometry(0.07, 0.055, 0.76, 6),
        horseEye: new THREE.SphereGeometry(.047,8,6),
        ringSelect: new THREE.RingGeometry(0.68, 0.86, 20)
      };

      sharedMat = {
        gold: new THREE.MeshStandardMaterial({ color: 0xf5c542, metalness: 0.75, roughness: 0.25 }),
        crimson: new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.45, metalness: 0.1 }),
        cream: new THREE.MeshStandardMaterial({ color: 0xfffbeb, roughness: 0.5 }),
        rope: new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.65 }),
        eye: new THREE.MeshLambertMaterial({color:0x26354d}),
        pandaEar: new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.6 }),
        foxEar: new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 }),
        rabbitEar: new THREE.MeshStandardMaterial({ color: 0xf9a8d4, roughness: 0.5 }),
        fairyWarm: new THREE.MeshBasicMaterial({ color: 0xffe484 }),
        fairyBright: new THREE.MeshBasicMaterial({ color: 0xfff6cc }),
        benchWood: new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 }),
        benchIron: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
      };
    }

    // =========================================================================
    const canvas=$('view'), seats=$('seats');
    let firstPerson=false, flat, route=[], waypoint=null;
    const game=create({id:'carousel',canvas,stick:$('stick'),bounds:[-13,13,-13,13],
      flat:new URLSearchParams(location.search).get('flat')==='1',
      onTime:time=>{parkPhase=time.phase;if(starsPoints)applyLight();},
      onLoss:lost=>showToast(lost?'그래픽을 복구하고 있어요.':'화면을 복구했어요.'),
      onMiss(){
        if(currentState===STATE.SELECT && hoveredRide)boardRide(hoveredRide);
        else if(currentState===STATE.BELT)fastenSeatbelt();
      },
      onTap(x,y){
        if(currentState===STATE.SELECT){
          if(flat)boardRide(flat.pick(x,y));else tryPickRide(x,y);
        }
        return true;
      }
    });
    const {view,scene,world,signal}=game, camera=view.pov, renderer=view.renderer;
    const player={pos:world.player};
    const models=plaza(scene), {hero,guide,roots}=models;
    hero.equip();
    // Preserve atlas order and clear the 12 m queue radius.
    for(const g of roots){
      const {x,z}=g.position;
      if(['parcel','wall','steps'].includes(g.name))g.visible=false;
      if(g.name==='tree'&&Math.hypot(x,z)<16)g.position.multiplyScalar(18/Math.hypot(x,z));
      if(g.name==='flowers'||g.name==='lamp')g.position.multiplyScalar(13.3/Math.hypot(x,z));
      if(g.name==='bench')g.position.set(-12,0,-7);
      if(g.name==='wheel')g.position.set(-10,0,-13);
      if(g.name==='shop')g.position.set(10,0,-12);
      if(g.name==='fountain')g.position.set(0,0,-14);
    }
    hero.g.visible=false;
    view.first=!!renderer;
    camera.rotation.order='YXZ';
    initSharedResources();
    const reserved=[1,5,13,15];
    const ptLight1 = new THREE.PointLight(0xffcf6b, 1.5, 24);
      ptLight1.position.set(0, 5.4, 4.5);
      scene.add(ptLight1);

    const ptLight2 = new THREE.PointLight(0xffcf6b, 1.5, 24);
      ptLight2.position.set(0, 5.4, -4.5);
      scene.add(ptLight2);

      buildStars();
      buildEnvironment();
      buildCarousel();
      buildNPCs();
    function applyLight(){
      isNight=parkPhase==='night';starsPoints.visible=isNight;
      ptLight1.intensity=ptLight2.intensity=isNight?.72:parkPhase==='sunset'?.48:.29;
      dom.timeIcon.textContent={morning:'🌤️',day:'☀️',sunset:'🌇',night:'🌙'}[parkPhase];
      dom.timeLabel.textContent={morning:'아침',day:'낮',sunset:'노을',night:'밤'}[parkPhase];
      for(const lamp of models.lamps)lamp.color.setHex(isNight?0xffdf80:0xfff3d5);
    }
    function buildStars() {
      const starGeo = new THREE.BufferGeometry();
      const count = 360;
      const positions = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.random() * Math.PI * 0.44;
        const r = 95;
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.cos(phi) + 4;
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      }
      starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      starsPoints = new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xfff8dc, size: 0.75, transparent: true, opacity: 0.9, fog:false })
      );
      scene.add(starsPoints);
    }

    function buildEnvironment() {
      // 외곽 황금 울타리 (입구 z=+9.8, 출구 x=+9.8 비움)
      const fenceRadius = 9.8;
      for (let i = 0; i < 40; i++) {
        const angle = (i / 40) * Math.PI * 2;
        const px = Math.cos(angle) * fenceRadius;
        const pz = Math.sin(angle) * fenceRadius;
        if (Math.abs(px) < 1.9 && pz > 7.5) continue;
        if (Math.abs(pz) < 1.9 && px > 7.5) continue;

        const post = new THREE.Mesh(sharedGeo.fencePost, sharedMat.gold);
        post.position.set(px, 0.57, pz);
        scene.add(post);

        const cap = new THREE.Mesh(sharedGeo.fenceCap, sharedMat.gold);
        cap.position.set(px, 1.2, pz);
        scene.add(cap);
      }

      // 입구 아치형 조명 게이트
      const archGroup = new THREE.Group();
      archGroup.position.set(0, 0, 9.8);
      const archPillarGeo = new THREE.CylinderGeometry(0.16, 0.2, 3.4, 8);
      [-1.8, 1.8].forEach(x => {
        const p = new THREE.Mesh(archPillarGeo, sharedMat.gold);
        p.position.set(x, 1.7, 0);
        archGroup.add(p);
      });
      const archTop = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.14, 8, 20, Math.PI), sharedMat.gold);
      archTop.position.set(0, 3.4, 0);
      archGroup.add(archTop);

      for (let i = 0; i <= 10; i++) {
        const a = (i / 10) * Math.PI;
        const b = new THREE.Mesh(sharedGeo.bulbSmall, sharedMat.fairyBright);
        b.position.set(Math.cos(a) * 1.8, 3.4 + Math.sin(a) * 1.8, 0.15);
        archGroup.add(b);
        fairyBulbs.push(b);
      }
      scene.add(archGroup);

      // 슬라이딩 입구 게이트
      entranceGateMesh = new THREE.Mesh(
        new THREE.BoxGeometry(3.3, 1.0, 0.12),
        sharedMat.crimson
      );
      entranceGateMesh.position.set(0, 0.6, 9.8);
      scene.add(entranceGateMesh);

      // 울타리 밖 캐스트 운전 제어대
      const boothGroup = new THREE.Group();
      boothGroup.position.copy(CAST_BOOTH_POS);
      const boothBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.15, 0.75), sharedMat.crimson);
      boothBase.position.y = 0.575;
      const boothTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.1, 0.82), sharedMat.gold);
      boothTop.position.y = 1.18;
      const startLamp = new THREE.Mesh(sharedGeo.bulbSmall, new THREE.MeshBasicMaterial({ color: 0x34d399 }));
      startLamp.position.set(-0.22, 1.26, 0);
      boothGroup.add(boothBase, boothTop, startLamp);
      scene.add(boothGroup);

      // 초록색 EXIT 출구 게이트 (x = +9.8, z = 0)
      const exitGroup = new THREE.Group();
      exitGroup.position.set(9.8, 0, 0);
      [-1.7, 1.7].forEach(z => {
        const p = new THREE.Mesh(archPillarGeo, sharedMat.gold);
        p.position.set(0, 1.7, z);
        exitGroup.add(p);
      });
      const signBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.76, 3.5),
        new THREE.MeshBasicMaterial({ color: 0x10b981 })
      );
      signBox.position.set(0, 3.1, 0);
      exitGroup.add(signBox);
      scene.add(exitGroup);

      // 원형 대기줄 통로 (회전목마 겉면 울타리 r=9.8 바깥쪽을 감싸는 약 170도 곡선)
      const queueArcLength = QUEUE_ARC_END - QUEUE_ARC_START;
      const queueFloor = new THREE.Mesh(
        new THREE.RingGeometry(10.0, 11.75, 44, 1, -QUEUE_ARC_END, queueArcLength),
        new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.85, side: THREE.DoubleSide })
      );
      queueFloor.rotation.x = -Math.PI / 2;
      queueFloor.position.y = 0.035;
      scene.add(queueFloor);

      // 원형 대기줄 바깥쪽 스탠션 & 벨벳 로프 (r = 11.85)
      const outerQueueR = 11.85;
      const stanchionCount = 16;
      let prevPostPos = null;
      for (let i = 0; i <= stanchionCount; i++) {
        const ang = QUEUE_ARC_START + (i / stanchionCount) * queueArcLength;
        const px = Math.cos(ang) * outerQueueR;
        const pz = Math.sin(ang) * outerQueueR;

        const post = new THREE.Mesh(sharedGeo.stanchionPost, sharedMat.gold);
        post.position.set(px, 0.525, pz);
        scene.add(post);

        const knob = new THREE.Mesh(sharedGeo.stanchionKnob, sharedMat.gold);
        knob.position.set(px, 1.08, pz);
        scene.add(knob);

        const curPos = new THREE.Vector3(px, 0.82, pz);
        if (prevPostPos) {
          const dist = prevPostPos.distanceTo(curPos);
          const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, dist, 5), sharedMat.rope);
          rope.position.copy(prevPostPos).lerp(curPos, 0.5);
          rope.quaternion.setFromUnitVectors(
            new THREE.Vector3(0, 1, 0),
            new THREE.Vector3().subVectors(curPos, prevPostPos).normalize()
          );
          scene.add(rope);
        }
        prevPostPos = curPos;
      }
    }

    // 화려한 로얄 쥬빌리 캐로셀 본체 + 22대 탈것
    function buildCarousel() {
      carouselGroup = new THREE.Group();
      scene.add(carouselGroup);

      // 1) 방사형 원목/골드 회전판 (반지름 8.8m)
      const deckTex = createPlatformTexture();
      const deck = new THREE.Mesh(
        new THREE.CylinderGeometry(8.8, 9.0, 0.48, 44),
        new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.35, metalness: 0.1 })
      );
      deck.position.y = 0.24;
      carouselGroup.add(deck);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(8.8, 0.13, 8, 44), sharedMat.gold);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.48;
      carouselGroup.add(rim);

      // 2) 중앙 기둥 (스테인드글라스 패널 + 금색 테두리 + 꼬마전구 가랜드)
      const centerCol = new THREE.Mesh(
        new THREE.CylinderGeometry(1.85, 2.05, 6.3, 14),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7, metalness: 0.55, roughness: 0.25 })
      );
      centerCol.position.y = 3.55;
      carouselGroup.add(centerCol);

      const panelColors = [0xf472b6, 0x60a5fa, 0xfbbf24, 0x34d399];
      const panelGeo = new THREE.BoxGeometry(1.15, 4.2, 0.1);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const panel = new THREE.Mesh(
          panelGeo,
          new THREE.MeshBasicMaterial({ color: panelColors[i % 4] })
        );
        panel.position.set(Math.cos(a) * 1.92, 3.55, Math.sin(a) * 1.92);
        panel.rotation.y = -a + Math.PI / 2;
        carouselGroup.add(panel);
      }

      [1.1, 3.55, 5.95].forEach(y => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(2.02, 0.11, 6, 24), sharedMat.gold);
        ring.rotation.x = Math.PI / 2;
        ring.position.y = y;
        carouselGroup.add(ring);
      });

      for (let i = 0; i < 28; i++) {
        const t = i / 28;
        const a = t * Math.PI * 6;
        const y = 1.2 + t * 4.7;
        const b = new THREE.Mesh(sharedGeo.bulbSmall, sharedMat.fairyWarm);
        b.position.set(Math.cos(a) * 2.1, y, Math.sin(a) * 2.1);
        carouselGroup.add(b);
        fairyBulbs.push(b);
      }

      // 3) 웅장한 캐노피 돔 + 벨벳 스캘럽 + 황금 왕관
      const canopyBase = new THREE.Mesh(new THREE.CylinderGeometry(8.9, 8.9, 1.05, 32), sharedMat.crimson);
      canopyBase.position.y = 6.75;
      carouselGroup.add(canopyBase);

      const roofCone = new THREE.Mesh(new THREE.ConeGeometry(9.05, 4.1, 24), sharedMat.cream);
      roofCone.position.y = 9.25;
      carouselGroup.add(roofCone);

      const ribGeo = new THREE.BoxGeometry(0.24, 4.35, 0.16);
      for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const rib = new THREE.Mesh(ribGeo, i % 2 === 0 ? sharedMat.crimson : sharedMat.gold);
        rib.position.set(Math.cos(ang) * 4.5, 9.2, Math.sin(ang) * 4.5);
        rib.rotation.y = -ang;
        rib.rotation.z = 1.11;
        carouselGroup.add(rib);
      }

      // 꼭대기 황금 왕관
      const crownGroup = new THREE.Group();
      crownGroup.position.y = 11.45;
      const crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.14, 8, 18), sharedMat.gold);
      crownRing.rotation.x = Math.PI / 2;
      crownGroup.add(crownRing);
      const spikeGeo = new THREE.ConeGeometry(0.16, 0.85, 5);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const spike = new THREE.Mesh(spikeGeo, sharedMat.gold);
        spike.position.set(Math.cos(a) * 0.72, 0.42, Math.sin(a) * 0.72);
        const orb = new THREE.Mesh(sharedGeo.bulbSmall, sharedMat.fairyBright);
        orb.position.set(Math.cos(a) * 0.72, 0.88, Math.sin(a) * 0.72);
        crownGroup.add(spike, orb);
      }
      carouselGroup.add(crownGroup);

      // 4) 캐노피 테두리 2단 체이싱 황금 전구 (MeshBasicMaterial)
      for (let i = 0; i < 40; i++) {
        const ang = (i / 40) * Math.PI * 2;
        [6.32, 7.12].forEach((yPos, tier) => {
          const bMat = new THREE.MeshBasicMaterial({ color: 0xffd166 });
          const bulb = new THREE.Mesh(sharedGeo.bulbMarquee, bMat);
          bulb.position.set(Math.cos(ang) * 8.95, yPos, Math.sin(ang) * 8.95);
          bulb.userData.chaseIdx = i + tier * 2;
          carouselGroup.add(bulb);
          marqueeBulbs.push(bulb);
        });
      }

      // 5) 22대 탈것 배치 (바깥 12대 + 안쪽 10대, 11대 착석 NPC + 11대 빈 자리)
      const rideConfigs = [
        // 바깥쪽 열 (12대, r = 6.75)
        { name: '로얄 백마 1호', motionType: 'updown', color: 0xffffff, mane: 0xe2e8f0, saddle: 0xdc2626, r: 6.75, ang: 0, phase: 0, occupied: false },
        { name: '갈색마 1호', motionType: 'rock', color: 0x8b4513, mane: 0x3e1f0d, saddle: 0x1d4ed8, r: 6.75, ang: (1 / 12) * Math.PI * 2, phase: 0.8, occupied: true, npcType: 'panda_kid' },
        { name: '황금마 1호', motionType: 'updown', color: 0xf5c542, mane: 0xfffbeb, saddle: 0x991b1b, r: 6.75, ang: (2 / 12) * Math.PI * 2, phase: 1.6, occupied: false },
        { name: '로얄 마차 1호', motionType: 'carriage', color: 0xfffbeb, mane: 0xf5c542, saddle: 0x991b1b, r: 6.55, ang: (3 / 12) * Math.PI * 2, phase: 0, occupied: true, npcType: 'couple' },
        { name: '파스텔 핑크마', motionType: 'rock', color: 0xfbcfe8, mane: 0xffffff, saddle: 0xdb2777, r: 6.75, ang: (4 / 12) * Math.PI * 2, phase: 2.4, occupied: false },
        { name: '백마 2호', motionType: 'updown', color: 0xf8fafc, mane: 0xfde68a, saddle: 0x059669, r: 6.75, ang: (5 / 12) * Math.PI * 2, phase: 3.1, occupied: true, npcType: 'fox_adult' },
        { name: '갈색마 2호', motionType: 'rock', color: 0x7c3f18, mane: 0x271306, saddle: 0x7c3aed, r: 6.75, ang: (6 / 12) * Math.PI * 2, phase: 3.9, occupied: false },
        { name: '황금마 2호', motionType: 'updown', color: 0xeab308, mane: 0xffffff, saddle: 0xe11d48, r: 6.75, ang: (7 / 12) * Math.PI * 2, phase: 4.7, occupied: true, npcType: 'rabbit_adult' },
        { name: '파스텔 스카이마', motionType: 'rock', color: 0xbae6fd, mane: 0xffffff, saddle: 0x0284c7, r: 6.75, ang: (8 / 12) * Math.PI * 2, phase: 5.4, occupied: false },
        { name: '로얄 마차 2호', motionType: 'carriage', color: 0xfef3c7, mane: 0xd97706, saddle: 0x1e3a8a, r: 6.55, ang: (9 / 12) * Math.PI * 2, phase: 0, occupied: false },
        { name: '백마 3호', motionType: 'updown', color: 0xffffff, mane: 0xcbd5e1, saddle: 0x047857, r: 6.75, ang: (10 / 12) * Math.PI * 2, phase: 1.2, occupied: true, npcType: 'adult' },
        { name: '갈색마 3호', motionType: 'rock', color: 0x92400e, mane: 0x451a03, saddle: 0xd97706, r: 6.75, ang: (11 / 12) * Math.PI * 2, phase: 2.0, occupied: true, npcType: 'panda_adult' },

        // 안쪽 열 (10대, r = 4.35)
        { name: '안쪽 백마 1호', motionType: 'rock', color: 0xffffff, mane: 0xfde68a, saddle: 0x0284c7, r: 4.35, ang: (0.4 / 10) * Math.PI * 2, phase: 0.5, occupied: false },
        { name: '안쪽 황금마 1호', motionType: 'updown', color: 0xf5c542, mane: 0xffffff, saddle: 0xb91c1c, r: 4.35, ang: (1.4 / 10) * Math.PI * 2, phase: 1.5, occupied: true, npcType: 'rabbit_kid' },
        { name: '안쪽 파스텔마 1호', motionType: 'rock', color: 0xfde68a, mane: 0xffffff, saddle: 0xe11d48, r: 4.35, ang: (2.4 / 10) * Math.PI * 2, phase: 2.6, occupied: false },
        { name: '안쪽 갈색마 1호', motionType: 'updown', color: 0x78350f, mane: 0x290f02, saddle: 0x16a34a, r: 4.35, ang: (3.4 / 10) * Math.PI * 2, phase: 3.4, occupied: true, npcType: 'adult' },
        { name: '안쪽 백마 2호', motionType: 'rock', color: 0xf1f5f9, mane: 0xfcd34d, saddle: 0xdb2777, r: 4.35, ang: (4.4 / 10) * Math.PI * 2, phase: 4.2, occupied: false },
        { name: '안쪽 황금마 2호', motionType: 'updown', color: 0xeab308, mane: 0xfffbeb, saddle: 0x4f46e5, r: 4.35, ang: (5.4 / 10) * Math.PI * 2, phase: 5.0, occupied: true, npcType: 'fox_adult' },
        { name: '안쪽 파스텔마 2호', motionType: 'rock', color: 0xddd6fe, mane: 0xffffff, saddle: 0x7c3aed, r: 4.35, ang: (6.4 / 10) * Math.PI * 2, phase: 0.9, occupied: false },
        { name: '안쪽 갈색마 2호', motionType: 'updown', color: 0x8b4513, mane: 0x3e1f0d, saddle: 0xd97706, r: 4.35, ang: (7.4 / 10) * Math.PI * 2, phase: 1.9, occupied: true, npcType: 'panda_adult' },
        { name: '안쪽 백마 3호', motionType: 'updown', color: 0xffffff, mane: 0xe2e8f0, saddle: 0xdc2626, r: 4.35, ang: (8.4 / 10) * Math.PI * 2, phase: 2.8, occupied: false },
        { name: '안쪽 황금마 3호', motionType: 'rock', color: 0xf5c542, mane: 0xfffbeb, saddle: 0x0d9488, r: 4.35, ang: (9.4 / 10) * Math.PI * 2, phase: 3.8, occupied: true, npcType: 'adult' }
      ];

      rideConfigs.forEach((cfg, idx) => {
        const rideObj = createRideMesh(cfg, idx);
        carouselGroup.add(rideObj.root);
        rides.push(rideObj);
      });
    }

    function createRideMesh(cfg, id) {
      const root = new THREE.Group();
      root.position.set(Math.cos(cfg.ang) * cfg.r, 0.48, Math.sin(cfg.ang) * cfg.r);
      root.rotation.y = Math.PI - cfg.ang; // 반시계 방향 진행 접선(+Z 정면)과 일치

      if (cfg.motionType !== 'carriage') {
        const pole = new THREE.Mesh(sharedGeo.pole, sharedMat.gold);
        pole.position.set(0, 2.92, 0.18);
        pole.name='pole';root.add(pole);
      }

      const bodyGroup = new THREE.Group();
      root.add(bodyGroup);

      if (cfg.motionType === 'carriage') {
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(1.38, 0.72, 1.95),
          new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.4 })
        );
        base.position.set(0, 0.65, 0);
        bodyGroup.add(base);

        const trim = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.1, 2.0), sharedMat.gold);
        trim.position.set(0, 1.0, 0);
        bodyGroup.add(trim);

        const seatMat = new THREE.MeshStandardMaterial({ color: cfg.saddle, roughness: 0.65 });
        const seat = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.28, 0.72), seatMat);
        seat.position.set(0, 0.88, -0.35);
        bodyGroup.add(seat);

        const backrest = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.22), seatMat);
        backrest.position.set(0, 1.38, -0.76);
        bodyGroup.add(backrest);

        [-0.3, 0.3].forEach(zOff => {
          const arch = new THREE.Mesh(new THREE.TorusGeometry(0.88, 0.055, 6, 16, Math.PI), sharedMat.gold);
          arch.position.set(0, 1.65, zOff);
          bodyGroup.add(arch);
        });
      } else {
        const bodyMat = new THREE.MeshStandardMaterial({ color: cfg.color, roughness: 0.35, metalness: 0.1 });
        const maneMat = new THREE.MeshStandardMaterial({ color: cfg.mane, roughness: 0.55 });
        const saddleMat = new THREE.MeshStandardMaterial({ color: cfg.saddle, roughness: 0.45 });

        const torso = new THREE.Mesh(sharedGeo.horseTorso, bodyMat);
        torso.position.set(0, 1.25, 0);
        bodyGroup.add(torso);

        const saddle = new THREE.Mesh(sharedGeo.horseSaddle, saddleMat);
        saddle.position.set(0, 1.54, -0.05);
        bodyGroup.add(saddle);

        const neck = new THREE.Mesh(sharedGeo.horseNeck, bodyMat);
        neck.position.set(0, 1.68, 0.55);
        neck.rotation.x = 0.35;
        bodyGroup.add(neck);

        const head = new THREE.Mesh(sharedGeo.horseHead, bodyMat);
        head.position.set(0, 1.96, 0.82);
        head.rotation.x = 0.2;
        bodyGroup.add(head);
        for(const side of [-1,1]){
          const eye=new THREE.Mesh(sharedGeo.horseEye,sharedMat.eye);
          eye.position.set(side*.143,.033,-.056);head.add(eye);
        }
        const bridle=new THREE.Mesh(new THREE.BoxGeometry(.29,.31,.065),saddleMat);
        bridle.position.z=.16;head.add(bridle);

        [-0.09, 0.09].forEach(ex => {
          const ear = new THREE.Mesh(sharedGeo.horseEar, bodyMat);
          ear.position.set(ex, 2.18, 0.68);
          bodyGroup.add(ear);
        });

        const mane = new THREE.Mesh(sharedGeo.horseMane, maneMat);
        mane.position.set(0, 1.76, 0.42);
        mane.rotation.x = 0.35;
        bodyGroup.add(mane);

        const tail = new THREE.Mesh(sharedGeo.horseTail, maneMat);
        tail.position.set(0, 1.15, -0.72);
        tail.rotation.x = -0.32;
        bodyGroup.add(tail);

        const legs = [
          [-0.18, 0.72, 0.44, -0.22], [0.18, 0.72, 0.44, -0.1],
          [-0.18, 0.72, -0.44, 0.18], [0.18, 0.72, -0.44, 0.08]
        ];
        legs.forEach(([lx, ly, lz, rx]) => {
          const leg = new THREE.Mesh(sharedGeo.horseLeg, bodyMat);
          leg.position.set(lx, ly, lz);
          leg.rotation.x = rx;
          bodyGroup.add(leg);
        });
      }

      const ringColor = cfg.motionType === 'updown' ? 0xfde047 : (cfg.motionType === 'rock' ? 0x38bdf8 : 0xf472b6);
      const ringMesh = new THREE.Mesh(
        sharedGeo.ringSelect,
        new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.0 })
      );
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.position.y = 0.04;
      root.add(ringMesh);ringMesh.userData.rideId=id;

      bodyGroup.traverse(child => {
        if (child.isMesh) child.userData.rideId = id;
      });

      const motionMeta = {
        updown: {
          label: '상하형 (위아래 움직임)',
          desc: '황동 기둥을 따라 위아래로 경쾌하게 오르내립니다.',
          badgeClass: 'bg-amber-400/25 text-amber-200 border border-amber-300/50'
        },
        rock: {
          label: '앞뒤형 (앞뒤 흔들림)',
          desc: '진행 방향 앞뒤로 부드럽게 흔들리며 달립니다.',
          badgeClass: 'bg-sky-400/25 text-sky-200 border border-sky-300/50'
        },
        carriage: {
          label: '로얄 마차 (고정형)',
          desc: '흔들림 없이 편안하게 앉아 황금빛 풍경을 감상합니다.',
          badgeClass: 'bg-pink-400/25 text-pink-200 border border-pink-300/50'
        }
      }[cfg.motionType];

      return {
        id,
        name: cfg.name,
        motionType: cfg.motionType,
        motionLabel: motionMeta.label,
        motionDesc: motionMeta.desc,
        badgeClass: motionMeta.badgeClass,
        phase: cfg.phase,
        root,
        bodyGroup,
        ringMesh,
        occupiedByNPC: !!cfg.occupied, color:cfg.color,
        npcType: cfg.npcType || null,
        seatOffsetY: cfg.motionType === 'carriage' ? 1.68 : 2.24,
        seatOffsetZ: cfg.motionType === 'carriage' ? -0.25 : -0.1
      };
    }

    function seatedPose(bear,sitting){
      bear.getObjectByName('shadow').visible=!sitting;
      for(const [name,side] of [['leftFoot',1],['rightFoot',-1]]){
        bear.getObjectByName(name).position.set(side*(sitting?.44:.205),sitting?.12:.16,sitting?.3:.06);
      }
    }
    function waveArm(bear){
      const arm=bear.getObjectByName('rightArm');
      const pivot=new THREE.Group();pivot.position.set(-.42,.84,.04);
      arm.parent.add(pivot);pivot.add(arm);arm.position.set(0,-.2,0);
      bear.userData.rightArm=pivot;
    }
    function createNPC({shirtColor,isCast,isKid,headband,seated}){
      const bear=isCast?guide.g:hero.g.clone();
      if(!isCast)hero.equip(bear,null);
      bear.visible=true;bear.scale.setScalar(isCast?1:isKid?.58:.75);
      if(!isCast)bear.getObjectByName('jacket').material=new THREE.MeshLambertMaterial({color:shirtColor});
      waveArm(bear);seatedPose(bear,seated);
      if(headband){
        const cap=bear.getObjectByName('cap');cap.visible=false;
        for(const side of [-1,1]){
          const ear=new THREE.Mesh(headband==='fox'?new THREE.ConeGeometry(.19,.48,8):sharedGeo.bulbSmall,sharedMat[headband+'Ear']);
          if(headband!=='fox')ear.scale.set(2.2,headband==='rabbit'?5:2.2,2);
          ear.position.set(side*.34,headband==='rabbit'?2:1.83,.11);ear.rotation.z=-side*.22;
          cap.parent.add(ear);
        }
      }
      return bear;
    }
    function buildNPCs() {
      const shirtPalette = [0xec4899, 0x3b82f6, 0x10b981, 0xf59e0b, 0x8b5cf6, 0xef4444, 0x06b6d4, 0xf97316];
      const pantsPalette = [0x1e3a8a, 0x334155, 0x1f2937, 0x475569];

      // 1) 11개 탈것에 착석한 탑승객 NPC (서 있는 인원 0명)
      rides.forEach((r, idx) => {
        // Four reserved seats are filled by the bears ahead of us, not twice.
        if (!r.occupiedByNPC || reserved.includes(idx)) return;
        const sCol = shirtPalette[idx % shirtPalette.length];
        const pCol = pantsPalette[idx % pantsPalette.length];

        if (r.npcType === 'couple') {
          [-0.32, 0.32].forEach((xOff, ci) => {
            const npc = createNPC({
              shirtColor: ci === 0 ? 0xf472b6 : 0x38bdf8,
              pantsColor: 0x1e293b,
              headband: ci === 0 ? 'rabbit' : 'fox',
              seated: true
            });
            npc.scale.setScalar(.54);npc.position.set(xOff, .94, -0.3);
            r.bodyGroup.add(npc);
            ridingNPCs.push({ mesh: npc, phase: idx + ci * 1.4 });
          });
        } else {
          const isKid = r.npcType === 'panda_kid' || r.npcType === 'rabbit_kid';
          const headband = r.npcType && r.npcType.includes('panda')
            ? 'panda'
            : (r.npcType && r.npcType.includes('fox')
              ? 'fox'
              : (r.npcType && r.npcType.includes('rabbit') ? 'rabbit' : null));
          const npc = createNPC({ shirtColor: sCol, pantsColor: pCol, isKid, headband, seated: true });
          npc.position.set(0, 1.46, -0.23);
          r.bodyGroup.add(npc);
          ridingNPCs.push({ mesh: npc, phase: idx * 0.9 });
        }
      });

      // 2) 원형 대기열 NPC 17명 (앞줄 4명 + 뒷줄 13명)
      const qHeadbands = ['panda', 'rabbit', 'fox', null, 'panda', 'fox', 'rabbit', null];
      const frontAngles = [0.24, 0.40, 0.56, 0.72].map(off => QUEUE_GATE_ANGLE + off);
      const backAngles = [];
      for (let i = 0; i < 13; i++) {
        backAngles.push(PLAYER_QUEUE_ANGLE + 0.17 + i * 0.155);
      }
      const allQueueAngles = [...frontAngles, ...backAngles];

      allQueueAngles.forEach((ang, i) => {
        const isFront = i < frontAngles.length;
        const npc = createNPC({
          shirtColor: shirtPalette[(i + 2) % shirtPalette.length],
          pantsColor: pantsPalette[i % pantsPalette.length],
          headband: qHeadbands[i % qHeadbands.length],
          isKid: i % 5 === 2
        });
        const radialOffset = ((i % 3) - 1) * 0.15;
        const r = QUEUE_RADIUS + radialOffset;
        npc.position.set(Math.cos(ang) * r, 0, Math.sin(ang) * r);
        npc.lookAt(npc.position.x + Math.sin(ang), 0, npc.position.z - Math.cos(ang));
        scene.add(npc);
        queueNPCs.push({
          mesh: npc,
          isFront,
          initAngle: ang,
          arcAngle: ang,
          radialOffset,
          targetRide: null,
          stage: 'WAIT',
          lookPhase: i * 1.1
        });
      });

      // 3) 울타리 밖 광장 관람객 NPC 8명
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + 0.4;
        const rad = 14.0 + (i % 2) * 1.0;
        const npc = createNPC({
          shirtColor: shirtPalette[i % shirtPalette.length],
          pantsColor: pantsPalette[i % pantsPalette.length],
          headband: i % 3 === 0 ? 'panda' : (i % 3 === 1 ? 'fox' : null)
        });
        npc.position.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
        npc.lookAt(0, 0, 0);
        scene.add(npc);
        outsideNPCs.push(npc);
      }

      // 4) 에버랜드 캐스트 NPC (외곽 제어대)
      castNPC = createNPC({ shirtColor: 0xdc2626, pantsColor: 0x1e293b, isCast: true });
      castNPC.position.copy(CAST_BOOTH_POS);
      castNPC.lookAt(0, 0, 14);
      scene.add(castNPC);
    }

    // =========================================================================
    // 7. 6단계 게임 흐름 전환
    // =========================================================================
    function startQueuePhase() {
      audio.init();
      currentState = STATE.QUEUE;

      dom.titleScreen.classList.add('opacity-0', 'pointer-events-none', 'hidden');
      dom.topHud.classList.remove('hidden');
      dom.seatbeltVisual.classList.remove('fastened');
      hidePrompt();
      const startX = Math.cos(PLAYER_QUEUE_ANGLE) * QUEUE_RADIUS;
      const startZ = Math.sin(PLAYER_QUEUE_ANGLE) * QUEUE_RADIUS;
      world.place({x:startX,z:startZ});
      view.yaw=renderer?-.98:0;view.pitch=.19;player.pos.angle=1;
      hoveredRide=null;waveResponseTimer=0;firstPerson=false;
      $('camera').textContent='1인칭';
      ridingNPCs=ridingNPCs.filter(n=>!queueNPCs.some(q=>q.mesh===n.mesh));
      for(const q of queueNPCs)seatedPose(q.mesh,false);
      setRoute([]);
      carouselSpeed = 0.52;
      targetCarouselSpeed = 0;
      queueTimer = 0;
      gateOpened = false;
      unboardPromptShown = false;

      // 원형 대기열 NPC 초기화
      queueNPCs.forEach(q => {
        if (q.targetRide) {
          // Keep the front row seats reserved for the next round.
          q.targetRide = null;
        }
        if (q.mesh.parent !== scene) scene.add(q.mesh);
        q.arcAngle = q.initAngle;
        q.stage = 'WAIT';
        const r = QUEUE_RADIUS + q.radialOffset;
        q.mesh.position.set(Math.cos(q.arcAngle) * r, 0, Math.sin(q.arcAngle) * r);
        q.mesh.lookAt(q.mesh.position.x + Math.sin(q.arcAngle), 0, q.mesh.position.z - Math.cos(q.arcAngle));
      });

      entranceGateMesh.position.set(0, 0.6, 9.8);
      if (castNPC.parent !== scene) scene.add(castNPC);
      castNPC.position.copy(CAST_BOOTH_POS);
      castNPC.lookAt(0, 0, 14);

      dom.moveControls.classList.remove('hidden');
      dom.btnAutoWalk.textContent = '⏩ 바로 입장하기';
      dom.btnAutoWalk.classList.remove('hidden');
      dom.btnAutoWalk.onclick = () => {
        if (!gateOpened) openEntranceGate();
        carouselSpeed = 0;
        setCircularAutoWalkToGate();
      };

      setPhaseHUD('🎟️', '1단계 · 원형 대기열', '이전 회차 종료를 기다리는 중... (약 6초)');
      showCastAnnouncement('잠시 후 이전 운행이 종료됩니다. 회전목마 겉면 원형 대기줄에서 기다려 주세요.');
    }

    function setCircularAutoWalkToGate() {
      const waypoints = [];
      let curAng = Math.atan2(player.pos.z, player.pos.x);
      if (curAng < 0) curAng += Math.PI * 2;
      const steps = 6;
      if (curAng > QUEUE_GATE_ANGLE + 0.08) {
        for (let i = 1; i <= steps; i++) {
          const a = curAng - ((curAng - QUEUE_GATE_ANGLE) * (i / steps));
          waypoints.push(new THREE.Vector3(Math.cos(a) * QUEUE_RADIUS, 1.65, Math.sin(a) * QUEUE_RADIUS));
        }
      }
      waypoints.push(new THREE.Vector3(0, 1.65, 9.3));
      waypoints.push(new THREE.Vector3(0, 1.65, 6.4));
      setRoute(waypoints);
    }
    function openEntranceGate() {
      if (gateOpened) return;
      gateOpened = true;
      setPhaseHUD('🚪', '입장 게이트 오픈!', '원형 통로를 따라 회전판으로 입장하세요.');
      showCastAnnouncement('입장해 주세요! 겉면 통로를 따라 들어와 비어 있는 말이나 마차를 골라 탑승하세요.');

      dom.btnAutoWalk.textContent = '🚶 자동 입장';
      dom.btnAutoWalk.onclick = () => setCircularAutoWalkToGate();

      const emptyRides = reserved.map(i=>rides[i]);
      let assigned = 0;
      queueNPCs.forEach(q => {
        if (q.isFront && assigned < emptyRides.length) {
          const target = emptyRides[emptyRides.length - 1 - assigned];
          q.targetRide = target;
          target.occupiedByNPC = true;
          q.stage = 'ARC_WALK';
          assigned++;
        } else {
          q.stage = 'ARC_WALK';
        }
      });
    }

    function enterSelectPhase() {
      currentState = STATE.SELECT;
      setRoute([]);seats.hidden=false;view.yaw=0;view.pitch=.26;
      carouselSpeed=targetCarouselSpeed=0;
      dom.btnAutoWalk.classList.add('hidden');
      setPhaseHUD('🎠', '2단계 · 말/마차 선택', '상하형(황금) · 앞뒤형(하늘) · 마차(분홍) 중 빈 자리 선택!');
      showToast('반짝이는 링이 있는 빈 말/마차를 클릭하거나 가까이 가서 E키로 탑승하세요!');
    }

    function boardRide(ride) {
      if(currentState!==STATE.SELECT || !ride || ride.occupiedByNPC)return;
      selectedRide = ride;
      seats.hidden=true;seats.value='';view.yaw=0;view.pitch=.06;
      ride.bodyGroup.add(hero.g);hero.g.scale.setScalar(.78);seatedPose(hero.g,true);
      hero.g.position.set(0,ride.motionType==='carriage'?.91:1.45,-.29);
      hero.g.rotation.set(0,0,0);hero.body.position.y=0;
      selectedRideCache = { name: ride.name, motionLabel: ride.motionLabel };
      currentState = STATE.BELT;
      dom.moveControls.classList.add('hidden');

      // 앞줄 대기열 NPC 즉시 착석 완료 (회전판 위 서 있는 인원 0명 보장)
      queueNPCs.forEach(q => {
        if (q.isFront && q.targetRide && q.stage !== 'SEATED') {
          q.stage = 'SEATED';
          q.targetRide.bodyGroup.add(q.mesh);
          q.mesh.position.set(0, 1.46, -.23);seatedPose(q.mesh,true);
          q.mesh.rotation.set(0, 0, 0);
          ridingNPCs.push({ mesh: q.mesh, phase: Math.random() * 5 });
        }
      });

      rides.forEach(r => { r.ringMesh.material.opacity = 0; });
      setPhaseHUD('🦺', `3단계 · 안전벨트 착용`, `${ride.name}에 탑승했습니다.`);
      showPrompt(
        `🎠 ${ride.name} 탑승 완료!`,
        '안전한 운행을 위해 가죽 안전벨트를 채워주세요.',
        '🔒 안전벨트 착용',
        () => fastenSeatbelt(),
        ride.motionLabel,
        ride.badgeClass,
        true
      );
    }

    function fastenSeatbelt() {
      if (currentState !== STATE.BELT) return;
      audio.playBeltClick();
      dom.seatbeltVisual.classList.add('fastened');
      hidePrompt();

      currentState = STATE.INSPECT;
      castInspectStage = 'APPROACH';
      castInspectTimer = 0;
      setPhaseHUD('👮', '4단계 · 캐스트 안전 점검', '캐스트 직원이 안전벨트를 확인하러 오고 있습니다...');
      showToast('가죽 안전벨트를 단단히 채웠습니다!');
    }

    function startRidePhase() {
      if (currentState === STATE.RIDE) return;
      currentState = STATE.RIDE;
      game.park.ride();
      rideTimeRemaining = RIDE_DURATION;
      speedMultiplier = 1;
      happinessPoints = 20;
      waveCount = 0;
      capturedPhotos = [];

      dom.btnSpeedToggle.textContent = '⚡ 1x';
      dom.btnSpeedToggle.classList.remove('hidden');
      dom.rideTimerBox.classList.remove('hidden');
      dom.ridingBar.classList.remove('hidden');
      updateRidingHUD();

      setPhaseHUD('🎶', `5단계 · ${selectedRide.name} 운행 중`, selectedRide.motionLabel);
      showCastAnnouncement('안전벨트 확인 및 안전선 퇴장 완료! 로얄 쥬빌리 캐로셀 출발합니다!');

      castNPC.position.copy(CAST_BOOTH_POS);
      castNPC.lookAt(0, 0, 0);

      targetCarouselSpeed = 0.42;
      audio.startMusic();
    }

    function startExitPhase() {
      currentState = STATE.EXIT;
      targetCarouselSpeed = 0;
      audio.stopMusic();

      dom.btnSpeedToggle.classList.add('hidden');
      dom.rideTimerBox.classList.add('hidden');
      dom.ridingBar.classList.add('hidden');

      setPhaseHUD('🛑', '6단계 · 운행 종료 및 감속', '기구가 완전히 멈출 때까지 기다려 주세요...');
      showCastAnnouncement('즐거운 시간이 되셨나요? 기구가 완전히 멈출 때까지 안전벨트를 풀지 마세요.');
    }

    function showUnboardPrompt() {
      setPhaseHUD('🔓', '6단계 · 하차 준비', '안전벨트를 풀고 EXIT 출구로 걸어 나가세요.');
      showCastAnnouncement('운행이 종료되었습니다. 안전벨트를 풀고 초록색 EXIT 출구로 하차해 주세요.');

      showPrompt(
        '기구가 완전히 멈췄습니다',
        '안전벨트를 해제하고 초록색 EXIT 출구로 걸어 나가세요.',
        '🔓 안전벨트 해제',
        () => {
          audio.playBeltClick();
          dom.seatbeltVisual.classList.remove('fastened');
          hidePrompt();

          selectedRide.root.getWorldPosition(_tmpVec1);
          world.place({x:_tmpVec1.x*.84,z:_tmpVec1.z*.84});
          scene.add(hero.g);hero.g.scale.setScalar(1.02);seatedPose(hero.g,false);
          view.yaw=renderer?-Math.PI/2:0;view.pitch=.17;player.pos.angle=Math.PI/2;
          const pole=selectedRide.root.getObjectByName('pole');if(pole)pole.visible=true;
          selectedRide = null;setNear(.045);

          dom.moveControls.classList.remove('hidden');
          dom.btnAutoWalk.textContent = '🚪 바로 하차';
          dom.btnAutoWalk.classList.remove('hidden');
          dom.btnAutoWalk.onclick = () => {
            // Follow the aisle around the central column before crossing the exit.
            const a=Math.atan2(player.pos.z,player.pos.x);
            const path=[];
            for(let i=0;i<=8;i++)path.push({x:5.5*Math.cos(a*(1-i/8)),z:5.5*Math.sin(a*(1-i/8))});
            setRoute([...path,{x:11,z:0}]);
          };
          setPhaseHUD('🚪', '출구로 하차하기', '초록색 EXIT 게이트를 향해 걸어 나가세요.');
        }
      );
    }

    function showReportPhase() {
      currentState = STATE.REPORT;
      setRoute([]);dom.castBanner.classList.add('opacity-0');
      dom.moveControls.classList.add('hidden');
      dom.topHud.classList.add('hidden');
      hidePrompt();

      dom.resRideName.textContent = selectedRideCache.name || '로얄 캐로셀';
      dom.resRideMotion.textContent = selectedRideCache.motionLabel || '';
      dom.resWaves.textContent = `${waveCount}회`;
      dom.resHappiness.textContent = `💖 ${happinessPoints}`;

      dom.resGallery.innerHTML = '';
      if (capturedPhotos.length === 0) {
        dom.resNoPhoto.classList.remove('hidden');
      } else {
        dom.resNoPhoto.classList.add('hidden');
        capturedPhotos.forEach((p, idx) => {
          const card = document.createElement('div');
          const rot = idx % 2 === 0 ? -2 : 2;
          card.className = 'polaroid cursor-pointer';
          card.style.transform = `rotate(${rot}deg)`;
          card.innerHTML = `
            <img src="${p.dataUrl}" alt="스냅 ${idx + 1}" class="w-full h-24 sm:h-28 object-cover rounded-sm" />
            <div class="text-[11px] text-slate-600 font-serif-kr text-center mt-1.5 truncate">${p.caption}</div>
          `;
          card.onclick = () => {
            dom.lightboxImg.src = p.dataUrl;
            dom.lightboxCaption.textContent = p.caption;
            const dlBtn = document.getElementById('btn-download-photo');
            if (dlBtn) {
              dlBtn.href = p.dataUrl;
              dlBtn.download = `everland-carousel-${idx + 1}.jpg`;
            }
            dom.photoLightbox.classList.remove('hidden');
          };
          dom.resGallery.appendChild(card);
        });
      }

      dom.resultModal.classList.remove('hidden');
    }

    // =========================================================================
    // 8. 운행 중 인터랙션 (손 흔들기, 폴라로이드 사진 찍기)
    // =========================================================================
    function triggerWave() {
      if (currentState !== STATE.RIDE) return;
      waveCount++;
      happinessPoints += 15;
      waveResponseTimer = 2.2;
      audio.playWaveChime();
      updateRidingHUD();

      const hand = document.createElement('div');
      hand.className = 'wave-anim fixed bottom-28 left-1/2 text-6xl drop-shadow-lg';
      hand.textContent = '👋';
      dom.effectLayer.appendChild(hand);
      setTimeout(() => hand.remove(), 1300);

      ['💖', '🎵', '✨'].forEach((emoji, i) => {
        const p = document.createElement('div');
        p.className = 'float-up fixed bottom-40 text-xl sm:text-2xl drop-shadow';
        p.style.left = `${40 + i * 10}%`;
        p.textContent = emoji;
        dom.effectLayer.appendChild(p);
        setTimeout(() => p.remove(), 1200);
      });

      const txt = document.createElement('div');
      txt.className = 'float-up fixed bottom-48 left-1/2 text-amber-300 font-bold text-xs sm:text-sm drop-shadow whitespace-nowrap';
      txt.textContent = '✨ 주변 탑승객과 관람객들이 함께 손을 흔들어요! +15 💖';
      dom.effectLayer.appendChild(txt);
      setTimeout(() => txt.remove(), 1200);
    }

    function takePhoto() {
      if (currentState !== STATE.RIDE) return;
      if (capturedPhotos.length >= 6) {
        showToast('앨범이 가득 찼어요! (최대 6장)');
        return;
      }

      audio.playShutter();
      dom.flashOverlay.style.opacity = '0.82';
      setTimeout(() => { dom.flashOverlay.style.opacity = '0'; }, 80);

      try {
        if(renderer)renderer.render(scene,camera);
        const dataUrl=canvas.toDataURL('image/jpeg',.85);
        const timeStr = isNight ? '황금빛 밤의 캐로셀' : parkPhase === 'sunset' ? '노을빛 캐로셀' : parkPhase === 'morning' ? '아침 햇살의 캐로셀' : '화창한 낮의 캐로셀';
        capturedPhotos.push({
          dataUrl,
          caption: `#${capturedPhotos.length + 1} ${timeStr}`
        });
        happinessPoints += 20;
        updateRidingHUD();
        showToast(`📸 폴라로이드 스냅 저장! (${capturedPhotos.length}/6)`);
      } catch (e) {
        showToast('사진 저장 중 오류가 발생했습니다.');
      }
    }

    // =========================================================================
    // 9. 입력 이벤트 바인딩
    // =========================================================================
    function initEvents() {
      document.getElementById('btn-start').addEventListener('click', startQueuePhase);

      dom.btnTimeToggle.addEventListener('click', () => {
        game.park.setPhase(isNight?'day':'night');
        showToast(isNight ? '🌙 황금빛 야간 모드로 전환했습니다.' : '☀️ 화창한 낮 모드로 전환했습니다.');
      });

      dom.btnSpeedToggle.addEventListener('click', () => {
        speedMultiplier = speedMultiplier === 1 ? 2 : 1;
        dom.btnSpeedToggle.textContent = `⚡ ${speedMultiplier}x`;
        showToast(speedMultiplier === 2 ? '⏩ 2배속으로 빠르게 감상합니다.' : '▶️ 1배속으로 천천히 감상합니다.');
      });

      dom.btnMuteToggle.addEventListener('click', () => {
        audio.setMuted(!audio.muted);
        dom.btnMuteToggle.textContent = audio.muted ? '🔇' : '🔊';
      });

      dom.btnWave.addEventListener('click', triggerWave);
      dom.btnPhoto.addEventListener('click', takePhoto);

      document.getElementById('btn-restart').addEventListener('click', () => {
        dom.resultModal.classList.add('hidden');
        startQueuePhase();
      });
      document.getElementById('btn-close-lightbox').addEventListener('click', () => {
        dom.photoLightbox.classList.add('hidden');
      });

    }

    const raycaster = new THREE.Raycaster();
    function tryPickRide(clientX, clientY) {
      const mouse = new THREE.Vector2(
        (clientX / window.innerWidth) * 2 - 1,
        -(clientY / window.innerHeight) * 2 + 1
      );
      raycaster.setFromCamera(mouse, camera);
      const intersects = raycaster.intersectObjects(carouselGroup.children, true);
      for (let i = 0; i < intersects.length; i++) {
        const rid = intersects[i].object.userData.rideId;
        if (rid !== undefined) {
          const ride = rides[rid];
          if (ride.occupiedByNPC) {
            showToast('다른 손님이 탑승 중입니다. 반짝이는 링이 있는 빈 자리를 골라주세요.');
            return;
          }
          boardRide(ride);
          return;
        }
      }
    }
    // Engine input takes priority over automatic routes. Retain the circular
    // constraints that aren't axis-aligned world blocks.
    function setRoute(points){
      route=points;world.destination=waypoint=route.shift()||null;
    }
    function walk(elapsed){
      const p=world.player;
      if(waypoint && !world.destination){
        if(Math.hypot(p.x-waypoint.x,p.z-waypoint.z)<.3)setRoute(route);
        else setRoute([]);
      }
      if(waypoint&&renderer)view.yaw=Math.atan2(p.x-waypoint.x,p.z-waypoint.z);
      const rFromCenter = Math.hypot(player.pos.x, player.pos.z) || 0.001;
      if (currentState === STATE.QUEUE) {
        let ang = Math.atan2(player.pos.z, player.pos.x);
        if (ang < 0) ang += Math.PI * 2;
        const nearGate = Math.abs(ang - QUEUE_GATE_ANGLE) < 0.22;

        if (gateOpened && nearGate) {
          if (rFromCenter > 11.6) {
            player.pos.x *= 11.6 / rFromCenter;
            player.pos.z *= 11.6 / rFromCenter;
          }
        } else {
          const clampedR = Math.max(10.1, Math.min(11.6, rFromCenter));
          const minAng = gateOpened ? QUEUE_GATE_ANGLE : QUEUE_ARC_START;
          const clampedAng = Math.max(minAng, Math.min(QUEUE_ARC_END, ang));
          player.pos.x = Math.cos(clampedAng) * clampedR;
          player.pos.z = Math.sin(clampedAng) * clampedR;
        }
      } else if (currentState === STATE.SELECT) {
        if (rFromCenter > 8.4) {
          player.pos.x *= 8.4 / rFromCenter;
          player.pos.z *= 8.4 / rFromCenter;
        }
        if (rFromCenter < 2.4) {
          player.pos.x *= 2.4 / rFromCenter;
          player.pos.z *= 2.4 / rFromCenter;
        }
      } else if (currentState === STATE.EXIT) {
        if(rFromCenter>8.85 && !(p.x>8 && Math.abs(p.z)<1.6)){
          p.x*=8.85/rFromCenter;p.z*=8.85/rFromCenter;
        }
        if (rFromCenter < 2.4) {
          player.pos.x *= 2.4 / rFromCenter;
          player.pos.z *= 2.4 / rFromCenter;
        }
      }
      const floor=Math.hypot(p.x,p.z)<8.9?.48:0;
      const step=game.stats.moving?Math.sin(elapsed*12):0;
      hero.g.position.set(p.x,floor,p.z);hero.g.rotation.y=p.angle;
      hero.g.visible=!firstPerson;hero.body.position.y=Math.abs(step)*.06;
      hero.feet.forEach((f,i)=>f.position.z=.06+(i?1:-1)*step*.15);
      if(!renderer)return;
      const d=firstPerson?0:3.3;
      camera.position.set(p.x+d*Math.sin(view.yaw),floor+(firstPerson?1.6:2.85),p.z+d*Math.cos(view.yaw));
      camera.rotation.set(-view.pitch-(firstPerson?0:.19),view.yaw,0,'YXZ');
    }
    function setNear(distance){
      if(camera.near===distance)return;
      camera.near=distance;camera.updateProjectionMatrix();
    }
    function updateRideCamera(){
      hero.g.visible=!firstPerson;
      if(!renderer)return;
      const ride=selectedRide, yaw=carouselAngle+ride.root.rotation.y;
      const pole=ride.root.getObjectByName('pole');if(pole)pole.visible=!firstPerson;
      if(firstPerson){
        setNear(.045);
        _tmpVec1.set(.19,ride.seatOffsetY+.32,ride.seatOffsetZ);
        camera.position.copy(ride.bodyGroup.localToWorld(_tmpVec1));
        camera.rotation.set(-view.pitch-ride.bodyGroup.rotation.x*Math.cos(view.yaw),yaw+Math.PI+view.yaw,0,'YXZ');
      }else{
        // Three-quarter souvenir view follows the saddle, not the stationary deck.
        hero.g.getWorldPosition(_tmpVec1);_tmpVec1.y+=.54;
        const a=yaw+1.07+view.yaw,d=3.45/Math.min(1,Math.max(.68,camera.aspect));
        // Clip the adjoining row when the rotating camera passes through it.
        setNear(d-1.32);
        camera.position.set(_tmpVec1.x+d*Math.sin(a),_tmpVec1.y+.83+view.pitch*1.6,_tmpVec1.z+d*Math.cos(a));
        camera.lookAt(_tmpVec1);
      }
    }
    game.update=(rawDt,elapsed)=>{
        if(!selectedRide && [STATE.QUEUE,STATE.SELECT,STATE.EXIT].includes(currentState))walk(elapsed);
        models.spin.rotation.z=elapsed*.09;
        for(const c of models.cabins)c.rotation.z=-models.spin.rotation.z;
        models.drops.forEach(([drop,curve],i)=>drop.position.copy(curve.getPoint((elapsed*.6+i*.18)%1)));
        hero.g.userData.rightArm.rotation.z=waveResponseTimer>0?2.7+Math.sin(elapsed*13)*.36:0;
        const dt = currentState === STATE.RIDE ? rawDt * speedMultiplier : rawDt;
        // 1. 회전목마 반시계 방향 단일 회전
        carouselSpeed += (targetCarouselSpeed - carouselSpeed) * Math.min(1, rawDt * 1.4);
        carouselAngle += carouselSpeed * dt;
        carouselGroup.rotation.y = carouselAngle;
        // 3. 3종 탈것 움직임 (상하형 / 앞뒤형 / 고정형)
        if (carouselSpeed > 0.005) {
          motionPhase += carouselSpeed * dt * 4.8;
        }
        const amp = Math.min(1, carouselSpeed * 3.5);
        for (let i = 0; i < rides.length; i++) {
          const r = rides[i];
          if (r.motionType === 'updown') {
            r.bodyGroup.position.y = Math.sin(motionPhase + r.phase) * 0.34 * amp;
            r.bodyGroup.position.z = 0;
            r.bodyGroup.rotation.x = 0;
          } else if (r.motionType === 'rock') {
            r.bodyGroup.position.y = 0;
            r.bodyGroup.position.z = Math.sin(motionPhase + r.phase) * 0.44 * amp;
            r.bodyGroup.rotation.x = Math.cos(motionPhase + r.phase) * 0.14 * amp;
          } else {
            r.bodyGroup.position.set(0, 0, 0);
            r.bodyGroup.rotation.x = 0;
          }
        }

        // 4. 탑승객 & 바깥 관람객 NPC 애니메이션
        for (let i = 0; i < ridingNPCs.length; i++) {
          const rn = ridingNPCs[i];
          const hg = rn.mesh.userData.headGroup;
          const arm = rn.mesh.userData.rightArm;
          if (hg) hg.rotation.y = Math.sin(elapsed * 1.4 + rn.phase) * 0.35;
          if (waveResponseTimer > 0 && arm) {
            arm.rotation.z = Math.PI - 0.3 + Math.sin(elapsed * 15 + i) * 0.45;
          } else if (arm) {
            arm.rotation.z *= 0.85;
          }
        }

        if (waveResponseTimer > 0) {
          waveResponseTimer -= rawDt;
          for (let i = 0; i < outsideNPCs.length; i++) {
            const arm = outsideNPCs[i].userData.rightArm;
            if (arm) arm.rotation.z = Math.PI - 0.35 + Math.sin(elapsed * 14 + i) * 0.45;
          }
        } else {
          for (let i = 0; i < outsideNPCs.length; i++) {
            const arm = outsideNPCs[i].userData.rightArm;
            if (arm) arm.rotation.z *= 0.85;
          }
        }

        // 5. 2단 체이싱 황금 전구 (MeshBasicMaterial 색상 밝기 변조)
        const chaseWave = elapsed * 9.0;
        for (let i = 0; i < marqueeBulbs.length; i++) {
          const b = marqueeBulbs[i];
          const v = Math.sin(chaseWave - b.userData.chaseIdx * 0.6);
          if (isNight) {
            b.material.color.setHex(v > 0.2 ? 0xfff8dc : 0xf59e0b);
          } else {
            b.material.color.setHex(0xfde68a);
          }
        }

        // 6. 상태별 로직
        if (currentState === STATE.TITLE) {
          const camAng = elapsed * 0.12;
          camera.position.set(Math.sin(camAng)*14,7.8,Math.cos(camAng)*14);
          camera.lookAt(0,4.3,0);
        } else if (currentState === STATE.QUEUE) {
          queueTimer += rawDt;
          if (!gateOpened && queueTimer > 4.5 && carouselSpeed < 0.05) {
            openEntranceGate();
          }
          if (gateOpened) {
            entranceGateMesh.position.x += (3.0 - entranceGateMesh.position.x) * rawDt * 2.5;
          }

          for (let idx = 0; idx < queueNPCs.length; idx++) {
            const q = queueNPCs[idx];
            if (q.stage === 'WAIT') {
              const hg = q.mesh.userData.headGroup;
              if (hg) hg.rotation.y = Math.sin(elapsed * 0.9 + q.lookPhase) * 0.52;
            } else if (q.stage === 'ARC_WALK') {
              const minStopAngle = q.isFront
                ? QUEUE_GATE_ANGLE + 0.04
                : QUEUE_ARC_START + (idx - 4) * 0.155;
              if (q.arcAngle > minStopAngle) {
                q.arcAngle = Math.max(minStopAngle, q.arcAngle - rawDt * 0.36);
                const r = QUEUE_RADIUS + q.radialOffset;
                q.mesh.position.set(Math.cos(q.arcAngle) * r, 0, Math.sin(q.arcAngle) * r);
                q.mesh.lookAt(q.mesh.position.x + Math.sin(q.arcAngle), 0, q.mesh.position.z - Math.cos(q.arcAngle));
              } else if (q.isFront && q.targetRide) {
                q.stage = 'TO_RIDE';
              }
            } else if (q.stage === 'TO_RIDE' && q.targetRide) {
              q.targetRide.root.getWorldPosition(_tmpVec1);
              _tmpVec2.subVectors(_tmpVec1, q.mesh.position);
              _tmpVec2.y = 0;
              if (_tmpVec2.length() < 0.55) {
                q.stage = 'SEATED';
                q.targetRide.bodyGroup.add(q.mesh);
                q.mesh.position.set(0, 1.46, -.23);seatedPose(q.mesh,true);
                q.mesh.rotation.set(0, 0, 0);
                ridingNPCs.push({ mesh: q.mesh, phase: Math.random() * 5 });
              } else {
                _tmpVec2.normalize();
                q.mesh.position.addScaledVector(_tmpVec2, 3.6 * rawDt);
                q.mesh.lookAt(_tmpVec1.x, 0, _tmpVec1.z);
              }
            }
          }

          if (gateOpened && Math.hypot(player.pos.x, player.pos.z) < 8.6) {
            enterSelectPhase();
          }
        } else if (currentState === STATE.SELECT) {
          let nearest = null;
          let minDist = 2.6;
          for (let i = 0; i < rides.length; i++) {
            const r = rides[i];
            r.ringMesh.material.opacity = r.occupiedByNPC ? 0 : (0.48 + Math.sin(elapsed * 4.2) * 0.22);
            r.root.getWorldPosition(_tmpVec1);
            const d = Math.hypot(player.pos.x - _tmpVec1.x, player.pos.z - _tmpVec1.z);
            if (d < minDist) {
              minDist = d;
              nearest = r;
            }
          }

          if (nearest && hoveredRide !== nearest) {
            hoveredRide = nearest;
            if (nearest.occupiedByNPC) {
              showPrompt(
                `👤 ${nearest.name}`,
                '다른 손님이 탑승 중입니다. 반짝이는 링이 있는 빈 자리를 골라주세요.',
                '',
                null,
                '탑승 중',
                'bg-slate-600/60 text-slate-200 border border-slate-400/50',
                false
              );
            } else {
              showPrompt(
                `🎠 ${nearest.name}`,
                nearest.motionDesc,
                '탑승하기 (E / Space)',
                () => boardRide(nearest),
                nearest.motionLabel,
                nearest.badgeClass,
                true
              );
            }
          } else if (!nearest && hoveredRide) {
            hoveredRide = null;
            hidePrompt();
          }
        } else if (currentState === STATE.BELT) {
          updateRideCamera();
        } else if (currentState === STATE.INSPECT) {
          updateRideCamera();

          if (castInspectStage === 'APPROACH') {
            castInspectTimer += rawDt * 0.55;
            selectedRide.root.getWorldPosition(_tmpVec1);
            _tmpVec2.copy(_tmpVec1).multiplyScalar(1.16);
            _tmpVec2.y = 0;
            castNPC.position.lerp(_tmpVec2, rawDt * 3.4);
            castNPC.lookAt(_tmpVec1.x, 1.5, _tmpVec1.z);

            if (castInspectTimer >= 1.0) {
              castInspectStage = 'EXITING';
              setPhaseHUD('👮', '안전 점검 완료', '캐스트가 회전판 밖 제어대로 이동 중입니다...');
              showCastAnnouncement('안전벨트 확인되었습니다! 즐거운 탑승 되세요!');
              if (castNPC.userData.rightArm) castNPC.userData.rightArm.rotation.z = Math.PI - 0.3;
            }
          } else if (castInspectStage === 'EXITING') {
            if (castNPC.userData.rightArm) castNPC.userData.rightArm.rotation.z *= 0.9;
            _tmpVec1.subVectors(CAST_BOOTH_POS, castNPC.position);
            _tmpVec1.y = 0;
            if (_tmpVec1.length() < 0.35) {
              castNPC.position.copy(CAST_BOOTH_POS);
              castNPC.lookAt(0, 0, 0);
              castInspectStage = 'DONE';
              startRidePhase();
            } else {
              _tmpVec1.normalize();
              castNPC.position.addScaledVector(_tmpVec1, 5.4 * rawDt);
              castNPC.lookAt(CAST_BOOTH_POS.x, 0, CAST_BOOTH_POS.z);
            }
          }
        } else if (currentState === STATE.RIDE) {
          updateRideCamera();

          rideTimeRemaining -= dt;
          if (rideTimeRemaining <= 0) {
            rideTimeRemaining = 0;
            startExitPhase();
          }
          const mins = Math.floor(rideTimeRemaining / 60);
          const secs = Math.floor(rideTimeRemaining % 60);
          dom.rideTimerText.textContent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
          dom.rideProgressBar.style.width = `${(rideTimeRemaining / RIDE_DURATION) * 100}%`;
        } else if (currentState === STATE.EXIT) {
          if (selectedRide) {
            updateRideCamera();
            if (!unboardPromptShown && carouselSpeed < 0.025) {
              unboardPromptShown = true;
              showUnboardPrompt();
            }
          } else {
            if (player.pos.x > 9.8 && Math.abs(player.pos.z) < 1.6)showReportPhase();
          }
        }
    };

    waveArm(hero.g);applyLight();initEvents();
    for(const ride of rides)if(!ride.occupiedByNPC)seats.add(new Option(`${ride.name} · ${ride.motionLabel}`,ride.id));
    seats.onchange=()=>{if(seats.value!=='')boardRide(rides[Number(seats.value)]);seats.blur();};
    $('camera').hidden=!renderer;
    $('camera').onclick=()=>{
      firstPerson=!firstPerson;
      $('camera').textContent=firstPerson?'곰 보기':'1인칭';
      if(selectedRide){view.yaw=0;view.pitch=.06;}
    };
    window.addEventListener('keydown',e=>{
      if(e.code==='KeyC'&&!e.repeat&&renderer&&!e.ctrlKey&&!e.metaKey)$('camera').click();
    },{signal});
    dom.btnTimeToggle.hidden=inPark;
    $('quit').hidden=!inPark;$('quit').onclick=()=>game.park.quit();
    signal.addEventListener('abort',()=>{
      clearTimeout(castBannerTimeout);clearTimeout(toastTimeout);
      audio.stopMusic();audio.ctx?.close();window.speechSynthesis?.cancel();
    });
    if(!renderer){
      flat=await flatCarousel(game,models,rides,queueNPCs,outsideNPCs,()=>({currentState,selectedRide,carouselAngle,gateOpened,waveResponseTimer}));
      game.drawFlat=flat.draw;
      $('help').textContent='간편 2D · 빈자리 목록이나 빛나는 말을 눌러 탑승하세요.';
    }
    game.start();$('btn-start').disabled=false;
