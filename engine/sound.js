// Local Web Audio score. Each document owns its clock; only preferences cross frames.
if (typeof window !== "undefined" && !window.ParkAudio)
  window.ParkAudio = (() => {
    const key = "play-everland.sound.1",
      defaults = {
        master: 80,
        music: 50,
        fx: 70,
        ambient: 40,
        voice: 80,
        mute: false,
        hide: true,
        fade: true,
      };
    const labels = {
      master: "전체 음량",
      music: "배경음악",
      fx: "효과음",
      ambient: "환경음",
      voice: "안내 음성",
    };
    const AC = window.AudioContext || window.webkitAudioContext,
      clamp = (x) => Math.max(0, Math.min(1, x));
    function load() {
      let a = { ...defaults };
      try {
        const d = JSON.parse(localStorage.getItem(key));
        for (const k in a)
          if (typeof d?.[k] === typeof a[k])
            a[k] = typeof a[k] === "boolean" ? d[k] : clamp(d[k] / 100) * 100;
      } catch {}
      return a;
    }
    let pref = load(),
      phase = "morning",
      id = location.pathname.match(/\/games\/([^/]+)/)?.[1] || "entrance",
      theme = id,
      parked = false,
      ctx,
      bus,
      track,
      noiseBuffer,
      clock,
      beat = 0,
      next = 0,
      air = 0,
      accent = 0,
      level = 0,
      lastMotion = -2,
      lastCall = -5,
      lastBeat = -5;
    const mixers = new Map(),
      muteButtons = 'button:is([id*="mute" i],#btn-sound,#btn-sound-toggle)',
      freq = (n) => 440 * 2 ** ((n - 69) / 12);
    const silent = () => pref.mute || parked || (pref.hide && document.hidden);
    function mix(c) {
      const b = {},
        lim = c.createDynamicsCompressor();
      lim.threshold.value = -12;
      lim.ratio.value = 8;
      lim.attack.value = 0.006;
      lim.release.value = 0.18;
      lim.connect(c.destination);
      b.master = c.createGain();
      b.master.connect(lim);
      for (const name of ["music", "fx", "ambient"]) {
        b[name] = c.createGain();
        b[name].connect(b.master);
      }
      mixers.set(c, b);
      apply(c, b, true);
      return b;
    }
    function apply(c, b, initial = false) {
      if (c.state === "closed") {
        mixers.delete(c);
        return;
      }
      for (const name in b) {
        const value = name === "master" && silent() ? 0 : pref[name] / 100;
        const g = b[name].gain;
        if (initial || document.hidden || pref.mute) {
          g.cancelScheduledValues(c.currentTime);
          g.value = value;
        } else g.setTargetAtTime(value, c.currentTime, 0.025);
      }
    }
    // Preserve engine-specific synths and their own envelopes without modifying browser prototypes.
    function effects(C) {
      const c = new C(),
        b = mix(c);
      return new Proxy(c, {
        get(target, k) {
          if (k === "destination") return b.fx;
          if (k === "musicBus") return b.music;
          if (k === "ambienceBus") return b.ambient;
          const v = target[k];
          return typeof v === "function" ? v.bind(target) : v;
        },
      });
    }
    function sync() {
      for (const [c, b] of mixers) apply(c, b);
      if ((silent() || !pref.voice || !pref.master) && !parked)
        window.speechSynthesis?.cancel();
      document.querySelectorAll(muteButtons).forEach((el) => {
        el.textContent = pref.mute ? "🔇" : "🔊";
        el.title = el.ariaLabel = pref.mute ? "소리 켜기" : "전체 음소거";
        el.setAttribute("aria-pressed", String(pref.mute));
      });
      document.querySelectorAll("[data-mix]").forEach((el) => {
        el.textContent = pref.mute ? "🔇" : "🎵";
      });
      document.querySelectorAll("#sound-panel input").forEach((el) => {
        if (el.type === "checkbox") el.checked = pref[el.name];
        else {
          el.value = pref[el.name];
          el.nextElementSibling.value = el.value + "%";
        }
      });
    }
    function set(k, v) {
      pref[k] = v;
      sync();
      try {
        localStorage.setItem(key, JSON.stringify(pref));
      } catch {
        const n = document.querySelector("#sound-status");
        if (n) n.textContent = "이 브라우저에서는 설정을 저장할 수 없어요.";
      }
    }
    window.addEventListener("storage", (e) => {
      if (e.key === key) {
        pref = load();
        sync();
      }
    });
    function activate() {
      if (!AC || parked || (pref.hide && document.hidden)) return;
      try {
        if (!ctx) {
          ctx = new AC();
          bus = mix(ctx);
          noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
          const data = noiseBuffer.getChannelData(0);
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
          score();
          clock = setInterval(tick, 55);
        }
        if (ctx.state === "suspended" || ctx.state === "interrupted")
          ctx.resume().catch(() => {});
      } catch {}
    }
    function envelope(src, out, t, d, v, pan = 0, attack = 0.014) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.00001, t);
      g.gain.linearRampToValueAtTime(v, t + Math.min(attack, d * 0.33));
      g.gain.exponentialRampToValueAtTime(0.00001, t + d);
      src.connect(g);
      if (pan && ctx.createStereoPanner) {
        const p = ctx.createStereoPanner();
        p.pan.value = Math.max(-1, Math.min(1, pan));
        g.connect(p);
        p.connect(out);
      } else g.connect(out);
    }
    function note(out, t, hz, d, v, w = "sine", end = hz, pan = 0, attack) {
      const o = ctx.createOscillator();
      o.type = w;
      o.frequency.setValueAtTime(hz, t);
      if (end !== hz)
        o.frequency.exponentialRampToValueAtTime(end, t + d * 0.88);
      envelope(o, out, t, d, v, pan, attack);
      o.start(t);
      o.stop(t + d + 0.01);
    }
    function hiss(out, t, hz, d, v, pan = 0) {
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter();
      src.buffer = noiseBuffer;
      src.loop = true;
      filter.type = "bandpass";
      filter.frequency.value = hz;
      filter.Q.value = 0.7;
      src.connect(filter);
      envelope(filter, out, t, d, v, pan, d * 0.18);
      src.start(t, Math.random());
      src.stop(t + d + 0.01);
    }
    // [tonic, bpm, beats per bar, instrument, signature motif]. Four eight-bar sections.
    const tracks = {
      entrance: [60, 104, 4, "brass", "02465421"],
      overview: [62, 99, 4, "flute", "42012453"],
      global: [65, 110, 4, "piano", "02425431"],
      american: [57, 120, 4, "rock", "00243425"],
      magic: [64, 96, 3, "bell", "420542"],
      european: [62, 88, 3, "organ", "024532"],
      zootopia: [60, 90, 4, "pluck", "04210241"],
      amazon: [57, 106, 4, "mallet", "02045231"],
      bumper: [60, 120, 4, "dance", "00452461"],
      carousel: [60, 96, 3, "organ", "245421"],
      ferris: [60, 76, 4, "piano", "40254120"],
      hurricane: [55, 118, 4, "rock", "00243410"],
      lostvalley: [62, 92, 4, "flute", "02432054"],
      panda: [60, 80, 4, "pluck", "40210240"],
      safari: [57, 90, 4, "mallet", "02042310"],
      shop: [65, 106, 4, "piano", "24024542"],
      "snack-global": [64, 105, 4, "bell", "02464254"],
      "snack-magic": [60, 112, 4, "mallet", "40234520"],
      "snack-zootopia": [58, 84, 4, "piano", "02414203"],
      texpress: [57, 108, 4, "rock", "02430214"],
    };
    const scale = [0, 2, 4, 5, 7, 9, 11],
      progression = [
        0, 4, 5, 3, 0, 1, 4, 4, 5, 2, 3, 0, 1, 3, 4, 0, 3, 4, 2, 5, 1, 3, 4, 4,
        0, 5, 3, 4, 1, 4, 0, 0,
      ];
    const pitch = (root, n) =>
      freq(root + scale[((n % 7) + 7) % 7] + 12 * Math.floor(n / 7));
    function score() {
      if (!ctx) return;
      const t = ctx.currentTime,
        fade = pref.fade ? 0.85 : 0.04;
      if (track) {
        const prev = track;
        prev.gain.cancelScheduledValues(t);
        prev.gain.setTargetAtTime(0, t, fade / 4);
        setTimeout(() => prev.disconnect(), fade * 1400 + 150);
      }
      track = ctx.createGain();
      track.gain.value = 0;
      track.connect(bus.music);
      track.gain.linearRampToValueAtTime(1, t + fade);
      beat = 0;
      next = t + 0.045;
      air = t + 0.2;
      accent = t + 1.6;
    }
    function barNote(t, s) {
      const [key, bpm, meter, voice, motif] = s,
        period = 60 / bpm,
        bar = Math.floor(beat / meter) % 32,
        j = beat % meter,
        part = bar >> 3;
      const root =
          key + ({ morning: 2, day: 0, sunset: -3, night: -5 }[phase] || 0),
        ch = progression[bar],
        energy = phase === "night" ? 0.66 : phase === "sunset" ? 0.82 : 1;
      const loud = ["dance", "rock", "brass"].includes(voice),
        quiet = [
          "panda",
          "safari",
          "lostvalley",
          "texpress",
          "amazon",
        ].includes(theme),
        v = (quiet ? 0.056 : 0.103) * energy;
      const hit = (n, len, vol, w = "sine", delay = 0, pan = 0) =>
        note(
          track,
          t + delay,
          pitch(root, n),
          len * period,
          vol * v,
          w,
          undefined,
          pan,
        );
      if (j === 0 || (loud && j % 2 === 0))
        hit(ch - 14, 1.75, 0.84, "triangle");
      if (j === 0 || (meter === 3 && j > 0) || (loud && j === 2)) {
        for (const k of [0, 2, 4])
          hit(
            ch + k - 7,
            meter === 3 ? 0.92 : 2.65,
            0.31,
            voice === "organ" ? "triangle" : "sine",
            k * 0.013,
            (k - 2) * 0.21,
          );
      }
      const n =
        ch +
        Number(motif[(beat + part * 2) % motif.length]) +
        (part === 2 ? 2 : 0) -
        (ch > 3 ? 7 : 0);
      if (!(bar % 4 === 3 && j === meter - 1) && (!quiet || j !== 1)) {
        const short = ["mallet", "pluck", "rock"].includes(voice);
        hit(
          n,
          short ? 0.82 : 1.68,
          1,
          voice === "flute" || voice === "bell" ? "sine" : "triangle",
        );
        if (!short)
          hit(n + 7, voice === "bell" ? 2.4 : 0.85, 0.25, "sine", 0.008, 0.26);
        if (part === 2 || phase === "night" || voice === "piano")
          hit(ch + [0, 2, 4, 2][j], 1.22, 0.42, "sine", period * 0.5, -0.36);
        if (voice === "organ" || voice === "brass")
          hit(n + 4, 0.88, 0.25, "triangle", 0.026, -0.22);
        if (voice === "bell" || voice === "mallet" || voice === "piano")
          note(
            track,
            t,
            pitch(root, n) * (voice === "piano" ? 2.01 : 3.02),
            voice === "bell" ? 0.68 : 0.16,
            v * 0.27,
            "sine",
          );
        if (voice === "rock" && j % 2 === 0)
          hit(ch - 10, 0.75, 0.48, "sawtooth", 0.008, -0.2);
        if (phase === "sunset" && j === 0)
          for (const k of [0, 4])
            note(
              track,
              t,
              pitch(root, ch + k - 7),
              period * meter,
              v * 0.37,
              "triangle",
              undefined,
              0.28,
              0.43,
            );
        if (phase === "morning" && j === meter - 1 && bar % 2 === 0)
          hit(ch + 7, 0.78, 0.23, "sine", 0.06, 0.32);
      }
      if (loud) {
        note(track, t, 125, 0.19, 0.105, "sine", 46);
        if (j % 2) hiss(track, t, 1750, 0.14, 0.105);
        hiss(track, t + period * 0.5, 6800, 0.06, 0.05);
      } else if (voice === "mallet" || voice === "pluck")
        hit(ch - 3, 0.66, 0.45, "triangle", period * 0.5, 0.3);
    }
    function ambience(t) {
      const wild = [
          "safari",
          "lostvalley",
          "panda",
          "zootopia",
          "amazon",
        ].includes(id),
        shop = id === "shop" || id.startsWith("snack-");
      const pan = Math.sin(t * 0.6) * 0.72;
      hiss(
        bus.ambient,
        t,
        shop ? 440 : phase === "night" ? 360 : 680,
        3.8,
        shop ? 0.039 : 0.062,
        pan,
      );
      if (phase === "night" && !shop) {
        for (let i = 0; i < 3; i++)
          note(
            bus.ambient,
            t + i * 0.14,
            3560,
            0.106,
            0.024,
            "sine",
            3750,
            pan,
          );
      } else if (wild || (phase === "morning" && !shop)) {
        const f = 1320 + Math.random() * 740;
        for (let i = 0; i < 2; i++)
          note(
            bus.ambient,
            t + i * 0.23,
            f + i * 170,
            0.19,
            0.045,
            "sine",
            f * 1.47,
            pan,
          );
      } else if (phase === "day" || shop) {
        for (let i = 0; i < 4; i++)
          hiss(bus.ambient, t + i * 0.34, 350 + 90 * i, 0.84, 0.054, pan);
      }
      if (["overview", "global", "european"].includes(theme)) {
        hiss(bus.ambient, t, 1450, 2.9, 0.055, -0.42);
        for (let i = 0; i < 4; i++)
          note(
            bus.ambient,
            t + 0.32 * i,
            640 + 120 * i,
            0.125,
            0.012,
            "sine",
            1180 + 140 * i,
            -0.4,
          );
      }
      if (phase === "night" && !shop && theme !== "parade")
        note(bus.ambient, t + 0.65, 1976, 0.92, 0.012, "sine", 1976, -pan);
      if (id === "snack-magic")
        for (let i = 0; i < 5; i++)
          note(
            bus.ambient,
            t + Math.random() * 0.72,
            360 + Math.random() * 190,
            0.085,
            0.055,
            "sine",
            1120,
            pan,
          );
      if (id === "snack-zootopia")
        note(bus.ambient, t, 1530, 0.36, 0.023, "sine", 1450, pan);
    }
    function tick() {
      if (!ctx || ctx.state !== "running" || silent()) return;
      const t = ctx.currentTime,
        s = tracks[theme];
      if (next < t - 0.1) next = t + 0.02;
      if (s && pref.music) {
        while (next < t + 0.16) {
          barNote(next, s);
          next += 60 / s[1];
          beat++;
        }
      }
      if (t >= air && pref.ambient) {
        ambience(t);
        air = t + 4.3 + Math.random() * 3;
      }
      if (t >= accent && pref.ambient) {
        hiss(
          bus.ambient,
          t,
          id === "amazon" ? 870 : 420,
          3.3,
          id === "amazon" ? 0.15 : 0.038,
          -0.25,
        );
        accent = t + 2.4;
      }
    }
    function change(name, p = phase) {
      if (name === theme && p === phase) return;
      theme = name;
      phase = p;
      score();
    }
    function cue(type, p = 0, v = 1) {
      if (!ctx || silent()) return;
      const t = ctx.currentTime,
        b = bus.fx,
        a = bus.ambient;
      if (type === "bag" || type === "chew") {
        for (let i = 0; i < 5; i++)
          hiss(
            b,
            t + i * 0.054,
            1900 + Math.random() * 3500,
            0.085,
            0.18 * v,
            p,
          );
        if (type === "chew")
          note(b, t, 340, 0.09, 0.09 * v, "triangle", 113, p);
      }
      if (type === "cheer" || type === "drop") {
        hiss(a, t, 930, 1.85, 0.32 * v, p);
        for (let i = 0; i < 4; i++)
          note(
            a,
            t + i * 0.07,
            365 + i * 54,
            1.25,
            0.038 * v,
            "triangle",
            type === "drop" ? 840 + i * 50 : 610 + i * 45,
            p,
            0.25,
          );
      }
      if (type === "brake") {
        hiss(b, t, 2350, 0.84, 0.23);
        note(b, t, 205, 0.48, 0.093, "triangle", 55);
      }
      if (type === "bell")
        for (let i = 0; i < 3; i++)
          note(b, t + i * 0.12, [523, 659, 784][i], 0.8, 0.093);
      if (type === "water") hiss(a, t, 540, 1.45, 0.32 * v, p);
    }
    function motion(kind, amount, pan = 0) {
      if (!ctx || silent()) return;
      const t = ctx.currentTime;
      if (t - lastMotion < 0.115) return;
      lastMotion = t;
      const v = clamp(amount);
      if (kind === "motor")
        note(
          bus.ambient,
          t,
          88 + v * 148,
          0.37,
          0.076 * v,
          "triangle",
          104 + v * 135,
          pan,
          0.07,
        );
      else if (kind === "chain" || kind === "rail") {
        const chain = kind === "chain";
        note(bus.fx, t, chain ? 228 : 110, 0.105, 0.086, "triangle", 48, pan);
        hiss(bus.fx, t, chain ? 2350 : 740, 0.115, 0.1 + v * 0.07, pan);
        if (chain) note(bus.fx, t + 0.057, 411, 0.052, 0.04, "sine", 126);
        if (level < 0.72 && v >= 0.72) cue("drop", 0.25);
        if (level > 0.32 && v < 0.32 && !chain) cue("brake");
      } else if (kind === "road") {
        hiss(bus.ambient, t, 240, 0.34, 0.106 * v, pan);
        note(bus.ambient, t, 75, 0.28, 0.037 * v, "triangle", 62);
      } else
        hiss(
          bus.ambient,
          t,
          300 + v * 920,
          0.52,
          v * (kind === "wind" ? 0.155 : 0.26),
          pan,
        );
      level = v;
    }
    function animal(kind, mesh, camera, radius = 28) {
      if (
        !ctx ||
        silent() ||
        ctx.currentTime - lastCall < 3.5 ||
        !mesh?.visible
      )
        return;
      const q = mesh.position,
        d = q.distanceTo(camera.position);
      if (d > radius) return;
      const t = (lastCall = ctx.currentTime),
        pan = camera.worldToLocal(q.clone()).x / Math.max(1, d),
        v = 1 - (0.83 * d) / radius;
      if (kind === "chew") {
        cue(kind, pan, v);
        return;
      }
      const f =
        {
          lion: 75,
          tiger: 98,
          bear: 64,
          hyena: 330,
          elephant: 245,
          flamingo: 540,
        }[kind] || 110;
      const high = f > 200;
      for (let i = 0; i < (high ? 3 : 2); i++) {
        const start = t + i * (high ? 0.22 : 0.32);
        note(
          bus.ambient,
          start,
          f * (1 + i * 0.09),
          high ? 0.34 : 0.76,
          0.13 * v,
          "triangle",
          f * (high ? 1.53 : 0.57),
          pan,
          0.06,
        );
        hiss(bus.ambient, start, high ? 1300 : 310, 0.48, 0.29 * v, pan);
      }
    }
    function parade(step, fever) {
      if (!ctx || silent()) return;
      const t = ctx.currentTime;
      lastBeat = t;
      const base =
        [60, 65, 57, 67, 60, 62, 65, 67][Math.floor(step / 4) % 8] +
        (fever ? 2 : 0);
      for (const d of [0, base % 12 === 9 || base % 12 === 2 ? 3 : 4, 7])
        note(
          bus.music,
          t,
          freq(base + d),
          0.38,
          fever ? 0.072 : 0.045,
          "triangle",
          undefined,
          (d - 3) / 10,
        );
      if (step % 2) hiss(bus.music, t, 1900, 0.12, 0.15);
      if (fever)
        note(bus.music, t + 0.25, freq(base + 12), 0.22, 0.058, "sine");
      if (step % 32 === 31) cue("cheer", -0.25, 0.55);
    }
    function speak(u) {
      if (!window.speechSynthesis || silent() || !pref.voice || !pref.master)
        return;
      u.volume = clamp((u.volume * pref.voice * pref.master) / 10000);
      speechSynthesis.speak(u);
    }
    function panel() {
      const d = document.createElement("dialog");
      d.id = "sound-panel";
      d.innerHTML = `<form method="dialog"><header>사운드 설정<button aria-label="설정 닫기">✕</button></header>${Object.entries(
        labels,
      )
        .map(
          ([k, l]) =>
            `<label>${l}<input aria-label="${l}" name="${k}" type="range" min="0" max="100"><output></output></label>`,
        )
        .join("")}${[
        ["mute", "전체 음소거"],
        ["hide", "다른 탭에서는 음소거"],
        ["fade", "음악 부드럽게 전환"],
      ]
        .map(
          ([k, l]) =>
            `<label class="switch"><input type="checkbox" name="${k}">${l}</label>`,
        )
        .join(
          "",
        )}<small id="sound-status">이 브라우저에 자동 저장됩니다.</small><button class="done">완료</button></form>`;
      document.body.append(d);
      d.oninput = (e) => {
        const el = e.target;
        set(el.name, el.type === "checkbox" ? el.checked : +el.value);
      };
      d.onkeydown = (e) => e.stopPropagation();
      d.addEventListener("click", (e) => {
        if (e.target === d) d.close();
      });
      document.querySelectorAll("[data-mix]").forEach(
        (b) =>
          (b.onclick = () => {
            activate();
            sync();
            d.showModal();
          }),
      );
      sync();
    }
    document.addEventListener("visibilitychange", () => {
      sync();
      if (!document.hidden && ctx) activate();
    });
    for (const e of ["pointerdown", "keydown", "click"])
      window.addEventListener(e, activate, true);
    window.addEventListener(
      "click",
      (e) => {
        if (e.target.closest?.(muteButtons)) {
          e.preventDefault();
          e.stopImmediatePropagation();
          set("mute", !pref.mute);
        }
      },
      true,
    );
    window.addEventListener("pagehide", (e) => {
      window.speechSynthesis?.cancel();
      parked = true;
      sync();
      if (!e.persisted) {
        clearInterval(clock);
        for (const c of mixers.keys())
          if (c.state !== "closed") c.close().catch(() => {});
      }
    });
    window.addEventListener("pageshow", (e) => {
      if (e.persisted) {
        parked = false;
        sync();
      }
    });
    function ready() {
      if (document.querySelector("[data-mix]")) panel();
      else sync();
    }
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", ready);
    else ready();
    return {
      effects,
      activate,
      change,
      cue,
      motion,
      animal,
      parade,
      speak,
      phase: (p) => change(theme, p),
      park: (v) => {
        parked = v;
        sync();
        if (!v && ctx) activate();
      },
      status: () => ({
        theme,
        phase,
        beat,
        lastBeat,
        context: ctx?.state,
        muted: silent(),
        ...pref,
      }),
    };
  })();
