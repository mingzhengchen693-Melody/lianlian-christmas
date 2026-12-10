import { createWinterScene, DEFAULT_AURORA_THEME } from "./scene.js?v=20261209-keepsakes";
import { createChristmasPrelude } from "./prelude.js?v=20261209-mobile-camera";
import { createHands } from "./hand.js?v=20261209-mobile-camera";
import { createSoundscape } from "./audio.js?v=20261209-keepsakes";

const id = name => document.getElementById(name);
const canvas = id("world");
const skyPaint = id("sky-paint");
const trailLayer = id("trail-layer");
const wishLayer = id("wish-snow-layer");
const handCursor = id("hand-cursor");

const heroBottomSig = id("hero-bottom-signature");
const handwritingCanvas = id("handwriting-canvas");
const scriptDedication = id("script-dedication");
const btnZodiac = id("btn-zodiac");
const btnTheme = id("btn-theme");
const themeLabel = id("theme-label");
const btnReplayIntro = id("btn-replay-intro");

const btnCamera = id("btn-camera");
const btnMode = id("btn-mode");
const btnWand = id("btn-wand");
const btnCandle = id("btn-candle");
const btnFirework = id("btn-firework");
const btnPolaroid = id("btn-polaroid");
const btnMusic = id("btn-music");
const btnHeart = id("btn-heart");
const btnTimerMode = id("btn-timer-mode");
const timerModeLabel = id("timer-mode-label");

const heartChargeEl = id("heart-charge");
const heartChargeRing = id("heart-charge-ring");

const wishCandleModal = id("wish-candle-modal");
const candleGlow = id("candle-glow");
const candleFlame = id("candle-flame");
const candleSmoke = id("candle-smoke");
const wishInput = id("wish-input");
const blowMeterFill = id("blow-meter-fill");
const blowStatus = id("blow-status");
const btnBlowFallback = id("btn-blow-fallback");
const btnCandleClose = id("btn-candle-close");
const letterCandleBtn = id("letter-candle-btn");

const voiceAudio = id("voice-audio");
const btnVoice = id("btn-voice");
const voiceLabel = id("voice-label");
const voiceTime = id("voice-time");

const shutterFlash = id("shutter-flash");
const polaroidModal = id("polaroid-modal");
const polaroidPreview = id("polaroid-preview");
const polaroidDownload = id("polaroid-download");
const polaroidClose = id("polaroid-close");

const haloPortal = id("halo-portal");
const haloMover = id("halo-mover");
const portalPhoto = id("portal-photo");
const portalCaption = id("portal-caption");
const portalSeries = id("portal-series");
const portalIndex = id("portal-index");
const portalTitle = id("portal-title");
const portalNote = id("portal-note");
const portalTip = id("portal-gesture-tip");
const btnFit = id("btn-fit");

const letterEl = id("letter");
const whisperToast = id("whisper-toast");
const whisperText = id("whisper-text");
const toastEl = id("toast");
const statusText = id("status-text");
const gestureGuide = id("gesture-guide");
const btnFavorite = id("btn-favorite");
const btnRelated = id("btn-related");
const nightSettings = id("night-settings");
const btnSoft = id("btn-soft");
const btnMemoryLights = id("btn-memory-lights");
const polaroidCrop = id("polaroid-crop");
const polaroidPan = id("polaroid-pan");
const polaroidSelfie = id("polaroid-selfie");
const letterActions = id("letter-actions");
const LOVE_START = new Date("2026-09-12T23:00:00+08:00");

const collections = JSON.parse(id("memory-data").textContent);
const photos = [];
collections.forEach((group, groupIndex) => {
  group.photos.forEach(item => {
    photos.push({
      ...item,
      groupIndex,
      groupLabel: group.label,
      color: group.color,
      position: item.circlePosition || item.position || group.position || "50% 50%"
    });
  });
});

const memoryPairs = [
  ["1-1", "1-3"], ["1-2", "4-2"], ["1-4", "4-3"], ["1-5", "2-3"],
  ["2-1", "2-2"], ["2-4", "2-5"], ["2-7", "2-8"],
  ["3-1", "3-4"], ["4-1", "4-6"], ["4-4", "4-8"], ["4-5", "4-7"]
];
const memoryIndices = new Map(photos.map((photo, index) =>
  [photo.src.match(/memory-([\d-]+)\./)?.[1], index]));
const relatedMemories = new Map(memoryPairs.flatMap(([a, b]) =>
  [[memoryIndices.get(a), memoryIndices.get(b)], [memoryIndices.get(b), memoryIndices.get(a)]]));
relatedMemories.set(memoryIndices.get("3-2"), memoryIndices.get("3-1"));
relatedMemories.set(memoryIndices.get("3-3"), memoryIndices.get("3-4"));
relatedMemories.set(memoryIndices.get("2-6"), memoryIndices.get("2-7"));

function readPreference(key, fallback) {
  try { return JSON.parse(localStorage.getItem("lianlian:" + key)) ?? fallback; }
  catch { return fallback; }
}

function savePreference(key, value) {
  try { localStorage.setItem("lianlian:" + key, JSON.stringify(value)); }
  catch { /* 当前浏览器禁用本地存储时，仍然保留本次访问的选择。 */ }
}

const favoriteSources = readPreference("favorites", []);
const favorites = new Set(photos.filter(photo => Array.isArray(favoriteSources) &&
  favoriteSources.includes(photo.src)).map(photo => photo.src));
const viewedThisVisit = [];
const sound = createSoundscape();
const noStage = () => {};
let stage;
try {
  stage = createWinterScene(canvas, { paused: true, onFirework: sound.playFirework });
} catch {
  stage = {
    setMood: noStage, light: noStage, rotate: noStage, setSeen: noStage, resume: noStage,
    dispose: noStage, addPortrait: noStage, crown: noStage,
    pulseAurora: noStage, pulseUnbox: noStage, setWind: noStage,
    setMemories: noStage, setZoom: noStage, addZoom: noStage,
    setHoveredShard: noStage, setActiveShard: noStage, markShardSeen: noStage,
    launchFirework: noStage, captureCanvas: () => canvas,
    startOpening: noStage, replayOpening: noStage,
    igniteCeremony: noStage, setAuroraTheme: noStage, setHeartCharge: noStage,
    triggerZodiacBridge: noStage, celebrateWish: noStage,
    setSoftLight: noStage, setReading: noStage, setMemoryLights: noStage, setQuiet: noStage,
    setFavorite: noStage, setRelatedShard: noStage, finishLetter: noStage,
    hoverTreeProp: () => false, triggerTreeProp: () => null,
    getShardScreenRect: () => null, pickShard: () => null, findNearestShard: () => null,
    projectStar: () => ({ x: innerWidth * 0.5, y: innerHeight * 0.2 }),
    starTarget: () => ({ x: innerWidth * 0.5, y: innerHeight * 0.2 })
  };
}

const branchPortrait = collections[3]?.photos?.[2];
const branchPortraitIndex = branchPortrait ? photos.findIndex(item => item.src === branchPortrait.src) : -1;
if (branchPortrait) stage.addPortrait(branchPortrait.src);
stage.setMemories(photos);
photos.forEach((photo, index) => {
  if (favorites.has(photo.src)) stage.setFavorite(index, true);
});
id("memory-total").textContent = String(photos.length);

// 状态机
let sealOpened = false;
let wandMode = false;
let mood = "tree"; // "tree" | "scatter" | "heart"
let portalOpen = false;
let currentPhotoIdx = -1;
let fitContain = false;
let cameraStatus = "off";
let cameraPoint = null;
let yaw = 0.1;
let pitch = 0;
let velYaw = 0;
let velPitch = 0;
let lastGestureAt = 0;
let lastFireworkAt = 0;
let finaleEnteredAt = 0;
let toldFireworkHint = false;
let toastTimer = null;
let whisperTimer = null;
let closeTimer = null;
let celebratedAllMemories = false;
let quiet = false;
let soft = readPreference("soft-light", false) === true;
let memoryLights = readPreference("memory-lights", false) === true;
let letterPause = 0;
let timerMode = "love"; // "love" | "xmas"
const auroraThemeList = [
  { key: "emerald", label: "🌌 极光：北极星绿" },
  { key: "rose", label: "🌸 极光：初恋樱粉" },
  { key: "sapphire", label: "💎 极光：星河深蓝" }
];
let themeIndex = auroraThemeList.findIndex(theme => theme.key === DEFAULT_AURORA_THEME);

const unlockedMemories = new Set();
const unlockedWhispers = new Set();
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const mix = (a, b, t) => a + (b - a) * t;
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

/* =========================================================
 * 1. 相恋纪念日正计时 ⇄ 圣诞倒计时
 * ========================================================= */
function getLoveElapsed() {
  const now = new Date();
  const diff = Math.max(0, Math.floor((now - LOVE_START) / 1000));
  return {
    days: Math.floor(diff / 86400),
    hours: Math.floor((diff % 86400) / 3600),
    mins: Math.floor((diff % 3600) / 60),
    secs: diff % 60
  };
}

function updateCountdown() {
  const now = new Date();
  const cdWrap = id("countdown");
  const cdMsg = id("cd-christmas-msg");

  if (timerMode === "love") {
    timerModeLabel.textContent = "♡ 9.12 23:00 相恋至今 ⇄";
    cdWrap.hidden = false;
    cdMsg.hidden = true;
    const { days, hours, mins, secs } = getLoveElapsed();
    id("cd-days").textContent = String(days).padStart(2, "0");
    id("cd-hours").textContent = String(hours).padStart(2, "0");
    id("cd-mins").textContent = String(mins).padStart(2, "0");
    id("cd-secs").textContent = String(secs).padStart(2, "0");
    return;
  }

  timerModeLabel.textContent = "✦ 距离圣诞夜倒计时 ⇄";
  const y = now.getFullYear();
  const isChristmasDay = now.getMonth() === 11 && now.getDate() === 25;
  if (isChristmasDay) {
    cdWrap.hidden = true;
    cdMsg.hidden = false;
    return;
  }
  cdWrap.hidden = false;
  cdMsg.hidden = true;

  let target = new Date(y, 11, 25, 0, 0, 0);
  if (now > target) {
    target = new Date(y + 1, 11, 25, 0, 0, 0);
  }
  const diff = Math.max(0, Math.floor((target - now) / 1000));
  id("cd-days").textContent = String(Math.floor(diff / 86400)).padStart(2, "0");
  id("cd-hours").textContent = String(Math.floor((diff % 86400) / 3600)).padStart(2, "0");
  id("cd-mins").textContent = String(Math.floor((diff % 3600) / 60)).padStart(2, "0");
  id("cd-secs").textContent = String(diff % 60).padStart(2, "0");
}
updateCountdown();
setInterval(updateCountdown, 1000);

