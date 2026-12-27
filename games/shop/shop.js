    // =========================================================================
    // 1. CATALOG DATA (20 Everland Signature Goods across 5 Zones)
    import {create, THREE} from '../../engine/everland-engine.js';
    import {plaza} from '../../engine/playground/plaza.js';
    import {readWear,wear} from '../../engine/wardrobe.mjs';
    import {flatShop} from './flat.js';
    const $=id=>document.getElementById(id);
    // =========================================================================
    const CATALOG = [
      // Zone 1: 머리띠·모자 존
      { id: 'panda_band', zone: '머리띠·모자 존', name: '판다 머리띠', price: 18000, emoji: '🐼', wearable: true, type: 'headband_panda', desc: '보들보들한 흑백 판다 귀가 돋보이는 에버랜드 부동의 베스트셀러 머리띠!' },
      { id: 'tiger_band', zone: '머리띠·모자 존', name: '호랑이 머리띠', price: 18000, emoji: '🐯', wearable: true, type: 'headband_tiger', desc: '선명한 주황빛 줄무늬와 귀여운 귀가 포인트인 사파리 호랑이 머리띠.' },
      { id: 'rabbit_band', zone: '머리띠·모자 존', name: '토끼 머리띠', price: 16000, emoji: '🐰', wearable: true, type: 'headband_rabbit', desc: '길쭉한 핑크빛 귀가 사랑스럽게 흔들리는 포토존 인기 아이템!' },
      { id: 'fox_hat', zone: '머리띠·모자 존', name: '사막여우 털모자', price: 26000, emoji: '🦊', wearable: true, type: 'hat_fox', desc: '커다란 여우 귀와 포근한 베이지 퍼가 얼굴을 감싸주는 따뜻한 털모자.' },

      // Zone 2: 인형·쿠션 존
      { id: 'panda_plush', zone: '인형·쿠션 존', name: '바오 판다 인형', price: 32000, emoji: '🐼', wearable: false, type: 'plush_panda', desc: '품에 쏙 안기는 통통하고 사랑스러운 바오패밀리 스타일 판다 인형.' },
      { id: 'redpanda_plush', zone: '인형·쿠션 존', name: '레서판다 인형', price: 28000, emoji: '🦝', wearable: false, type: 'plush_redpanda', desc: '줄무늬 꼬리와 붉은 갈색 털이 매력적인 앙증맞은 레서판다 인형.' },
      { id: 'fox_plush', zone: '인형·쿠션 존', name: '사막여우 인형', price: 25000, emoji: '🦊', wearable: false, type: 'plush_fox', desc: '크림빛 털과 쫑긋한 큰 귀가 매력적인 사막여우 봉제 인형.' },
      { id: 'panda_cushion', zone: '인형·쿠션 존', name: '대형 판다 쿠션', price: 38000, emoji: '🛋️', wearable: false, type: 'cushion_panda', desc: '말랑말랑한 극세사 촉감의 동글동글 대형 판다 얼굴 쿠션.' },

      // Zone 3: 키링·소품 존
      { id: 'panda_keyring', zone: '키링·소품 존', name: '판다 봉제 키링', price: 14000, emoji: '🔑', wearable: false, type: 'keyring_panda', desc: '가방이나 파우치에 달기 딱 좋은 미니 사이즈 판다 봉제 키링.' },
      { id: 'ever_magnet', zone: '키링·소품 존', name: '에버랜드 마그넷', price: 9000, emoji: '🧲', wearable: false, type: 'magnet', desc: '에버랜드 대관람차와 성을 입체감 있게 담은 기념 마그넷.' },
      { id: 'safari_tumbler', zone: '키링·소품 존', name: '사파리 텀블러', price: 24000, emoji: '🥤', wearable: false, type: 'tumbler', desc: '보냉·보온이 뛰어난 에버랜드 사파리 한정판 스테인리스 텀블러.' },
      { id: 'ever_ecobag', zone: '키링·소품 존', name: '에버랜드 에코백', price: 19000, emoji: '👜', wearable: false, type: 'ecobag', desc: '넉넉한 수납력과 화사한 일러스트가 돋보이는 데일리 에코백.' },

      // Zone 4: 팝콘통·기념 간식 존
      { id: 'panda_popcorn', zone: '팝콘통·기념 간식 존', name: '판다 팝콘통', price: 22000, emoji: '🍿', wearable: false, type: 'popcorn_panda', desc: '스트랩으로 메고 다닐 수 있는 귀여운 판다 모양 리필 팝콘통.' },
      { id: 'royal_cookie', zone: '팝콘통·기념 간식 존', name: '로얄 쿠키 틴케이스', price: 15000, emoji: '🍪', wearable: false, type: 'cookie_tin', desc: '고소한 버터 쿠키가 가득 담긴 빈티지 골드 틴케이스.' },
      { id: 'mini_balloon', zone: '팝콘통·기념 간식 존', name: '미니 헬륨 풍선', price: 12000, emoji: '🎈', wearable: false, type: 'balloon', desc: '동글동글 반짝이는 에버랜드 별빛 미니 풍선 스틱.' },
      { id: 'lenny_choco', zone: '팝콘통·기념 간식 존', name: '레니 초콜릿 박스', price: 13000, emoji: '🍫', wearable: false, type: 'choco_box', desc: '달콤한 밀크 초콜릿이 들어있는 선물용 기프트 박스.' },
      ...[['bamboo_throw','바오 대나무 담요',29000,'🐼','민트색 담요에 판다 얼굴을 수놓았어요.'],['sunset_throw','노을 체크 담요',27000,'🌅','노을빛 체크무늬 무릎담요예요.'],['red_pillow','레서판다 쿠션',31000,'🦊','보송보송한 레서판다 얼굴 쿠션이에요.'],['flower_pillow','데이지 꽃 쿠션',26000,'🌼','폭신한 꽃잎 여섯 장으로 만든 꽃 쿠션이에요.']].map(([id,name,price,emoji,desc])=>({id,type:id,name,price,emoji,desc,zone:'담요·쿠션 존',wearable:false}))
    ];

    // =========================================================================
    // 2. PROCEDURAL WEB AUDIO ENGINE (BGM + SFX)
    // =========================================================================
    class SoundEngine {
      constructor() {
        this.ctx = null;
        this.muted = false;
        this.bgmTimer = null;
        this.bgmStep = 0;
        // Cheerful fairytale theme park melody (C major pentatonic / bright waltz feel)
        this.melody = [523.25, 659.25, 783.99, 659.25, 880.00, 783.99, 659.25, 587.33,
                       523.25, 587.33, 659.25, 783.99, 1046.5, 880.00, 783.99, 0];
      }
      init() {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (!AudioCtx) return;
          this.ctx = ParkAudio.effects(AudioCtx);
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
        ParkAudio.change('shop');
      }
      toggleMute() {
        this.muted = !this.muted;
        document.getElementById('btn-mute').textContent = this.muted ? '🔇' : '🔊';
      }
      playTone(freq, duration, type = 'sine', vol = 0.08, delay = 0) {
        if (this.muted || !this.ctx || freq <= 0) return;
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(vol, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + duration + 0.02);
      }
      startBGM() {
        if (this.bgmTimer) return;
        this.bgmTimer = setInterval(() => {
          if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
          const note = this.melody[this.bgmStep % this.melody.length];
          if (note > 0) {
            this.playTone(note, 0.36, 'triangle', 0.028);
            if (this.bgmStep % 4 === 0) this.playTone(note / 2, 0.45, 'sine', 0.02);
          }
          this.bgmStep++;
        }, 420);
      }
      sfxPickup() { this.playTone(440, 0.12, 'triangle', 0.1); this.playTone(660, 0.18, 'triangle', 0.1, 0.08); }
      sfxAdd() { this.playTone(587, 0.09, 'sine', 0.12); this.playTone(880, 0.16, 'sine', 0.12, 0.07); }
      sfxRemove() { this.playTone(480, 0.1, 'sine', 0.09); this.playTone(340, 0.14, 'sine', 0.09, 0.06); }
      sfxSparkle() { [784, 988, 1175, 1568].forEach((f, i) => this.playTone(f, 0.18, 'sine', 0.07, i * 0.055)); }
      sfxBeep() { this.playTone(2150, 0.09, 'square', 0.06); }
      sfxPaySuccess() { this.playTone(659, 0.12, 'triangle', 0.12); this.playTone(880, 0.12, 'triangle', 0.12, 0.1); this.playTone(1318, 0.3, 'triangle', 0.12, 0.2); }
      sfxBag() { [523, 659, 784, 1046].forEach((f, i) => this.playTone(f, 0.22, 'triangle', 0.1, i * 0.07)); }
      sfxExit() { [523, 659, 784, 1046, 1318].forEach((f, i) => this.playTone(f, 0.35, 'sine', 0.09, i * 0.09)); }
    }
    const audio = new SoundEngine();

    // =========================================================================
    // 3. GAME STATE
    // =========================================================================
    const state = {
      started: false,
      get modalOpen(){ return this.dialog; },
      set modalOpen(open){
        this.dialog=open;
        if(open)$('toast-banner').classList.add('hidden');
        for(const id of ['hud-top-right','navigation','mobile-controls','interact-prompt'])$(id).inert=open;
        world.destination=null;
        game.pause(open);
      },
      hasBasket: false,
      hasTriedMirror: false,
      wearingId: readWear().active,
      basket: [], // array of catalog items
      checkedOut: false,
      hasBag: false,
      paymentMethod: '신용카드',
      queueStage: 0, // 0: not started, 1: waiting, 2: player turn
      inspectingItem: null
    };

    const STEPS = [
      { id: 'enter', label: '1. 매장 입장하기' },
      { id: 'basket', label: '2. 입구에서 바구니 들기' },
      { id: 'browse', label: '3. 굿즈 구경 & 바구니 담기' },
      { id: 'mirror', label: '4. 피팅 거울 시착 (선택)' },
      { id: 'checkout', label: '5. 계산대 줄 서기 & 결제' },
      { id: 'exit', label: '6. 쇼핑백 들고 출구 퇴장' }
    ];

    function formatWon(n) { return n.toLocaleString('ko-KR') + '원'; }

    let toastTimeout = null;
    function showToast(text, icon = '✨', duration = 3200) {
      const el = document.getElementById('toast-banner');
      document.getElementById('toast-icon').textContent = icon;
      document.getElementById('toast-text').textContent = text;
      el.classList.remove('hidden');
      clearTimeout(toastTimeout);
      toastTimeout = setTimeout(() => el.classList.add('hidden'), duration);
    }

    function updateStepHUD() {
      const list = document.getElementById('step-list');
      const done = {
        enter: state.started,
        basket: state.hasBasket || state.hasBag,
        browse: state.basket.length > 0 || state.checkedOut,
        mirror: state.hasTriedMirror,
        checkout: state.checkedOut,
        exit: false
      };
      let activeFound = false;
      list.innerHTML = STEPS.map(s => {
        const isDone = done[s.id];
        let isActive = false;
        if (!isDone && !activeFound && s.id !== 'mirror') {
          isActive = true;
          activeFound = true;
        }
        const cls = isDone
          ? 'text-emerald-700 line-through opacity-75'
          : isActive
            ? 'text-amber-900 font-bold bg-amber-100/90 px-1.5 py-0.5 rounded-lg'
            : 'text-stone-500';
        const icon = isDone ? '✅' : (isActive ? '👉' : '▫️');
        return `<li class="flex items-center gap-1.5 ${cls}"><span>${icon}</span><span>${s.label}</span></li>`;
      }).join('');

      document.getElementById('hud-basket-count').textContent = state.basket.length;
      const wearBadge = document.getElementById('wearing-badge');
      if (state.wearingId) {
        const item = CATALOG.find(i => i.id === state.wearingId);
        wearBadge.textContent = `${item.emoji} ${readWear().active===item.id?'착용 중':'시착 중'}`;
        wearBadge.classList.remove('hidden');
      } else {
        wearBadge.classList.add('hidden');
      }
    }

    const game=create({id:'shop',canvas:$('game-canvas'),stick:$('joystick-zone'),
      flat:new URLSearchParams(location.search).get('flat')==='1',
      spawn:{x:1.15,z:8.9},bounds:[-11,11,-6.7,10],
      onMiss:()=>showToast('진열대 가까이 가거나 이동 메뉴에서 목적지를 골라주세요.', '🐻'),
      onTime:({day,hour})=>{$('clock').textContent=`${day>1?day+'일차 ':''}${String(hour).padStart(2,'0')}:00`;}
    });
    const {world,scene,view,signal}=game, camera=view.pov;
    scene.add(camera);
    const models=plaza(scene), {hero,guide,roots}=models;
    // Free the inner plaza for the stalls. Keep the original roots in atlas order.
    for(const g of roots){
      const {x,z}=g.position;
      g.visible=g===hero.g||g===guide.g;
    }
    const interactables=[];
    function addCollider(l,r,t,b){world.block((l+r)/2,(t+b)/2,r-l,b-t);}
    function buildNPC(color,cast){
      const npc=(cast?guide:hero).g.clone();
      npc.scale.setScalar(.91);
      if(!cast)npc.getObjectByName('jacket').material=new THREE.MeshLambertMaterial({color});
      return npc;
    }
    // Helper: CanvasTexture Sign
    function createSignTexture(text, bg = '#fffbeb', fg = '#78350f', border = '#f59e0b') {
      const c = document.createElement('canvas');
      c.width = 512; c.height = 128;
      const ctx = c.getContext('2d');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = border;
      ctx.lineWidth = 12;
      ctx.strokeRect(8, 8, 496, 112);
      ctx.fillStyle = fg;
      ctx.font = 'bold 48px "Jua", "Noto Sans KR", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, 256, 66, 476);
      const tex = new THREE.CanvasTexture(c);
      tex.needsUpdate = true;
      return tex;
    }

    function buildGoodsMesh(type, scale = 1) {
      const g = new THREE.Group();
      const mat = (color, rough = 0.6) => new THREE.MeshStandardMaterial({ color, roughness: rough });

      if(type.endsWith('_throw')||type.endsWith('_pillow')){
        function puff(x,y,z,w,h,d,c){const m=new THREE.Mesh(new THREE.SphereGeometry(1,20,14),mat(c,.95));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m)}
        const mint=type==='bamboo_throw',red=type==='red_pillow';
        if(type.endsWith('_throw')){
          for(let i=0;i<3;i++)puff(0,.065+i*.115,0,.36,.094,.24,mint?0x64cbbb:0xff936c);
          if(!mint)for(let i=-2;i<=2;i++)for(const upright of [true,false]){
            const stripe=new THREE.Mesh(new THREE.BoxGeometry(upright?.022:.63,upright?.32:.018,.012),mat(0xffe5b4));stripe.position.set(upright?i*.124:0,.18+(upright?0:i*.065),.24);g.add(stripe);
          }
        }
        if(mint||red){const z=mint?.25:0,r=mint?.5:1;
          puff(0,.25,z,.32*r,.25*r,.15*r,red?0xe57540:0xfff9ef);
          for(const s of [-1,1]){puff(s*.21*r,.25+.2*r,z,.09*r,.09*r,.07*r,red?0xb44a27:0x252634);puff(s*.117*r,.25,z+.137*r,.06*r,.064*r,.02*r,red?0xffefdb:0x252634);puff(s*.117*r,.25,z+.155*r,.024*r,.026*r,.012*r,0x211d23)}
          puff(0,.25-.068*r,z+.149*r,.038*r,.024*r,.023*r,0x30222c);
        }else if(type==='flower_pillow'){
          for(let i=0;i<6;i++)puff(.2*Math.cos(i*Math.PI/3),.31+.2*Math.sin(i*Math.PI/3),0,.135,.135,.11,0xfff4ea);
          puff(0,.31,.06,.15,.15,.12,0xffbe30);
        }
      } else if (type.startsWith('headband_')) {
        const bandColor = type === 'headband_panda' ? 0x222222 : (type === 'headband_tiger' ? 0xf97316 : 0xf472b6);
        const band = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 10, 24, Math.PI), mat(bandColor));
        g.add(band);
        if (type === 'headband_panda') {
          [-0.12, 0.12].forEach(x => {
            const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), mat(0x1f2937));
            ear.position.set(x, 0.16, 0);
            g.add(ear);
          });
        } else if (type === 'headband_tiger') {
          [-0.12, 0.12].forEach(x => {
            const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 10), mat(0xf97316));
            ear.position.set(x, 0.18, 0);
            g.add(ear);
            const inner = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.06, 8), mat(0x1f2937));
            inner.position.set(x, 0.18, 0.02);
            g.add(inner);
          });
        } else {
          [-0.08, 0.08].forEach(x => {
            const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.042, 0.24, 10), mat(0xffffff));
            ear.position.set(x, 0.25, 0);
            ear.rotation.z = x < 0 ? 0.12 : -0.12;
            g.add(ear);
            const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.18, 8), mat(0xf9a8d4));
            inner.position.set(x, 0.25, 0.018);
            inner.rotation.z = x < 0 ? 0.12 : -0.12;
            g.add(inner);
          });
        }
      } else if (type === 'hat_fox') {
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), mat(0xe6ccb2));
        g.add(dome);
        [-0.14, 0.14].forEach(x => {
          const ear = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 10), mat(0xddb892));
          ear.position.set(x, 0.2, 0);
          ear.rotation.z = x < 0 ? 0.35 : -0.35;
          g.add(ear);
          const inEar = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.13, 8), mat(0xfff1e6));
          inEar.position.set(x, 0.19, 0.025);
          inEar.rotation.z = x < 0 ? 0.35 : -0.35;
          g.add(inEar);
        });
      } else if (type.startsWith('plush_')) {
        const bodyCol = type === 'plush_panda' ? 0xffffff : (type === 'plush_redpanda' ? 0xc2410c : 0xfde68a);
        const accentCol = type === 'plush_panda' ? 0x1f2937 : (type === 'plush_redpanda' ? 0x451a03 : 0xd97706);
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.15, 14, 14), mat(bodyCol));
        body.position.y = 0.15;
        g.add(body);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 14), mat(bodyCol));
        head.position.y = 0.36;
        g.add(head);
        [-0.09, 0.09].forEach(x => {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), mat(accentCol));
          ear.position.set(x, 0.46, 0);
          g.add(ear);
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mat(0x111827));
          eye.position.set(x * 0.5, 0.37, 0.115);
          g.add(eye);
        });
      } else if (type === 'cushion_panda') {
        const cush = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.12, 18), mat(0xffffff));
        cush.rotation.x = Math.PI / 2;
        cush.position.y = 0.22;
        g.add(cush);
        [-0.15, 0.15].forEach(x => {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 10), mat(0x1f2937));
          ear.position.set(x, 0.38, 0);
          g.add(ear);
          const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), mat(0x1f2937));
          eye.position.set(x * 0.45, 0.24, 0.06);
          g.add(eye);
        });
      } else if (type === 'keyring_panda') {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 16), mat(0xfbbf24, 0.3));
        ring.position.y = 0.24;
        g.add(ring);
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), mat(0xffffff));
        head.position.y = 0.12;
        g.add(head);
        [-0.06, 0.06].forEach(x => {
          const ear = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), mat(0x111827));
          ear.position.set(x, 0.18, 0);
          g.add(ear);
        });
      } else if (type === 'magnet') {
        const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.04), mat(0x38bdf8));
        base.position.y = 0.1;
        g.add(base);
        const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.01, 8, 14), mat(0xfef08a));
        wheel.position.set(0, 0.11, 0.025);
        g.add(wheel);
      } else if (type === 'tumbler') {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.28, 14), mat(0x10b981, 0.35));
        cup.position.y = 0.14;
        g.add(cup);
        const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.03, 14), mat(0x1f2937));
        lid.position.y = 0.29;
        g.add(lid);
      } else if (type === 'ecobag') {
        const bag = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.06), mat(0xfef3c7));
        bag.position.y = 0.14;
        g.add(bag);
        const handle = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 14, Math.PI), mat(0xd97706));
        handle.position.y = 0.27;
        g.add(handle);
      } else if (type === 'popcorn_panda') {
        const bucket = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.22, 14), mat(0xffffff));
        bucket.position.y = 0.11;
        g.add(bucket);
        const lid = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), mat(0x1f2937));
        lid.position.y = 0.22;
        g.add(lid);
        const pop = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05), mat(0xfef08a));
        pop.position.set(0, 0.34, 0);
        g.add(pop);
      } else if (type === 'cookie_tin') {
        const tin = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.11, 16), mat(0xf59e0b, 0.35));
        tin.position.y = 0.06;
        g.add(tin);
        const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.03, 0.04), mat(0xdc2626));
        ribbon.position.y = 0.12;
        g.add(ribbon);
      } else if (type === 'balloon') {
        const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.26, 8), mat(0xffffff));
        stick.position.y = 0.13;
        g.add(stick);
        const bal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), mat(0xf43f5e, 0.25));
        bal.position.y = 0.32;
        g.add(bal);
      } else {
        // choco_box
        const box = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.09, 0.16), mat(0x7c2d12));
        box.position.y = 0.05;
        g.add(box);
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.095, 0.03), mat(0xfbbf24));
        rib.position.y = 0.05;
        g.add(rib);
      }

      g.scale.setScalar(scale);
      return g;
    }

    function buildShopWorld() {
      // Inward-facing shell keeps the exterior transparent to the chase camera.
      const shell=new THREE.Mesh(new THREE.BoxGeometry(24,6.4,19),new THREE.MeshLambertMaterial({side:THREE.BackSide,color:0xffe4c2}));
      shell.position.set(0,3.15,1.5);scene.add(shell);
      function panel(x,y,z,w,h,d,color,lit=false){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),lit?new THREE.MeshBasicMaterial({color}):new THREE.MeshLambertMaterial({color}));m.position.set(x,y,z);scene.add(m);return m}
      for(let i=0;i<24;i++)panel(i-11.5,-.055,1.5,.993,.1,19,i%2?0xe0af80:0xeabb8f);
      for(let i=-11;i<=11;i+=2)panel(i,2.95,-7.91,.09,6,.12,0xb27a50);
      for(const y of [.48,5.55])panel(0,y,-7.85,24,.32,.18,0x17675f);
      for(const x of [-8,0,8])for(const z of [-5,1,7])panel(x,6.27,z,3.8,.08,.52,0xfff6d8,true);
      scene.add(new THREE.HemisphereLight(0xfff5dd,0xffd6af,.72));
      const brand=panel(0,4.65,-7.65,6.8,1.12,.08,0xffffff,true);
      brand.material.map=createSignTexture('그랜드 엠포리엄','#16645a','#fff7da','#edbe63');
      for(const side of [-1,1]){
        const wall=side*7;
        const poster=panel(wall,4.5,-7.62,4.3,1.28,.1,0xffffff,true);
        poster.material.map=createSignTexture(side<0?'BAO • FRIENDS':'EVERLAND • GIFTS',side<0?'#fce3db':'#daf4ee','#254e4a','#cf9855');
        for(const y of [1.4,2.65]){
          panel(wall,y,-7.49,5,.12,.72,0xaf7243);
          for(let i=-2;i<=2;i++){
            const color=[0xf5aaba,0x92ccb8,0xf2bc54,0xaba6cc,0x7db6d9][i+2];
            panel(wall+i*.86,y+.39,-7.46,.65,.65,.45,color);
            panel(wall+i*.86,y+.39,-7.22,.09,.65,.03,0xfff1cf);
            panel(wall+i*.86,y+.52,-7.217,.65,.08,.03,0xfff1cf);
          }
        }
      }
      // Entrance / Exit Double Doors (Z = 9.9, X = 0)
      // An open gate instead of a solid door blocking the third-person view.
      for(const x of [-1.7,1.7]){
        const post=new THREE.Mesh(new THREE.BoxGeometry(.18,3.4,.2),new THREE.MeshLambertMaterial({color:0x209481}));
        post.position.set(x,1.7,10); scene.add(post);
      }

      // Welcome / Exit Mat
      const matMesh = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 1.4), new THREE.MeshStandardMaterial({ color: 0x059669 }));
      matMesh.position.set(0, 0.02, 8.9);
      scene.add(matMesh);

      // Overhead Exit Sign
      const exitSign = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.6, 0.1),
        new THREE.MeshBasicMaterial({ map: createSignTexture('🚪 입구 / 출구', '#ecfdf5', '#065f46', '#10b981') })
      );
      exitSign.position.set(0, 3.6, 10);
      exitSign.scale.x=1.55;
      exitSign.rotation.y = Math.PI;
      scene.add(exitSign);

      // Exit Interactable
      interactables.push({
        mesh: matMesh,
        type: 'exit',
        label: '출구로 나가기 (영수증 확인)',
        pos: new THREE.Vector3(0, 1.5, 9.2),
        radius: 2.6
      });

      // Shopping Basket Stack near Entrance (X = 2.6, Z = 7.6)
      const basketStand = new THREE.Group();
      basketStand.position.set(2.6, 0, 7.6);
      const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.45, 0.7), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
      standBase.position.y = 0.225;
      basketStand.add(standBase);
      for (let i = 0; i < 4; i++) {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.4), new THREE.MeshStandardMaterial({ color: 0x059669 }));
        b.position.y = 0.52 + i * 0.12;
        basketStand.add(b);
      }
      scene.add(basketStand);
      addCollider(2.0, 3.2, 7.1, 8.1);

      const basketSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.42, 0.06),
        new THREE.MeshBasicMaterial({ map: createSignTexture('🧺 쇼핑 바구니', '#ecfdf5', '#065f46', '#10b981') })
      );
      basketSign.position.set(2.6, 1.45, 7.6);
      scene.add(basketSign);

      interactables.push({
        mesh: basketStand,
        type: 'basket_stack',
        label: '쇼핑 바구니 들기',
        pos: new THREE.Vector3(2.6, 0.8, 7.6),
        radius: 2.3
      });

      // 5 Display Zones
      const zoneConfigs = [
        { title: '🎀 머리띠·모자 존', x: -6.8, z: 3.0, bg: '#fdf2f8', fg: '#9d174d', border: '#ec4899', items: CATALOG.slice(0, 4) },
        { title: '🧸 인형·쿠션 존', x: -6.5, z: -4.2, bg: '#fffbeb', fg: '#92400e', border: '#f59e0b', items: CATALOG.slice(4, 8) },
        { title: '🔑 키링·소품 존', x: 0.2, z: -4.8, bg: '#ecfdf5', fg: '#065f46', border: '#10b981', items: CATALOG.slice(8, 12) },
        { title: '🍿 팝콘통·간식 존', x: 6.8, z: -3.5, bg: '#eff6ff', fg: '#1e40af', border: '#3b82f6', items: CATALOG.slice(12, 16) },
        {title:'담요·쿠션 존',x:-1.55,z:.45,bg:'#faf5ff',fg:'#63348d',border:'#ad78d9',items:CATALOG.slice(16,20)}
      ];

      zoneConfigs.forEach(zc => {
        // Display Island Table
        const table = new THREE.Mesh(
          new THREE.BoxGeometry(3.8, 0.88, 1.5),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 })
        );
        table.position.set(zc.x, 0.44, zc.z);
        scene.add(table);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(3.9, 0.08, 1.6),
          new THREE.MeshStandardMaterial({ color: zc.border })
        );
        trim.position.set(zc.x, 0.88, zc.z);
        scene.add(trim);

        addCollider(zc.x - 2.05, zc.x + 2.05, zc.z - 0.9, zc.z + 0.9);

        // Hanging Overhead Zone Sign
        const sign = new THREE.Mesh(
          new THREE.BoxGeometry(2.8, 0.65, 0.1),
          new THREE.MeshBasicMaterial({ map: createSignTexture(zc.title, zc.bg, zc.fg, zc.border) })
        );
        sign.position.set(zc.x, 3.4, zc.z);
        for(const side of [-1,1]){
          const x=zc.x+side*1.41;
          panel(x,5.55,zc.z,.032,1.6,.032,0x906d44);
          panel(x,4.68,zc.z,.48,.16,.48,0xd1984a);
          panel(x,4.56,zc.z,.39,.09,.39,0xffefbf,true);
        }
        scene.add(sign);

        // Place 4 items along the table
        zc.items.forEach((item, idx) => {
          const ix = zc.x - 1.35 + idx * 0.9;
          const iz = zc.z;
          const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.08, 14), new THREE.MeshStandardMaterial({ color: 0xffffff }));
          ped.position.set(ix, 0.96, iz);
          scene.add(ped);

          const tag=panel(ix,.77,iz+.815,.79,.215,.025,0xffffff,true);
          tag.material.map=createSignTexture(formatWon(item.price),'#fff9e9','#523325',zc.border);
          const goods = buildGoodsMesh(item.type, 1.05);
          goods.position.set(ix, 1.02, iz);
          scene.add(goods);

          interactables.push({
            mesh: goods,
            type: 'item',
            label: `${item.name} (${formatWon(item.price)}) 보기`,
            data: item,
            pos: new THREE.Vector3(ix, 1.2, iz),
            radius: 2.4
          });
        });
      });

      // Fitting Mirror Station (next to Headbands & Hats zone: X = -10.4, Z = 0.2)
      const mirrorGroup = new THREE.Group();
      mirrorGroup.position.set(-10.5, 0, 0.2);
      const mFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.5, 1.5), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.3 }));
      mFrame.position.y = 1.35;
      mirrorGroup.add(mFrame);
      const mGlass = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.2, 1.2), new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.1, metalness: 0.4 }));
      mGlass.position.y = 1.35;
      mirrorGroup.add(mGlass);
      const mRug = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.03, 20), new THREE.MeshStandardMaterial({ color: 0xfbcfe8 }));
      mRug.position.set(1.1, 0.015, 0);
      mirrorGroup.add(mRug);
      scene.add(mirrorGroup);

      const mirrorSign = new THREE.Mesh(
        new THREE.BoxGeometry(1.8, 0.5, 0.08),
        new THREE.MeshBasicMaterial({ map: createSignTexture('🪞 피팅 거울', '#fdf2f8', '#9d174d', '#ec4899') })
      );
      mirrorSign.position.set(-10.4, 2.95, 0.2);
      mirrorSign.rotation.y = Math.PI / 2;
      scene.add(mirrorSign);

      interactables.push({
        mesh: mGlass,
        type: 'mirror',
        label: '피팅 거울에서 시착하기',
        pos: new THREE.Vector3(-9.5, 1.3, 0.2),
        radius: 2.6
      });

      // Checkout Counter & Queue Zone (X = 7.4, Z = 4.2)
      const counter = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 1.0, 4.2),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.55 })
      );
      counter.position.set(7.4, 0.5, 4.2);
      scene.add(counter);
      const counterTop = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 0.08, 4.3),
        new THREE.MeshStandardMaterial({ color: 0xfef3c7 })
      );
      counterTop.position.set(7.4, 1.02, 4.2);
      scene.add(counterTop);
      addCollider(6.5, 8.3, 1.9, 6.5);

      // POS Monitor & Payment Terminal
      const posMonitor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.34, 0.06), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      posMonitor.position.set(7.35, 1.25, 3.6);
      posMonitor.rotation.y = -Math.PI / 2;
      scene.add(posMonitor);

      const payTerminal = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.28), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      payTerminal.position.set(7.05, 1.14, 4.6);
      scene.add(payTerminal);

      // Checkout Overhead Sign
      const checkoutSign = new THREE.Mesh(
        new THREE.BoxGeometry(2.6, 0.65, 0.1),
        new THREE.MeshBasicMaterial({ map: createSignTexture('💳 계산대 (CHECKOUT)', '#fffbeb', '#78350f', '#f59e0b') })
      );
      checkoutSign.position.set(7.2, 3.4, 4.2);
      checkoutSign.rotation.y = -Math.PI / 2;
      scene.add(checkoutSign);

      // Queue Stanchions (벨트 차단봉)
      [[4.6, 2.8], [4.6, 5.6], [6.0, 5.6]].forEach(([x, z]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.9, 10), new THREE.MeshStandardMaterial({ color: 0xfbbf24 }));
        post.position.set(x, 0.45, z);
        scene.add(post);
      });
      const belt = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.03), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
      belt.position.set(5.3, 0.82, 5.6);
      scene.add(belt);

      interactables.push({
        mesh: counter,
        type: 'checkout',
        label: '계산대 줄 서기 & 결제하기',
        pos: new THREE.Vector3(5.6, 1.1, 4.2),
        radius: 2.8
      });
    }

    // NPCs
    let greeterNPC, cashierNPC;
    const browsingNPCs = [];
    const queueNPCs = [];

    function buildNPCs() {
      // Greeting Cast NPC
      greeterNPC = guide.g;
      greeterNPC.position.set(-2.3, 0, 7.6);
      greeterNPC.rotation.y = 0.45;
      scene.add(greeterNPC);
      addCollider(-2.8, -1.8, 7.1, 8.1);

      // Cashier Cast NPC
      cashierNPC = buildNPC(null, true);
      cashierNPC.position.set(8.6, 0, 4.2);
      cashierNPC.rotation.y = -Math.PI / 2;
      scene.add(cashierNPC);

      // 4 Browsing Shopper NPCs
      const browserSpots = [
        { x: -9.65, z: 3.6, rot: 1.9, col: 0xec4899 },
        { x: -9.4, z: -4, rot: 1.6, col: 0x3b82f6 },
        { x: 3.25, z: -5, rot: -1.5, col: 0x8b5cf6 },
        { x: 9.7, z: -3.5, rot: -1.5, col: 0xf97316 }
      ];
      browserSpots.forEach((b, i) => {
        const npc = buildNPC(b.col, false);
        npc.position.set(b.x, 0, b.z);
        npc.rotation.y = b.rot;
        npc.userData.phase = i * 1.5;
        scene.add(npc);
        browsingNPCs.push(npc);
      });

      // 2 Waiting Queue Shopper NPCs
      const q1 = buildNPC(0x14b8a6, false);
      q1.position.set(6.0, 0, 4.2);
      q1.rotation.y = Math.PI / 2;
      q1.userData.homePos = new THREE.Vector3(6.0, 0, 4.2);
      q1.userData.leaving = false;
      scene.add(q1);

      const q2 = buildNPC(0xf43f5e, false);
      q2.position.set(5.1, 0, 4.2);
      q2.rotation.y = Math.PI / 2;
      q2.userData.homePos = new THREE.Vector3(5.1, 0, 4.2);
      q2.userData.leaving = false;
      scene.add(q2);

      queueNPCs.push(q1, q2);
    }

    // Foreground 3D Basket & Shopping Bag attached to Camera
    const fpBasketGroup = new THREE.Group();
    const fpBasketItemsGroup = new THREE.Group();
    const fpBagGroup = new THREE.Group();

    function buildForegroundProps() {
      // 3D Shopping Basket (lower-right of view)
      const bMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.5 });
      const bGold = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 });
      const bottom = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.3), bMat);
      fpBasketGroup.add(bottom);
      const front = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.025), bMat);
      front.position.set(0, 0.09, -0.14);
      fpBasketGroup.add(front);
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.025), bMat);
      back.position.set(0, 0.09, 0.14);
      fpBasketGroup.add(back);
      const left = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.3), bMat);
      left.position.set(-0.2, 0.09, 0);
      fpBasketGroup.add(left);
      const right = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.18, 0.3), bMat);
      right.position.set(0.2, 0.09, 0);
      fpBasketGroup.add(right);
      for(const z of [-.15,.15]){
        const rim = new THREE.Mesh(new THREE.BoxGeometry(.44,.025,.025), bGold);
        rim.position.set(0,.18,z);fpBasketGroup.add(rim);
      }

      fpBasketGroup.add(fpBasketItemsGroup);
      fpBasketGroup.position.set(0.42, -0.44, -0.78);
      fpBasketGroup.rotation.set(0.18, -0.25, 0);
      fpBasketGroup.visible = false;
      camera.add(fpBasketGroup);

      // 3D Everland Shopping Bag (lower-right of view)
      const bagBody = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 0.16), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }));
      fpBagGroup.add(bagBody);
      const bagStripe = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.08, 0.17), new THREE.MeshStandardMaterial({ color: 0x10b981 }));
      bagStripe.position.y = 0.04;
      fpBagGroup.add(bagStripe);
      const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 8, 14, Math.PI), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      handle.position.y = 0.18;
      fpBagGroup.add(handle);
      fpBagGroup.position.set(0.42, -0.42, -0.75);
      fpBagGroup.rotation.set(0.1, -0.3, 0);
      fpBagGroup.visible = false;
      camera.add(fpBagGroup);
    }

    function refresh3DBasketContents() {
      while (fpBasketItemsGroup.children.length > 0) {
        fpBasketItemsGroup.remove(fpBasketItemsGroup.children[0]);
      }
      const visibleItems = state.basket.slice(0, 12);
      visibleItems.forEach((item, idx) => {
        const mini = world.targets.get(item.id).mesh.clone();
        mini.scale.setScalar(.38);
        const col = idx % 3;
        const row = Math.floor(idx / 3) % 2;
        const layer = Math.floor(idx / 6);
        mini.position.set(-0.11 + col * 0.11, 0.135 + layer * 0.11, -0.05 + row * 0.1);
        mini.rotation.y = idx * 0.7;
        fpBasketItemsGroup.add(mini);
      });
    }

    function updateMirrorButtons() {
      const container = document.getElementById('mirror-item-buttons');
      const wearables = CATALOG.filter(i => i.wearable);
      container.innerHTML = wearables.map(item => {
        const active = mirrorSelectedId === item.id;
        return `
          <button onclick="setMirrorWearItem('${item.id}')" class="p-2 rounded-xl border-2 text-center transition ${active ? 'border-pink-500 bg-pink-50 shadow-sm' : 'border-stone-200 bg-white hover:bg-amber-50'}">
            <div class="text-xl">${item.emoji}</div>
            <div class="text-[11px] font-bold text-stone-800 truncate">${item.name}</div>
          </button>`;
      }).join('');
      document.getElementById('btn-mirror-add').disabled = !mirrorSelectedId;
    }

    function openMirrorModal(preselectId = null) {
      state.modalOpen = true;
      state.hasTriedMirror = true;
      const modal = document.getElementById('modal-mirror');
      modal.classList.remove('hidden');
      mirrorYaw=0;
      setMirrorWearItem(preselectId || state.wearingId || 'panda_band',!!preselectId);
    }

    // =========================================================================
    // 6. INTERACTIONS & MODALS LOGIC
    // =========================================================================
    function addItemToBasket(item) {
      if (!state.hasBasket) {
        showToast('먼저 입구 옆에서 쇼핑 바구니를 들어주세요! 🧺', '💡');
        return false;
      }
      if (state.checkedOut) {
        showToast('이미 결제를 마쳤어요! 출구로 나가 영수증을 확인해 보세요.', '🛍️');
        return false;
      }
      state.basket.push(item);
      audio.sfxAdd();
      refresh3DBasketContents();
      updateStepHUD();
      showToast(`바구니에 담았어요 · ${item.name} (${state.basket.length}개)`, item.emoji, 1800);
      return true;
    }

    function openItemModal(item) {
      state.modalOpen = true;
      state.inspectingItem = item;
      document.getElementById('item-modal-emoji').textContent = item.emoji;
      document.getElementById('item-modal-zone').textContent = item.zone;
      document.getElementById('item-modal-name').textContent = item.name;
      document.getElementById('item-modal-price').textContent = formatWon(item.price);
      document.getElementById('item-modal-desc').textContent = item.desc;
      const tryBtn = document.getElementById('btn-try-on-item');
      if (item.wearable) tryBtn.classList.remove('hidden');
      else tryBtn.classList.add('hidden');
      document.getElementById('modal-item').classList.remove('hidden');
    }

    function closeAllModals() {
      state.modalOpen = false;
      ['modal-item', 'modal-basket', 'modal-mirror', 'modal-checkout'].forEach(id => {
        document.getElementById(id).classList.add('hidden');
      });
    }

    function openBasketModal() {
      if (!state.hasBasket && state.basket.length === 0) {
        showToast('먼저 입구에서 쇼핑 바구니를 들어주세요!', '🧺');
        return;
      }
      state.modalOpen = true;
      renderBasketModal();
      document.getElementById('modal-basket').classList.remove('hidden');
    }

    function renderBasketModal() {
      const list = document.getElementById('basket-list');
      if (state.basket.length === 0) {
        list.innerHTML = `<div class="text-center text-stone-400 text-sm py-10">바구니가 비어 있어요.<br/>매장을 둘러보며 굿즈를 담아보세요!</div>`;
      } else {
        list.innerHTML = state.basket.map((item, idx) => `
          <div class="flex items-center justify-between bg-white/85 border border-stone-200 rounded-xl px-3 py-2">
            <div class="flex items-center gap-2.5">
              <span class="text-xl">${item.emoji}</span>
              <div>
                <div class="text-xs sm:text-sm font-bold text-stone-800">${item.name}</div>
                <div class="text-[11px] font-bold text-emerald-700">${formatWon(item.price)}</div>
              </div>
            </div>
            ${!state.checkedOut ? `<button onclick="removeBasketIndex(${idx})" class="text-xs font-bold px-2.5 py-1 rounded-lg bg-rose-100 hover:bg-rose-200 text-rose-700">꺼내기</button>` : ''}
          </div>
        `).join('');
      }
      const total = state.basket.reduce((s, i) => s + i.price, 0);
      document.getElementById('basket-total-price').textContent = formatWon(total);
    }

    window.removeBasketIndex = function(idx) {
      state.basket.splice(idx, 1);
      audio.sfxRemove();
      refresh3DBasketContents();
      renderBasketModal();
      updateStepHUD();
    };
    window.setMirrorWearItem = setMirrorWearItem;
    let mirrorSelectedId=null, mirrorYaw=0;
    const mirror=$('mirror-canvas'), mirrorCtx=mirror.getContext('2d');
    const fitting=new THREE.Scene(), portrait=new THREE.OrthographicCamera(-1.72,1.72,3.38,-.06,.1,12);
    portrait.position.z=6;
    fitting.background=new THREE.Color(0xffefd2);
    fitting.add(new THREE.HemisphereLight(0xffffff,0xffddbe,1));
    const key=new THREE.DirectionalLight(0xfff6ec,.52);key.position.set(-3,4,5);fitting.add(key);
    let mannequin,flat;
    const accessories=new Map();
    function dress(id){
      for(const [key,mesh] of accessories)mesh.visible=(id===key);
      hero.g.getObjectByName('cap').visible=!id;
    }
    function setMirrorWearItem(id,save=true){
      if(save&&(!id||readWear().owned.includes(id))&&!wear(id))showToast('착용 상태를 저장할 수 없어요.');
      state.wearingId=mirrorSelectedId=id;
      dress(id);
      if(id)audio.sfxSparkle();
      if(view.renderer){
        // The clone shares the bear's geometry and materials, not its walking pose.
        if(mannequin)fitting.remove(mannequin);
        mannequin=hero.g.clone();mannequin.position.set(0,.22,0);
        mannequin.visible=true;fitting.add(mannequin);
      }
      updateMirrorButtons();updateStepHUD();drawMirror();
    }
    function drawMirror(){
      const r=view.renderer;
      mirror.width=Math.round(mirror.clientWidth*1.5);mirror.height=Math.round(mirror.clientHeight*1.5);
      const s=mirror.height,x=(mirror.width-s)/2;
      if(!r){flat?.portrait(mirrorCtx,x,s,mirrorYaw);return;}
      // A cloned quaternion facing -Z may have X and Z Euler angles of π.
      mannequin.rotation.set(0,mirrorYaw,0);
      // Use the engine's single GL context, then restore the plaza before repaint.
      const edge=Math.min(view.w,view.h);
      r.setViewport(0,0,edge,edge);r.render(fitting,portrait);
      const n=Math.floor(edge*r.getPixelRatio());
      mirrorCtx.fillStyle='#ffefd2';mirrorCtx.fillRect(0,0,mirror.width,s);
      mirrorCtx.drawImage(r.domElement,0,r.domElement.height-n,n,n,x,0,s,s);
      r.setViewport(0,0,view.w,view.h);r.render(scene,view.camera);
    }
    let previousX;
    mirror.onpointerdown=e=>{mirror.setPointerCapture(e.pointerId);previousX=e.clientX;};
    mirror.onpointermove=e=>{
      if(!mirror.hasPointerCapture(e.pointerId))return;
      mirrorYaw+=(e.clientX-previousX)*.016;previousX=e.clientX;drawMirror();
    };
    window.addEventListener('resize',()=>{if(!$('modal-mirror').classList.contains('hidden'))drawMirror();},{signal});

    // Checkout Flow
    let queueTimer = null;
    function startCheckoutFlow() {
      if (state.checkedOut) {
        showToast('이미 결제를 완료했어요! 출구로 나가 영수증을 확인하세요.', '🛍️');
        return;
      }
      if (state.basket.length === 0) {
        showToast('바구니에 굿즈를 1개 이상 담은 뒤 계산대에 줄을 서주세요!', '🧺');
        return;
      }
      state.modalOpen = true;
      document.getElementById('modal-checkout').classList.remove('hidden');
      showCheckoutStage('queue');
      document.getElementById('btn-cancel-checkout').classList.remove('hidden');

      if (state.queueStage >= 2) {
        showCheckoutStage('place');
        return;
      }

      // Animate 2 waiting NPCs ahead (~2.4s each)
      state.queueStage = 1;
      document.getElementById('queue-status-text').textContent = '앞에 손님 2명 대기 중...';
      document.getElementById('queue-progress-bar').style.width = '20%';

      clearTimeout(queueTimer);
      queueTimer = setTimeout(() => {
        audio.sfxBeep();
        queueNPCs[0].visible=false;
        document.getElementById('queue-status-text').textContent = '앞에 손님 1명 대기 중...';
        document.getElementById('queue-progress-bar').style.width = '60%';

        queueTimer = setTimeout(() => {
          audio.sfxBeep();
          queueNPCs[1].visible=false;
          document.getElementById('queue-progress-bar').style.width = '100%';
          state.queueStage = 2;
          queueTimer=setTimeout(() => showCheckoutStage('place'), 500);
        }, 2300);
      }, 2300);
    }

    function showCheckoutStage(stage) {
      ['queue', 'place', 'scan', 'pay', 'bag'].forEach(s => {
        document.getElementById(`checkout-stage-${s}`).classList.toggle('hidden', s !== stage);
      });
    }

    function runBarcodeScanSequence() {
      showCheckoutStage('scan');
      document.getElementById('btn-cancel-checkout').classList.add('hidden');
      const list = document.getElementById('pos-scan-list');
      list.innerHTML = '';
      let runningTotal = 0;
      document.getElementById('pos-total-amount').textContent = '0원';
      document.getElementById('scan-status-badge').textContent = '바코드 스캔 중...';

      state.basket.forEach((item, idx) => {
        setTimeout(() => {
          audio.sfxBeep();
          runningTotal += item.price;
          const row = document.createElement('div');
          row.className = 'flex justify-between items-center py-1 border-b border-stone-100';
          row.innerHTML = `<span class="font-bold text-stone-700">${item.emoji} ${item.name}</span><span class="font-mono font-bold text-emerald-700">${formatWon(item.price)}</span>`;
          list.appendChild(row);
          list.scrollTop = list.scrollHeight;
          document.getElementById('pos-total-amount').textContent = formatWon(runningTotal);

          if (idx === state.basket.length - 1) {
            document.getElementById('scan-status-badge').textContent = '스캔 완료!';
            setTimeout(() => {
              document.getElementById('pay-total-amount').textContent = formatWon(runningTotal);
              showCheckoutStage('pay');
            }, 650);
          }
        }, (idx + 1) * 620);
      });
    }

    function showExitReceipt() {
      state.modalOpen = true;
      audio.sfxExit();
      const {day,hour}=game.park.time;
      $('receipt-date').textContent=`모의 결제 · 공원 ${day}일차 ${String(hour).padStart(2,'0')}:00`;

      // Group items by id
      const grouped = {};
      state.basket.forEach(item => {
        if (!grouped[item.id]) grouped[item.id] = { ...item, qty: 0 };
        grouped[item.id].qty++;
      });

      const itemsEl = document.getElementById('receipt-items');
      itemsEl.innerHTML = Object.values(grouped).map(g => `
        <div class="flex justify-between">
          <span>${g.emoji} ${g.name} x${g.qty}</span>
          <span class="font-bold">${formatWon(g.price * g.qty)}</span>
        </div>
      `).join('');

      const total = state.basket.reduce((s, i) => s + i.price, 0);
      document.getElementById('receipt-method').textContent = state.paymentMethod;
      document.getElementById('receipt-qty').textContent = `${state.basket.length}개`;
      document.getElementById('receipt-total').textContent = formatWon(total);
      document.getElementById('overlay-receipt').classList.remove('hidden');
    }

    function triggerInteract(t) {
      if (!state.started || state.modalOpen) return;
      if (t.type === 'basket_stack') {
        if (state.hasBasket || state.hasBag) {
          showToast('이미 쇼핑 바구니를 들고 있어요!', '🧺');
          return;
        }
        state.hasBasket = true;
        fpBasketGroup.visible = true;
        audio.sfxPickup();
        updateStepHUD();
        showToast('쇼핑 바구니를 들었어요! 이제 5개 구역을 자유롭게 구경해 보세요.', '🧺', 3500);
      } else if (t.type === 'item') {
        openItemModal(t.data);
      } else if (t.type === 'mirror') {
        openMirrorModal();
      } else if (t.type === 'checkout') {
        startCheckoutFlow();
      } else if (t.type === 'exit') {
        if (!state.hasBag) {
          showToast('아직 쇼핑 중이에요! 계산대에서 결제 후 쇼핑백을 받아 나가보세요.', '🚪');
          return;
        }
        showExitReceipt();
      }
    }

    function resetGame() {
      state.hasBasket = false;
      state.hasTriedMirror = false;
      state.wearingId = readWear().active;
      state.basket = [];
      state.checkedOut = false;
      state.hasBag = false;
      state.queueStage = 0;
      state.modalOpen = false;
      game.reset();
      dress(state.wearingId);
      $('btn-method-card').click();
      $('destination').value='';
      fpBasketGroup.visible = false;
      fpBagGroup.visible = false;
      refresh3DBasketContents();

      queueNPCs.forEach(npc => {
        npc.userData.leaving = false;
        npc.position.copy(npc.userData.homePos);
        npc.visible = true;
      });

      document.getElementById('overlay-receipt').classList.add('hidden');
      updateStepHUD();
      showToast('다시 오신 것을 환영해요! 입구에서 바구니를 챙겨주세요!', '🎡');
    }

    // UI Button Bindings
    document.getElementById('btn-start-game').addEventListener('click', () => {
      audio.init();
      state.started = true;
      document.body.classList.add('started');
      document.getElementById('overlay-title').classList.add('hidden');
      game.pause(false);
      $('clock').hidden=game.park.linked;
      $('navigation').classList.remove('hidden');
      document.getElementById('hud-steps').classList.remove('hidden');
      document.getElementById('hud-top-right').classList.remove('hidden');
      if ('ontouchstart' in window || window.innerWidth < 768) {
        document.getElementById('mobile-controls').classList.remove('hidden');
      }
      updateStepHUD();
      showToast('어서 오세요! 먼저 바구니를 들어 주세요.', '🐻', 2500);
    });

    document.getElementById('btn-mute').addEventListener('click', () => audio.toggleMute());
    document.getElementById('btn-basket-hud').addEventListener('click', openBasketModal);
    for(const id of ['btn-interact-prompt','btn-mobile-interact'])$(id).onclick=()=>game.act();

    document.getElementById('btn-close-item').addEventListener('click', closeAllModals);
    document.getElementById('btn-close-basket').addEventListener('click', closeAllModals);
    document.getElementById('btn-close-mirror').addEventListener('click', closeAllModals);
    document.getElementById('btn-cancel-checkout').addEventListener('click', () => {
      clearTimeout(queueTimer);
      state.queueStage=0;
      for(const npc of queueNPCs)npc.visible=true;
      closeAllModals();
    });

    document.getElementById('btn-add-to-basket').addEventListener('click', () => {
      if (state.inspectingItem && addItemToBasket(state.inspectingItem)) closeAllModals();
    });
    document.getElementById('btn-try-on-item').addEventListener('click', () => {
      const id = state.inspectingItem ? state.inspectingItem.id : null;
      closeAllModals();
      openMirrorModal(id);
    });

    document.getElementById('btn-mirror-add').addEventListener('click', () => {
      if (!mirrorSelectedId) return;
      const item = CATALOG.find(i => i.id === mirrorSelectedId);
      if (item) addItemToBasket(item);
    });
    document.getElementById('btn-mirror-remove').addEventListener('click', () => {
      setMirrorWearItem(null);
      showToast('시착 중이던 상품을 벗었어요.', '🪞', 1800);
    });

    document.getElementById('btn-place-basket').addEventListener('click', () => {
      audio.sfxPickup();
      runBarcodeScanSequence();
    });

    document.getElementById('btn-method-card').addEventListener('click', () => {
      state.paymentMethod = '신용카드';
      document.getElementById('btn-method-card').classList.add('border-emerald-500', 'bg-emerald-50');
      document.getElementById('btn-method-card').classList.remove('border-stone-200', 'bg-white');
      document.getElementById('btn-method-mobile').classList.remove('border-emerald-500', 'bg-emerald-50');
      document.getElementById('btn-method-mobile').classList.add('border-stone-200', 'bg-white');
    });
    document.getElementById('btn-method-mobile').addEventListener('click', () => {
      state.paymentMethod = '모바일 페이';
      document.getElementById('btn-method-mobile').classList.add('border-emerald-500', 'bg-emerald-50');
      document.getElementById('btn-method-mobile').classList.remove('border-stone-200', 'bg-white');
      document.getElementById('btn-method-card').classList.remove('border-emerald-500', 'bg-emerald-50');
      document.getElementById('btn-method-card').classList.add('border-stone-200', 'bg-white');
    });

    document.getElementById('btn-tap-terminal').addEventListener('click', () => {
      if(state.checkedOut || $('checkout-stage-pay').classList.contains('hidden'))return;
      state.checkedOut = true;
      if(!wear(state.wearingId,state.basket))showToast('이 브라우저에 구매 내역을 저장할 수 없어요.');
      state.wearingId=readWear().active;
      dress(state.wearingId);
      game.park.ride();
      audio.sfxPaySuccess();
      updateStepHUD();
      showCheckoutStage('bag');
    });

    document.getElementById('btn-take-bag').addEventListener('click', () => {
      audio.sfxBag();ParkAudio.cue('bag');
      state.hasBag = true;
      fpBasketGroup.visible = false;
      fpBagGroup.visible = true;
      closeAllModals();
      updateStepHUD();
      showToast('에버랜드 쇼핑백을 받았어요! 이제 입구/출구로 나가 영수증을 확인해 보세요.', '🛍️', 4000);
    });

    $('btn-shop-again').onclick=resetGame;
    $('btn-return').onclick=()=>game.park.quit();
    $('btn-return').hidden=parent===window;
    $('btn-view').hidden=!view.renderer;
    $('btn-view').onclick=()=>{view.toggle();world.destination=null;};
    window.addEventListener('keydown',e=>{
      if(e.repeat||!state.started||e.ctrlKey||e.metaKey||e.altKey||e.target.matches('select'))return;
      if(e.code==='KeyM')audio.toggleMute();
      if(state.modalOpen){
        if(e.code==='KeyB'&&!$('modal-basket').classList.contains('hidden'))closeAllModals();
        if(e.code!=='Escape'||!$('overlay-receipt').classList.contains('hidden'))return;
        if(!$('modal-checkout').classList.contains('hidden')){
          if(!$('btn-cancel-checkout').classList.contains('hidden'))$('btn-cancel-checkout').click();
        }else closeAllModals();
      }else if(e.code==='KeyB')openBasketModal();
      else if(e.code==='KeyC')$('btn-view').click();
    },{signal});
    signal.addEventListener('abort',()=>{
      clearTimeout(queueTimer);clearTimeout(toastTimeout);clearInterval(audio.bgmTimer);audio.ctx?.close();
    });

    buildShopWorld();buildNPCs();buildForegroundProps();
    for(const t of interactables){
      const id=t.data?.id||t.type;
      world.add({...t,id,x:t.pos.x,z:t.pos.z,range:t.radius,
        enabled:()=>state.hasBag?t.type==='exit':t.type!=='exit'&&(t.type!=='basket_stack'||!state.hasBasket),
        onUse:()=>triggerInteract(t)});
      if(t.data?.wearable){
        const hat=t.mesh.clone();hat.scale.setScalar(t.data.type==='hat_fox'?3.4:3.8);
        hat.position.set(0,t.data.type==='hat_fox'?1.56:1.38,.13);
        hat.visible=false;hero.body.add(hat);accessories.set(id,hat);
      }
    }
    dress(state.wearingId);
    // Destinations stop at clear approach points. Only E / use can take an action.
    const menu=$('destination');
    for(const type of ['basket_stack','item','mirror','checkout','exit']){
      let group;
      for(const t of world.targets.values())if(t.type===type){
        if(t.data && group?.label!==t.data.zone){
          group=document.createElement('optgroup');group.label=t.data.zone;menu.append(group);
        }
        (group||menu).append(new Option(t.data?.name||t.label,t.id));
      }
    }
    menu.onchange=()=>{
      const t=world.targets.get(menu.value);menu.value='';menu.blur();if(!t)return;
      const [dx,dz]=({mirror:[1.4,0],checkout:[-1.8,0],exit:[0,-1.6]})[t.type]||[0,1.85];
      if(world.place({x:t.x+dx,z:t.z+dz})){
        world.player.angle=Math.atan2(-dx,-dz);
        view.yaw=view.first?Math.atan2(dx,dz):0;view.pitch=view.first?.18:.57;
      }
      if(!t.enabled())showToast(state.hasBag?'쇼핑백을 들고 출구로 이동해 주세요.':t.type==='exit'?'계산 후 쇼핑백을 받아 주세요.':'이미 바구니를 들고 있어요.');
    };
    const carried=new THREE.Group();scene.add(carried);
    let lastTarget,first;
    game.update=(dt,time)=>{
      const p=world.player,walk=game.stats.moving?Math.sin(time*12):0;
      hero.g.position.set(p.x,p.y,p.z);hero.g.rotation.y=p.angle;hero.g.visible=!view.first;
      hero.body.position.y=Math.abs(walk)*.055;
      hero.feet.forEach((foot,i)=>foot.position.z=.06+(i?1:-1)*walk*.12);
      guide.body.rotation.z=.06*Math.sin(time*2.4);
      for(const npc of browsingNPCs)npc.position.y=Math.abs(Math.sin(time*2+npc.userData.phase))*.04;
      models.spin.rotation.z=time*.13;for(const c of models.cabins)c.rotation.z=-time*.13;
      models.drops.forEach(([drop,curve],i)=>drop.position.copy(curve.getPoint((time*.65+i*.17)%1)));
      const t=world.nearby();
      if(t!==lastTarget||first!==view.first){
        lastTarget=t;first=view.first;
        $('interact-label').textContent=t?.label||'';
        for(const id of ['interact-prompt','btn-mobile-interact'])$(id).classList.toggle('hidden',!t);
        $('crosshair').classList.toggle('hidden',!first);$('crosshair').classList.toggle('active',!!t);
        $('btn-view').textContent=first?'3인칭':'1인칭';
      }
      carried.position.copy(hero.g.position);carried.rotation.y=p.angle;
      for(const prop of [fpBasketGroup,fpBagGroup]){
        const bag=prop===fpBagGroup;
        prop.visible=bag?state.hasBag:state.hasBasket&&!state.hasBag;
        const parent=view.first?camera:carried;
        if(prop.parent!==parent)parent.add(prop);
        prop.scale.setScalar(view.first?Math.min(1,camera.aspect+.3):1.55);
        if(view.first)prop.position.set(Math.min(.42,.24*camera.aspect),bag?-.42:-.44,bag?-.75:-.78);
        else prop.position.set(.74,(bag?.54:.36)+Math.abs(walk)*.04,.22);
      }
    };
    view.follow(world.player);game.update(0,0);game.pause(true);
    if(!view.renderer){
      flat=await flatShop(game,models,state,CATALOG,queueNPCs,browsingNPCs,cashierNPC);
      game.drawFlat=flat.draw;
    }
    game.start();$('btn-start-game').disabled=false;
