import {create, THREE} from '../../engine/everland-engine.js';
import {station,pose as setHumanoidPose} from './plaza.js';

const HUB_Y = 25.5;                // 휠 허브 중심 높이 (m)
const WHEEL_RADIUS = 21.0;         // 휠 반지름 (m) -> 최저 곤돌라 바닥 y = 25.5 - 21.0 - 2.5 = 2.0m
const GONDOLA_COUNT = 16;          // 16개 클래식 둥근 곤돌라
const GONDOLA_STEP = (Math.PI * 2) / GONDOLA_COUNT;
const PLATFORM_Y = 2.0;            // 승강장 데크 높이 (m)
const RIDE_DURATION_1X = 120;      // 1바퀴 120초 (2분)

const GONDOLA_COLORS = [
    0xfb7185, 0x38bdf8, 0xfacc15, 0x34d399,
    0xc084fc, 0xfb923c, 0xf43f5e, 0x60a5fa
];
const SHIRT_PALETTE = [
    0x38bdf8, 0xfacc15, 0x34d399, 0xc084fc,
    0xfb923c, 0x60a5fa, 0xf472b6, 0xa3e635,
    0x2dd4bf, 0xfda4af
];
const TIME_LABELS = { morning:'아침', day: '낮', sunset: '노을', night: '야경' };

// 경로 보간 헬퍼 (Three.js 로드 여부와 무관하게 순수 객체로도 동작 가능)
function createPathSampler(pts) {
    const cum = [0];
    let total = 0;
    for (let i = 1; i < pts.length; i++) {
        const dx = pts[i].x - pts[i - 1].x;
        const dy = pts[i].y - pts[i - 1].y;
        const dz = pts[i].z - pts[i - 1].z;
        total += Math.sqrt(dx * dx + dy * dy + dz * dz);
        cum.push(total);
    }
    return {
        total,
        sample(t, outPos, outDir) {
            const c = Math.max(0, Math.min(1, t));
            const target = c * total;
            for (let i = 1; i < pts.length; i++) {
                if (target <= cum[i] || i === pts.length - 1) {
                    const seg = Math.max(0.0001, cum[i] - cum[i - 1]);
                    const lt = (target - cum[i - 1]) / seg;
                    const a = pts[i - 1];
                    const b = pts[i];
                    outPos.x = a.x + (b.x - a.x) * lt;
                    outPos.y = a.y + (b.y - a.y) * lt;
                    outPos.z = a.z + (b.z - a.z) * lt;
                    if (outDir) {
                        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z;
                        const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
                        outDir.x = dx / len; outDir.y = dy / len; outDir.z = dz / len;
                    }
                    return outPos;
                }
            }
            const last = pts[pts.length - 1];
            outPos.x = last.x; outPos.y = last.y; outPos.z = last.z;
            return outPos;
        }
    };
}

// 중앙 통로(x ∈ [-4.2, +0.2]) 대기줄 경로 (기둥 |x| >= 11.5m와 완전 분리)
const QUEUE_PTS = [
    { x: -3.6, y: 0.0, z: 17.5 },
    { x: -1.0, y: 0.0, z: 15.5 },
    { x: -3.6, y: 0.0, z: 13.2 },
    { x: -1.2, y: 0.0, z: 11.0 },
    { x: -1.8, y: 0.0, z:  8.8 },
    { x: -1.4, y: 1.0, z:  6.8 },
    { x: -1.0, y: 2.0, z:  4.8 },
    { x: -0.3, y: 2.0, z:  2.35 }
];
// 우측 전용 하차 통로(x ∈ [+1.8, +3.8])
const EXIT_PTS = [
    { x: 0.0, y: 2.0, z: 1.55 },
    { x: 0.7, y: 2.0, z: 2.35 },
    { x: 2.5, y: 2.0, z: 2.65 },
    { x: 3.1, y: 2.0, z: 4.95 },
    { x: 3.3, y: 1.0, z: 7.20 },
    { x: 3.5, y: 0.0, z: 9.60 },
    { x: 3.6, y: 0.0, z: 14.50 }
];
const queuePath = createPathSampler(QUEUE_PTS);
const exitPath = createPathSampler(EXIT_PTS);

// ==========================================
// 2. 게임 상태 머신
// ==========================================
const state = {
    // TITLE -> QUEUE -> PREV_EXITING -> PLAYER_BOARDING -> CAST_LOCKING -> RIDING -> EXITING -> SUMMARY
    phase: 'TITLE',
    queueSubState: 'ROTATING', // ROTATING -> UNLOADING -> BOARDING -> LOCKING
    subTimer: 0,
    phaseTimer: 0,

    timeMode: 'day',
    speedMult: 1,
    muted: false,

    wheelAngle: 0,
    nextDockAngle: 0,
    rideStartAngle: 0,
    rideProgressAngle: 0,
    rideElapsedReal: 0,
    maxAltitude: 2.0,
    timeModeUsage: { day: 0, sunset: 0, night: 0 },

    photos: [],
    subtitleTimer: 0,
    triggeredDialogues: new Set(),

    queueTeams: [],
    activeBoardingTeam: null,
    activeDockGondola: null,
    exitingWalkers: [],

    playerQueueT: 0.16,
    playerQueueTargetT: 0.16,
    companionQueueT: 0.22,
    companionQueueTargetT: 0.22,

    playerGondola: null,
    playerUnloadStarted: false,
    playerLockSoundPlayed: false,

    // 좌석 위치 상태 (-1: 좌측 -X 벤치, +1: 우측 +X 벤치)
    playerSeatSide: -1,
    seatOffsetX: -0.66,
    targetSeatOffsetX: -0.66,

    // Three.js의 카메라 전방은 -Z, 가든은 +Z 방향이다.
    yaw: 0,
    pitch: 0.12,
    targetYaw: 0,
    targetPitch: 0.12,
    outside: true,
    keys: { left: false, right: false, up: false, down: false }
};

// DOM 캐싱 (DOMContentLoaded에서 채움)
const dom = {};
let sceneReady = false;
const embedded = window.parent !== window;
let scene, camera, renderer, game, flatCanvas, plaza, sprites;
const viewBtn=document.getElementById('viewBtn');
let toastTimer;
function changeView(outside){
    state.outside=outside;
    viewBtn.textContent=outside?'1인칭 보기':'곰 보기';
    viewBtn.setAttribute('aria-pressed',String(outside));
}
let hemiLight, dirLight, cabinLight;
let skyMesh, starField;
let wheelGroup;
const wheelBars=[];
const gondolas = [];
let companionNPC = null;
let castNPC = null;
let carouselGroup = null;
let paradeGroup = null;
let paradeSpline = null;
const paradeFloats = [];
const paradeDancers = [];
let paradeTime = 0;
const fountainJets = [];
const allAnimatedNPCs = [];
const nightEmissiveMats = [];
const wheelLedMats = [];
let elapsedTotal = 0;

function showError(msg) {
    if (!dom.errorBox) return;
    dom.errorBox.textContent = msg;
    dom.errorBox.classList.remove('screen-hidden');
    setTimeout(() => dom.errorBox.classList.add('screen-hidden'), 5000);
}

// ==========================================
// 3. 경량 Web Audio API 효과음
// ==========================================
const SoundFX = {
    ctx: null,
    init() {
        try {
            if (this.ctx) {
                if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
                return;
            }
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) this.ctx = ParkAudio.effects(AudioCtx);
        } catch (e) { /* 무시 */ }
    },
    playChime(isDeparture = true) {
        if (state.muted) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const notes = isDeparture ? [523.25, 659.25, 783.99] : [783.99, 659.25, 523.25];
            notes.forEach((freq, idx) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, now + idx * 0.16);
                gain.gain.setValueAtTime(0.001, now + idx * 0.16);
                gain.gain.exponentialRampToValueAtTime(0.13, now + idx * 0.16 + 0.04);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + idx * 0.16 + 0.72);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(now + idx * 0.16);
                osc.stop(now + idx * 0.16 + 0.78);
            });
        } catch (e) { /* 무시 */ }
    },
    playDoorLock(soft = false) {
        if (state.muted) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const vol = soft ? 0.06 : 0.15;

            const osc1 = this.ctx.createOscillator();
            const gain1 = this.ctx.createGain();
            osc1.type = 'triangle';
            osc1.frequency.setValueAtTime(145, now);
            osc1.frequency.exponentialRampToValueAtTime(55, now + 0.11);
            gain1.gain.setValueAtTime(vol, now);
            gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
            osc1.connect(gain1);
            gain1.connect(this.ctx.destination);
            osc1.start(now);
            osc1.stop(now + 0.14);

            const clickT = now + 0.2;
            const osc2 = this.ctx.createOscillator();
            const gain2 = this.ctx.createGain();
            osc2.type = 'square';
            osc2.frequency.setValueAtTime(920, clickT);
            osc2.frequency.exponentialRampToValueAtTime(380, clickT + 0.05);
            gain2.gain.setValueAtTime(vol * 0.55, clickT);
            gain2.gain.exponentialRampToValueAtTime(0.001, clickT + 0.06);
            osc2.connect(gain2);
            gain2.connect(this.ctx.destination);
            osc2.start(clickT);
            osc2.stop(clickT + 0.07);
        } catch (e) { /* 무시 */ }
    },
    playShutter() {
        if (state.muted) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const len = Math.floor(this.ctx.sampleRate * 0.07);
            const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
            const data = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
                data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
            }
            const src = this.ctx.createBufferSource();
            src.buffer = buf;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 2400;
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.22, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            src.start(now);
        } catch (e) { /* 무시 */ }
    },
    playSeatSwitch() {
        if (state.muted) return;
        try {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(240, now);
            osc.frequency.exponentialRampToValueAtTime(420, now + 0.14);
            osc.frequency.exponentialRampToValueAtTime(300, now + 0.28);
            gain.gain.setValueAtTime(0.001, now);
            gain.gain.exponentialRampToValueAtTime(0.08, now + 0.06);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start(now);
            osc.stop(now + 0.30);
        } catch (e) { /* 무시 */ }
    }
};

// ==========================================
// 4. UI 헬퍼 및 화면 전환 함수 (3D 오류와 무관하게 항상 동작)
// ==========================================
function setPhaseBadge(text) {
    if (dom.phaseText) dom.phaseText.textContent = text;
}

function showSubtitle(speaker, text, duration = 4.2) {
    if (!dom.subtitleBox) return;
    dom.subtitleSpeaker.textContent = speaker ? `[${speaker}]` : '';
    dom.subtitleText.textContent = text;
    dom.subtitleBox.style.opacity = '1';
    state.subtitleTimer = duration;
}

function setTimeMode(mode, silent = false) {
    state.timeMode = mode;
    document.querySelectorAll('.start-time-btn, .hud-time-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.time === mode);
    });

    if (sceneReady) {
        try {
            applySceneLighting(mode);
        } catch (e) {
            console.error('Lighting update error:', e);
        }
    }

    if (!silent && state.phase === 'RIDING') {
        if (companionNPC && companionNPC.userData) {
            companionNPC.userData.excited = (mode !== 'day');
        }
        if (mode === 'sunset') {
            showSubtitle('일행', '우와, 노을 빛이 정말 예쁘다! 하늘이 온통 주황빛이야!');
        } else if (mode === 'night') {
            showSubtitle('일행', '우와! 아래에 야간 퍼레이드 지나간다! 조명도 반짝반짝 너무 예뻐!');
        } else {
            showSubtitle('일행', '맑은 낮 풍경이라 넓은 포시즌스 가든 꽃밭이 한눈에 다 보여!');
        }
    }
}

function toggleSpeed() {
    state.speedMult = (state.speedMult === 1) ? 2 : 1;
    if (dom.speedBtn) {
        dom.speedBtn.textContent = `${state.speedMult}x`;
        dom.speedBtn.classList.toggle('bg-amber-400', state.speedMult === 2);
        dom.speedBtn.classList.toggle('text-slate-950', state.speedMult === 2);
    }
}

function toggleMute() {
    state.muted = !state.muted;
    if (dom.muteBtn) dom.muteBtn.textContent = state.muted ? '🔇' : '🔊';
}

function toggleSeatSide() {
    if (state.phase !== 'RIDING') return;
    state.playerSeatSide = (state.playerSeatSide === -1) ? 1 : -1;
    state.targetSeatOffsetX = state.playerSeatSide * 0.66;
    SoundFX.playSeatSwitch();
    const sideText = state.playerSeatSide === -1 ? '왼쪽(-X) 창가 좌석' : '오른쪽(+X) 창가 좌석';
    showSubtitle('안내', `${sideText}으로 자리를 옮겼습니다.`, 2.4);
}

