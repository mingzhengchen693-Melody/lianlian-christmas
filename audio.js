/**
 * 纯前端浪漫圣诞八音盒与星尘交互微音效（Web Audio API，零外部依赖）
 */
export function createSoundscape() {
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  let ctx = null;
  let master = null;
  let delayNode = null;
  let playing = false;
  let muted = false;
  let ducked = false;
  let stepTimer = null;
  let stepIndex = 0;

  // 音名频率表
  const N = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00, A4: 440.00, B4: 493.88,
    C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, Fs5: 739.99, G5: 783.99, A5: 880.00, B5: 987.77,
    C6: 1046.50, D6: 1174.66, E6: 1318.51, G6: 1567.98, B6: 1975.53, D7: 2349.32
  };

  // 《We Wish You a Merry Christmas》与《Silent Night》温柔慢速八音盒循环乐句 [旋律音, 低音和弦伴奏, 拍长(秒)]
  const sequence = [
    // We Wish You a Merry Christmas (gentle music box tempo)
    [N.D5, N.G4, 0.46],
    [N.G5, null, 0.44],
    [N.G5, null, 0.23],
    [N.A5, null, 0.23],
    [N.G5, null, 0.23],
    [N.Fs5, null, 0.23],
    [N.E5, N.C4, 0.46],
    [N.E5, null, 0.46],
    [N.E5, null, 0.46],
    [N.A5, N.A4, 0.46],
    [N.A5, null, 0.23],
    [N.B5, null, 0.23],
    [N.A5, null, 0.23],
    [N.G5, null, 0.23],
    [N.Fs5, N.D4, 0.46],
    [N.D5, null, 0.46],
    [N.D5, null, 0.46],
    [N.B5, N.G4, 0.46],
    [N.B5, null, 0.23],
    [N.C6, null, 0.23],
    [N.B5, null, 0.23],
    [N.A5, null, 0.23],
    [N.G5, N.E4, 0.46],
    [N.E5, null, 0.46],
    [N.D5, null, 0.23],
    [N.D5, null, 0.23],
    [N.E5, N.C4, 0.46],
    [N.A5, N.D4, 0.46],
    [N.Fs5, null, 0.46],
    [N.G5, N.G4, 1.10],

    // Silent Night (warm bridge)
    [N.G5, N.C4, 0.68],
    [N.A5, null, 0.24],
    [N.G5, null, 0.46],
    [N.E5, N.G4, 1.15],
    [N.G5, N.C4, 0.68],
    [N.A5, null, 0.24],
    [N.G5, null, 0.46],
    [N.E5, N.G4, 1.15],
    [N.D6, N.G4, 0.85],
    [N.D6, null, 0.45],
    [N.B5, N.B4, 1.15],
    [N.C6, N.C4, 0.85],
    [N.C6, null, 0.45],
    [N.G5, N.E4, 1.25],
    [N.A5, N.F4, 0.80],
    [N.A5, null, 0.44],
    [N.C6, null, 0.62],
    [N.B5, null, 0.24],
    [N.A5, null, 0.44],
    [N.G5, N.C4, 0.66],
    [N.A5, null, 0.24],
    [N.G5, null, 0.44],
    [N.E5, N.G4, 1.35]
  ];

  function ensureContext() {
    if (!AudioCtx) return false;
    if (!ctx) {
      ctx = new AudioCtx();
      master = ctx.createGain();
      master.gain.value = 0.15;

      // 柔和延迟混响网络，模拟温暖厅堂八音盒余韵
      delayNode = ctx.createDelay(1.0);
      delayNode.delayTime.value = 0.34;
      const feedback = ctx.createGain();
      feedback.gain.value = 0.28;
      const wetFilter = ctx.createBiquadFilter();
      wetFilter.type = "lowpass";
      wetFilter.frequency.value = 2600;
      const wetGain = ctx.createGain();
      wetGain.gain.value = 0.32;

      delayNode.connect(wetFilter);
      wetFilter.connect(feedback);
      feedback.connect(delayNode);
      wetFilter.connect(wetGain);
      wetGain.connect(master);

      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return true;
  }

  function playBellNote(freq, { volume = 0.22, duration = 1.6, harmonic = 0.14, when = 0, output = master } = {}) {
    if (!ctx || muted || !freq) return;
    const t0 = Math.max(ctx.currentTime, ctx.currentTime + when);
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const env = ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, t0);

    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2, t0);
    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(harmonic, t0);
    harmGain.gain.exponentialRampToValueAtTime(0.001, t0 + Math.min(0.45, duration * 0.4));

    env.gain.setValueAtTime(0.0001, t0);
    env.gain.linearRampToValueAtTime(volume, t0 + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0008, t0 + duration);

    osc1.connect(env);
    osc2.connect(harmGain);
    harmGain.connect(env);
    env.connect(output);
    env.connect(delayNode);

    osc1.start(t0);
    osc2.start(t0);
    osc1.stop(t0 + duration + 0.05);
    osc2.stop(t0 + duration + 0.05);
  }

  function scheduleNext() {
    if (!playing || muted) return;
    const [melody, bass, gap] = sequence[stepIndex];
    playBellNote(melody, { volume: 0.24, duration: Math.max(1.2, gap * 2.1), harmonic: 0.14 });
    if (bass) {
      playBellNote(bass, { volume: 0.12, duration: 2.0, harmonic: 0.05 });
    }
    stepIndex = (stepIndex + 1) % sequence.length;
    stepTimer = setTimeout(scheduleNext, gap * 1000);
  }

  function startMusic() {
    if (!ensureContext()) return false;
    muted = false;
    if (master && ctx) {
      master.gain.setTargetAtTime(ducked ? 0.024 : 0.15, ctx.currentTime, 0.22);
    }
    if (!playing) {
      playing = true;
      scheduleNext();
    }
    return true;
  }

  function setDucking(isDucked) {
    ducked = Boolean(isDucked);
    if (!ctx || !master) return;
    if (ducked) {
      master.gain.setTargetAtTime(0.024, ctx.currentTime, 0.15);
    } else if (!muted && playing) {
      master.gain.setTargetAtTime(0.15, ctx.currentTime, 0.30);
    }
  }

  function stopMusic() {
    playing = false;
    clearTimeout(stepTimer);
    stepTimer = null;
  }

  function tryAutoStart() {
    if (muted || playing) return false;
    return startMusic();
  }

  function toggle() {
    if (!ensureContext()) return false;
    if (playing && !muted) {
      muted = true;
      stopMusic();
      if (master) master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
      return false;
    }
    return startMusic();
  }

  // 1. 接住「心愿晶雪」时清脆空灵的高音冰晶风铃琶音
  function playSnowChime() {
    if (muted || !ensureContext()) return;
    const notes = [N.C6, N.E6, N.G6, N.B6, N.D7];
    notes.forEach((f, idx) => {
      playBellNote(f, { volume: 0.16, duration: 1.45, harmonic: 0.18, when: idx * 0.065 });
    });
  }

  // 2. 拆开盲盒回忆时的暖金星光竖琴泛音上行拂弦
  function playUnbox() {
    if (muted || !ensureContext()) return;
    const notes = [N.G4, N.B4, N.D5, N.G5, N.B5, N.D6];
    notes.forEach((f, idx) => {
      playBellNote(f, { volume: 0.17, duration: 1.5, harmonic: 0.12, when: idx * 0.052 });
    });
  }

  // 3. 圣诞树散成星河时的轻盈星尘气韵滑音
  function playScatter() {
    if (muted || !ensureContext()) return;
    const notes = [N.C5, N.E5, N.G5, N.B5, N.E6];
    notes.forEach((f, idx) => {
      playBellNote(f, { volume: 0.14, duration: 1.8, harmonic: 0.09, when: idx * 0.075 });
    });
  }

  // 4. 树顶摘星汇聚爱心星云时的温暖大七和弦钟声
  function playFinale() {
    if (muted || !ensureContext()) return;
    const chord = [N.C4, N.G4, N.B4, N.E5, N.G5, N.B5, N.E6];
    chord.forEach((f, idx) => {
      playBellNote(f, { volume: 0.19, duration: 3.1, harmonic: 0.15, when: idx * 0.09 });
    });
  }

  // 5. 3D 烟花升空星笛滑音 + 璀璨钟琴散花音效
  function playFirework({ pan = 0, distance = 0.4 } = {}) {
    if (muted || !ensureContext()) return;
    const far = Math.min(1, Math.max(0, distance));
    const delay = 0.04 + 0.24 * far;
    const level = 1 - 0.55 * far;
    const panner = ctx.createStereoPanner?.();
    const output = panner || master;
    if (panner) {
      panner.pan.value = Math.max(-0.88, Math.min(0.88, pan));
      panner.connect(master);
      setTimeout(() => panner.disconnect(), 2500);
    }
    const t0 = ctx.currentTime + delay;
    const riseOsc = ctx.createOscillator();
    const riseGain = ctx.createGain();
    riseOsc.type = "sine";
    riseOsc.frequency.setValueAtTime(340, t0);
    riseOsc.frequency.exponentialRampToValueAtTime(1180, t0 + 0.26);
    riseGain.gain.setValueAtTime(0.001, t0);
    riseGain.gain.linearRampToValueAtTime(0.09 * level, t0 + 0.06);
    riseGain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.28);
    riseOsc.connect(riseGain);
    riseGain.connect(output);
    riseGain.connect(delayNode);
    riseOsc.start(t0);
    riseOsc.stop(t0 + 0.30);

    const sparkle = [N.E6, N.G6, N.B6, N.D7, N.B6, N.G6];
    sparkle.forEach((f, idx) => {
      playBellNote(f, { volume: 0.15 * level, duration: 1.35, harmonic: 0.20,
        when: delay + 0.12 + idx * 0.048, output });
    });
  }

  // 6. 拍立得拍照微光快门音效
  function playShutter() {
    if (!ensureContext()) return;
    const t0 = ctx.currentTime;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t0);
    g.gain.linearRampToValueAtTime(0.11, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.075);

    const o = ctx.createOscillator();
    o.type = "triangle";
    o.frequency.setValueAtTime(1320, t0);
    o.frequency.exponentialRampToValueAtTime(540, t0 + 0.065);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + 0.09);

    if (!muted) {
      playBellNote(N.E6, { volume: 0.14, duration: 1.1, harmonic: 0.12, when: 0.05 });
    }
  }

  // 7. 点击小兔子/棉花糖/礼盒的俏皮木琴双音叮咚声
  function playToyBounce() {
    if (muted || !ensureContext()) return;
    playBellNote(N.G5, { volume: 0.17, duration: 0.45, harmonic: 0.22, when: 0 });
    playBellNote(N.D6, { volume: 0.18, duration: 0.65, harmonic: 0.18, when: 0.08 });
  }

  // 8. 仙女棒化作流星雨/星座星桥的空灵下行风铃滑音
  function playMeteorShower() {
    if (muted || !ensureContext()) return;
    const notes = [N.D7, N.B6, N.G6, N.E6, N.C6];
    notes.forEach((f, idx) => {
      playBellNote(f, { volume: 0.14, duration: 1.4, harmonic: 0.16, when: idx * 0.068 });
    });
  }

  // 9. 吹熄许愿蜡烛时的辉煌庆典竖琴琶音
  function playWishGranted() {
    if (muted || !ensureContext()) return;
    const notes = [N.C5, N.E5, N.G5, N.B5, N.D6, N.E6, N.G6, N.B6];
    notes.forEach((f, idx) => {
      playBellNote(f, { volume: 0.18, duration: 2.2, harmonic: 0.18, when: idx * 0.07 });
    });
  }

  return {
    prepare: ensureContext,
    toggle,
    tryAutoStart,
    setDucking,
    playSnowChime,
    playUnbox,
    playScatter,
    playFinale,
    playFirework,
    playShutter,
    playToyBounce,
    playMeteorShower,
    playWishGranted,
    get enabled() { return playing && !muted; }
  };
}