btnTimerMode.addEventListener("click", () => {
  timerMode = timerMode === "love" ? "xmas" : "love";
  updateCountdown();
});

/* =========================================================
 * 2. 轻提示与冬日悄悄话彩蛋（8 句不重复洗牌）
 * ========================================================= */
const whispers = [
  "今年的第一片雪很轻，刚好落进我写给恋恋的冬夜里。",
  "那朵巨大的棉花糖很甜，但比不上你举起来笑时的眼睛。",
  "树下那只软乎乎的小兔子，替我记着你抱玩偶时的可爱样子。",
  "极光和星尘都会散去，但和恋恋一起做鬼脸的瞬间我一直留着。",
  "夜骑吹过绿车篮的晚风很温柔，好想再和你兜一次风。",
  "哪怕只是趴在桌上戴着耳机小睡的侧脸，也值得挂在树上发光。",
  "雪花落在掌心会化掉，可我想把和你的寻常小事写进长长的以后。",
  "不用急着长大，慢一点也没关系，树顶那颗星永远亮给你。"
];
let whisperDeck = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function tell(msg, duration = 3400) {
  clearTimeout(toastTimer);
  toastEl.textContent = msg;
  toastEl.hidden = false;
  toastTimer = setTimeout(() => { toastEl.hidden = true; }, duration);
}

function showWhisper(text) {
  clearTimeout(whisperTimer);
  whisperText.textContent = text;
  whisperToast.hidden = false;
  whisperTimer = setTimeout(() => { whisperToast.hidden = true; }, 4200);
}

/* =========================================================
 * 3. UI 渲染同步
 * ========================================================= */
const cameraLabels = {
  off: "极光亮起 · 点击或开启手势",
  requesting: "正在请求摄像头权限…",
  starting: "正在打开前置摄像头…",
  loading: "正在从本站加载手势识别…",
  ready: "手势已就绪 · 张掌漫游星海 · 捏合拖出回忆",
  denied: "摄像头权限未开启 · 可在浏览器的网站设置里允许",
  missing: "未检测到摄像头 · 可直接用鼠标/触屏漫游",
  busy: "摄像头被占用 · 可直接用鼠标/触屏漫游",
  model: "手势模型加载失败 · 可刷新后再试",
  "model-timeout": "手势模型加载超时 · 检查网络后可以重试",
  insecure: "摄像头需要 HTTPS · 请用 GitHub Pages 链接打开",
  unavailable: "当前浏览器无法使用摄像头 · 可以换系统浏览器打开",
  "permission-timeout": "等待摄像头权限超时 · 检查授权后可以重试",
  "camera-start": "没有收到摄像头画面 · 可以关闭占用摄像头的应用后重试",
  processing: "摄像头画面处理失败 · 可以重新开启手势",
  interrupted: "手势已暂停 · 可随时重新开启",
  finished: "终章已启 · 圣诞快乐"
};

function syncUI() {
  stage.setReading(mood === "heart" || portalOpen);
  document.body.dataset.reading = mood === "heart" ? "letter" : portalOpen ? "photo" : "";
  document.body.dataset.scene = mood;
  document.body.dataset.portal = portalOpen ? "open" : "closed";

  id("memory-count").textContent = String(unlockedMemories.size);
  id("whisper-count").textContent = String(unlockedWhispers.size);

  const running = hands.running;
  btnCamera.classList.toggle("is-active", running);
  btnCamera.querySelector(".dock-label").textContent = running ? "关闭手势" : "开启手势";
  id("camera-preview").hidden = !running && cameraStatus !== "loading";

  btnMode.querySelector(".dock-icon").textContent = mood === "scatter" ? "🎄" : "✦";
  btnMode.querySelector(".dock-label").textContent = mood === "scatter" ? "聚回圣诞树" : "散开星光";
  btnMode.hidden = mood === "heart";

  btnWand.classList.toggle("is-active", wandMode);
  btnWand.setAttribute("aria-pressed", String(wandMode));
  canvas.classList.toggle("is-wand", wandMode);

  btnHeart.hidden = mood === "heart";
  btnHeart.classList.toggle("ready-finale", unlockedMemories.size > 0);

  const musicOn = sound.enabled;
  btnMusic.classList.toggle("is-playing", musicOn);
  btnMusic.setAttribute("aria-pressed", String(musicOn));
  btnMusic.querySelector(".dock-label").textContent = musicOn ? "音乐开启" : "八音盒";

  letterEl.hidden = mood !== "heart";

  if (!sealOpened) {
    statusText.textContent = "给恋恋的圣诞来信在路上";
  } else if (running && cameraStatus === "ready") {
    statusText.textContent = mood === "scatter"
      ? (portalOpen ? "✊ 握拳或张掌 · 把回忆放回星海" : "移掌漫游 · 👌 捏合拖出 · ☝️ 星光画笔 · ✌️ 烟花 · 🫶 比心")
      : "🖐 张掌散星海 · ☝️ 单指写字 · ✌️ 比耶烟花 · 🫶 比心进终章";
    portalTip.textContent = "✊ 握拳或拨开相框 · 放回记忆海继续漫游";
    gestureGuide.textContent = "手势中：张掌漫游 · 捏合拖出回忆 · ☝️ 单指仙女棒 · ✌️ 烟花 · 🫶 双手比心蓄力";
  } else {
    statusText.textContent = wandMode ? "🪄 星光画笔已开启 · 在夜空写字画心" : (cameraLabels[cameraStatus] || cameraLabels.off);
    portalTip.textContent = "轻点星海或拨开相框 · 放回记忆海继续漫游";
    gestureGuide.textContent = wandMode
      ? "星光画笔：在屏幕拖动画出暖金星轨，停笔几秒后自动化作金色流星雨"
      : (mood === "scatter"
        ? "拖动漫游 360° 星海（滚轮缩放）· 点开或拖出回忆连成星座 · F 键放烟花"
        : "点点树下兔子/棉花糖/礼盒或树顶星 · 划过雪花接悄悄话 · 点击「散开星光」漫游记忆星海");
  }
}

/* =========================================================
 * 4. 金粉拖尾 & 光环波纹
 * ========================================================= */
let lastTrailAt = 0;
function spawnTrailSpark(x, y) {
  const now = performance.now();
  if (now - lastTrailAt < 30) return;
  lastTrailAt = now;
  const dot = document.createElement("span");
  dot.className = "trail-spark";
  dot.style.left = x + "px";
  dot.style.top = y + "px";
  trailLayer.appendChild(dot);
  setTimeout(() => dot.remove(), 660);
}

function spawnPinchRipple(x, y) {
  const ring = document.createElement("span");
  ring.className = "pinch-ripple";
  ring.style.left = x + "px";
  ring.style.top = y + "px";
  trailLayer.appendChild(ring);
  setTimeout(() => ring.remove(), 650);
}

/* =========================================================
 * 5. 心愿晶雪彩蛋生成与接雪交互
 * ========================================================= */
const activeWishFlakes = new Set();
const snowSvg = `
  <svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <g stroke="url(#snowGrad)" stroke-width="2.6" stroke-linecap="round">
      <line x1="32" y1="6" x2="32" y2="58"/>
      <line x1="9.5" y1="19" x2="54.5" y2="45"/>
      <line x1="54.5" y1="19" x2="9.5" y2="45"/>
      <polyline points="25,13 32,20 39,13"/>
      <polyline points="25,51 32,44 39,51"/>
      <polyline points="16,15 21,25 11,27"/>
      <polyline points="48,49 43,39 53,37"/>
      <polyline points="53,27 43,25 48,15"/>
      <polyline points="11,37 21,39 16,49"/>
    </g>
    <circle cx="32" cy="32" r="4" fill="#fff7dc"/>
    <defs>
      <linearGradient id="snowGrad" x1="8" y1="8" x2="56" y2="56">
        <stop offset="0%" stop-color="#fff4ce"/>
        <stop offset="50%" stop-color="#d4f6ff"/>
        <stop offset="100%" stop-color="#ffe09b"/>
      </linearGradient>
    </defs>
  </svg>
`;

function spawnSnowBurst(x, y) {
  for (let i = 0; i < 14; i++) {
    const dot = document.createElement("span");
    dot.className = "snow-burst-dot";
    const angle = (i / 14) * Math.PI * 2 + Math.random() * 0.3;
    const dist = 28 + Math.random() * 44;
    dot.style.left = x + "px";
    dot.style.top = y + "px";
    dot.style.background = i % 2 === 0 ? "#ffe39d" : "#bcefff";
    dot.style.boxShadow = `0 0 10px ${i % 2 === 0 ? "#ffd479" : "#9feaff"}`;
    dot.style.setProperty("--bx", `${Math.cos(angle) * dist}px`);
    dot.style.setProperty("--by", `${Math.sin(angle) * dist}px`);
    trailLayer.appendChild(dot);
    setTimeout(() => dot.remove(), 780);
  }
}

function catchWishFlake(record, cx, cy) {
  if (record.caught) return;
  record.caught = true;
  activeWishFlakes.delete(record);
  record.el.remove();

  sound.tryAutoStart();
  sound.playSnowChime();
  stage.pulseAurora();
  spawnSnowBurst(cx, cy);

  if (whisperDeck.length === 0) {
    whisperDeck = shuffle([0, 1, 2, 3, 4, 5, 6, 7]);
  }
  const idx = whisperDeck.pop();
  unlockedWhispers.add(idx);
  showWhisper(whispers[idx]);
  syncUI();
}