function startQueueExperience() {
    SoundFX.init();
    resetSimulationState();

    dom.startScreen.classList.add('screen-hidden');
    dom.summaryScreen.classList.add('screen-hidden');
    dom.hud.classList.remove('screen-hidden');
    dom.skipQueueBtn.classList.remove('screen-hidden');
    dom.skipExitBtn.classList.add('screen-hidden');
    dom.speedBtn.classList.add('screen-hidden');
    dom.seatSwitchBtn.classList.add('screen-hidden');
    dom.wheelIndicator.classList.add('screen-hidden');
    dom.shutterWrap.classList.add('screen-hidden');

    state.phase = 'QUEUE';
    state.queueSubState = 'ROTATING';
    state.subTimer = 0;

    // 대기줄에서는 관람차 정면(-Z)을 바라보도록 시점 초기화
    state.yaw = 0;
    state.targetYaw = 0;
    state.pitch = 0.14;
    state.targetPitch = 0.14;

    setPhaseBadge('앞 대기팀: 3팀');
    showSubtitle('일행', '우와, 우주관람차 진짜 크다! 앞에 3팀만 타면 우리 차례야.');
}

function skipQueueToBoarding() {
    if (state.phase !== 'QUEUE') return;
    try {
        // 남은 대기팀 즉시 정리
        state.queueTeams.forEach(team => {
            if (team.members) {
                team.members.forEach(m => {
                    if (m.parent) m.parent.remove(m);
                });
            }
        });
        state.queueTeams = [];
        state.activeBoardingTeam?.members.forEach(m => m.parent?.remove(m));
        state.activeBoardingTeam = null;
        state.exitingWalkers.forEach(({npc}) => npc.parent?.remove(npc));
        state.exitingWalkers = [];

        // 플레이어와 일행을 탑승 게이트 정면으로 이동
        state.playerQueueT = 0.98;
        state.playerQueueTargetT = 0.98;
        state.companionQueueT = 1.0;
        state.companionQueueTargetT = 1.0;

        // 가장 가까운 곤돌라를 승강장에 정확히 정렬하고 이전 탑승객 2명 배치 확인
        const g = getNearestDockGondola();
        if (g) {
            alignWheelToGondola(g);
            ensureGondolaHasPreviousRiders(g);
            state.playerGondola = g;
        }
    } catch (e) {
        console.error('Skip queue helper error:', e);
    }
    enterPrevExitingPhase();
}

function enterPrevExitingPhase() {
    state.phase = 'PREV_EXITING';
    state.phaseTimer = 0;
    state.playerUnloadStarted = false;
    dom.skipQueueBtn.classList.add('screen-hidden');
    setPhaseBadge('이전 탑승객 하차 중');
    showSubtitle('캐스트', '잠시만 기다려 주세요! 이전 탑승객분들 먼저 내리실게요~');
}

function enterPlayerBoardingPhase() {
    state.phase = 'PLAYER_BOARDING';
    state.phaseTimer = 0;
    setPhaseBadge('곤돌라 탑승 중');
    showSubtitle('캐스트', '자, 이제 탑승해 주세요! 발밑 조심하시고 맞은편 좌석에 앉아주세요.');
}

function enterCastLockingPhase() {
    state.phase = 'CAST_LOCKING';
    state.phaseTimer = 0;
    state.playerLockSoundPlayed = false;
    setPhaseBadge('안전 잠금 확인 중');
    showSubtitle('캐스트', '문 닫고 안전 잠금 레버 확인하겠습니다. 즐거운 관람 되세요!');
}

function enterRidingPhase() {
    state.phase = 'RIDING';
    game.park.ride();
    state.rideStartAngle = state.wheelAngle;
    state.rideProgressAngle = 0;
    state.rideElapsedReal = 0;
    state.maxAltitude = PLATFORM_Y;
    state.timeModeUsage = { day: 0, sunset: 0, night: 0 };
    state.triggeredDialogues.clear();

    dom.speedBtn.classList.remove('screen-hidden');
    dom.seatSwitchBtn.classList.remove('screen-hidden');
    dom.wheelIndicator.classList.remove('screen-hidden');
    dom.shutterWrap.classList.remove('screen-hidden');
    setPhaseBadge('우주관람차 탑승 중');

    // 좌측 벤치에서 맞은편 일행과 정면(+Z) 포시즌스 가든이 함께 보이도록 시점 정렬
    const desired = -Math.PI - state.yaw;
    state.targetYaw = state.yaw + Math.atan2(Math.sin(desired), Math.cos(desired));
    state.targetPitch = -0.16;
    state.yaw=state.targetYaw;state.pitch=state.targetPitch;
    updateMiniWheelHUD(PLATFORM_Y,0);

    SoundFX.playChime(true);
    showSubtitle('일행', '출발한다! 360도로 둘러보면서 예쁜 사진 많이 찍자!');
}

function enterExitingPhase() {
    state.phase = 'EXITING';
    state.targetYaw=state.yaw=Math.PI;state.pitch=state.targetPitch=-.12;
    state.phaseTimer = 0;
    dom.speedBtn.classList.add('screen-hidden');
    dom.seatSwitchBtn.classList.add('screen-hidden');
    dom.shutterWrap.classList.add('screen-hidden');
    dom.wheelIndicator.classList.add('screen-hidden');
    dom.skipExitBtn.classList.remove('screen-hidden');
    setPhaseBadge('승강장 도착 · 하차 중');

    SoundFX.playChime(false);
    showSubtitle('캐스트', '우주관람차 탑승을 마쳤습니다. 오른쪽 하차 통로로 조심히 내려가세요!');

    // 일행도 곤돌라에서 나와 하차 통로로 이동
    if (companionNPC && scene) {
        scene.add(companionNPC);
        setHumanoidPose(companionNPC, 'walk');
    }
}

function openSummaryScreen() {
    state.phase = 'SUMMARY';
    dom.hud.classList.add('screen-hidden');
    dom.summaryScreen.classList.remove('screen-hidden');

    const now = new Date();
    dom.summaryDate.textContent = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, '0')}.${String(now.getDate()).padStart(2, '0')}`;

    const secs = Math.max(1, Math.round(state.rideElapsedReal));
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    dom.statDuration.textContent = `${m}분 ${String(s).padStart(2, '0')}초`;
    dom.statMaxAlt.textContent = `${state.maxAltitude.toFixed(1)} m`;
    dom.statPhotos.textContent = `${state.photos.length}장`;

    let topMode = state.timeMode;
    let bestVal = -1;
    Object.keys(state.timeModeUsage).forEach(k => {
        if (state.timeModeUsage[k] > bestVal) {
            bestVal = state.timeModeUsage[k];
            topMode = k;
        }
    });
    dom.statTime.textContent = TIME_LABELS[topMode] || '낮';

    // 갤러리 렌더링
    dom.galleryGrid.innerHTML = '';
    if (state.photos.length === 0) {
        dom.galleryEmpty.classList.remove('screen-hidden');
    } else {
        dom.galleryEmpty.classList.add('screen-hidden');
        state.photos.forEach((p, idx) => {
            const card = document.createElement('div');
            card.className = 'bg-slate-900/65 rounded-2xl overflow-hidden border border-white/15 flex flex-col';
            card.innerHTML = `
                <div class="relative cursor-pointer group overflow-hidden">
                    <img src="${p.dataUrl}" alt="스냅 ${idx + 1}" class="w-full h-36 object-cover group-hover:scale-105 transition duration-300">
                    <div class="absolute bottom-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-[11px] text-amber-200">${p.alt.toFixed(1)}m · ${TIME_LABELS[p.timeMode]}</div>
                </div>
                <div class="p-2.5 flex items-center justify-between text-xs">
                    <span class="text-slate-300">스냅 #${idx + 1}</span>
                    <button type="button" class="px-3 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] cursor-pointer">PNG 저장</button>
                </div>
            `;
            card.querySelector('img').addEventListener('click', () => openPhotoModal(p, idx));
            card.querySelector('button').addEventListener('click', () => downloadPhoto(p, idx));
            dom.galleryGrid.appendChild(card);
        });
    }
}

let currentModalPhoto = null;
let currentModalIdx = 0;

function openPhotoModal(photo, idx) {
    currentModalPhoto = photo;
    currentModalIdx = idx;
    dom.modalImg.src = photo.dataUrl;
    dom.modalMeta.textContent = `스냅 #${idx + 1} · 고도 ${photo.alt.toFixed(1)}m · ${TIME_LABELS[photo.timeMode]}`;
    dom.photoModal.classList.remove('screen-hidden');
}

function closePhotoModal() {
    dom.photoModal.classList.add('screen-hidden');
}

function downloadPhoto(photo, idx) {
    try {
        const a = document.createElement('a');
        a.href = photo.dataUrl;
        a.download = `everland-ferris-${idx + 1}.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    } catch (e) {
        showError('사진 저장 중 오류가 발생했습니다.');
    }
}

function takePhoto() {
    if (state.phase !== 'RIDING') return;
    if (state.photos.length >= 24) return showError('사진첩은 탑승당 24장까지 담을 수 있어요.');
    try {
        SoundFX.playShutter();
        dom.flash.classList.add('flash');
        setTimeout(() => dom.flash.classList.remove('flash'), 60);

        // 즉시 렌더링 후 깨끗한 3D 화면 캡처
        if(renderer)renderer.render(scene,camera);
        else renderView(game.view.ctx);
        const dataUrl = game.view.canvas.toDataURL('image/png');
        const alt = getCurrentAltitude();
        const photo = { dataUrl, alt, timeMode: state.timeMode };
        state.photos.push(photo);

        dom.photoCountBadge.textContent = String(state.photos.length);
        dom.photoToastImg.src = dataUrl;
        dom.photoToast.style.opacity = '1';
        dom.photoToast.style.transform = 'translateY(0)';
        clearTimeout(toastTimer);
        toastTimer=setTimeout(() => {
            dom.photoToast.style.opacity = '0';
            dom.photoToast.style.transform = 'translateY(12px)';
        }, 2200);
    } catch (e) {
        console.error('Snapshot error:', e);
        showError('사진 촬영에 실패했습니다.');
    }
}

function getCurrentAltitude() {
    // 곤돌라 바닥은 회전축 고리보다 2.5m 아래에 있다. 두 모드 모두 같은 기준을 쓴다.
    return PLATFORM_Y + WHEEL_RADIUS * (1 - Math.cos(state.rideProgressAngle));
}

// ==========================================
function renderView(ctx) {
    const {w,h}=game.view;
    const night = state.timeMode === 'night';
    const colors = {
        morning:['#79c8ed','#ffedc2','#6e9b87','#99ce85'],
        day:['#4b9cf3','#fff5d9','#679e8b','#92c978'],
        sunset:['#694f9e','#ffaf73','#825e80','#956777'],
        night:['#050e35','#52468a','#27365c','#1c4953']
    }[state.timeMode];
    const riding = state.phase === 'RIDING';
    const lift = riding ? (getCurrentAltitude() - PLATFORM_Y) / (2 * WHEEL_RADIUS) : 0;
    const title=state.phase==='TITLE';
    const horizon = h * (title?(w<=650?.33:.66):.60 - lift * .26 + state.pitch * .2);
    const sky = ctx.createLinearGradient(0,0,0,horizon);
    sky.addColorStop(0,colors[0]); sky.addColorStop(1,colors[1]);
    ctx.fillStyle = sky; ctx.fillRect(0,0,w,h);
    const circle = (x,y,r,color) => {
        ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fillStyle=color; ctx.fill();
    };
    const line = (x,y,u,v,width,color) => {
        ctx.strokeStyle=color; ctx.lineWidth=width; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.stroke();
    };
    if (night) for(let i=0;i<85;i++) circle(i*173%w, i*283%horizon, 1+i%2*.6,'#ffefc4');
    circle(w*.74, horizon*.49,Math.min(w,h)*.065,night?'#fdf6df':'#ffeaaf');
    ctx.fillStyle=colors[3]; ctx.fillRect(0,horizon,w,h);
    const period = Math.max(680,w*1.3);
    const pan = title?(w<=650?0:w*.19):(state.yaw / (Math.PI*2)*period + state.seatOffsetX*36) % period;
    for(let i=-2;i<=2;i++) {
        const center = w/2 + i*period + pan;
        if (center < -period || center > w+period) continue;
        for(let j=-5;j<5;j++) {
            const x = center+j*period/10;
            circle(x,horizon+20,Math.min(h*.16,period*(.06+.026*Math.cos(j*4))),colors[2]);
            for(let k=0;k<3;k++) circle(x+k*period/30,horizon+13,period*.022,night?'#173147':'#387867');
        }
    }
    // 배경 산과 나무를 모두 그린 뒤 성과 정원을 그려 파노라마 경계에서 겹치지 않게 한다.
    for(let i=-2;i<=2;i++) {
        const center = w/2 + i*period + pan;
        if (center < -period || center > w+period) continue;
        const cx=center+period/2, base=horizon+22, unit=Math.min(w,h)*.043;
        for(let t=-2;t<=2;t++) {
            const x=cx+t*unit*1.42, y=base-(4.6-Math.abs(t))*unit;
            ctx.fillStyle=night?'#b199eb':'#fff0ce'; ctx.fillRect(x-unit*.73,y,unit*1.46,base-y);
            ctx.fillStyle=night?'#f393e6':'#d75169';ctx.beginPath();ctx.moveTo(x-unit,y);ctx.lineTo(x,y-2*unit);ctx.lineTo(x+unit,y);ctx.fill();
            circle(x,y+unit*.62,unit*.23,night?'#fff29e':'#66a1cc');
        }
        for(let j=0;j<7;j++) {
            const y=base+unit*(1+j*(1+lift*.65));
            for(let k=-20;k<=20;k++) {
                if(Math.abs(k)<2)continue;
                const x=cx+k*unit*(.68+j*.07);
                circle(x,y+unit*Math.sin(k*.4),unit*(.4+j*.025),['#f789a7','#ffe36c','#d6a3ff','#ff856b'][j%4]);
            }
        }
        if(night) for(let j=0;j<6;j++) {
            const x=cx+((elapsedTotal*30+j*period/6)%period)-period/2;
            const y=base+unit*3.3;
            line(x-unit,y,x+unit,y,unit*.7,'#fff2ae');
            circle(x,y-unit,unit*.9,['#ffa1d6','#80edff','#ffd475'][j%3]);
            circle(x,y-unit,unit*.45,'#fffce3');
        }
        const radius=title&&w<=650?Math.min(h*.168,w*.32):Math.min(h*.29,w*.36), cy=horizon-radius*.78;
        for(const side of [-1,1])line(center,cy,center+side*radius*.62,cy+radius*1.18,9,'#e9eff7');
        ctx.beginPath();ctx.arc(center,cy,radius,0,2*Math.PI);ctx.strokeStyle=night?'#ffd281':'#f5fbff';ctx.lineWidth=6;ctx.stroke();
        for(let j=0;j<GONDOLA_COUNT;j++) {
            const a=state.wheelAngle+j*GONDOLA_STEP-Math.PI/2, x=center+radius*Math.cos(a), y=cy-radius*Math.sin(a);
            line(center,cy,x,y,2,night?'#e79df6':'#fff6df');
            circle(x,y+radius*.075,radius*.095,'#'+GONDOLA_COLORS[j%8].toString(16).padStart(6,'0'));
            circle(x,y+radius*.055,radius*.052,'#e2f7ff');
        }
        circle(center,cy,radius*.14,'#fcb643');circle(center,cy,radius*.075,'#fff1d2');
    }
    // Alpha sprites rendered from the same actors and cabin as WebGL.
    function sprite(i,x,y,size){ctx.drawImage(sprites,i*512,0,512,512,x-size/2,y-size/2,size,size);}
    const unit=Math.min(w,h);
    if(riding && state.outside){
        line(w/2,0,w/2,h*.48,8,'#384b62');
        sprite(state.playerSeatSide<0?0:1,w/2,h*.49,unit*.71);
    }else if(!riding){
        const base=title?horizon+unit*.135:h*.70;
        sprite(5,w*.82,base-unit*.09,unit*.36);
        sprite(4,w*.72,base,unit*.26);
        if(state.phase==='QUEUE')for(let i=0;i<state.queueTeams.length;i++)sprite(3,w*.39-i*unit*.14,base-unit*.04*i,unit*.19);
        if(state.outside||title){
            const x=title&&w>650?w*.65:w*.48;
            sprite(2,x,base+unit*.065,unit*.33);sprite(3,x+unit*.165,base+unit*.035,unit*.29);
        }
    }else{
        ctx.strokeStyle='#172543';ctx.lineWidth=25;ctx.beginPath();ctx.roundRect(0,0,w,h,Math.min(72,w/5));ctx.stroke();
        line(0,h*.86,w,h*.86,8,'#e4b477');
        line(w*(.5-state.seatOffsetX*.53),0,w*(.5-state.seatOffsetX*.53),h,9,'#24375e');
    }
}
// 5-1. 하늘 돔 & 별빛
function createSkyTexture(topHex, midHex, botHex) {
    const c = document.createElement('canvas');
    c.width = 16;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0.0, topHex);
    g.addColorStop(0.55, midHex);
    g.addColorStop(1.0, botHex);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 256);
    return new THREE.CanvasTexture(c);
}

const skyTextures = {};
function buildSky() {
    skyTextures.morning=createSkyTexture('#479edb','#9fdafa','#fff1cb');
    skyTextures.day = createSkyTexture('#1d4ed8', '#60a5fa', '#e0f2fe');
    skyTextures.sunset = createSkyTexture('#1e1b4b', '#db2777', '#fb923c');
    skyTextures.night = createSkyTexture('#020617', '#0f172a', '#1e293b');

    skyMesh = new THREE.Mesh(
        new THREE.SphereGeometry(320, 24, 16),
        new THREE.MeshBasicMaterial({ map: skyTextures.day, side: THREE.BackSide, fog: false })
    );
    scene.add(skyMesh);

    // 야경 별빛
    const starCount = 450;
    const positions = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(0.15 + Math.random() * 0.85);
        const r = 270;
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.cos(phi);
        positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    starField = new THREE.Points(
        starGeo,
        new THREE.PointsMaterial({ color: 0xfef9c3, size: 1.6, transparent: true, opacity: 0, fog: false })
    );
    scene.add(starField);
}

function applySceneLighting(mode) {
    const presets = {
        day: {
            fogColor: 0xbae6fd, fogDensity: 0.0020,
            hemiSky: 0xf2fbff, hemiGround: 0xe3dee6, hemiInt: 0.72,
            dirColor: 0xfff4ce, dirInt: 0.48, dirPos: [45, 70, 35],
            cabinInt: 0.0, starOp: 0.0, emissiveInt: 0.0, ledInt: 0.15
        },
        sunset: {
            fogColor: 0xfdba74, fogDensity: 0.0028,
            hemiSky: 0xfb923c, hemiGround: 0x4c1d95, hemiInt: 0.72,
            dirColor: 0xf97316, dirInt: 1.05, dirPos: [-60, 22, 55],
            cabinInt: 0.45, starOp: 0.25, emissiveInt: 0.45, ledInt: 0.75
        },
        night: {
            fogColor: 0x0f172a, fogDensity: 0.0026,
            hemiSky: 0x9bb6ff, hemiGround: 0x8b78af, hemiInt: 0.73,
            dirColor: 0x93c5fd, dirInt: 0.35, dirPos: [-35, 60, -40],
            cabinInt: 0.85, starOp: 0.95, emissiveInt: 1.2, ledInt: 1.5
        }
    };
    const p = mode==='morning'?{...presets.day,dirColor:0xffe3af,dirPos:[-48,42,28],dirInt:.49}:presets[mode];
    scene.fog=new THREE.FogExp2(p.fogColor,p.fogDensity);
    plaza.models.lamps.forEach(m=>m.color.setHex(mode==='night'?0xffce63:0xfff5d6));
    if (skyMesh && skyTextures[mode]) {
        skyMesh.material.map = skyTextures[mode];
        skyMesh.material.needsUpdate = true;
    }
    if (scene.fog) {
        scene.fog.color.setHex(p.fogColor);
        scene.fog.density = p.fogDensity;
    }
    if (hemiLight) {
        hemiLight.color.setHex(p.hemiSky);
        hemiLight.groundColor.setHex(p.hemiGround);
        hemiLight.intensity = p.hemiInt;
    }
    if (dirLight) {
        dirLight.color.setHex(p.dirColor);
        dirLight.intensity = p.dirInt;
        dirLight.position.set(p.dirPos[0], p.dirPos[1], p.dirPos[2]);
    }
    if (cabinLight) cabinLight.intensity = p.cabinInt;
    if (starField) starField.material.opacity = p.starOp;

    nightEmissiveMats.forEach(m => { m.emissiveIntensity = p.emissiveInt; });
    wheelLedMats.forEach(m => { m.emissiveIntensity = p.ledInt; });
    if (paradeGroup) {
        paradeGroup.visible = (mode === 'night');
    }
}

// 5-2. 테마파크 지형 & 주변 랜드마크 (회전목마, 매직 성, 우든 코스터 실루엣, 나무)
function buildEnvironment() {
    // 넓은 공원 잔디 지면
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(520, 520),
        new THREE.MeshLambertMaterial({ color: 0x8ecb84 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y=-.05;
    scene.add(ground);

    // 대관람차 앞 광장 포장
    const path=new THREE.Mesh(new THREE.PlaneGeometry(17,7),new THREE.MeshLambertMaterial({color:0xf3d49e}));
    path.rotation.x=-Math.PI/2;path.position.set(0,.003,20);scene.add(path);

    // 외곽 산 실루엣
    const hillMat = new THREE.MeshLambertMaterial({ color: 0x365314 });
    for (let i = 0; i < 16; i++) {
        const ang = (i / 16) * Math.PI * 2;
        const dist = 175 + (i % 3) * 20;
        const hill = new THREE.Mesh(new THREE.DodecahedronGeometry(1,1), hillMat.clone());
        hill.material.color.setHex([0x64998b,0x79ac97,0x80a8a2][i%3]);
        hill.scale.set(48+i%3*9,26+i%4*6,42+i%3*8);
        hill.rotation.y=ang;
        hill.position.set(Math.cos(ang)*dist,-5,Math.sin(ang)*dist);
        scene.add(hill);
    }

    // 로얄 쥬빌리 캐로셀 (회전목마, 꽃밭 우측 외곽)
    carouselGroup = new THREE.Group();
    carouselGroup.position.set(66, 0, 42);
    const cBase = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.0, 1.0, 20), new THREE.MeshLambertMaterial({ color: 0xfef3c7 }));
    cBase.position.y = 0.5;
    carouselGroup.add(cBase);
    const cRoof = new THREE.Mesh(new THREE.ConeGeometry(9.2, 4.5, 20), new THREE.MeshLambertMaterial({ color: 0xf43f5e }));
    cRoof.position.y = 7.6;
    carouselGroup.add(cRoof);
    const cTrimMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0 });
    nightEmissiveMats.push(cTrimMat);
    const cRing = new THREE.Mesh(new THREE.TorusGeometry(8.6, 0.25, 6, 24), cTrimMat);
    cRing.rotation.x = Math.PI / 2;
    cRing.position.y = 5.4;
    carouselGroup.add(cRing);
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 5.2, 6), cTrimMat);
        pole.position.set(Math.cos(a) * 6.5, 3.2, Math.sin(a) * 6.5);
        carouselGroup.add(pole);
    }
    scene.add(carouselGroup);

    // 매직 성 실루엣 (꽃밭 너머 정면 원경)
    const castle = new THREE.Group();
    castle.position.set(0, 0, 122);
    const castleWall = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const castleRoof = new THREE.MeshLambertMaterial({ color: 0x3b82f6 });
    const castleWin = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0 });
    nightEmissiveMats.push(castleWin);

    const mainKeep = new THREE.Mesh(new THREE.BoxGeometry(22, 16, 12), castleWall);
    mainKeep.position.y = 8;
    castle.add(mainKeep);
    const mainSpire = new THREE.Mesh(new THREE.ConeGeometry(5.5, 16, 10), castleRoof);
    mainSpire.position.y = 24;
    castle.add(mainSpire);
    [-11, 11].forEach(sx => {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 18, 12), castleWall);
        tower.position.set(sx, 9, 2);
        castle.add(tower);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 9, 12), castleRoof);
        roof.position.set(sx, 22.5, 2);
        castle.add(roof);
    });
    const archLight = new THREE.Mesh(new THREE.BoxGeometry(5, 7, 0.5), castleWin);
    archLight.position.set(0, 3.5, -6.1);
    castle.add(archLight);
    scene.add(castle);

    // 우든 코스터(티익스프레스 느낌) 실루엣 (좌측 원경)
    const coasterGroup = new THREE.Group();
    coasterGroup.position.set(-76, 0, 48);
    const woodMat = new THREE.MeshLambertMaterial({ color: 0x92400e });
    const track=[];
    for (let i = 0; i < 9; i++) {
        const h = 10 + Math.sin((i / 8) * Math.PI) * 26;
        const post = new THREE.Mesh(new THREE.BoxGeometry(1.2, h, 1.2), woodMat);
        post.position.set(0, h / 2, (i - 4) * 9);
        coasterGroup.add(post);
        track.push(new THREE.Vector3(0,h,post.position.z));
    }
    coasterGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(track),64,.9,6),woodMat));
    scene.add(coasterGroup);

    // 공원 나무들 (대형 꽃밭 & 퍼레이드 대로 영역 제외)
    const trees=plaza.models.roots.filter(o=>o.name==='tree');
    for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2;
        const dist = 62 + (i % 3) * 16;
        const tx = Math.cos(ang) * dist;
        const tz = Math.sin(ang) * dist;
        if (Math.abs(tx) < 58 && tz > 14 && tz < 102) continue;
        const tree=trees[i].clone();tree.position.set(tx,0,tz);tree.scale.multiplyScalar(2.45);scene.add(tree);
    }
}

// 5-3. 초대형 포시즌스 가든 (90m x 65m + 3,200송이 3D 꽃 InstancedMesh + 3단 분수대)
function buildGrandFlowerGarden() {
    const garden = new THREE.Group();
    garden.position.set(0, 0.06, 58);
    scene.add(garden);

    const gardenW = 90;
    const gardenD = 65;

    // 고해상도 유럽식 대칭 꽃밭 카펫 텍스처
    const canvas = document.createElement('canvas');
    canvas.width = 1024;
    canvas.height = 768;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = '#3f6212';
    ctx.fillRect(0, 0, 1024, 768);
    ctx.fillStyle = '#e7e5e4';
    ctx.fillRect(22, 22, 980, 724);
    ctx.fillStyle = '#4d7c0f';
    ctx.fillRect(52, 52, 920, 664);

    const quadRects = [
        { x: 74, y: 74, w: 394, h: 274, colors: ['#f43f5e', '#fbbf24', '#fb923c', '#ec4899'] },
        { x: 556, y: 74, w: 394, h: 274, colors: ['#ec4899', '#a855f7', '#f43f5e', '#facc15'] },
        { x: 74, y: 420, w: 394, h: 274, colors: ['#fb923c', '#facc15', '#ec4899', '#c084fc'] },
        { x: 556, y: 420, w: 394, h: 274, colors: ['#a855f7', '#f43f5e', '#fbbf24', '#fb7185'] }
    ];
    quadRects.forEach(q => {
        ctx.fillStyle = '#365314';
        ctx.fillRect(q.x - 8, q.y - 8, q.w + 16, q.h + 16);
        const sh = q.h / 4;
        q.colors.forEach((col, i) => {
            ctx.fillStyle = col;
            ctx.fillRect(q.x, q.y + i * sh, q.w, sh - 4);
        });
        ctx.beginPath();
        ctx.arc(q.x + q.w / 2, q.y + q.h / 2, 74, 0, Math.PI * 2);
        ctx.fillStyle = '#fef08a';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(q.x + q.w / 2, q.y + q.h / 2, 46, 0, Math.PI * 2);
        ctx.fillStyle = '#e11d48';
        ctx.fill();
    });

    // 십자 산책로 & 중앙 광장
    ctx.fillStyle = '#e7e5e4';
    ctx.fillRect(482, 22, 60, 724);
    ctx.fillRect(22, 354, 980, 60);
    ctx.beginPath();
    ctx.arc(512, 384, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(512, 384, 102, 0, Math.PI * 2);
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 18;
    ctx.stroke();

    const gardenTex = new THREE.CanvasTexture(canvas);
    const gardenPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(gardenW, gardenD),
        new THREE.MeshLambertMaterial({ map: gardenTex })
    );
    gardenPlane.rotation.x = -Math.PI / 2;
    garden.add(gardenPlane);

    // InstancedMesh 3,200송이 3D 꽃 (r128 호환: vertexColors: true 미사용)
    const flowerCount = 3200;
    const flowerGeo = new THREE.DodecahedronGeometry(0.42, 0);
    const flowerMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const flowerInst = new THREE.InstancedMesh(flowerGeo, flowerMat, flowerCount);

    const dummy = new THREE.Object3D();
    const colObj = new THREE.Color();
    const palette = [
        0xf43f5e, 0xec4899, 0xfacc15, 0xfb923c,
        0xa855f7, 0xc084fc, 0xfb7185, 0xfef08a, 0xffffff
    ];
    const zones = [
        { x0: -40, x1: -6, z0: -27, z1: -5 },
        { x0: 6, x1: 40, z0: -27, z1: -5 },
        { x0: -40, x1: -6, z0: 5, z1: 27 },
        { x0: 6, x1: 40, z0: 5, z1: 27 }
    ];
    let idx = 0;
    zones.forEach((z, zIdx) => {
        const perZone = flowerCount / 4;
        for (let i = 0; i < perZone; i++) {
            const fx = z.x0 + Math.random() * (z.x1 - z.x0);
            const fz = z.z0 + Math.random() * (z.z1 - z.z0);
            if (Math.hypot(fx, fz) < 11.5) continue;
            const s = 0.78 + Math.random() * 0.62;
            dummy.position.set(fx, 0.36 * s, fz);
            dummy.rotation.set(Math.random() * 0.4, Math.random() * Math.PI, Math.random() * 0.4);
            dummy.scale.set(s, s * 1.15, s);
            dummy.updateMatrix();
            flowerInst.setMatrixAt(idx, dummy.matrix);

            const band = Math.floor(((fz - z.z0) / (z.z1 - z.z0)) * 4);
            colObj.setHex(palette[(band + zIdx * 2 + (i % 2)) % palette.length]);
            flowerInst.setColorAt(idx, colObj);
            idx++;
        }
    });
    flowerInst.count = idx;
    flowerInst.instanceMatrix.needsUpdate = true;
    if (flowerInst.instanceColor) flowerInst.instanceColor.needsUpdate = true;
    garden.add(flowerInst);

    // 중앙 3단 분수대 + 야간 수중 조명
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0xf5f5f4 });
    const waterMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0
    });
    nightEmissiveMats.push(waterMat);

    const f1 = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 1.2, 24), stoneMat);
    f1.position.y = 0.6;
    garden.add(f1);
    const fw = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 1.3, 24), waterMat);
    fw.position.y = 0.62;
    garden.add(fw);
    const f2 = new THREE.Mesh(new THREE.CylinderGeometry(3.8, 4.2, 1.4, 20), stoneMat);
    f2.position.y = 1.9;
    garden.add(f2);
    const f3 = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.8, 2.2, 16), stoneMat);
    f3.position.y = 3.5;
    garden.add(f3);

    const jetMat = new THREE.MeshStandardMaterial({
        color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0, transparent: true, opacity: 0.8
    });
    nightEmissiveMats.push(jetMat);
    for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 3.2, 6), jetMat);
        jet.position.set(Math.cos(a) * 3.2, 2.6, Math.sin(a) * 3.2);
        jet.userData = { baseY: 2.6, phase: i * 0.8 };
        garden.add(jet);
        fountainJets.push(jet);
    }

    // 화이트 장미 아치 4개
    const archMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const fairyMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfbbf24, emissiveIntensity: 0 });
    nightEmissiveMats.push(fairyMat);
    [
        { x: 0, z: -30, ry: 0 },
        { x: 0, z: 30, ry: 0 },
        { x: -42, z: 0, ry: Math.PI / 2 },
        { x: 42, z: 0, ry: Math.PI / 2 }
    ].forEach(({ x, z, ry }) => {
        const arch = new THREE.Group();
        arch.position.set(x, 0, z);
        arch.rotation.y = ry;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.22, 8, 20, Math.PI), archMat);
        ring.position.y = 3.0;
        arch.add(ring);
        [-3.4, 3.4].forEach(px => {
            const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 3.0, 8), archMat);
            p.position.set(px, 1.5, 0);
            arch.add(p);
        });
        const fairy = new THREE.Mesh(new THREE.TorusGeometry(3.2, 0.12, 6, 18, Math.PI), fairyMat);
        fairy.position.y = 3.0;
        arch.add(fairy);
        garden.add(arch);
    });
}

// 5-4. 야간 문라이트 퍼레이드 (6대 LED 플로트 + 댄서 + 응원봉 관중)
function createGlowSpriteTexture(hexColor) {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 32);
    const col = new THREE.Color(hexColor);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.35, `rgba(${r},${g},${b},0.75)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
}

function addFloatHalo(parent, colorHex, scale = 14, y = 4.2) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({
        map: createGlowSpriteTexture(colorHex),opacity:.76,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    }));
    sp.scale.set(scale, scale, 1);
    sp.position.y = y;
    parent.add(sp);
}