function spawnWishFlake() {
  if (!sealOpened || quiet || mood === "heart" || activeWishFlakes.size >= 2 || document.hidden) return;
  const el = document.createElement("button");
  el.type = "button";
  el.className = "wish-flake";
  el.setAttribute("aria-label", "接住一片心愿晶雪");
  el.innerHTML = snowSvg;

  const vw = Math.max(320, innerWidth);
  const vh = Math.max(460, innerHeight);
  const startX = vw * (0.16 + Math.random() * 0.68);
  const duration = 10500 + Math.random() * 2500;
  const swayAmp = 24 + Math.random() * 22;
  const phase = Math.random() * Math.PI * 2;

  const record = { el, x: startX, y: -44, caught: false };
  activeWishFlakes.add(record);
  wishLayer.appendChild(el);

  const onCatch = event => {
    event.stopPropagation();
    const rect = el.getBoundingClientRect();
    catchWishFlake(record, rect.left + rect.width / 2, rect.top + rect.height / 2);
  };
  el.addEventListener("pointerenter", onCatch, { once: true });
  el.addEventListener("click", onCatch, { once: true });

  const t0 = performance.now();
  function step(now) {
    if (record.caught) return;
    const p = (now - t0) / duration;
    if (p >= 1) {
      activeWishFlakes.delete(record);
      el.remove();
      return;
    }
    record.y = -48 + p * (vh + 96);
    record.x = startX + Math.sin(p * 6.5 + phase) * swayAmp;
    el.style.transform = `translate3d(${record.x}px, ${record.y}px, 0)`;
    el.style.opacity = p > 0.85 ? String((1 - p) / 0.15) : "1";
    requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}

setTimeout(spawnWishFlake, 1800);
setInterval(spawnWishFlake, 6800);

/* =========================================================
 * 6. 记忆碎片拖出、顺手点开与平滑飞回 3D 星海
 * ========================================================= */
function ringBaseSize() {
  return haloMover.offsetWidth || clamp(innerWidth * 0.31, 248, 356);
}

function portalCenter() {
  const h = innerHeight;
  const w = innerWidth;
  const cy = w <= 760 ? h * 0.41 : h <= 820 ? h * 0.46 : h * 0.43;
  return { x: w * 0.5, y: cy };
}

function setHaloTransform(x, y, scale) {
  haloPortal.style.setProperty("--hx", x + "px");
  haloPortal.style.setProperty("--hy", y + "px");
  haloPortal.style.setProperty("--hs", String(scale));
}

function preparePhotoContent(idx) {
  const item = photos[idx];
  const related = photos[relatedMemories.get(idx)];
  portalPhoto.src = item.src;
  portalPhoto.alt = item.alt;
  portalPhoto.style.objectPosition = fitContain ? item.fullPosition : item.position;
  haloPortal.classList.toggle("is-full-photo", fitContain);
  portalPhoto.classList.toggle("is-contain", fitContain || item.fitCircle === "contain");
  btnFavorite.setAttribute("aria-pressed", String(favorites.has(item.src)));
  btnFavorite.textContent = favorites.has(item.src) ? "★ 已收藏" : "☆ 收藏";
  btnRelated.hidden = !related;
  if (related) btnRelated.textContent = "接着看 · " + related.title;
  portalSeries.textContent = item.groupLabel;
  portalIndex.textContent = `✦ 回忆碎片 ${idx + 1} / ${photos.length}`;
  portalTitle.textContent = item.title;
  portalNote.textContent = item.note;
}

function resetPortalImmediate() {
  clearTimeout(closeTimer);
  clearTimeout(shardLostTimer);
  shardLostTimer = 0;
  gestureGrabbedShard = null;
  portalOpen = false;
  haloPortal.hidden = true;
  haloPortal.classList.remove("is-dragging", "is-closing", "is-waiting-hand");
  haloMover.style.opacity = "";
  portalCaption.hidden = true;
  stage.setActiveShard(null);
  stage.setRelatedShard(null);
}

function bloomShardToCenter(idx, startPoint = null) {
  if (mood === "heart") return;
  sound.tryAutoStart();
  clearTimeout(closeTimer);

  const center = portalCenter();
  haloPortal.style.setProperty("--center-y", center.y + "px");
  preparePhotoContent(idx);

  haloPortal.classList.remove("is-closing");
  haloPortal.hidden = false;
  haloMover.style.opacity = "1";

  // 若尚未进入跟手拖出态，则先从碎片在星海中的 3D 屏幕坐标起步
  if (startPoint) {
    haloPortal.classList.add("is-dragging");
    const baseSize = ringBaseSize();
    const startScale = clamp((startPoint.size || 96) / baseSize, 0.20, 0.92);
    setHaloTransform(startPoint.x, startPoint.y, startScale);
    void haloMover.offsetWidth;
  }

  haloPortal.classList.remove("is-dragging");
  setHaloTransform(center.x, center.y, 1);

  const wasNew = !unlockedMemories.has(idx);
  const willCompleteAll = wasNew && unlockedMemories.size === photos.length - 1;

  currentPhotoIdx = idx;
  if (viewedThisVisit.at(-1) !== idx) viewedThisVisit.push(idx);
  portalOpen = true;
  unlockedMemories.add(idx);

  stage.setActiveShard(idx);
  stage.setRelatedShard(relatedMemories.get(idx) ?? null);
  stage.markShardSeen(idx);
  stage.setSeen(photos[idx].groupIndex);
  stage.pulseUnbox();
  sound.playUnbox();

  portalCaption.hidden = false;
  spawnPinchRipple(center.x, center.y);

  if (willCompleteAll && !celebratedAllMemories) {
    celebratedAllMemories = true;
    tell(`✦ ${photos.length} 片星海回忆已全部拾起！随时可以点击「树顶摘星」开启圣诞信`, 4600);
  }
  syncUI();
}

function closePortalToSea() {
  if (!portalOpen && haloPortal.hidden) return;
  clearTimeout(closeTimer);

  const idx = currentPhotoIdx;
  portalOpen = false;
  portalCaption.hidden = true;
  stage.setRelatedShard(null);
  haloPortal.classList.remove("is-dragging");
  haloPortal.classList.add("is-closing");
  syncUI();

  const rect = idx >= 0 ? stage.getShardScreenRect(idx) : null;
  if (rect) {
    const targetScale = clamp(rect.size / ringBaseSize(), 0.16, 0.72);
    setHaloTransform(rect.x, rect.y, targetScale);
    haloMover.style.opacity = rect.visible ? "0.9" : "0";
  } else {
    const center = portalCenter();
    setHaloTransform(center.x, center.y, 0.18);
    haloMover.style.opacity = "0";
  }

  closeTimer = setTimeout(() => {
    haloPortal.hidden = true;
    haloPortal.classList.remove("is-closing");
    haloMover.style.opacity = "";
    stage.setActiveShard(null);
  }, 350);
}

/* =========================================================
 * 7. 模式切换、烟花、语音信笺、拍立得合成器与按钮事件
 * ========================================================= */
function pauseVoiceIfPlaying() {
  if (voiceAudio && !voiceAudio.paused) {
    voiceAudio.pause();
  }
  sound.setDucking(false);
  endLetterPause();
}

function setMood(nextMood) {
  if (mood === nextMood) return;
  if (mood === "heart") pauseVoiceIfPlaying();
  if (nextMood !== "tree") {
    clearIntroTimers();
    document.body.dataset.intro = "done";
  }
  mood = nextMood;
  if (nextMood !== "scatter") {
    resetPortalImmediate();
    stage.setHoveredShard(null);
    canvas.classList.remove("is-hover-shard", "is-pulling-shard");
  }
  stage.setMood(nextMood);

  if (nextMood === "tree" && sealOpened && document.body.dataset.intro === "done") {
    completeHandwritingImmediate();
  }
  if (nextMood === "scatter") {
    sound.tryAutoStart();
    sound.playScatter();
  }
  syncUI();
}

function triggerFinale() {
  const count = viewedThisVisit.length;
  const creditIndices = count > 3
    ? [viewedThisVisit[0], viewedThisVisit[Math.floor((count - 1) / 2)], viewedThisVisit[count - 1]]
    : viewedThisVisit;
  const lines = creditIndices.map((idx, i) => {
    const line = document.createElement("li");
    const lead = i === 0 ? "从" : i === creditIndices.length - 1 ? "最后停在" : "路过";
    line.textContent = lead + "「" + photos[idx].title + "」" + (i === 0 ? "出发" : "");
    return line;
  });
  id("night-credits-list").replaceChildren(...lines);
  id("night-credits").hidden = !lines.length;
  clearIntroTimers();
  document.body.dataset.intro = "done";
  sound.tryAutoStart();
  sound.playFinale();
  resetPortalImmediate();
  stage.setHoveredShard(null);
  canvas.classList.remove("is-hover-shard", "is-pulling-shard");
  mood = "heart";
  finaleEnteredAt = performance.now();
  stage.setMood("heart");
  stage.crown();
  handCursor.hidden = true;
  syncUI();
}

function triggerFirework(fromGesture = false) {
  sound.tryAutoStart();
  stage.launchFirework();
  if (fromGesture && !toldFireworkHint) {
    toldFireworkHint = true;
    tell("✌️ 星夜烟花为恋恋绽放");
  }
}

function endLetterPause() {
  clearTimeout(letterPause);
  letterPause = 0;
  letterEl.classList.remove("voice-finished");
  letterActions.inert = false;
}

// 语音信笺播放控制
function fmtAudioTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function syncVoiceUI() {
  if (!voiceAudio || !btnVoice) return;
  const isPlaying = !voiceAudio.paused && !voiceAudio.ended;
  btnVoice.classList.toggle("is-playing", isPlaying);
  btnVoice.setAttribute("aria-pressed", String(isPlaying));
  voiceLabel.textContent = isPlaying ? "正在播放专属语音…" : "🎙️ 听听我录给恋恋的话";
  const cur = fmtAudioTime(voiceAudio.currentTime);
  const dur = Number.isFinite(voiceAudio.duration) ? fmtAudioTime(voiceAudio.duration) : "0:00";
  voiceTime.textContent = isPlaying || voiceAudio.currentTime > 0 ? `${cur} / ${dur}` : dur;
}

if (voiceAudio && btnVoice) {
  voiceAudio.addEventListener("loadedmetadata", syncVoiceUI);
  voiceAudio.addEventListener("timeupdate", syncVoiceUI);
  voiceAudio.addEventListener("play", () => {
    endLetterPause();
    sound.setDucking(true);
    syncVoiceUI();
  });
  voiceAudio.addEventListener("pause", () => {
    sound.setDucking(false);
    syncVoiceUI();
  });
  voiceAudio.addEventListener("ended", () => {
    sound.setDucking(false);
    voiceAudio.currentTime = 0;
    syncVoiceUI();
    if (mood === "heart") {
      letterEl.classList.add("voice-finished");
      letterActions.inert = true;
      stage.finishLetter();
      letterPause = setTimeout(endLetterPause, 2000);
    }
  });
  btnVoice.addEventListener("click", () => {
    if (voiceAudio.paused) {
      voiceAudio.play().catch(() => {
        tell("语音加载中，请稍后再试一次");
      });
    } else {
      voiceAudio.pause();
    }
  });
}

let polaroidScene = null;
let polaroidFace = null;
let polaroidFrame = 0;

function freezeImage(source, width, height) {
  const copy = document.createElement("canvas");
  copy.width = width;
  copy.height = height;
  copy.getContext("2d").drawImage(source, 0, 0, width, height);
  return copy;
}

// 拍立得编辑使用按下快门时的画面，取景时树和人像停在同一瞬间。
function capturePolaroid() {
  sound.tryAutoStart();
  sound.playShutter();

  shutterFlash.hidden = soft;
  shutterFlash.style.animation = "none";
  void shutterFlash.offsetWidth;
  shutterFlash.style.animation = "";
  setTimeout(() => { shutterFlash.hidden = true; }, 430);

  const source = stage.captureCanvas();
  polaroidScene = freezeImage(source, source.width, source.height);
  const cam = id("camera");
  polaroidFace = hands.running && cam.readyState >= 2 && cam.videoWidth > 0
    ? freezeImage(cam, cam.videoWidth, cam.videoHeight) : null;
  id("polaroid-selfie-control").hidden = !polaroidFace;
  polaroidPan.value = "0";
  polaroidCrop.value = "wide";
  polaroidDownload.setAttribute("href", "#");
  polaroidModal.hidden = false;
  renderPolaroid();
}

function renderPolaroid() {
  if (!polaroidScene) return;
  const out = polaroidPreview;
  const ctx = out.getContext("2d");

  // 复古奶油暖金拍立得相纸底板
  const paperGrad = ctx.createLinearGradient(0, 0, 1080, 1340);
  paperGrad.addColorStop(0, "#fcf5e6");
  paperGrad.addColorStop(1, "#f2e2c2");
  ctx.fillStyle = paperGrad;
  ctx.fillRect(0, 0, 1080, 1340);

  ctx.strokeStyle = "rgba(210, 165, 86, 0.38)";
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, 1040, 1300);

  // 照片窗（960 × 960 居中 cover 裁切 WebGL 场景）
  const fx = 60, fy = 60, fw = 960, fh = 960;
  ctx.save();
  ctx.beginPath();
  ctx.rect(fx, fy, fw, fh);
  ctx.clip();
  ctx.fillStyle = "#04101a";
  ctx.fillRect(fx, fy, fw, fh);

  const { width, height } = polaroidScene;
  if (width > 0 && height > 0) {
    const cover = Math.max(fw / width, fh / height);
    const fit = Math.min(fw / width, fh / height);
    const scale = polaroidCrop.value === "close" ? cover * 1.23 : fit * 0.96;
    const dw = width * scale;
    const dh = height * scale;
    const shift = Number(polaroidPan.value) / 100 * Math.max(18, Math.abs(fw - dw) / 2);
    ctx.save();
    ctx.globalAlpha = 0.38;
    ctx.filter = "blur(28px)";
    ctx.drawImage(polaroidScene, fx + (fw - width * cover) / 2, fy + (fh - height * cover) / 2, width * cover, height * cover);
    ctx.restore();
    ctx.drawImage(polaroidScene, fx + (fw - dw) / 2 + shift, fy + (fh - dh) / 2, dw, dh);
  }

  // 若摄像头已开启，右下角叠印带双层金环的镜像实时自拍人像
  if (polaroidFace && polaroidSelfie.checked) {
    const pipR = 112;
    const pipCx = fx + fw - pipR - 36;
    const pipCy = fy + fh - pipR - 36;

    ctx.save();
    ctx.beginPath();
    ctx.arc(pipCx, pipCy, pipR, 0, Math.PI * 2);
    ctx.clip();
    ctx.translate(pipCx + pipR, pipCy - pipR);
    ctx.scale(-1, 1);
    const vScale = Math.max((pipR * 2) / polaroidFace.width, (pipR * 2) / polaroidFace.height);
    const vw = polaroidFace.width * vScale;
    const vh = polaroidFace.height * vScale;
    ctx.drawImage(polaroidFace, (pipR * 2 - vw) / 2, (pipR * 2 - vh) / 2, vw, vh);
    ctx.restore();

    ctx.strokeStyle = "#ffe4a0";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(pipCx, pipCy, pipR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 244, 210, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pipCx, pipCy, pipR + 10, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(182, 138, 66, 0.32)";
  ctx.lineWidth = 2;
  ctx.strokeRect(fx, fy, fw, fh);

  // 四角星芒装饰与底部纪念文字
  ctx.fillStyle = "#c99642";
  ctx.font = "30px serif";
  ctx.textAlign = "left";
  ctx.fillText("✦", 62, 1086);
  ctx.textAlign = "right";
  ctx.fillText("✧", 1018, 1086);

  ctx.fillStyle = "#4d3524";
  ctx.font = "bold 46px 'Songti SC', 'SimSun', Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Merry Christmas · 给恋恋留了一颗星", 540, 1142);

  const { days } = getLoveElapsed();
  const now = new Date();
  const dateStr = `${now.getFullYear()}.${String(now.getMonth() + 1).padStart(2, "0")}.${String(now.getDate()).padStart(2, "0")}`;
  ctx.fillStyle = "#8a6236";
  ctx.font = "28px 'PingFang SC', 'Microsoft YaHei', sans-serif";
  ctx.fillText(`♡ ♌ × ♐ · 相恋第 ${days} 天 · ${dateStr} 冬夜留念`, 540, 1215);

}

function closePolaroid() {
  polaroidModal.hidden = true;
  polaroidScene = polaroidFace = null;
  polaroidDownload.removeAttribute("href");
}

[polaroidCrop, polaroidPan, polaroidSelfie].forEach(control => {
  control.addEventListener("input", () => {
    cancelAnimationFrame(polaroidFrame);
    polaroidFrame = requestAnimationFrame(renderPolaroid);
  });
});
polaroidDownload.addEventListener("click", event => {
  if (!polaroidScene) {
    event.preventDefault();
    return;
  }
  renderPolaroid();
  polaroidDownload.href = polaroidPreview.toDataURL("image/png");
});
polaroidClose.addEventListener("click", closePolaroid);
polaroidModal.addEventListener("click", event => {
  if (event.target === polaroidModal) closePolaroid();
});

/* =========================================================
 * 7.5 五幕开屏与逐笔花体手写引擎、极光主题、双星座、仙女棒、吹烛许愿
 * ========================================================= */
const HW_W = 960;
const HW_H = 220;
const HW_SLANT = 0.26;
const HW_CENTER_Y = 116;
const HW_GRAD_LEN = HW_W * (1 + HW_SLANT * HW_SLANT);
const handwritingCtx = handwritingCanvas ? handwritingCanvas.getContext("2d") : null;

let hwInkCanvas = null;
let hwGlowCanvas = null;
let hwSlices = [];
let hwRaf = 0;
let hwSparks = [];

function prepareHandwritingBuffers() {
  if (hwInkCanvas && hwSlices.length > 0) return;

  hwInkCanvas = document.createElement("canvas");
  hwInkCanvas.width = HW_W;
  hwInkCanvas.height = HW_H;
  const inkCtx = hwInkCanvas.getContext("2d", { willReadFrequently: true });

  hwGlowCanvas = document.createElement("canvas");
  hwGlowCanvas.width = HW_W;
  hwGlowCanvas.height = HW_H;
  const glowCtx = hwGlowCanvas.getContext("2d");

  const text = "Merry Christmas";
  let fontPx = 94;
  const fontStack = `'Brush Script MT', 'Segoe Script', 'Lucida Handwriting', 'Cormorant Garamond', Georgia, serif`;
  inkCtx.font = `italic 600 ${fontPx}px ${fontStack}`;
  while (fontPx > 56 && inkCtx.measureText(text).width > 820) {
    fontPx -= 2;
    inkCtx.font = `italic 600 ${fontPx}px ${fontStack}`;
  }

  // 外层暖金柔和光晕层
  glowCtx.font = inkCtx.font;
  glowCtx.textAlign = "center";
  glowCtx.textBaseline = "middle";
  glowCtx.shadowColor = "rgba(255, 218, 138, 0.85)";
  glowCtx.shadowBlur = 24;
  glowCtx.fillStyle = "rgba(255, 232, 178, 0.50)";
  glowCtx.fillText(text, HW_W / 2, HW_CENTER_Y);

  // 主体珠光花体字形
  const fillGrad = inkCtx.createLinearGradient(0, 62, 0, 170);
  fillGrad.addColorStop(0, "#ffffff");
  fillGrad.addColorStop(0.55, "#fffaf0");
  fillGrad.addColorStop(1, "#ffebc2");
  inkCtx.textAlign = "center";
  inkCtx.textBaseline = "middle";
  inkCtx.shadowColor = "rgba(255, 240, 200, 0.65)";
  inkCtx.shadowBlur = 6;
  inkCtx.fillStyle = fillGrad;
  inkCtx.fillText(text, HW_W / 2, HW_CENTER_Y);

  // 沿斜体笔势方向扫描字形像素，构建逐笔坐标序列
  const data = inkCtx.getImageData(0, 0, HW_W, HW_H).data;
  const buckets = new Map();
  for (let x = 0; x < HW_W; x++) {
    for (let y = 0; y < HW_H; y++) {
      const a = data[(y * HW_W + x) * 4 + 3];
      if (a <= 20) continue;
      const s = Math.round(x + (y - HW_CENTER_Y) * HW_SLANT);
      let entry = buckets.get(s);
      if (!entry) {
        entry = { sumX: 0, sumY: 0, w: 0 };
        buckets.set(s, entry);
      }
      entry.sumX += x * a;
      entry.sumY += y * a;
      entry.w += a;
    }
  }

  const raw = Array.from(buckets.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([s, e]) => ({ s, x: e.sumX / e.w, y: e.sumY / e.w, isGap: false }));

  // 对相邻笔势做轻量平滑并在单词间隙插入自然过渡帧
  hwSlices = [];
  for (let i = 0; i < raw.length; i++) {
    const cur = raw[i];
    if (i > 0) {
      const prev = raw[i - 1];
      const gap = cur.s - prev.s;
      if (gap > 10) {
        const steps = Math.min(14, Math.max(4, Math.round(gap / 4)));
        for (let k = 1; k < steps; k++) {
          const frac = k / steps;
          hwSlices.push({
            s: mix(prev.s, cur.s, frac),
            x: mix(prev.x, cur.x, frac),
            y: mix(prev.y, cur.y, frac) - Math.sin(frac * Math.PI) * 14,
            isGap: true
          });
        }
      }
    }
    const prevSmooth = hwSlices[hwSlices.length - 1];
    hwSlices.push({
      s: cur.s,
      x: prevSmooth ? mix(prevSmooth.x, cur.x, 0.45) : cur.x,
      y: prevSmooth ? mix(prevSmooth.y, cur.y, 0.45) : cur.y,
      isGap: false
    });
  }
}

function drawPenNibAndSparks(ctx, x, y, drawNib, dt) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";

  if (drawNib) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 28);
    glow.addColorStop(0, "rgba(255, 255, 255, 0.98)");
    glow.addColorStop(0.28, "rgba(255, 232, 168, 0.72)");
    glow.addColorStop(0.65, "rgba(180, 228, 255, 0.28)");
    glow.addColorStop(1, "rgba(255, 220, 140, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, 28, 0, Math.PI * 2);
    ctx.fill();

    // 十字星芒笔尖
    ctx.strokeStyle = "rgba(255, 252, 238, 0.92)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x - 19, y);
    ctx.lineTo(x + 19, y);
    ctx.moveTo(x, y - 19);
    ctx.lineTo(x, y + 19);
    ctx.moveTo(x - 9, y - 9);
    ctx.lineTo(x + 9, y + 9);
    ctx.moveTo(x - 9, y + 9);
    ctx.lineTo(x + 9, y - 9);
    ctx.stroke();
  }

  for (let i = hwSparks.length - 1; i >= 0; i--) {
    const sp = hwSparks[i];
    sp.age += dt;
    if (sp.age >= sp.life) {
      hwSparks.splice(i, 1);
      continue;
    }
    sp.x += sp.vx * dt;
    sp.y += sp.vy * dt;
    sp.vy += 42 * dt;
    const alpha = Math.pow(1 - sp.age / sp.life, 1.4);
    ctx.fillStyle = `rgba(255, 236, 182, ${alpha.toFixed(3)})`;
    ctx.beginPath();
    ctx.arc(sp.x, sp.y, sp.r * (0.5 + 0.5 * alpha), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function resetHandwriting() {
  cancelAnimationFrame(hwRaf);
  hwRaf = 0;
  hwSparks = [];
  if (handwritingCtx) handwritingCtx.clearRect(0, 0, HW_W, HW_H);
  heroBottomSig.classList.remove("is-visible");
  if (scriptDedication) scriptDedication.classList.remove("is-revealed");
}

function completeHandwritingImmediate() {
  cancelAnimationFrame(hwRaf);
  hwRaf = 0;
  hwSparks = [];
  prepareHandwritingBuffers();
  if (handwritingCtx) {
    handwritingCtx.clearRect(0, 0, HW_W, HW_H);
    handwritingCtx.drawImage(hwGlowCanvas, 0, 0);
    handwritingCtx.drawImage(hwInkCanvas, 0, 0);
  }
  heroBottomSig.classList.add("is-visible");
  if (scriptDedication) scriptDedication.classList.add("is-revealed");
}

function playHandwriting(durationMs = 2650) {
  if (reducedMotion.matches || !handwritingCtx) {
    completeHandwritingImmediate();
    return;
  }
  cancelAnimationFrame(hwRaf);
  hwSparks = [];
  prepareHandwritingBuffers();
  heroBottomSig.classList.add("is-visible");
  if (scriptDedication) scriptDedication.classList.remove("is-revealed");

  const startTime = performance.now();
  let lastTick = startTime;
  let dedicationShown = false;

  function step(now) {
    const dt = Math.min((now - lastTick) / 1000, 0.05);
    lastTick = now;
    const p = clamp((now - startTime) / durationMs, 0, 1);

    handwritingCtx.clearRect(0, 0, HW_W, HW_H);
    handwritingCtx.drawImage(hwGlowCanvas, 0, 0);
    handwritingCtx.drawImage(hwInkCanvas, 0, 0);

    const idx = Math.min(hwSlices.length - 1, Math.floor(p * (hwSlices.length - 1)));
    const cur = hwSlices[idx] || { s: HW_W, x: HW_W / 2, y: HW_CENTER_Y, isGap: false };

    if (p < 0.995) {
      const cutoffS = cur.s;
      const stop0 = clamp((cutoffS - 14) / HW_GRAD_LEN, 0, 0.996);
      const stop1 = Math.max(stop0 + 0.004, clamp((cutoffS + 6) / HW_GRAD_LEN, 0.004, 1));

      handwritingCtx.save();
      handwritingCtx.globalCompositeOperation = "destination-in";
      const maskGrad = handwritingCtx.createLinearGradient(0, HW_CENTER_Y, HW_W, HW_CENTER_Y + HW_W * HW_SLANT);
      maskGrad.addColorStop(0, "rgba(0, 0, 0, 1)");
      if (stop0 > 0) maskGrad.addColorStop(stop0, "rgba(0, 0, 0, 1)");
      maskGrad.addColorStop(stop1, "rgba(0, 0, 0, 0)");
      if (stop1 < 1) maskGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
      handwritingCtx.fillStyle = maskGrad;
      handwritingCtx.fillRect(0, 0, HW_W, HW_H);
      handwritingCtx.restore();

      if (!cur.isGap) {
        const sparkN = Math.random() < 0.75 ? 2 : 1;
        for (let i = 0; i < sparkN; i++) {
          hwSparks.push({
            x: cur.x + (Math.random() - 0.5) * 4,
            y: cur.y + (Math.random() - 0.5) * 4,
            vx: -18 + (Math.random() - 0.5) * 44,
            vy: -24 + Math.random() * 20,
            r: 1.5 + Math.random() * 2.2,
            age: 0,
            life: 0.36 + Math.random() * 0.28
          });
        }
      }
    }

    if (p >= 0.95 && !dedicationShown) {
      dedicationShown = true;
      if (scriptDedication) scriptDedication.classList.add("is-revealed");
    }

    const activeNib = p < 0.99;
    drawPenNibAndSparks(handwritingCtx, cur.x, cur.y, activeNib, dt);

    if (p < 1 || hwSparks.length > 0) {
      hwRaf = requestAnimationFrame(step);
    } else {
      hwRaf = 0;
    }
  }

  hwRaf = requestAnimationFrame(step);
}

const introTimers = [];
function clearIntroTimers() {
  while (introTimers.length > 0) clearTimeout(introTimers.pop());
}

function runOpeningSequence(sleighStars = null) {
  clearIntroTimers();
  resetHandwriting();
  sealOpened = true;
  document.body.dataset.intro = "playing";

  sound.tryAutoStart();
  sound.playUnbox();
  const { impactAt, sceneDelay } = stage.startOpening(sleighStars) ?? { impactAt: 2.1, sceneDelay: 0 };
  const readyAfter = seconds => (seconds + sceneDelay) * 1000;

  // 星光触地时播放涟漪的铃音
  introTimers.push(setTimeout(() => {
    if (mood === "tree") sound.playScatter();
  }, impactAt * 1000));

  // 树顶星星亮起，接上手写祝福和烟花
  introTimers.push(setTimeout(() => {
    if (mood === "tree") sound.playSnowChime();
  }, readyAfter(5.90)));

  introTimers.push(setTimeout(() => {
    if (mood === "tree") playHandwriting(2500);
  }, readyAfter(6.30)));

  introTimers.push(setTimeout(() => {
    document.body.dataset.intro = "done";
    syncUI();
  }, readyAfter(9.1)));

  introTimers.push(setTimeout(spawnWishFlake, readyAfter(10)));
  syncUI();
}

btnReplayIntro.addEventListener("click", () => {
  if (mood !== "tree") setMood("tree");
  yaw = 0.10;
  pitch = 0;
  velYaw = velPitch = 0;
  stage.setZoom(0);
  stage.rotate(yaw, pitch);
  runOpeningSequence();
});

btnTheme.addEventListener("click", () => {
  themeIndex = (themeIndex + 1) % auroraThemeList.length;
  const t = auroraThemeList[themeIndex];
  themeLabel.textContent = t.label;
  stage.setAuroraTheme(t.key);
});

btnZodiac.addEventListener("click", () => {
  sound.tryAutoStart();
  sound.playMeteorShower();
  stage.triggerZodiacBridge();
  tell("♌ 狮子座的恋恋 × ♐ 射手座的我 · 双火象星座天生一对，星桥流星已为你点亮", 4200);
});

// 夜空「仙女棒星光手绘」+ 自动幻化金色流星雨
const paintCtx = skyPaint.getContext("2d");
let paintW = innerWidth, paintH = innerHeight, paintDpr = 1;
const strokes = [];
const paintMeteors = [];
let activeMouseStroke = null;
let activeGestureStroke = null;

function resizeSkyPaint() {
  paintW = Math.max(1, skyPaint.clientWidth || innerWidth);
  paintH = Math.max(1, skyPaint.clientHeight || innerHeight);
  paintDpr = Math.min(devicePixelRatio || 1, 2);
  skyPaint.width = Math.floor(paintW * paintDpr);
  skyPaint.height = Math.floor(paintH * paintDpr);
}
new ResizeObserver(resizeSkyPaint).observe(skyPaint);
resizeSkyPaint();

function beginPaintStroke(x, y) {
  const s = { points: [{ x, y }], endedAt: null, converted: false };
  strokes.push(s);
  return s;
}

function appendPaintPoint(stroke, x, y) {
  if (!stroke) return;
  const last = stroke.points[stroke.points.length - 1];
  if (!last || Math.hypot(x - last.x, y - last.y) >= 4) {
    stroke.points.push({ x, y });
    if (Math.random() < 0.42) spawnTrailSpark(x, y);
  }
}

function finishPaintStroke(stroke) {
  if (!stroke) return;
  stroke.endedAt = performance.now();
}

function convertStrokeToMeteors(stroke) {
  stroke.converted = true;
  if (stroke.points.length === 0) return;
  sound.playMeteorShower();
  const step = Math.max(1, Math.floor(stroke.points.length / 26));
  for (let i = 0; i < stroke.points.length; i += step) {
    const pt = stroke.points[i];
    paintMeteors.push({
      x: pt.x,
      y: pt.y,
      vx: -260 - Math.random() * 240,
      vy: 280 + Math.random() * 220,
      born: performance.now(),
      life: 1150 + Math.random() * 350,
      len: 36 + Math.random() * 36
    });
  }
}

function renderSkyPaint(now) {
  paintCtx.setTransform(paintDpr, 0, 0, paintDpr, 0, 0);
  paintCtx.clearRect(0, 0, paintW, paintH);

  // 自动关闭长时间未动作的隔空手势笔画
  if (activeGestureStroke && activeGestureStroke.lastPtAt && now - activeGestureStroke.lastPtAt > 320) {
    finishPaintStroke(activeGestureStroke);
    activeGestureStroke = null;
  }

  for (let i = strokes.length - 1; i >= 0; i--) {
    const s = strokes[i];
    if (s.endedAt && !s.converted && now - s.endedAt > 4200) {
      convertStrokeToMeteors(s);
      strokes.splice(i, 1);
      continue;
    }
    const pts = s.points;
    if (pts.length < 2) continue;

    const fade = s.endedAt ? Math.max(0, 1 - Math.max(0, (now - s.endedAt - 3600) / 600)) : 1;
    paintCtx.save();
    paintCtx.lineCap = "round";
    paintCtx.lineJoin = "round";

    // 外层暖金玫瑰辉光
    paintCtx.strokeStyle = `rgba(255, 198, 118, ${0.42 * fade})`;
    paintCtx.shadowColor = "rgba(255, 212, 130, 0.95)";
    paintCtx.shadowBlur = 16;
    paintCtx.lineWidth = 7.5;
    paintCtx.beginPath();
    paintCtx.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k < pts.length; k++) paintCtx.lineTo(pts[k].x, pts[k].y);
    paintCtx.stroke();

    // 内层香槟白金高亮芯
    paintCtx.strokeStyle = `rgba(255, 248, 224, ${0.95 * fade})`;
    paintCtx.shadowBlur = 6;
    paintCtx.lineWidth = 2.4;
    paintCtx.stroke();

    // 闪烁星芒点缀
    paintCtx.fillStyle = `rgba(255, 250, 232, ${0.92 * fade})`;
    for (let k = 0; k < pts.length; k += 8) {
      const r = 1.6 + 1.2 * Math.sin(now * 0.01 + k);
      paintCtx.beginPath();
      paintCtx.arc(pts[k].x, pts[k].y, Math.max(0.6, r), 0, Math.PI * 2);
      paintCtx.fill();
    }
    paintCtx.restore();
  }

  // 绘制由手绘转化的金色流星雨
  for (let i = paintMeteors.length - 1; i >= 0; i--) {
    const m = paintMeteors[i];
    const age = now - m.born;
    if (age >= m.life) {
      paintMeteors.splice(i, 1);
      continue;
    }
    const t = age / m.life;
    const x = m.x + m.vx * (age / 1000);
    const y = m.y + m.vy * (age / 1000);
    const mag = Math.hypot(m.vx, m.vy) || 1;
    const tx = x - (m.vx / mag) * m.len;
    const ty = y - (m.vy / mag) * m.len;
    const alpha = Math.sin(t * Math.PI);

    const grad = paintCtx.createLinearGradient(tx, ty, x, y);
    grad.addColorStop(0, "rgba(255, 224, 155, 0)");
    grad.addColorStop(1, `rgba(255, 246, 214, ${alpha})`);
    paintCtx.strokeStyle = grad;
    paintCtx.lineWidth = 2.6;
    paintCtx.lineCap = "round";
    paintCtx.beginPath();
    paintCtx.moveTo(tx, ty);
    paintCtx.lineTo(x, y);
    paintCtx.stroke();

    paintCtx.fillStyle = `rgba(255, 250, 232, ${alpha})`;
    paintCtx.beginPath();
    paintCtx.arc(x, y, 2.2, 0, Math.PI * 2);
    paintCtx.fill();
  }

  requestAnimationFrame(renderSkyPaint);
}
requestAnimationFrame(renderSkyPaint);

btnWand.addEventListener("click", () => {
  wandMode = !wandMode;
  if (wandMode) tell("🪄 星光画笔已开启！在夜空写下名字或画颗心吧");
  syncUI();
});

// 吹气许愿蜡烛控制（麦克风气流检测 + 按钮兜底）
let micStream = null;
let micAudioCtx = null;
let micRaf = 0;
let candleOut = false;
let blowAccumulator = 0;

function stopMicListener() {
  cancelAnimationFrame(micRaf);
  micRaf = 0;
  if (micStream) {
    micStream.getTracks().forEach(t => t.stop());
    micStream = null;
  }
  if (micAudioCtx) {
    micAudioCtx.close().catch(() => {});
    micAudioCtx = null;
  }
}

function extinguishCandle() {
  if (candleOut) return;
  candleOut = true;
  stopMicListener();
  candleFlame.classList.add("is-out");
  candleGlow.style.opacity = "0";
  candleSmoke.hidden = false;
  blowMeterFill.style.width = "100%";

  const wishText = wishInput.value.trim();
  blowStatus.textContent = wishText
    ? `✨ 已收下你的心愿：「${wishText}」`
    : "✨ 烛火已熄，满天流星正替恋恋实现心愿…";

  sound.tryAutoStart();
  sound.playWishGranted();

  setTimeout(() => {
    wishCandleModal.hidden = true;
    stage.celebrateWish();
    tell(wishText ? `🕯️ 愿恋恋「${wishText}」的心愿成真！` : "🕯️ 星愿已送往狮子与射手座的夜空！", 4800);
  }, 900);
}

async function openWishCandle() {
  candleOut = false;
  blowAccumulator = 0;
  candleFlame.classList.remove("is-out");
  candleFlame.style.transform = "";
  candleGlow.style.opacity = "1";
  candleSmoke.hidden = true;
  blowMeterFill.style.width = "0%";
  blowStatus.textContent = "对着麦克风轻轻吹一口气，或点击下方按钮吹熄";
  wishCandleModal.hidden = false;

  if (!navigator.mediaDevices?.getUserMedia) return;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
    if (wishCandleModal.hidden || candleOut) {
      stream.getTracks().forEach(t => t.stop());
      return;
    }
    micStream = stream;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    micAudioCtx = new AudioCtx();
    const src = micAudioCtx.createMediaStreamSource(stream);
    const analyser = micAudioCtx.createAnalyser();
    analyser.fftSize = 256;
    src.connect(analyser);
    const buf = new Uint8Array(analyser.frequencyBinCount);

    blowStatus.textContent = "🎙️ 麦克风已准备就绪，轻轻吹一口气吹灭烛火吧";

    const tickMic = () => {
      if (wishCandleModal.hidden || candleOut) return;
      analyser.getByteFrequencyData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) sum += buf[i];
      const avg = sum / buf.length;
      const level = clamp((avg - 24) / 48, 0, 1);

      if (level > 0.12) {
        const tilt = (Math.random() - 0.5) * 18 - level * 20;
        const scaleY = clamp(1 - level * 0.42, 0.52, 1.05);
        candleFlame.style.transform = `rotate(${tilt}deg) scaleY(${scaleY})`;
        blowAccumulator = Math.min(100, blowAccumulator + level * 6.5);
      } else {
        candleFlame.style.transform = "";
        blowAccumulator = Math.max(0, blowAccumulator - 0.6);
      }
      blowMeterFill.style.width = `${Math.round(blowAccumulator)}%`;
      if (blowAccumulator >= 100) {
        extinguishCandle();
        return;
      }
      micRaf = requestAnimationFrame(tickMic);
    };
    micRaf = requestAnimationFrame(tickMic);
  } catch {
    blowStatus.textContent = "未开启麦克风也没关系，直接点击下方按钮吹熄许愿";
  }
}