function buildNightParade() {
    paradeGroup = new THREE.Group();
    paradeGroup.visible = false;
    scene.add(paradeGroup);

    const routePts = [
        new THREE.Vector3(-48, 0.15, 22.5),
        new THREE.Vector3(0,   0.15, 21.5),
        new THREE.Vector3(48,  0.15, 22.5),
        new THREE.Vector3(54,  0.15, 58.0),
        new THREE.Vector3(48,  0.15, 93.0),
        new THREE.Vector3(0,   0.15, 95.0),
        new THREE.Vector3(-48, 0.15, 93.0),
        new THREE.Vector3(-54, 0.15, 58.0)
    ];
    paradeSpline = new THREE.CatmullRomCurve3(routePts, true);

    // 응원봉 관중 불빛 (InstancedMesh)
    const samples = 130;
    const crowdGeo = new THREE.SphereGeometry(0.28, 6, 6);
    const crowdMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const crowdInst = new THREE.InstancedMesh(crowdGeo, crowdMat, samples * 2);
    const dummy = new THREE.Object3D();
    const colObj = new THREE.Color();
    const stickCols = [0xfef08a, 0x38bdf8, 0xf472b6, 0x34d399, 0xc084fc];
    const up = new THREE.Vector3(0, 1, 0);
    const pt = new THREE.Vector3();
    const tan = new THREE.Vector3();
    const side = new THREE.Vector3();

    let cIdx = 0;
    for (let i = 0; i < samples; i++) {
        const u = i / samples;
        paradeSpline.getPointAt(u, pt);
        paradeSpline.getTangentAt(u, tan);
        side.crossVectors(tan, up).normalize();
        [-4.2, 4.2].forEach(offset => {
            dummy.position.set(pt.x + side.x * offset, 1.1 + (i % 3) * 0.25, pt.z + side.z * offset);
            dummy.scale.setScalar(0.85 + (i % 3) * 0.25);
            dummy.updateMatrix();
            crowdInst.setMatrixAt(cIdx, dummy.matrix);
            colObj.setHex(stickCols[(i + (offset > 0 ? 2 : 0)) % stickCols.length]);
            crowdInst.setColorAt(cIdx, colObj);
            cIdx++;
        });
    }
    crowdInst.instanceMatrix.needsUpdate = true;
    if (crowdInst.instanceColor) crowdInst.instanceColor.needsUpdate = true;
    paradeGroup.add(crowdInst);

    const neon = (hex) => new THREE.MeshBasicMaterial({ color: hex });
    const beamMat = (hex) => new THREE.MeshBasicMaterial({
        color: hex, transparent: true, opacity: 0.16,
        blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false
    });

    const floatBuilders = [
        // 1) 별빛 마차
        () => {
            const g = new THREE.Group();
            const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 8.2), neon(0xfbbf24));
            base.position.y = 0.8; g.add(base);
            const arch = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.26, 8, 20), neon(0x38bdf8));
            arch.position.set(0, 3.6, 0); g.add(arch);
            const star = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), neon(0xfef08a));
            star.position.set(0, 6.2, 0); g.add(star);
            addFloatHalo(g, 0x38bdf8, 15, 4.2);
            g.userData = { type: 'carriage', spinObj: star };
            return g;
        },
        // 2) 문라이트 매직 성
        () => {
            const g = new THREE.Group();
            const base = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.2, 8.6), neon(0x7e22ce));
            base.position.y = 0.8; g.add(base);
            const spire = new THREE.Mesh(new THREE.ConeGeometry(1.6, 6.2, 8), neon(0xe879f9));
            spire.position.set(0, 4.5, 0); g.add(spire);
            [-1.6, 1.6].forEach(sx => {
                const t = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 4.2, 8), neon(0xfbbf24));
                t.position.set(sx, 3.2, -1.8); g.add(t);
            });
            const halo = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.18, 6, 20), neon(0xfef08a));
            halo.rotation.x = Math.PI / 2; halo.position.y = 5.4; g.add(halo);
            addFloatHalo(g, 0xe879f9, 16, 4.8);
            g.userData = { type: 'castle', spinObj: halo };
            return g;
        },
        // 3) 네온 나비
        () => {
            const g = new THREE.Group();
            const base = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.0, 7.6), neon(0xec4899));
            base.position.y = 0.8; g.add(base);
            const wingL = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 0.25), neon(0x22d3ee));
            wingL.position.set(-1.9, 3.8, 0); g.add(wingL);
            const wingR = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.8, 0.25), neon(0xf472b6));
            wingR.position.set(1.9, 3.8, 0); g.add(wingR);
            addFloatHalo(g, 0xf472b6, 15, 4.0);
            g.userData = { type: 'butterfly', wingL, wingR };
            return g;
        },
        // 4) 판타지 드래곤
        () => {
            const g = new THREE.Group();
            for (let k = 0; k < 5; k++) {
                const seg = new THREE.Mesh(
                    new THREE.SphereGeometry(1.45 - k * 0.14, 10, 8),
                    neon(k % 2 === 0 ? 0x10b981 : 0x38bdf8)
                );
                seg.position.set(0, 2.2 + Math.sin(k * 1.1) * 0.9, (2 - k) * 1.9);
                g.add(seg);
            }
            addFloatHalo(g, 0x34d399, 15, 3.5);
            g.userData = { type: 'dragon' };
            return g;
        },
        // 5) 오르골 회전목마
        () => {
            const g = new THREE.Group();
            const base = new THREE.Mesh(new THREE.CylinderGeometry(2.8, 3.0, 1.0, 16), neon(0xf59e0b));
            base.position.y = 0.7; g.add(base);
            const spinner = new THREE.Group();
            spinner.position.y = 1.2;
            for (let p = 0; p < 6; p++) {
                const a = (p / 6) * Math.PI * 2;
                const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.6, 6), neon(0xfef08a));
                pole.position.set(Math.cos(a) * 2.0, 1.8, Math.sin(a) * 2.0);
                spinner.add(pole);
            }
            const dome = new THREE.Mesh(new THREE.ConeGeometry(3.0, 2.2, 16), neon(0xf43f5e));
            dome.position.y = 4.6; spinner.add(dome);
            g.add(spinner);
            addFloatHalo(g, 0xfbbf24, 15, 4.2);
            g.userData = { type: 'carousel', spinObj: spinner };
            return g;
        },
        // 6) 그랜드 피날레 선버스트
        () => {
            const g = new THREE.Group();
            const base = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.2, 8.8), neon(0xf59e0b));
            base.position.y = 0.8; g.add(base);
            const sun = new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 0), neon(0xfef08a));
            sun.position.set(0, 4.5, 0); g.add(sun);
            const beam = new THREE.Mesh(new THREE.ConeGeometry(4.5, 22, 12, 1, true), beamMat(0xfef08a));
            beam.position.set(0, 14, 0); beam.rotation.x = Math.PI; g.add(beam);
            addFloatHalo(g, 0xfef08a, 18, 5.0);
            g.userData = { type: 'finale', spinObj: sun };
            return g;
        }
    ];

    floatBuilders.forEach((builder, idx) => {
        const mesh = builder();
        paradeGroup.add(mesh);
        paradeFloats.push({ mesh, offsetU: idx / floatBuilders.length });
    });

    // 플로트 사이 LED 댄서 12명
    for (let i = 0; i < 12; i++) {
        const d = new THREE.Mesh(
            new THREE.CylinderGeometry(0.28, 0.42, 1.8, 8),
            neon(stickCols[i % stickCols.length])
        );
        paradeGroup.add(d);
        paradeDancers.push({
            mesh: d,
            offsetU: (i / 12) + 0.08,
            lateral: (i % 2 === 0 ? -1.4 : 1.4),
            phase: i * 1.1
        });
    }
}

// 5-5. 에버랜드 클래식 '우주관람차' (16개 곤돌라 + 기둥 완전 분리 A자 지지대)
function createPillarBetween(p1, p2, radius, mat) {
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.15, len, 10), mat);
    mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
}

function buildFerrisWheel() {
    const pillarMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
    const hubMat = new THREE.MeshLambertMaterial({ color: 0xf59e0b });

    // 4개 대형 A자 지지대: 지상/승강장에서 |x| = 12.0m 확보 (중앙 대기줄/하차 통로와 충돌 0%)
    [-1, 1].forEach(sideZ => {
        const hubEnd = new THREE.Vector3(0, HUB_Y, sideZ * 3.1);
        [-12.0, 12.0].forEach(baseX => {
            const foot = new THREE.Vector3(baseX, 0, sideZ * 5.8);
            scene.add(createPillarBetween(foot, hubEnd, 0.55, pillarMat));
        });
    });

    // 중앙 허브 축
    const axle = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 7.0, 16), hubMat);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(0, HUB_Y, 0);
    scene.add(axle);

    // 회전 휠 그룹
    wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, HUB_Y, 0);
    scene.add(wheelGroup);

    const rimMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const spokeMat = new THREE.MeshLambertMaterial({ color: 0xcbd5e1 });

    // 앞/뒤 2중 림 + 야간 LED 링
    const ledColors = [0xf43f5e, 0xfbbf24, 0x38bdf8, 0x34d399, 0xc084fc];
    [-1.35, 1.35].forEach((zOff, zIdx) => {
        const outerRim = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_RADIUS, 0.34, 8, 48), rimMat);
        outerRim.position.z = zOff;
        wheelGroup.add(outerRim);

        const innerRim = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_RADIUS * 0.66, 0.22, 8, 40), rimMat);
        innerRim.position.z = zOff;
        wheelGroup.add(innerRim);

        const ledMat = new THREE.MeshStandardMaterial({
            color: ledColors[zIdx % ledColors.length],
            emissive: ledColors[zIdx % ledColors.length],
            emissiveIntensity: 0.15
        });
        wheelLedMats.push(ledMat);
        const ledRing = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_RADIUS + 0.22, 0.12, 6, 48), ledMat);
        ledRing.position.z = zOff;
        wheelGroup.add(ledRing);
        wheelBars.push(outerRim,innerRim,ledRing);
    });

    // 16개 스포크 & 곤돌라
    for (let i = 0; i < GONDOLA_COUNT; i++) {
        const baseAngle = -Math.PI / 2 + i * GONDOLA_STEP;
        const gx = Math.cos(baseAngle) * WHEEL_RADIUS;
        const gy = Math.sin(baseAngle) * WHEEL_RADIUS;

        // 앞/뒤 스포크
        const ledMat = new THREE.MeshStandardMaterial({
            color: ledColors[i % ledColors.length],
            emissive: ledColors[i % ledColors.length],
            emissiveIntensity: 0.15
        });
        wheelLedMats.push(ledMat);

        [-1.35, 1.35].forEach(zOff => {
            const spoke = createPillarBetween(
                new THREE.Vector3(0, 0, zOff),
                new THREE.Vector3(gx, gy, zOff),
                0.12,
                spokeMat
            );
            wheelGroup.add(spoke);wheelBars.push(spoke);
        });

        // 스포크 LED 스트립
        const ledStrip = createPillarBetween(
            new THREE.Vector3(0, 0, 1.48),
            new THREE.Vector3(gx, gy, 1.48),
            0.06,
            ledMat
        );
        wheelGroup.add(ledStrip);wheelBars.push(ledStrip);

        // 곤돌라 피벗 (항상 수직 유지)
        const pivot = new THREE.Group();
        pivot.position.set(gx, gy, 0);
        wheelGroup.add(pivot);

        const gObj = createGondolaCabin(GONDOLA_COLORS[i % GONDOLA_COLORS.length], i);
        pivot.add(gObj.group);
        gondolas.push({
            index: i,
            baseAngle,
            pivot,
            group: gObj.group,
            doorMesh: gObj.doorMesh,
            riders: []
        });
    }
}

// 클래식 둥근 우주관람차 곤돌라 (바닥 y = -2.5m -> 최저점에서 y = 2.0m 승강장과 완벽 일치)
function createGondolaCabin(colorHex, idx) {
    const g = new THREE.Group();
    g.position.y = -2.5; // 바닥 기준점

    const bodyMat = new THREE.MeshLambertMaterial({ color: colorHex });
    const trimMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const seatMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const glassMat = new THREE.MeshLambertMaterial({
        color: 0xe0f2fe, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide
    });

    // 상단 행거 바
    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 8), trimMat);
    hanger.position.y = 2.25;
    g.add(hanger);

    // 둥근 지붕
    const roof = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.32, 0.28, 16), bodyMat);
    roof.position.y = 1.98;
    g.add(roof);

    // 바닥
    const floor = new THREE.Mesh(new THREE.CylinderGeometry(1.26, 1.18, 0.16, 16), trimMat);
    floor.position.y = 0.08;
    g.add(floor);

    // 낮은 컬러 패널 위로 파노라마 유리를 확장해 아래 정원을 가리지 않는다.
    const lowerWall = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.24, 0.38, 16, 1, true, 0.45, Math.PI * 2 - 0.9), bodyMat);
    lowerWall.material.side = THREE.DoubleSide;
    lowerWall.position.y = 0.34;
    g.add(lowerWall);

    // 4개의 얇은 창틀 기둥 (넓은 시야 확보)
    for (let k = 0; k < 4; k++) {
        const a = [0.38, Math.PI - 0.38, Math.PI + 0.38, Math.PI * 2 - 0.38][k];
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 1.85, 8), trimMat);
        post.position.set(Math.cos(a) * 1.22, 1.05, Math.sin(a) * 1.22);
        g.add(post);
    }

    // 투명 파노라마 유리
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.24, 1.24, 1.34, 16, 1, true, 0.45, Math.PI * 2 - 0.9), glassMat);
    glass.position.y = 1.19;
    g.add(glass);

    // 좌(-X) / 우(+X) 벽면 마주 보는 쿠션 벤치 (출입문 +Z와 수직 배치 -> 넓은 중앙 통로 확보)
    const cushionMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const frameMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
    [-1, 1].forEach(side => {
        const bx = side * 0.72;
        const benchGroup = new THREE.Group();
        benchGroup.position.set(bx, 0, 0);

        // 쿠션 좌판
        const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 1.32), cushionMat);
        seat.position.set(0, 0.48, 0);
        benchGroup.add(seat);

        // 벽면 밀착 쿠션 등받이
        const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.54, 1.32), cushionMat);
        backrest.position.set(side * 0.20, 0.78, 0);
        benchGroup.add(backrest);

        // 양쪽 팔걸이
        [-0.62, 0.62].forEach(az => {
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.07, 0.08), frameMat);
            arm.position.set(0, 0.66, az);
            benchGroup.add(arm);
        });

        // 바닥 고정 금속 다리 프레임
        [-0.50, 0.50].forEach(lz => {
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.42, 6), frameMat);
            leg.position.set(0, 0.24, lz);
            benchGroup.add(leg);
        });

        g.add(benchGroup);
    });

    // 출입문 (+Z 방향, 열림/닫힘 애니메이션용)
    const doorPivot = new THREE.Group();
    doorPivot.position.set(-0.48, 0.16, 1.18);
    const doorPanel = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.37, 0.06), bodyMat);
    doorPanel.position.set(0.48, 0.185, 0);
    const doorWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 1.32), glassMat);
    doorWindow.position.set(0.48, 1.03, 0);
    doorPivot.add(doorPanel, doorWindow);
    g.add(doorPivot);

    return { group: g, doorMesh: doorPivot };
}

// 5-6. 승강장, 탑승 대기줄 펜스, 우측 전용 하차 통로
function buildStationAndLanes() {
    const deckMat = new THREE.MeshLambertMaterial({ color: 0x475569 });
    const railMat = new THREE.MeshLambertMaterial({ color: 0xf8fafc });
    const queueLineMat = new THREE.MeshLambertMaterial({ color: 0xfbbf24 });
    const exitLineMat = new THREE.MeshLambertMaterial({ color: 0x38bdf8 });

    // 메인 승강장 데크 (x ∈ [-4.5, +4.5], z ∈ [1.4, 5.2], y = 2.0m)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.35, 3.8), deckMat);
    deck.position.set(0, PLATFORM_Y - 0.18, 3.3);
    scene.add(deck);

    // 좌측 탑승 진입 경사로
    const inRamp = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 4.8), deckMat);
    inRamp.position.set(-1.4, 1.0, 7.0);
    inRamp.rotation.x = Math.atan2(2.0, 4.4);
    scene.add(inRamp);

    // 우측 전용 하차 경사로 (파란색 안내선)
    const outRamp = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.25, 4.8), deckMat);
    outRamp.position.set(3.2, 1.0, 7.2);
    outRamp.rotation.x = Math.atan2(2.0, 4.4);
    scene.add(outRamp);

    const exitStripe = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 3.4), exitLineMat);
    exitStripe.rotation.x = -Math.PI / 2;
    exitStripe.position.set(2.8, PLATFORM_Y + 0.02, 3.5);
    scene.add(exitStripe);

    const queueStripe = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 2.8), queueLineMat);
    queueStripe.rotation.x = -Math.PI / 2;
    queueStripe.position.set(-0.6, PLATFORM_Y + 0.02, 3.5);
    scene.add(queueStripe);

    // 대기줄과 하차 통로를 분리하는 중앙 난간
    for (let i = 0; i < 4; i++) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.0, 8), railMat);
        post.position.set(1.45, PLATFORM_Y + 0.5, 2.0 + i * 1.0);
        scene.add(post);
    }
    const midBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.2), railMat);
    midBar.position.set(1.45, PLATFORM_Y + 0.92, 3.5);
    scene.add(midBar);

    // 대기줄 S커브 안전 펜스 (지상)
    const fencePostGeo = new THREE.CylinderGeometry(0.05, 0.05, 0.95, 6);
    [
        [-4.5, 17.5], [-4.5, 13.5], [-4.5, 9.5],
        [0.2, 17.5], [0.2, 13.5], [0.2, 9.5]
    ].forEach(([fx, fz]) => {
        const p = new THREE.Mesh(fencePostGeo, railMat);
        p.position.set(fx, 0.48, fz);
        scene.add(p);
    });
}