function closeWishCandle() {
  stopMicListener();
  wishCandleModal.hidden = true;
}

btnCandle.addEventListener("click", openWishCandle);
letterCandleBtn.addEventListener("click", openWishCandle);
btnBlowFallback.addEventListener("click", extinguishCandle);
btnCandleClose.addEventListener("click", closeWishCandle);
wishCandleModal.addEventListener("click", event => {
  if (event.target === wishCandleModal) closeWishCandle();
});

btnMode.addEventListener("click", () => {
  sound.tryAutoStart();
  setMood(mood === "scatter" ? "tree" : "scatter");
});

btnFirework.addEventListener("click", () => {
  triggerFirework(false);
});

btnPolaroid.addEventListener("click", () => {
  capturePolaroid();
});

btnMusic.addEventListener("click", () => {
  sound.toggle();
  syncUI();
});

btnHeart.addEventListener("click", () => {
  triggerFinale();
});

btnFit.addEventListener("click", event => {
  event.stopPropagation();
  fitContain = !fitContain;
  btnFit.setAttribute("aria-pressed", String(fitContain));
  btnFit.textContent = fitContain ? "⤢ 圆框满铺" : "⤢ 完整比例";
  if (currentPhotoIdx >= 0) preparePhotoContent(currentPhotoIdx);
});

btnFavorite.addEventListener("click", () => {
  if (!portalOpen) return;
  const { src } = photos[currentPhotoIdx];
  const add = !favorites.has(src);
  if (add) favorites.add(src);
  else favorites.delete(src);
  stage.setFavorite(currentPhotoIdx, add);
  btnFavorite.setAttribute("aria-pressed", String(add));
  btnFavorite.textContent = add ? "★ 已收藏" : "☆ 收藏";
  savePreference("favorites", [...favorites]);
});

btnRelated.addEventListener("click", () => {
  if (!portalOpen) return;
  const index = relatedMemories.get(currentPhotoIdx);
  if (index == null) return;
  const point = stage.getShardScreenRect(index);
  bloomShardToCenter(index, point?.visible ? point : null);
});

function applyNightSettings() {
  document.body.dataset.softLight = String(soft);
  btnSoft.setAttribute("aria-pressed", String(soft));
  btnMemoryLights.setAttribute("aria-pressed", String(memoryLights));
  stage.setSoftLight(soft);
  stage.setMemoryLights(memoryLights);
}

function setQuiet(value) {
  quiet = value;
  stage.setQuiet(quiet);
  if (quiet) {
    setMood("tree");
    nightSettings.open = false;
    yaw = 0.1;
    pitch = velYaw = velPitch = 0;
    stage.rotate(yaw, pitch);
  }
  document.body.dataset.quiet = String(quiet);
  id("btn-exit-quiet").hidden = !quiet;
  (quiet ? id("btn-exit-quiet") : nightSettings.querySelector("summary")).focus({ preventScroll: true });
}