// 5-8. 초기 NPC 배치 (캐스트, 동승 일행, 16개 곤돌라 이전 탑승객, 앞 대기 3팀)
function buildInitialNPCs() {
    // 승강장 캐스트 NPC
    castNPC = createHumanoid({cap:true});
    castNPC.position.set(-1.85, PLATFORM_Y, 2.05);
    castNPC.rotation.y = Math.PI * 0.32;
    scene.add(castNPC);

    companionNPC = createHumanoid({shirt:0xfb7185});
    scene.add(companionNPC);

}

function createHumanoid(options){
    const actor=plaza.bear(options);allAnimatedNPCs.push(actor);return actor;
}

function populateGondolasAndQueue() {
    // 재탑승 시 분리된 보행자까지 포함해 이전 라운드의 NPC 리소스를 반환한다.
    const expired = allAnimatedNPCs.filter(n => n !== castNPC && n !== companionNPC);
    for (const npc of expired) {
        npc.parent?.remove(npc);
    }
    allAnimatedNPCs.splice(0, allAnimatedNPCs.length, castNPC, companionNPC);
    // 기존 탑승객/대기팀/퇴장 보행자 정리
    gondolas.forEach(g => {
        g.riders = [];
        if (g.doorMesh) g.doorMesh.rotation.y = 0;
    });
    state.queueTeams = [];
    state.exitingWalkers = [];

    // 16개 모든 곤돌라에 이전 탑승객 2명씩 미리 착석
    gondolas.forEach((g, idx) => {
        ensureGondolaHasPreviousRiders(g, idx);
    });

    // 앞 대기팀 3팀 (각 2명)
    const startTs = [0.88, 0.62, 0.38];
    for (let t = 0; t < 3; t++) {
        const m1=createHumanoid({shirt:SHIRT_PALETTE[t*2]});
        const m2=createHumanoid({shirt:SHIRT_PALETTE[t*2+1]});
        scene.add(m1);
        scene.add(m2);
        state.queueTeams.push({
            members: [m1, m2],
            t: startTs[t],
            targetT: startTs[t]
        });
    }

    // 일행 대기줄 위치 초기화
    if (companionNPC) {
        scene.add(companionNPC);
        setHumanoidPose(companionNPC, 'stand');
    }
}

function ensureGondolaHasPreviousRiders(g, seed = 0) {
    if (!g || g.riders.length >= 2) return;
    for (let r = g.riders.length; r < 2; r++) {
        const npc = createHumanoid({
            shirt: SHIRT_PALETTE[(seed * 3 + r + g.index) % SHIRT_PALETTE.length]
        });
        setHumanoidPose(npc, 'sit');
        npc.position.set(r === 0 ? -0.66 : 0.66, 0.06, 0);
        npc.rotation.y = (r === 0 ? Math.PI / 2 : -Math.PI / 2);
        g.group.add(npc);
        g.riders.push(npc);
    }
}

function spawnExitingRidersFromGondola(g) {
    if (!g || g.riders.length === 0) return;
    g.riders.forEach((npc, idx) => {
        scene.add(npc);npc.visible=true;npc.position.set(0,PLATFORM_Y,1.55);
        setHumanoidPose(npc, 'walk');
        state.exitingWalkers.push({
            npc,
            t: -idx * 0.08 // 0.08 간격으로 차례로 문 밖으로 걸어 나감
        });
    });
    g.riders = [];
}

function getNearestDockGondola() {
    if (gondolas.length === 0) return null;
    let best = gondolas[0];
    let bestDist = Infinity;
    gondolas.forEach(g => {
        const ang = g.baseAngle + state.wheelAngle;
        const y = Math.sin(ang);
        const x = Math.cos(ang);
        const dist = Math.hypot(x, y + 1);
        if (dist < bestDist) {
            bestDist = dist;
            best = g;
        }
    });
    return best;
}

function alignWheelToGondola(g) {
    // g.baseAngle + wheelAngle = -PI/2 (mod 2PI)
    const diff = -Math.PI / 2 - (g.baseAngle + state.wheelAngle);
    const norm = Math.atan2(Math.sin(diff), Math.cos(diff));
    state.wheelAngle += norm;
}

function resetSimulationState() {
    state.phase = 'TITLE';
    state.queueSubState = 'ROTATING';
    state.subTimer = 0;
    state.phaseTimer = 0;
    state.wheelAngle = 0;
    state.nextDockAngle = GONDOLA_STEP;
    state.rideProgressAngle = 0;
    state.rideElapsedReal = 0;
    state.maxAltitude = PLATFORM_Y;
    state.photos = [];
    state.triggeredDialogues.clear();
    state.playerQueueT = 0.16;
    state.playerQueueTargetT = 0.16;
    state.companionQueueT = 0.22;
    state.companionQueueTargetT = 0.22;
    state.playerGondola = null;
    state.activeBoardingTeam = null;
    state.activeDockGondola = null;
    state.playerSeatSide = -1;
    state.seatOffsetX = -0.66;
    state.targetSeatOffsetX = -0.66;
    if (dom.photoCountBadge) dom.photoCountBadge.textContent = '0';

    game.view.yaw=game.view.pitch=0;
    changeView(true);clearTimeout(toastTimer);
    if (state.speedMult !== 1) toggleSpeed();
    closePhotoModal();
    currentModalPhoto = null;
    dom.modalImg.removeAttribute('src');
    dom.galleryGrid.replaceChildren();
    dom.photoToast.style.opacity = '0';
    dom.photoToastImg.removeAttribute('src');
    if (flatCanvas) {
        state.queueTeams = [0.88,0.62,0.38].map(t => ({t, targetT:t, members:[]}));
    } else if (sceneReady) {
        try {
            populateGondolasAndQueue();
        } catch (e) {
            console.error('Reset scene error:', e);
        }
    }
}

// ==========================================
// 6. 매 프레임 업데이트 & 렌더링 루프
// ==========================================
function update(dt) {
    elapsedTotal += dt;

    // 회전목마 & 분수대 물줄기
    if (carouselGroup) carouselGroup.rotation.y += dt * 0.32;
    for (let i = 0; i < fountainJets.length; i++) {
        const jet = fountainJets[i];
        const s = 0.85 + Math.sin(elapsedTotal * 4.5 + jet.userData.phase) * 0.22;
        jet.scale.y = s;
        jet.position.y = jet.userData.baseY * s;
    }

    // 야간 문라이트 퍼레이드 행진
    if (paradeGroup && paradeGroup.visible && paradeSpline) {
        const pSpeed = 0.015 * (state.phase === 'RIDING' ? state.speedMult : 1);
        paradeTime = (paradeTime + dt * pSpeed) % 1;
        const pos = new THREE.Vector3();
        const look = new THREE.Vector3();
        const tan = new THREE.Vector3();
        const side = new THREE.Vector3();
        const up = new THREE.Vector3(0, 1, 0);

        paradeFloats.forEach(f => {
            const u = (paradeTime + f.offsetU) % 1;
            paradeSpline.getPointAt(u, pos);
            paradeSpline.getPointAt((u + 0.01) % 1, look);
            f.mesh.position.copy(pos);
            f.mesh.lookAt(look);
            const ud = f.mesh.userData;
            if (ud.spinObj) ud.spinObj.rotation.y += dt * 1.4;
            if (ud.type === 'butterfly') {
                const flap = Math.sin(elapsedTotal * 4.2) * 0.35;
                ud.wingL.rotation.y = flap;
                ud.wingR.rotation.y = -flap;
            }
        });

        paradeDancers.forEach(d => {
            const u = (paradeTime + d.offsetU) % 1;
            paradeSpline.getPointAt(u, pos);
            paradeSpline.getTangentAt(u, tan);
            side.crossVectors(tan, up).normalize();
            const bob = Math.abs(Math.sin(elapsedTotal * 6.5 + d.phase)) * 0.45;
            d.mesh.position.set(pos.x + side.x * d.lateral, 1.0 + bob, pos.z + side.z * d.lateral);
        });
    }

    // 자막 타이머
    if (state.subtitleTimer > 0) {
        state.subtitleTimer -= dt;
        if (state.subtitleTimer <= 0 && dom.subtitleBox) {
            dom.subtitleBox.style.opacity = '0';
        }
    }

    // 키보드 시점 회전
    const keySpeed = 1.7;
    state.targetYaw+=game.view.yaw;
    state.targetPitch=THREE.MathUtils.clamp(state.targetPitch-game.view.pitch,-1.05,1.15);
    game.view.yaw=game.view.pitch=0;
    if (state.keys.left) state.targetYaw += keySpeed * dt;
    if (state.keys.right) state.targetYaw -= keySpeed * dt;
    if (state.keys.up) state.targetPitch = Math.min(1.15, state.targetPitch + keySpeed * 0.7 * dt);
    if (state.keys.down) state.targetPitch = Math.max(-1.05, state.targetPitch - keySpeed * 0.7 * dt);

    state.yaw += (state.targetYaw - state.yaw) * Math.min(1, dt * 10);
    state.pitch += (state.targetPitch - state.pitch) * Math.min(1, dt * 10);

    // 퇴장 통로 보행자 업데이트
    const tmpP = { x: 0, y: 0, z: 0 };
    const tmpD = { x: 0, y: 0, z: 1 };
    for (let i = state.exitingWalkers.length - 1; i >= 0; i--) {
        const w = state.exitingWalkers[i];
        w.t += dt * 0.22;
        if (w.t >= 1.0) {
            if (w.npc.parent) w.npc.parent.remove(w.npc);
            state.exitingWalkers.splice(i, 1);
        } else if (w.t >= 0) {
            exitPath.sample(w.t, tmpP, tmpD);
            w.npc.position.set(tmpP.x, tmpP.y, tmpP.z);
            w.npc.rotation.y = Math.atan2(tmpD.x, tmpD.z);
        }
    }

    // 상태 머신 분기
    if (state.phase === 'TITLE') {
        state.wheelAngle += dt * 0.08;
        const camAng = elapsedTotal * 0.12;
        camera?.position.set(Math.sin(camAng) * 32, 14, 34 + Math.cos(camAng) * 8);
        camera?.lookAt(0, 18, 0);
    } else if (state.phase === 'QUEUE') {
        updateQueuePhase(dt);
    } else if (state.phase === 'PREV_EXITING') {
        updatePrevExitingPhase(dt);
    } else if (state.phase === 'PLAYER_BOARDING') {
        updatePlayerBoardingPhase(dt);
    } else if (state.phase === 'CAST_LOCKING') {
        updateCastLockingPhase(dt);
    } else if (state.phase === 'RIDING') {
        updateRidingPhase(dt);
    } else if (state.phase === 'EXITING') {
        updateExitingPhase(dt);
    } else if (state.phase === 'SUMMARY') {
        state.wheelAngle += dt * 0.06;
    }

    // 휠 회전 & 모든 곤돌라 수직 유지
    if (wheelGroup) {
        wheelGroup.rotation.z = state.wheelAngle;
        gondolas.forEach(g => {
            g.pivot.rotation.z = -state.wheelAngle;
        });
    }

    frameCamera();
    // 곰의 걷기 및 동승 동작
    allAnimatedNPCs.forEach(npc => {
        if (!npc.parent) return;
        const ud=npc.userData;
        if (ud.pose === 'walk') {
            ud.walkPhase += dt * 7.5;
            const sw = Math.sin(ud.walkPhase) * 0.52;
            ud.legL.rotation.x = sw;
            ud.legR.rotation.x = -sw;
            ud.armL.rotation.x = -sw * 0.7;
            ud.armR.rotation.x = sw * 0.7;
        } else if (ud.pose === 'sit' && npc === companionNPC) {
            // 일행이 창밖을 자연스럽게 둘러봄
            ud.body.rotation.y = Math.sin(elapsedTotal * .7) * .14;
            ud.armL.rotation.x = -.65 + .3*Math.sin(elapsedTotal*3);
        }
    });
}

function updateQueuePhase(dt) {
    const tmpP = { x: 0, y: 0, z: 0 };
    const tmpD = { x: 0, y: 0, z: 1 };

    if (state.queueSubState === 'ROTATING') {
        const rotSpeed = 0.24;
        state.wheelAngle += rotSpeed * dt;
        if (state.wheelAngle >= state.nextDockAngle) {
            state.wheelAngle = state.nextDockAngle;
            state.nextDockAngle += GONDOLA_STEP;
            const g = getNearestDockGondola();
            state.activeDockGondola = g;

            if (state.queueTeams.length > 0) {
                state.queueSubState = 'UNLOADING';
                state.subTimer = 0;
                if (g) {
                    ensureGondolaHasPreviousRiders(g);
                    spawnExitingRidersFromGondola(g);
                }
            } else {
                // 이제 내 차례!
                state.playerGondola = g;
                if (g) ensureGondolaHasPreviousRiders(g);
                enterPrevExitingPhase();
                return;
            }
        }
    } else if (state.queueSubState === 'UNLOADING') {
        state.subTimer += dt;
        if (state.activeDockGondola && state.activeDockGondola.doorMesh) {
            state.activeDockGondola.doorMesh.rotation.y = Math.min(1.3, state.subTimer * 3.0);
        }
        if (state.subTimer >= 1.8) {
            state.queueSubState = 'BOARDING';
            state.subTimer = 0;
            state.activeBoardingTeam = state.queueTeams.shift();
            setPhaseBadge(state.queueTeams.length > 0 ? `앞 대기팀: ${state.queueTeams.length}팀` : '다음이 우리 차례!');

            // 남은 줄 한 칸씩 전진
            const slots = [0.88, 0.64, 0.40];
            state.queueTeams.forEach((team, idx) => {
                team.targetT = slots[idx] || 0.4;
            });
            const stepIdx = 3 - state.queueTeams.length;
            state.playerQueueTargetT = Math.min(0.96, 0.16 + stepIdx * 0.27);
            state.companionQueueTargetT = Math.min(0.99, state.playerQueueTargetT + 0.04);
        }
    } else if (state.queueSubState === 'BOARDING') {
        state.subTimer += dt;
        if (state.activeBoardingTeam && state.activeDockGondola) {
            const t = Math.min(1, state.subTimer / 1.4);
            state.activeBoardingTeam.members.forEach((m, idx) => {
                setHumanoidPose(m, 'walk');
                const sx = -0.25 + idx * 0.5;
                const sz = 2.35;
                const ex = idx === 0 ? -0.66 : 0.66;
                const ez = 0.0;
                m.position.set(sx + (ex - sx) * t, PLATFORM_Y, sz + (ez - sz) * t);
                m.rotation.y = Math.PI;
            });
        }
        if (state.subTimer >= 1.5) {
            if (state.activeBoardingTeam && state.activeDockGondola) {
                state.activeBoardingTeam.members.forEach((m, idx) => {
                    setHumanoidPose(m, 'sit');
                    m.position.set(idx === 0 ? -0.66 : 0.66, 0.06, 0);
                    m.rotation.y = idx === 0 ? Math.PI / 2 : -Math.PI / 2;
                    state.activeDockGondola.group.add(m);
                    state.activeDockGondola.riders.push(m);
                });
            }
            state.activeBoardingTeam = null;
            state.queueSubState = 'LOCKING';
            state.subTimer = 0;
            SoundFX.playDoorLock(true);
        }
    } else if (state.queueSubState === 'LOCKING') {
        state.subTimer += dt;
        if (state.activeDockGondola && state.activeDockGondola.doorMesh) {
            state.activeDockGondola.doorMesh.rotation.y = Math.max(0, 1.3 - state.subTimer * 3.0);
        }
        if (state.subTimer >= 0.7) {
            state.queueSubState = 'ROTATING';
        }
    }

    // 대기팀 위치 보간
    state.queueTeams.forEach(team => {
        const moving = Math.abs(team.targetT - team.t) > 0.005;
        team.t += (team.targetT - team.t) * Math.min(1, dt * 2.5);
        team.members.forEach((m, idx) => {
            setHumanoidPose(m, moving ? 'walk' : 'stand');
            queuePath.sample(team.t - idx * 0.025, tmpP, tmpD);
            m.position.set(tmpP.x + (idx === 0 ? -0.22 : 0.22), tmpP.y, tmpP.z);
            m.rotation.y = Math.atan2(tmpD.x, tmpD.z);
        });
    });

    // 플레이어 & 일행 대기줄 이동
    const pMoving = Math.abs(state.playerQueueTargetT - state.playerQueueT) > 0.004;
    state.playerQueueT += (state.playerQueueTargetT - state.playerQueueT) * Math.min(1, dt * 2.4);
    state.companionQueueT += (state.companionQueueTargetT - state.companionQueueT) * Math.min(1, dt * 2.4);

    if (companionNPC) {
        setHumanoidPose(companionNPC, pMoving ? 'walk' : 'stand');
        queuePath.sample(state.companionQueueT, tmpP, tmpD);
        companionNPC.position.set(tmpP.x + .72, tmpP.y, tmpP.z);
        companionNPC.rotation.y = Math.atan2(tmpD.x, tmpD.z);
    }

    queuePath.sample(state.playerQueueT, tmpP, tmpD);
    camera?.position.set(tmpP.x, tmpP.y + 1.62, tmpP.z);
    applyFirstPersonCameraRotation();
}

function updatePrevExitingPhase(dt) {
    state.phaseTimer += dt;
    const g = state.playerGondola;
    if (g && g.doorMesh) {
        g.doorMesh.rotation.y = Math.min(1.35, state.phaseTimer * 2.8);
    }
    if (!state.playerUnloadStarted && state.phaseTimer > 0.35) {
        state.playerUnloadStarted = true;
        if (g) spawnExitingRidersFromGondola(g);
    }

    // 플레이어는 탑승 게이트 정면에서 이전 탑승객이 내리는 모습을 지켜봄
    const tmpP = { x: 0, y: 0, z: 0 };
    queuePath.sample(0.98, tmpP);
    camera?.position.set(tmpP.x, tmpP.y + 1.62, tmpP.z);
    applyFirstPersonCameraRotation();

    if (companionNPC) {
        setHumanoidPose(companionNPC, 'stand');
        companionNPC.position.set(tmpP.x + 0.42, tmpP.y, tmpP.z - 0.15);
        companionNPC.rotation.y = Math.PI;
    }

    if (state.phaseTimer >= 2.6) {
        enterPlayerBoardingPhase();
    }
}

function updatePlayerBoardingPhase(dt) {
    state.phaseTimer += dt;
    const t = Math.min(1, state.phaseTimer / 1.8);
    const ease = t * (2 - t);

    // 승강장 게이트(z=2.35) -> 중앙 통로를 지나 좌측(-X) 벤치(x=-0.66, z=0)에 착석
    camera?.position.set(
        -0.3 + (-0.66 - (-0.3)) * ease,
        PLATFORM_Y + 1.62 - 0.34 * ease,
        2.35 * (1 - ease)
    );
    applyFirstPersonCameraRotation();

    if (companionNPC) {
        if (t < 0.85) {
            setHumanoidPose(companionNPC, 'walk');
            companionNPC.position.set(0.25 + (0.66 - 0.25) * ease, PLATFORM_Y, 2.1 * (1 - ease));
            companionNPC.rotation.y = Math.PI;
        } else if (state.playerGondola && companionNPC.parent !== state.playerGondola.group) {
            setHumanoidPose(companionNPC, 'sit');
            companionNPC.position.set(0.66, 0.06, 0);
            companionNPC.rotation.y = -Math.PI / 2; // 좌측 플레이어와 마주 봄
            state.playerGondola.group.add(companionNPC);
        }
    }

    if (state.phaseTimer >= 1.9) {
        enterCastLockingPhase();
    }
}

function updateCastLockingPhase(dt) {
    state.phaseTimer += dt;
    const g = state.playerGondola;
    if (g && g.doorMesh) {
        g.doorMesh.rotation.y = Math.max(0, 1.35 - state.phaseTimer * 2.5);
    }
    if (!state.playerLockSoundPlayed && state.phaseTimer >= 0.6) {
        state.playerLockSoundPlayed = true;
        SoundFX.playDoorLock(false);
    }

    camera?.position.set(state.seatOffsetX, PLATFORM_Y + 1.28, 0.0);
    applyFirstPersonCameraRotation();

    if (state.phaseTimer >= 1.6) {
        enterRidingPhase();
    }
}

function updateRidingPhase(dt) {
    const angSpeed = ((Math.PI * 2) / RIDE_DURATION_1X) * state.speedMult;
    dt = Math.min(dt, (Math.PI * 2 - state.rideProgressAngle) / angSpeed);
    const dAng = angSpeed * dt;
    state.wheelAngle += dAng;
    state.rideProgressAngle += dAng;
    state.rideElapsedReal += dt;
    state.timeModeUsage[state.timeMode] = (state.timeModeUsage[state.timeMode] || 0) + dt;

    // 좌석 바꾸기 부드러운 보간 (플레이어 & 맞은편 일행)
    state.seatOffsetX += (state.targetSeatOffsetX - state.seatOffsetX) * Math.min(1, dt * 6.5);
    if (companionNPC && state.playerGondola && companionNPC.parent === state.playerGondola.group) {
        const targetCompX = -state.targetSeatOffsetX;
        const targetCompRotY = (state.playerSeatSide === -1) ? -Math.PI / 2 : Math.PI / 2;
        companionNPC.position.x += (targetCompX - companionNPC.position.x) * Math.min(1, dt * 6.5);
        companionNPC.rotation.y += (targetCompRotY - companionNPC.rotation.y) * Math.min(1, dt * 6.5);
    }

    // 곤돌라 내부 카메라 고정
    const alt = getCurrentAltitude();
    ParkAudio.motion('wind',.12+.78*Math.max(0,(alt-PLATFORM_Y)/(2*WHEEL_RADIUS)));
    const x = WHEEL_RADIUS * Math.sin(state.rideProgressAngle);
    const lift = (alt - PLATFORM_Y) / (2 * WHEEL_RADIUS);
    // Lean toward the selected window so the mullion stays behind the eye.
    camera.position.set(x+state.seatOffsetX*.76-Math.sin(state.yaw)*.28,alt+1.34,-Math.cos(state.yaw)*.76);
    cabinLight?.position.set(x, alt + 1.75, 0);
    state.maxAltitude = Math.max(state.maxAltitude, alt);
    const prog = Math.min(1, state.rideProgressAngle / (Math.PI * 2));
    updateMiniWheelHUD(alt, prog);
    checkRideDialogues(prog);
    applyFirstPersonCameraRotation(-0.36 * lift);

    // 1바퀴 완주 시 하차 단계로 전환
    if (state.rideProgressAngle >= Math.PI * 2) {
        if (state.playerGondola) alignWheelToGondola(state.playerGondola);
        enterExitingPhase();
    }
}

function updateExitingPhase(dt) {
    state.phaseTimer += dt;
    const g = state.playerGondola;
    if (g && g.doorMesh) {
        g.doorMesh.rotation.y = Math.min(1.35, state.phaseTimer * 2.6);
    }

    const t = Math.min(1, state.phaseTimer / 4.2);
    const tmpP = { x: 0, y: 0, z: 0 };
    const tmpD = { x: 0, y: 0, z: 1 };
    exitPath.sample(t, tmpP, tmpD);
    camera?.position.set(tmpP.x, tmpP.y + 1.60, tmpP.z);
    applyFirstPersonCameraRotation();

    if (companionNPC) {
        const ct = Math.min(1, t + 0.07);
        exitPath.sample(ct, tmpP, tmpD);
        companionNPC.position.set(tmpP.x + 0.3, tmpP.y, tmpP.z);
        companionNPC.rotation.y = Math.atan2(tmpD.x, tmpD.z);
    }

    if (state.phaseTimer >= 4.4) {
        openSummaryScreen();
    }
}