btnSoft.addEventListener("click", () => {
  soft = !soft;
  savePreference("soft-light", soft);
  applyNightSettings();
});
btnMemoryLights.addEventListener("click", () => {
  memoryLights = !memoryLights;
  savePreference("memory-lights", memoryLights);
  applyNightSettings();
  if (memoryLights) tell("棉花糖的奶白、宝可梦袋子的蓝、夜骑车篮的绿，都亮在这一串灯里。", 4600);
});
id("btn-quiet").addEventListener("click", () => setQuiet(true));
id("btn-exit-quiet").addEventListener("click", () => setQuiet(false));
applyNightSettings();

id("replay").addEventListener("click", () => {
  yaw = 0.1;
  pitch = 0;
  velYaw = velPitch = 0;
  stage.setZoom(0);
  stage.rotate(yaw, pitch);
  setMood("tree");
});

id("revisit-scatter").addEventListener("click", () => {
  setMood("scatter");
});

/* =========================================================
 * 8. 360° 惯性星海漫游 + 滚轮/双指缩放 + 物理拖出/点开指针机
 * ========================================================= */
let roamDrag = null;
let shardPull = null;
let portalDrag = null;
let prevPointer = null;
const activePointers = new Map();
let pinchGap = null;

function beginShardPull(hit, clientX, clientY, pointerId) {
  if (portalOpen) {
    resetPortalImmediate();
  }
  const baseSize = ringBaseSize();
  shardPull = {
    pointerId,
    index: hit.index,
    startX: clientX,
    startY: clientY,
    originX: hit.x,
    originY: hit.y,
    originSize: hit.size,
    baseSize,
    moved: false
  };
}