// The route functions place the eye point. In bear view, pull back from
// that point; in a cabin orbit the centre, clipping the near side of the rim.
function frameCamera(){
    if(!renderer)return;
    plaza.animate(elapsedTotal);
    const {phase,outside,yaw,pitch,seatOffsetX}=state;
    const player=plaza.player;
    const seated=phase==='RIDING'||phase==='CAST_LOCKING';
    const mounted=seated||phase==='PLAYER_BOARDING'&&state.phaseTimer>1.58;
    const setNear=n=>{if(camera.near!==n){camera.near=n;camera.updateProjectionMatrix();}};
    player.visible=outside;
    if(phase==='TITLE'){
        const narrow=game.view.w<=650;
        const d=Math.max(49,40/camera.aspect);
        camera.position.set(10+Math.sin(elapsedTotal*.18)*7,15,d);
        camera.lookAt(narrow?0:-.24*d*camera.aspect,narrow?5:22,0);
        player.visible=companionNPC.visible=false;
        return;
    }
    companionNPC.visible=true;
    // In the window view the sightline is opposite the orbit camera. Hide
    // only the facing rim and spokes, leaving the cabin window frame intact.
    const nearSide=mounted?Math.sign(Math.cos(phase==='RIDING'?yaw:0))*(outside?1:-1):0;
    for(const bar of wheelBars)bar.visible=bar.position.z*nearSide<=0;
    setHumanoidPose(player,mounted?'sit':'stand');
    if(mounted){
        const x=phase==='RIDING'?WHEEL_RADIUS*Math.sin(state.rideProgressAngle):0;
        const y=phase==='RIDING'?getCurrentAltitude():PLATFORM_Y;
        const side=state.playerSeatSide;
        const crossing=Math.max(0,1-Math.abs(seatOffsetX)/.66);
        const face=outside?(Math.cos(yaw)<0?2.51:.63):Math.PI/2;
        player.position.set(x+seatOffsetX,y+.06,-.42*crossing);player.rotation.y=-side*face;
        companionNPC.position.z=.42*crossing;companionNPC.rotation.y=side*face;
        companionNPC.visible=outside||crossing<.43;
        if(outside){
            const d=Math.max(3.98,2.72/camera.aspect),angle=phase==='RIDING'?yaw:0;
            const tilt=THREE.MathUtils.clamp(-pitch*.58+.04,-.25,.38);
            setNear(d-1.68);
            camera.position.set(x+d*Math.sin(angle)*Math.cos(tilt),y+1.06+d*Math.sin(tilt),d*Math.cos(angle)*Math.cos(tilt));
            camera.lookAt(x,y+1.06,0);
        }else setNear(.045);
    }else{
        setNear(.045);
        player.position.copy(camera.position);player.position.y-=phase==='EXITING'?1.6:1.62;
        player.rotation.y=phase==='EXITING'?0:Math.PI;
        if(phase==='QUEUE'||phase==='PREV_EXITING')player.position.x-=.38;
        if(phase==='PLAYER_BOARDING')player.position.y=PLATFORM_Y;
        const moving=phase==='EXITING'||phase==='PLAYER_BOARDING'||Math.abs(state.playerQueueTargetT-state.playerQueueT)>.01;
        const stride=moving?Math.sin(elapsedTotal*9)*.21:0;
        player.userData.legL.position.z=.06+stride;player.userData.legR.position.z=.06-stride;
        if(outside){
            const a=phase==='PLAYER_BOARDING'?0:yaw;
            const d=phase==='EXITING'?2.6:3.15;
            camera.position.x+=Math.sin(a)*d;camera.position.z+=Math.cos(a)*d;camera.position.y+=.91;
            camera.rotation.set(THREE.MathUtils.clamp(pitch-.43,-.85,.5),a,0,'YXZ');
        }
    }
    // Do not spend 32 full bear draws on distant cabins.
    for(const g of gondolas){
        const a=g.baseAngle+state.wheelAngle;
        const near=Math.hypot(camera.position.x-WHEEL_RADIUS*Math.cos(a),camera.position.y-HUB_Y-WHEEL_RADIUS*Math.sin(a)+1.5,camera.position.z)<18;
        for(const guest of g.riders)guest.visible=near;
    }
}

function applyFirstPersonCameraRotation(tilt = 0) {
    if (!camera) return;
    const euler = new THREE.Euler(state.pitch + tilt, state.yaw, 0, 'YXZ');
    camera.quaternion.setFromEuler(euler);
}

function updateMiniWheelHUD(alt, prog) {
    if (dom.hudAltitude) dom.hudAltitude.textContent = alt.toFixed(1);
    if (dom.hudProgress) dom.hudProgress.textContent = `${Math.round(prog * 100)}%`;
    if (dom.hudAngle) dom.hudAngle.textContent = `${Math.round(prog * 360)}°`;
    if (dom.miniWheelDot) {
        const a = Math.PI / 2 - prog * Math.PI * 2;
        const cx = 30 + Math.cos(a) * 21;
        const cy = 28 + Math.sin(a) * 21;
        dom.miniWheelDot.setAttribute('cx', cx.toFixed(1));
        dom.miniWheelDot.setAttribute('cy', cy.toFixed(1));
    }
}

function checkRideDialogues(prog) {
    if (prog > 0.08 && !state.triggeredDialogues.has('rise')) {
        state.triggeredDialogues.add('rise');
        if (state.timeMode === 'night') {
            showSubtitle('일행', '우와! 아래에 야간 문라이트 퍼레이드 행렬이 지나가고 있어! 너무 화려해!');
        } else {
            showSubtitle('일행', '우와, 저기 포시즌스 가든 꽃밭 진짜 넓고 예쁘다! 알록달록 카펫 같아.');
        }
    } else if (prog > 0.47 && !state.triggeredDialogues.has('top')) {
        state.triggeredDialogues.add('top');
        showSubtitle('일행', '드디어 정상이야! 에버랜드가 한눈에 다 보여. 지금 사진 꼭 찍자!');
    } else if (prog > 0.80 && !state.triggeredDialogues.has('down')) {
        state.triggeredDialogues.add('down');
        showSubtitle('일행', '벌써 내려가고 있네. 시간 진짜 빨리 간다! 마지막 풍경도 담아두자.');
    }
}

function bindUIEvents() {
    dom.container = document.getElementById('canvas-container');
    dom.flash = document.getElementById('camera-flash');
    dom.startScreen = document.getElementById('start-screen');
    dom.startBtn = document.getElementById('startBtn');
    dom.hud = document.getElementById('hud');
    dom.phaseText = document.getElementById('phase-text');
    dom.skipQueueBtn = document.getElementById('skipQueueBtn');
    dom.skipExitBtn = document.getElementById('skipExitBtn');
    dom.speedBtn = document.getElementById('speedBtn');
    dom.seatSwitchBtn = document.getElementById('seatSwitchBtn');
    dom.muteBtn = document.getElementById('muteBtn');
    dom.wheelIndicator = document.getElementById('wheel-indicator');
    dom.miniWheelDot = document.getElementById('mini-wheel-dot');
    dom.hudAltitude = document.getElementById('hud-altitude');
    dom.hudProgress = document.getElementById('hud-progress');
    dom.hudAngle = document.getElementById('hud-angle');
    dom.subtitleBox = document.getElementById('subtitle-box');
    dom.subtitleSpeaker = document.getElementById('subtitle-speaker');
    dom.subtitleText = document.getElementById('subtitle-text');
    dom.shutterWrap = document.getElementById('shutter-wrap');
    dom.shutterBtn = document.getElementById('shutterBtn');
    dom.photoCountBadge = document.getElementById('photo-count-badge');
    dom.photoToast = document.getElementById('photo-toast');
    dom.photoToastImg = document.getElementById('photo-toast-img');
    dom.summaryScreen = document.getElementById('summary-screen');
    dom.summaryDate = document.getElementById('summary-date');
    dom.statDuration = document.getElementById('stat-duration');
    dom.statMaxAlt = document.getElementById('stat-max-alt');
    dom.statPhotos = document.getElementById('stat-photos');
    dom.statTime = document.getElementById('stat-time');
    dom.galleryGrid = document.getElementById('gallery-grid');
    dom.galleryEmpty = document.getElementById('gallery-empty');
    dom.retryBtn = document.getElementById('retryBtn');
    dom.photoModal = document.getElementById('photo-modal');
    dom.modalImg = document.getElementById('modal-img');
    dom.modalMeta = document.getElementById('modal-meta');
    dom.modalDownload = document.getElementById('modal-download');
    dom.modalClose = document.getElementById('modal-close');
    dom.errorBox = document.getElementById('error-box');

    const safeOn = (el, evt, fn) => {
        if (!el) return;
        el.addEventListener(evt, (e) => {
            try { fn(e); } catch (err) { console.error(err); }
        });
    };

    document.querySelectorAll('[data-map]').forEach(link => safeOn(link, 'click', e => {
        if (!embedded) return;
        e.preventDefault();
        game.park.quit();
    }));
    window.addEventListener('blur', () => {
        for (const key of Object.keys(state.keys)) state.keys[key] = false;
    });
    // 1) 시작 화면 & 시간대 버튼
    safeOn(dom.startBtn, 'click', () => startQueueExperience());
    document.querySelectorAll('.start-time-btn, .hud-time-btn').forEach(btn => {
        safeOn(btn,'click',()=>game.park.setPhase(btn.dataset.time));
    });

    // 2) HUD 컨트롤
    safeOn(dom.skipQueueBtn, 'click', () => skipQueueToBoarding());
    safeOn(dom.skipExitBtn, 'click', () => openSummaryScreen());
    safeOn(dom.speedBtn, 'click', () => toggleSpeed());
    safeOn(dom.seatSwitchBtn, 'click', () => toggleSeatSide());
    safeOn(dom.muteBtn, 'click', () => toggleMute());
    safeOn(dom.shutterBtn, 'click', () => takePhoto());

    // 3) 요약 화면 & 사진 모달
    safeOn(dom.retryBtn, 'click', () => startQueueExperience());
    safeOn(dom.modalClose, 'click', () => closePhotoModal());
    safeOn(dom.modalDownload, 'click', () => {
        if (currentModalPhoto) downloadPhoto(currentModalPhoto, currentModalIdx);
    });
    safeOn(dom.photoModal, 'click', (e) => {
        if (e.target === dom.photoModal) closePhotoModal();
    });

    safeOn(viewBtn,'click',()=>changeView(!state.outside));
    // 5) 키보드 조작 (화살표 시점 회전 + Space/C 셔터)
    window.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
        if (state.phase === 'SUMMARY' && e.code === 'Escape') closePhotoModal();
        if (['SUMMARY','TITLE'].includes(state.phase)) return;
        if (e.code==='KeyV')changeView(!state.outside);
        if (e.code === 'ArrowLeft') state.keys.left = true;
        if (e.code === 'ArrowRight') state.keys.right = true;
        if (e.code === 'ArrowUp') state.keys.up = true;
        if (e.code === 'ArrowDown') state.keys.down = true;
        if ((e.code === 'Space' || e.code === 'KeyC') && state.phase === 'RIDING') {
            e.preventDefault();
            takePhoto();
        }
        if (e.code === 'KeyS' && state.phase === 'RIDING') {
            e.preventDefault();
            toggleSeatSide();
        }
    });
    window.addEventListener('keyup', (e) => {
        if (e.code === 'ArrowLeft') state.keys.left = false;
        if (e.code === 'ArrowRight') state.keys.right = false;
        if (e.code === 'ArrowUp') state.keys.up = false;
        if (e.code === 'ArrowDown') state.keys.down = false;
    });
}

async function init(){
    bindUIEvents();
    document.body.classList.toggle('linked',embedded);
    const canvas=dom.container;
    game=create({id:'ferris',canvas,tapToUse:false,flat:new URLSearchParams(location.search).get('flat')==='1',
        onTime:({phase})=>setTimeMode(phase,embedded),
        onLoss:lost=>{game.pause(lost);if(lost)showError('그래픽 복구 중입니다. 계속 문제가 있으면 ?flat=1로 다시 열어 주세요.');}
    });
    scene=game.scene;
    const view=game.view;
    view.first=true;view.pitch=0;
    renderer=view.renderer;camera=view.pov;camera.far=450;camera.updateProjectionMatrix();
    if(renderer){
        hemiLight=view.hemi;dirLight=view.sun;
        cabinLight=new THREE.PointLight(0xfff3c4,0,9);scene.add(cabinLight);
        plaza=station(scene);
        buildSky();buildEnvironment();buildGrandFlowerGarden();buildNightParade();
        buildFerrisWheel();buildStationAndLanes();buildInitialNPCs();
        applySceneLighting(state.timeMode);sceneReady=true;
    }else{
        flatCanvas=canvas;
        sprites=new Image();sprites.src=new URL('./passengers.webp',import.meta.url);await sprites.decode();
        document.getElementById('hint').textContent='간편 2D · 시점 V　좌석 S　촬영 C';
        // The engine intentionally ignores look deltas in its orthographic fallback.
        let drag;
        canvas.addEventListener('pointerdown',e=>{drag=e;});
        canvas.addEventListener('lostpointercapture',()=>{drag=null;});
        canvas.addEventListener('pointermove',e=>{
            if(e.pointerId!==drag?.pointerId)return;
            state.targetYaw-=(e.clientX-drag.clientX)*.007;
            state.targetPitch=THREE.MathUtils.clamp(state.targetPitch-(e.clientY-drag.clientY)*.005,-1.05,1.15);drag=e;
        });
        game.drawFlat=renderView;
    }
    game.signal.addEventListener('abort',()=>{
        clearTimeout(toastTimer);SoundFX.ctx?.close().catch(()=>{});
        for(const texture of Object.values(skyTextures))texture.dispose();
    });
    game.update=dt=>{
        if(state.phase==='SUMMARY'||document.hidden)return;
        do{update(Math.min(.05,dt));dt-=.05;}while(dt>1e-7);
    };
    game.start();dom.startBtn.disabled=false;
}
init().catch(err=>{console.error(err);showError('관람차를 불러오지 못했습니다. 새로고침해 주세요.');});