function updateShardPull(clientX, clientY) {
  if (!shardPull) return;
  const dx = clientX - shardPull.startX;
  const dy = clientY - shardPull.startY;
  const dist = Math.hypot(dx, dy);

  if (!shardPull.moved && dist > 6) {
    shardPull.moved = true;
    clearTimeout(closeTimer);
    preparePhotoContent(shardPull.index);
    stage.setActiveShard(shardPull.index);
    haloPortal.classList.remove("is-closing");
    haloPortal.classList.add("is-dragging");
    haloPortal.hidden = false;
    haloMover.style.opacity = "1";
    portalCaption.hidden = true;
    canvas.classList.add("is-pulling-shard");
  }

  if (shardPull.moved) {
    const pullDist = Math.hypot(clientX - shardPull.originX, clientY - shardPull.originY);
    const baseScale = clamp(shardPull.originSize / shardPull.baseSize, 0.22, 0.85);
    const s = clamp(baseScale + pullDist / 340, baseScale, 0.92);
    setHaloTransform(clientX, clientY, s);
    spawnTrailSpark(clientX, clientY);
  }
}

function endShardPull() {
  if (!shardPull) return;
  const pull = shardPull;
  shardPull = null;
  canvas.classList.remove("is-pulling-shard");

  if (pull.moved) {
    // 已经从记忆海拖出，松手即弹性绽放到中央并显示文字
    bloomShardToCenter(pull.index, null);
  } else {
    // 顺手轻点：从该碎片所在 3D 屏幕坐标飞入中央绽放
    bloomShardToCenter(pull.index, {
      x: pull.originX,
      y: pull.originY,
      size: pull.originSize
    });
  }
}

// 在已打开的相框上按住拖动拨开 -> 放回记忆海
haloMover.addEventListener("pointerdown", event => {
  if (event.button !== 0 || event.target.closest("#btn-fit")) return;
  event.stopPropagation();
  const c = portalCenter();
  portalDrag = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    centerX: c.x,
    centerY: c.y,
    moved: false
  };
  haloMover.setPointerCapture(event.pointerId);
});

haloMover.addEventListener("pointermove", event => {
  if (!portalDrag || event.pointerId !== portalDrag.pointerId) return;
  const dx = event.clientX - portalDrag.startX;
  const dy = event.clientY - portalDrag.startY;
  if (!portalDrag.moved && Math.hypot(dx, dy) > 6) {
    portalDrag.moved = true;
    haloPortal.classList.add("is-dragging");
    portalCaption.hidden = true;
  }
  if (portalDrag.moved) {
    const dist = Math.hypot(dx, dy);
    const scale = clamp(1 - dist / 460, 0.45, 1);
    setHaloTransform(portalDrag.centerX + dx, portalDrag.centerY + dy, scale);
    spawnTrailSpark(portalDrag.centerX + dx, portalDrag.centerY + dy);
  }
});

function releasePortalDrag(event) {
  if (!portalDrag || event.pointerId !== portalDrag.pointerId) return;
  const dx = event.clientX - portalDrag.startX;
  const dy = event.clientY - portalDrag.startY;
  const dist = Math.hypot(dx, dy);
  portalDrag = null;
  haloPortal.classList.remove("is-dragging");

  if (dist > 68) {
    closePortalToSea();
  } else {
    const c = portalCenter();
    setHaloTransform(c.x, c.y, 1);
    portalCaption.hidden = false;
  }
}
haloMover.addEventListener("pointerup", releasePortalDrag);
haloMover.addEventListener("pointercancel", releasePortalDrag);

// 画布指针交互（星海拾取拖出 + 空白处直接 360° 漫游 + 双指缩放）
canvas.addEventListener("pointerdown", event => {
  if (quiet) return;
  if (event.button !== 0 && event.pointerType === "mouse") return;
  sound.tryAutoStart();
  syncUI();

  activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  if (activePointers.size === 2) {
    shardPull = null;
    roamDrag = null;
    const pts = Array.from(activePointers.values());
    pinchGap = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    return;
  }

  // 星光画笔模式优先捕获绘制
  if (wandMode && event.button === 0) {
    activeMouseStroke = beginPaintStroke(event.clientX, event.clientY);
    canvas.setPointerCapture(event.pointerId);
    return;
  }

  // 散开星海态先检测是否点中某枚 3D 记忆碎片
  if (mood === "scatter") {
    const hit = stage.pickShard(event.clientX, event.clientY);
    if (hit) {
      beginShardPull(hit, event.clientX, event.clientY, event.pointerId);
      canvas.setPointerCapture(event.pointerId);
      return;
    }
    // 点击空白星海时，若当前有打开相框，先顺滑放回星海，同时无缝进入拖拽漫游
    if (portalOpen) {
      closePortalToSea();
    }
  }

  velYaw = velPitch = 0;
  roamDrag = { id: event.pointerId, startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY, moved: false };
  canvas.setPointerCapture(event.pointerId);
});

window.addEventListener("pointermove", event => {
  const w = Math.max(1, innerWidth);
  const h = Math.max(1, innerHeight);
  const nx = event.clientX / w;
  const ny = event.clientY / h;
  const vx = prevPointer ? (event.clientX - prevPointer.x) / 40 : 0;
  const vy = prevPointer ? (event.clientY - prevPointer.y) / 40 : 0;
  prevPointer = { x: event.clientX, y: event.clientY };

  stage.setWind(nx, ny, vx, vy);
  if (mood === "scatter" && !shardPull && !roamDrag) {
    spawnTrailSpark(event.clientX, event.clientY);
  }

  if (activePointers.has(event.pointerId)) {
    activePointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
  }

  // 双指景深缩放
  if (activePointers.size === 2 && mood === "scatter") {
    const pts = Array.from(activePointers.values());
    const nextGap = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    if (pinchGap !== null) {
      stage.addZoom((pinchGap - nextGap) * 0.024);
    }
    pinchGap = nextGap;
    return;
  }

  if (shardPull && event.pointerId === shardPull.pointerId) {
    updateShardPull(event.clientX, event.clientY);
    return;
  }

  if (activeMouseStroke) {
    appendPaintPoint(activeMouseStroke, event.clientX, event.clientY);
    return;
  }

  if (roamDrag && event.pointerId === roamDrag.id) {
    const dx = event.clientX - roamDrag.x;
    const dy = event.clientY - roamDrag.y;
    if (!roamDrag.moved && Math.hypot(event.clientX - roamDrag.startX, event.clientY - roamDrag.startY) > 5) {
      roamDrag.moved = true;
    }
    const stepYaw = dx * (mood === "scatter" ? 0.0072 : 0.0085);
    const stepPitch = dy * (mood === "scatter" ? 0.0046 : 0.0038);
    yaw += stepYaw;
    const maxPitch = mood === "scatter" ? 0.62 : 0.35;
    pitch = clamp(pitch + stepPitch, -maxPitch, maxPitch);
    if (mood === "scatter") {
      velYaw = stepYaw * 0.72;
      velPitch = stepPitch * 0.65;
    }
    roamDrag.x = event.clientX;
    roamDrag.y = event.clientY;
    stage.rotate(yaw, pitch);
    return;
  }

  // 未按下时：检测星海记忆碎片或树下3D礼物悬停高亮
  if (mood === "scatter" && !portalDrag && !wandMode) {
    const hit = stage.pickShard(event.clientX, event.clientY);
    stage.setHoveredShard(hit ? hit.index : null);
    canvas.classList.toggle("is-hover-shard", Boolean(hit));
  } else if (mood === "tree" && !wandMode && sealOpened) {
    stage.setHoveredShard(null);
    const overProp = stage.hoverTreeProp(event.clientX, event.clientY);
    canvas.classList.toggle("is-hover-shard", overProp);
  } else {
    stage.setHoveredShard(null);
    canvas.classList.remove("is-hover-shard");
  }
});

const treeShimmerNotes = [
  "✨ 金白星尘圣诞树泛起一道流光波纹，把今夜的浪漫都送给恋恋",
  "❄️ 每一颗暖金与星白微粒都在替我数着想和恋恋一起过的冬天",
  `🌟 轻触星尘树 · 在 360° 星海里还藏着属于我们的 ${photos.length} 枚回忆`
];

function handleTreePropClick(x, y) {
  const prop = stage.triggerTreeProp(x, y);
  if (!prop) return;
  if (prop.type === "future-frame") {
    const note = id("future-frame-note");
    if (!note.open) note.showModal();
  } else if (prop.type === "footsteps" || prop.type === "plaque") {
    sound.playSnowChime();
    tell(prop.note, 4200);
  } else if (prop.type === "topstar") {
    triggerFinale();
  } else if (prop.type === "rabbit") {
    sound.playToyBounce();
    tell("🐰 小兔子蹦起来啦：抱抱软乎乎的恋恋");
  } else if (prop.type === "snowman") {
    sound.playToyBounce();
    tell("⛄ 雪地小雪人晃了晃红围巾：替射手座在星河雪原里陪恋恋过冬");
  } else if (prop.type === "lantern") {
    sound.playSnowChime();
    tell("🏮 星愿雪灯轻轻闪烁，照亮通往恋恋身边的每一寸雪地");
  } else if (prop.type === "floss") {
    sound.playToyBounce();
    tell("☁️ 粉色棉花糖：甜度超标的一小朵云，留给恋恋");
  } else if (prop.type === "gift") {
    sound.playToyBounce();
    tell("🎁 节日礼盒轻颤了一下，里面装着对恋恋的心意");
  } else if (prop.type === "portrait" && branchPortraitIndex >= 0) {
    sound.playUnbox();
    setMood("scatter");
    setTimeout(() => { bloomShardToCenter(branchPortraitIndex, { x, y, size: 80 }); }, 420);
  } else if (prop.type === "treebody") {
    sound.playSnowChime();
    tell(treeShimmerNotes[prop.index % treeShimmerNotes.length]);
  } else if (prop.type === "zodiac") {
    sound.playMeteorShower();
    tell("♌ 狮子座的恋恋 × ♐ 射手座的我 · 两颗守护星连成星桥啦");
  }
}

function onCanvasPointerEnd(event) {
  activePointers.delete(event.pointerId);
  if (activePointers.size < 2) pinchGap = null;

  if (activeMouseStroke) {
    finishPaintStroke(activeMouseStroke);
    activeMouseStroke = null;
  }

  if (shardPull && event.pointerId === shardPull.pointerId) {
    endShardPull();
  }
  if (roamDrag && event.pointerId === roamDrag.id) {
    const wasTap = !roamDrag.moved;
    roamDrag = null;
    if (wasTap && mood === "tree" && sealOpened && !wandMode) {
      handleTreePropClick(event.clientX, event.clientY);
    }
  }
}
for (const evt of ["pointerup", "pointercancel", "lostpointercapture"]) {
  canvas.addEventListener(evt, onCanvasPointerEnd);
}

// 滚轮缩放穿梭记忆星海
canvas.addEventListener("wheel", event => {
  if (mood !== "scatter") return;
  event.preventDefault();
  stage.addZoom(event.deltaY * 0.0045);
}, { passive: false });

// 360° 惯性滑行帧循环
function tickInertia() {
  if (mood === "scatter" && !roamDrag && !shardPull) {
    if (Math.abs(velYaw) > 0.00012 || Math.abs(velPitch) > 0.00012) {
      yaw += velYaw;
      pitch = clamp(pitch + velPitch, -0.62, 0.62);
      stage.rotate(yaw, pitch);
      velYaw *= 0.93;
      velPitch *= 0.90;
    }
  } else {
    velYaw *= 0.85;
    velPitch *= 0.85;
  }
  requestAnimationFrame(tickInertia);
}
requestAnimationFrame(tickInertia);

window.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    if (quiet) setQuiet(false);
    else if (!wishCandleModal.hidden) closeWishCandle();
    else if (!polaroidModal.hidden) closePolaroid();
    else if (portalOpen) closePortalToSea();
  } else if (!quiet && (event.key === "f" || event.key === "F") && polaroidModal.hidden && wishCandleModal.hidden) {
    triggerFirework(false);
  }
});

/* =========================================================
 * 9. 摄像头手势追踪（漫游星海 + 捏合拖出回忆碎片）
 * ========================================================= */
let gestureGrabbedShard = null;
let shardLostTimer = 0;

function returnLostShard() {
  clearTimeout(shardLostTimer);
  shardLostTimer = 0;
  haloPortal.classList.remove("is-waiting-hand");
  if (!gestureGrabbedShard) return;
  gestureGrabbedShard = null;
  resetPortalImmediate();
}

const prelude = createChristmasPrelude(id("christmas-prelude"), {
  prepareAudio: sound.prepare,
  toggleCamera() {
    if (hands.running) hands.stop();
    else {
      sound.prepare();
      hands.start();
    }
  },
  onLeave(sleighStars) {
    stage.resume();
    runOpeningSequence(sleighStars);
  },
  onEnter() { id("gift").inert = false; }
});

function checkHandCatchSnow(point) {
  for (const record of Array.from(activeWishFlakes)) {
    const rect = record.el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    if (Math.hypot(point.x - cx, point.y - cy) < 58) {
      catchWishFlake(record, cx, cy);
      break;
    }
  }
}

function onHand(hand) {
  if (prelude.active) {
    prelude.onHand(hand);
    return;
  }
  if (quiet || document.body.dataset.intro !== "done") return;
  const futureNote = id("future-frame-note");
  if (futureNote.open) {
    if (hand.action === "fist" && hand.now >= lastGestureAt) futureNote.close();
    return;
  }
  clearTimeout(shardLostTimer);
  if (shardLostTimer) haloPortal.classList.remove("is-waiting-hand");
  shardLostTimer = 0;
  id("camera-state").textContent = "手势已连接";
  const w = Math.max(1, canvas.clientWidth);
  const h = Math.max(1, canvas.clientHeight);
  const p = {
    x: clamp(hand.x * w, 14, w - 14),
    y: clamp(hand.y * h, 28, h - 24)
  };
  const prev = cameraPoint;
  cameraPoint = prev
    ? { x: prev.x + 0.48 * (p.x - prev.x), y: prev.y + 0.48 * (p.y - prev.y) }
    : p;

  const vx = prev ? (cameraPoint.x - prev.x) / 36 : 0;
  const vy = prev ? (cameraPoint.y - prev.y) / 36 : 0;
  stage.setWind(cameraPoint.x / w, cameraPoint.y / h, vx, vy);
  checkHandCatchSnow(cameraPoint);

  if (mood !== "heart") {
    handCursor.hidden = false;
    handCursor.style.left = cameraPoint.x + "px";
    handCursor.style.top = cameraPoint.y + "px";
    handCursor.querySelector("span").textContent = hand.pose === "point" ? "🪄" : "✦";
    spawnTrailSpark(cameraPoint.x, cameraPoint.y);
  }

  // 双手比心蓄力进度光环
  if (hand.pose === "heart" && hand.heartProgress > 0 && mood !== "heart") {
    heartChargeEl.hidden = false;
    heartChargeEl.style.left = cameraPoint.x + "px";
    heartChargeEl.style.top = cameraPoint.y + "px";
    heartChargeRing.style.strokeDashoffset = String(314.16 * (1 - hand.heartProgress));
    stage.setHeartCharge(hand.heartProgress);
  } else {
    heartChargeEl.hidden = true;
    stage.setHeartCharge(0);
  }

  // 单指仙女棒隔空星光手绘 ☝️
  if (hand.pose === "point" && !portalOpen && mood !== "heart") {
    if (!activeGestureStroke) {
      activeGestureStroke = beginPaintStroke(cameraPoint.x, cameraPoint.y);
    }
    appendPaintPoint(activeGestureStroke, cameraPoint.x, cameraPoint.y);
    activeGestureStroke.lastPtAt = hand.now;
  } else if (activeGestureStroke) {
    finishPaintStroke(activeGestureStroke);
    activeGestureStroke = null;
  }

  // 手势移动视角漫游
  if (mood === "tree") {
    const handX = cameraPoint.x / w - 0.5;
    const edge = Math.max(0, Math.abs(handX) - 0.24);
    yaw += Math.sign(handX) * edge * 0.58;
    stage.rotate(yaw + 0.50 * handX, pitch);
  } else if (mood === "scatter" && !portalOpen && !gestureGrabbedShard) {
    // 边缘持续漫游 + 中央精细环视
    const normX = (cameraPoint.x / w) - 0.5;
    const normY = (cameraPoint.y / h) - 0.5;
    if (Math.abs(normX) > 0.16) {
      yaw += Math.sign(normX) * (Math.abs(normX) - 0.16) * 0.085;
    }
    pitch = clamp(normY * 0.72, -0.52, 0.52);
    stage.rotate(yaw, pitch);

    const near = stage.findNearestShard(cameraPoint.x, cameraPoint.y, 130);
    stage.setHoveredShard(near ? near.index : null);
  }

  // 捏住回忆碎片拖出跟随
  if (gestureGrabbedShard) {
    const pullDist = Math.hypot(cameraPoint.x - gestureGrabbedShard.originX, cameraPoint.y - gestureGrabbedShard.originY);
    const baseScale = clamp(gestureGrabbedShard.originSize / ringBaseSize(), 0.22, 0.85);
    const s = clamp(baseScale + pullDist / 320, baseScale, 0.92);
    setHaloTransform(cameraPoint.x, cameraPoint.y, s);

    if (hand.action === "release" || !hand.pinching) {
      const grabbed = gestureGrabbedShard;
      gestureGrabbedShard = null;
      bloomShardToCenter(grabbed.index, null);
      lastGestureAt = hand.now + 420;
    }
    return;
  }

  if (!hand.action || hand.now < lastGestureAt || hand.action === "release") return;

  // 双手比心 🫶：直接召唤终章爱心与圣诞信
  if (hand.action === "heart" && mood !== "heart") {
    triggerFinale();
    tell("🫶 收到比心！漫天星光为你聚成心形");
    lastGestureAt = hand.now + 900;
    return;
  }

  // 终章状态下张开手掌可返回圣诞树（加 1.5s 入场保护期）
  if (mood === "heart") {
    if (hand.action === "open" && performance.now() - finaleEnteredAt > 1500) {
      setMood("tree");
      lastGestureAt = hand.now + 500;
    }
    return;
  }

  // 单手比耶 ✌️：绽放 3D 心形/星芒烟花
  if (hand.action === "peace" && !portalOpen && hand.now - lastFireworkAt > 1100) {
    lastFireworkAt = hand.now;
    triggerFirework(true);
    lastGestureAt = hand.now + 380;
    return;
  }

  if (portalOpen) {
    if (hand.action === "fist" || hand.action === "open") {
      closePortalToSea();
      lastGestureAt = hand.now + 380;
    }
    return;
  }

  if (mood === "tree" && hand.action === "grab") {
    handleTreePropClick(cameraPoint.x, cameraPoint.y);
    lastGestureAt = hand.now + 380;
  } else if (mood === "tree" && hand.action === "open") {
    setMood("scatter");
    lastGestureAt = hand.now + 350;
  } else if (mood === "scatter") {
    if (hand.action === "grab") {
      const target = stage.findNearestShard(cameraPoint.x, cameraPoint.y, 260);
      if (target) {
        preparePhotoContent(target.index);
        stage.setActiveShard(target.index);
        haloPortal.classList.remove("is-closing");
        haloPortal.classList.add("is-dragging");
        haloPortal.hidden = false;
        haloMover.style.opacity = "1";
        portalCaption.hidden = true;
        gestureGrabbedShard = {
          index: target.index,
          originX: target.x,
          originY: target.y,
          originSize: target.size
        };
        setHaloTransform(cameraPoint.x, cameraPoint.y, clamp(target.size / ringBaseSize(), 0.25, 0.85));
        spawnPinchRipple(cameraPoint.x, cameraPoint.y);
      }
      lastGestureAt = hand.now + 240;
    } else if (hand.action === "fist") {
      setMood("tree");
      lastGestureAt = hand.now + 350;
    }
  }
}

const hands = createHands(id("camera"), {
  onHand,
  onLost() {
    prelude.onLost();
    handCursor.hidden = true;
    heartChargeEl.hidden = true;
    stage.setHeartCharge(0);
    if (activeGestureStroke) {
      finishPaintStroke(activeGestureStroke);
      activeGestureStroke = null;
    }
    cameraPoint = null;
    if (gestureGrabbedShard) {
      haloPortal.classList.add("is-waiting-hand");
      clearTimeout(shardLostTimer);
      shardLostTimer = setTimeout(returnLostShard, 850);
    }
    id("camera-state").textContent = "等待手掌";
  },
  onStatus(status) {
    if (status !== "ready" && gestureGrabbedShard) returnLostShard();
    cameraStatus = status;
    prelude.setCameraStatus(status, hands.running);
    if (cameraLabels[status]) {
      id("camera-state").textContent = cameraLabels[status].split(" · ")[0];
      if (!["off", "requesting", "starting", "loading", "ready"].includes(status)) {
        tell(cameraLabels[status]);
      }
    }
    syncUI();
  }
});

window.addEventListener("resize", () => {
  if (!portalOpen || portalDrag) return;
  const center = portalCenter();
  haloPortal.style.setProperty("--center-y", center.y + "px");
  setHaloTransform(center.x, center.y, 1);
});

btnCamera.addEventListener("click", () => {
  sound.tryAutoStart();
  if (hands.running) {
    hands.stop();
  } else {
    hands.start();
  }
  syncUI();
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && hands.running) hands.stop("interrupted");
});

window.addEventListener("pagehide", event => {
  if (hands.running) hands.stop();
  if (!event.persisted) {
    prelude.dispose();
    stage.dispose();
  }
});

syncUI();
