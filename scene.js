import * as THREE from "./vendor/three.module.min.js";
import { createSceneExtras } from "./scene-extras.js?v=20261209-keepsakes";

export const DEFAULT_AURORA_THEME = "rose";

export function createWinterScene(canvas, { paused = false, onFirework } = {}) {
  const tau = 2 * Math.PI;
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const isSmallScreen = matchMedia("(max-width: 760px)").matches;

  const auroraThemes = {
    emerald: { c1: new THREE.Color("#16e880"), c2: new THREE.Color("#36d8e8"), c3: new THREE.Color("#5248d8"), rim: new THREE.Color("#3cf2a2") },
    rose: { c1: new THREE.Color("#ff7eb6"), c2: new THREE.Color("#ffc58c"), c3: new THREE.Color("#9e5eff"), rim: new THREE.Color("#ffa8cc") },
    sapphire: { c1: new THREE.Color("#4389ff"), c2: new THREE.Color("#6beeff"), c3: new THREE.Color("#b47aff"), rim: new THREE.Color("#7cc4ff") }
  };
  const initialTheme = auroraThemes[DEFAULT_AURORA_THEME];
  let targetTheme = initialTheme;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: "high-performance"
  });
  renderer.setClearColor(0x010308, 1);
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x01040b, 0.0042);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 120);
  const tree = new THREE.Group();
  const treeSpinGroup = new THREE.Group();
  tree.add(treeSpinGroup);
  scene.add(tree);

  scene.add(new THREE.HemisphereLight(0xfff5e4, 0x1a3f4d, 1.2));
  const keyLight = new THREE.DirectionalLight(0xffe8bf, 2.2);
  keyLight.position.set(-4.5, 9, 7.5);
  scene.add(keyLight);

  const auroraRimLight = new THREE.DirectionalLight(initialTheme.rim, 1.3);
  auroraRimLight.position.set(5.5, 6, -5);
  scene.add(auroraRimLight);

  const treeBaseLight = new THREE.PointLight(0xffe29e, 0, 7.5, 1.5);
  treeBaseLight.position.set(0, 1.5, 2.5);
  tree.add(treeBaseLight);

  let seed = 619012;
  const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const clamp = THREE.MathUtils.clamp;
  const mix = THREE.MathUtils.lerp;
  const smoothstep = (e0, e1, x) => {
    const t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  };
  const V = (x, y, z) => new THREE.Vector3(x, y, z);

  function geometry(positions, tint) {
    const buffer = new THREE.BufferGeometry();
    buffer.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    if (tint) buffer.setAttribute("color", new THREE.Float32BufferAttribute(tint, 3));
    return buffer;
  }

  function material(color, roughness = 0.48, metalness = 0.12) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness, transparent: true });
  }

  function part(geo, mat, x, y, z, parent = tree) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function texture(draw, size = 128) {
    const image = document.createElement("canvas");
    image.width = image.height = size;
    draw(image.getContext("2d"), size);
    const result = new THREE.CanvasTexture(image);
    result.colorSpace = THREE.SRGBColorSpace;
    return result;
  }

  const softTexture = texture((ctx, size) => {
    const half = size / 2;
    const gradient = ctx.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, "#ffffff");
    gradient.addColorStop(0.18, "#ffffffdf");
    gradient.addColorStop(0.42, "#ffffff66");
    gradient.addColorStop(1, "#ffffff00");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, size, size);
  });

  const flakeTexture = texture((ctx, size) => {
    ctx.translate(size / 2, size / 2);
    ctx.strokeStyle = "#f4fbff";
    ctx.lineWidth = size * 0.026;
    ctx.lineCap = "round";
    ctx.shadowColor = "#c8f2ff";
    ctx.shadowBlur = size * 0.09;
    const armLen = size * 0.37;
    for (let arm = 0; arm < 6; arm++) {
      ctx.rotate(tau / 6);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -armLen);
      for (const t of [0.38, 0.68]) {
        ctx.moveTo(-armLen * 0.24, -armLen * (t + 0.18));
        ctx.lineTo(0, -armLen * t);
        ctx.lineTo(armLen * 0.24, -armLen * (t + 0.18));
      }
      ctx.stroke();
    }
  });

  const starburstTexture = texture((ctx, size) => {
    const half = size / 2;
    ctx.clearRect(0, 0, size, size);

    const core = ctx.createRadialGradient(half, half, 0, half, half, half * 0.42);
    core.addColorStop(0, "rgba(255, 255, 255, 0.72)");
    core.addColorStop(0.16, "rgba(255, 240, 198, 0.48)");
    core.addColorStop(0.45, "rgba(255, 212, 128, 0.14)");
    core.addColorStop(1, "rgba(255, 212, 128, 0)");
    ctx.fillStyle = core;
    ctx.fillRect(0, 0, size, size);

    function drawRay(angle, length, width, alpha) {
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate(angle);
      const grad = ctx.createLinearGradient(-length, 0, length, 0);
      grad.addColorStop(0, "rgba(255, 246, 214, 0)");
      grad.addColorStop(0.36, `rgba(255, 238, 192, ${alpha * 0.52})`);
      grad.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
      grad.addColorStop(0.64, `rgba(255, 238, 192, ${alpha * 0.52})`);
      grad.addColorStop(1, "rgba(255, 246, 214, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(-length, 0);
      ctx.quadraticCurveTo(0, -width, length, 0);
      ctx.quadraticCurveTo(0, width, -length, 0);
      ctx.fill();
      ctx.restore();
    }

    drawRay(0, half * 0.96, size * 0.013, 0.84);
    drawRay(Math.PI / 2, half * 0.96, size * 0.013, 0.84);
    drawRay(Math.PI / 4, half * 0.56, size * 0.008, 0.52);
    drawRay(-Math.PI / 4, half * 0.56, size * 0.008, 0.52);
  }, 512);

  /* =========================================================
   * 1. 深空星夜 + 翠绿极光幕布 + 两侧微光松林地平线剪影
   * ========================================================= */
  const auroraMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      disperse: { value: 0 },
      auroraIntro: { value: 0 },
      auroraBoost: { value: 0 },
      uCol1: { value: initialTheme.c1.clone() },
      uCol2: { value: initialTheme.c2.clone() },
      uCol3: { value: initialTheme.c3.clone() }
    },
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float time, disperse, auroraIntro, auroraBoost;
      uniform vec3 uCol1, uCol2, uCol3;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      vec2 ribbon(vec2 uv, float freq, float speed, float heightOffset, float amp, float thickness) {
        float wave = sin(uv.x * freq + time * speed) * amp
                   + cos(uv.x * freq * 1.73 - time * speed * 0.62) * (amp * 0.45)
                   + (noise(vec2(uv.x * 3.8 + time * 0.08, heightOffset * 7.0)) - 0.5) * 0.10;
        float dist = uv.y - (heightOffset + wave);
        float curtain = exp(-pow(max(dist, 0.0) / thickness, 1.45)) * smoothstep(-0.045, 0.032, dist);

        float warpedX = uv.x + (uv.y - 0.5) * 0.16 * sin(uv.x * 2.4 + time * 0.14);
        float rays = 0.42
                   + 0.42 * pow(0.5 + 0.5 * sin(warpedX * 56.0 + noise(vec2(warpedX * 14.0, time * 0.25)) * 6.0), 2.0)
                   + 0.34 * pow(0.5 + 0.5 * sin(warpedX * 108.0 - time * 0.65), 3.0);
        float brightEdge = exp(-pow((dist - 0.012) / 0.028, 2.0)) * 0.58;
        return vec2(curtain * rays, brightEdge);
      }

      void main() {
        vec2 uv = vUv;
        float edgeMask = smoothstep(0.03, 0.22, uv.y)
                       * smoothstep(1.0, 0.88, uv.y)
                       * smoothstep(0.0, 0.08, uv.x)
                       * smoothstep(1.0, 0.92, uv.x);

        vec3 skyTop = vec3(0.001, 0.004, 0.012);
        vec3 skyMid = vec3(0.005, 0.015, 0.032);
        vec3 skyLow = vec3(0.008, 0.022, 0.042);
        vec3 bg = mix(skyLow, skyMid, smoothstep(0.18, 0.52, uv.y));
        bg = mix(bg, skyTop, smoothstep(0.52, 0.94, uv.y));

        vec2 r1 = ribbon(uv, 4.1, 0.22, 0.55, 0.082, 0.22);
        vec2 r2 = ribbon(uv, 5.9, -0.17, 0.63, 0.072, 0.20);
        vec2 r3 = ribbon(uv, 3.0, 0.13, 0.50, 0.060, 0.15);

        vec3 warmEdge = vec3(1.00, 0.90, 0.66);
        float boost = (1.0 + auroraBoost * 1.15) * auroraIntro;
        float moodFade = mix(1.0, 0.48, disperse);

        float sideBlend = smoothstep(0.22, 0.85, uv.x + 0.16 * sin(time * 0.15));
        vec3 aurora = uCol1 * r1.x * (0.68 + 0.28 * sin(uv.x * 2.2 + time * 0.2))
                    + mix(uCol3, uCol2, sideBlend) * r2.x * 0.72
                    + mix(uCol1, uCol3, 0.55) * r3.x * 0.42
                    + mix(uCol1, warmEdge, 0.35) * (r1.y + r2.y * 0.72) * 0.68;

        vec3 disperseGlow = vec3(0.06, 0.04, 0.015) * disperse * smoothstep(0.0, 0.75, 1.0 - abs(uv.x - 0.5) * 1.4);
        vec3 col = bg * auroraIntro
                 + disperseGlow
                 + aurora * boost * moodFade * smoothstep(0.18, 0.42, uv.y) * smoothstep(0.99, 0.75, uv.y);

        float horizonGlow = exp(-pow((uv.y - 0.29) / 0.13, 2.0));
        col += mix(uCol1, uCol3, 0.42) * 0.14 * horizonGlow * boost * moodFade;

        float ridgeA = 0.235 + 0.028 * sin(uv.x * 5.4 + 0.7) + 0.016 * cos(uv.x * 11.2)
                     + 0.032 * smoothstep(0.10, 0.46, abs(uv.x - 0.5));
        float ridgeB = 0.195 + 0.022 * cos(uv.x * 7.6 - 0.9)
                     + 0.026 * smoothstep(0.08, 0.42, abs(uv.x - 0.5));
        float ridgeRimA = exp(-pow((uv.y - ridgeA) / 0.018, 2.0)) * smoothstep(0.08, 0.24, abs(uv.x - 0.5));
        float ridgeRimB = exp(-pow((uv.y - ridgeB) / 0.022, 2.0)) * smoothstep(0.05, 0.20, abs(uv.x - 0.5));
        vec3 snowHorizonMist = (
          mix(vec3(0.025, 0.070, 0.125), uCol1, 0.38) * 0.22 * exp(-pow((uv.y - 0.23) / 0.10, 2.0))
          + mix(uCol1, vec3(0.85, 0.94, 1.0), 0.45) * (ridgeRimA * 0.14 + ridgeRimB * 0.10)
        ) * boost * moodFade * (1.0 - disperse);
        col += snowHorizonMist;

        float treePocket = 1.0 - 0.30 * exp(-pow((uv.x - 0.5) / 0.11, 2.0))
                         * smoothstep(0.18, 0.32, uv.y) * smoothstep(0.60, 0.42, uv.y) * (1.0 - disperse);

        gl_FragColor = vec4(col * edgeMask * treePocket, 1.0);
        #include <colorspace_fragment>
      }
    `
  });
  const auroraSky = new THREE.Mesh(new THREE.PlaneGeometry(84, 42), auroraMat);
  auroraSky.position.set(0, 7.8, -28);
  scene.add(auroraSky);

  // 远景璀璨星空（650 颗微星）
  const starCount = 650;
  const bgStarPos = [], bgStarColor = [];
  for (let i = 0; i < starCount; i++) {
    bgStarPos.push((rand() - 0.5) * 76, 1.2 + rand() * 23, -24.5 - rand() * 2.5);
    const c = rand() > 0.62 ? new THREE.Color("#ffe599") : new THREE.Color("#e8f7ff");
    const b = 0.42 + rand() * 0.58;
    bgStarColor.push(c.r * b, c.g * b, c.b * b);
  }
  const bgStarsMat = new THREE.PointsMaterial({
    map: softTexture,
    size: 0.27,
    vertexColors: true,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  scene.add(new THREE.Points(geometry(bgStarPos, bgStarColor), bgStarsMat));

  // 夜空专属守护星座：♌ 狮子座（恋恋）× ♐ 射手座（守护）
  const zodiacGroup = new THREE.Group();
  scene.add(zodiacGroup);
  let zodiacPulseAt = -100;

  function makeZodiacLabel(text) {
    const map = texture((ctx, s) => {
      ctx.clearRect(0, 0, s, s);
      ctx.font = "600 32px 'Songti SC', 'PingFang SC', sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.shadowColor = "rgba(255, 224, 155, 0.9)";
      ctx.shadowBlur = 16;
      ctx.fillStyle = "rgba(255, 240, 200, 0.92)";
      ctx.fillText(text, s / 2, s / 2);
    }, 320);
    const mat = new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(3.2, 3.2, 1);
    return { sp, mat };
  }

  function buildConstellation(pts2d, edges, cx, cy, z, labelText) {
    const starCoords = [];
    pts2d.forEach(([px, py]) => {
      starCoords.push(cx + px, cy + py, z);
    });
    const lineCoords = [];
    edges.forEach(([a, b]) => {
      lineCoords.push(cx + pts2d[a][0], cy + pts2d[a][1], z, cx + pts2d[b][0], cy + pts2d[b][1], z);
    });
    const lineMat = new THREE.LineBasicMaterial({
      color: 0xffe4a0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const starMatZ = new THREE.PointsMaterial({
      map: softTexture,
      size: 0.56,
      color: 0xfff3d0,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    zodiacGroup.add(new THREE.LineSegments(geometry(lineCoords), lineMat));
    zodiacGroup.add(new THREE.Points(geometry(starCoords), starMatZ));
    const lbl = makeZodiacLabel(labelText);
    lbl.sp.position.set(cx, cy - 1.55, z);
    zodiacGroup.add(lbl.sp);
    return { center: V(cx, cy, z), lineMat, starMat: starMatZ, labelMat: lbl.mat };
  }

  const leoStars = [
    [-1.4, -0.5], [-1.5, 0.25], [-1.15, 0.85], [-0.55, 1.05], [-0.25, 0.55],
    [-0.65, 0.05], [0.55, 0.35], [1.45, -0.2], [0.7, -0.45]
  ];
  const leoEdges = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 0], [5, 8], [8, 7], [7, 6], [6, 4]];
  const leoConst = buildConstellation(leoStars, leoEdges, -6.7, 7.4, -21, "♌ 狮子座 · 恋恋");

  const sagStars = [
    [-1.2, 0.4], [-0.55, 0.95], [0.15, 0.55], [-0.3, -0.15],
    [0.75, 0.15], [1.35, -0.35], [0.55, -0.75], [-0.55, -0.7]
  ];
  const sagEdges = [[0, 1], [1, 2], [2, 3], [3, 0], [2, 4], [4, 5], [5, 6], [6, 7], [7, 3], [3, 2]];
  const sagConst = buildConstellation(sagStars, sagEdges, 8.4, 8.5, -21, "♐ 射手座 · 守护");

  // 夜空流星系统
  const meteorGroup = new THREE.Group();
  scene.add(meteorGroup);
  const activeMeteors = [];

  function spawnMeteor({ start, end, duration = 1.25, color = 0xffe49c } = {}) {
    const s = start || V((Math.random() - 0.3) * 16, 8.5 + Math.random() * 4.5, -18 - Math.random() * 4);
    const e = end || s.clone().add(V(-7.5 - Math.random() * 4.5, -5.2 - Math.random() * 3.0, 2));
    const linePos = new Float32Array(6);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePos, 3));
    const lineMat = new THREE.LineBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const line = new THREE.Line(lineGeo, lineMat);
    line.frustumCulled = false;

    const headMat = new THREE.SpriteMaterial({
      map: softTexture,
      color,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const head = new THREE.Sprite(headMat);
    head.scale.setScalar(0.85);
    head.position.copy(s);

    meteorGroup.add(line, head);
    activeMeteors.push({
      line, head, lineGeo, lineMat, headMat, linePos,
      start: s, end: e,
      age: 0, duration,
      arcHeight: 0.4 + Math.random() * 0.6
    });
  }

  function triggerZodiacBridge() {
    zodiacPulseAt = elapsed;
    auroraAt = elapsed;
    spawnMeteor({ start: sagConst.center.clone(), end: leoConst.center.clone(), duration: 1.35, color: 0xffe49c });
    spawnMeteor({ start: leoConst.center.clone(), end: sagConst.center.clone(), duration: 1.45, color: 0xff9ec4 });
  }

  /* =========================================================
   * 1.5 第一幕：星光火种（waiting）与三维流星螺旋轨迹（0.0s ~ 2.20s）
   * ========================================================= */
  const seedOrbGroup = new THREE.Group();
  seedOrbGroup.position.set(0, 2.35, 0);
  scene.add(seedOrbGroup);

  const seedCoreMat = new THREE.SpriteMaterial({
    map: softTexture,
    color: 0xffffff,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const seedCore = new THREE.Sprite(seedCoreMat);
  seedCore.scale.setScalar(1.38);

  const seedHaloMat = new THREE.SpriteMaterial({
    map: softTexture,
    color: 0xffe29a,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const seedHalo = new THREE.Sprite(seedHaloMat);
  seedHalo.scale.setScalar(3.5);

  const seedCrossMat = new THREE.SpriteMaterial({
    map: starburstTexture,
    color: 0xfff8e6,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const seedCross = new THREE.Sprite(seedCrossMat);
  seedCross.scale.setScalar(2.6);
  seedOrbGroup.add(seedHalo, seedCross, seedCore);

  const sleighBounds = new THREE.Vector4();
  const sleighAspect = { value: 1 };
  const sleighDiveAt = 2.69;
  const sleighImpactAt = 3.58;
  const sleighRiseAt = sleighImpactAt + 0.34;
  const sleighSpiralEnd = sleighImpactAt + 3.12;
  const sleighBuildEnd = sleighSpiralEnd + 0.31;
  const stillBuildEnd = 5.78;
  const sleighSceneDelay = sleighBuildEnd - stillBuildEnd;
  const impactPosition = V(0, 0.09, 0);

  // The silhouette, its tow point and the stars that peel away sample the same flight.
  const sleighFlightGLSL = `
    uniform vec4 uSleighBounds;
    uniform float uSleighAspect;
    const float diveAt = ${sleighDiveAt.toFixed(2)};
    const float impactAt = ${sleighImpactAt.toFixed(2)};
    const float riseAt = ${sleighRiseAt.toFixed(2)};
    const float spiralEnd = ${sleighSpiralEnd.toFixed(2)};

    struct SleighPose {
      vec2 center;
      vec2 pivot;
      vec2 fit;
      mat2 transform;
      vec2 sideways;
      float perspective;
      float entry;
      float depth;
    };

    struct FlightSample {
      vec3 position;
      vec3 velocity;
    };

    float viewportAspect() {
      return projectionMatrix[1][1] / projectionMatrix[0][0];
    }

    FlightSample wideSleighArc(float age) {
      float t = max(age - 0.27, 0.0);
      float speed = 2.24 * (1.0 - exp(-t / 0.36));
      float angle = 1.13 + 2.24 * t - 0.36 * speed;
      float c = cos(angle), s = sin(angle);
      float aspect = viewportAspect();
      float radius = min(5.75, aspect * 3.53);
      float depth = mix(2.45, 3.15, smoothstep(0.46, 1.30, aspect));
      float lift = clamp((age - 0.25) / 2.43, 0.0, 1.0);
      float y = 2.36 + 2.86 * lift * lift * (3.0 - 2.0 * lift) - 0.18 * s;
      float yVelocity = 2.86 * 6.0 * lift * (1.0 - lift) / 2.43 - 0.18 * c * speed;
      return FlightSample(vec3(radius * c, y, depth * s),
                          vec3(-radius * s * speed, yVelocity, depth * c * speed));
    }

    FlightSample sleighRoute(float age) {
      if (age < diveAt) return wideSleighArc(age);
      vec3 touch = vec3(0.12, 0.44, 0.0);
      vec3 incoming = vec3(-min(2.40, viewportAspect() * 1.95), -6.25, 0.10);

      if (age >= impactAt) {
        float settling = age - impactAt;
        float drift = (1.0 - exp(-18.0 * settling)) / 18.0;
        return FlightSample(touch + incoming * drift,
                            mix(incoming, vec3(-1.0, 0.0, 0.0), smoothstep(0.0, 0.44, settling)));
      }

      // A cubic between the arc and touchdown carries the arc's tangent into the dive.
      FlightSample turn = wideSleighArc(diveAt);
      float duration = impactAt - diveAt;
      float t = (age - diveAt) / duration;
      float rest = 1.0 - t;
      vec3 fromTangent = turn.velocity * duration;
      vec3 toTangent = incoming * duration;
      vec3 point = mix(turn.position, touch, t * t * (3.0 - 2.0 * t))
                 + fromTangent * t * rest * rest - toTangent * t * t * rest;
      vec3 velocity = (6.0 * t * rest * (touch - turn.position)
                      + fromTangent * rest * (1.0 - 3.0 * t)
                      + toTangent * t * (3.0 * t - 2.0)) / duration;
      return FlightSample(point, velocity);
    }

    SleighPose sleighPoseAt(float age) {
      float entry = smoothstep(0.18, 1.04, age);
      FlightSample route = sleighRoute(age);
      vec4 projected = projectionMatrix * viewMatrix * vec4(route.position, 1.0);
      vec2 pivot = (uSleighBounds.xy + uSleighBounds.zw) * 0.5;
      vec2 center = mix(pivot, projected.xy / projected.w, entry);

      float aspect = viewportAspect();
      vec2 fit = min(vec2(uSleighAspect / aspect, aspect / uSleighAspect), vec2(1.0));
      vec2 heading = vec2(-route.velocity.x, route.velocity.z);
      vec2 facing = mix(vec2(1.0, 0.0), heading / max(length(heading), 0.01), smoothstep(0.44, 1.03, age));
      float bank = clamp(-atan(route.velocity.y * facing.x, 3.7 + length(heading)) * 0.94, -0.49, 0.56) * entry;
      float s = sin(bank), c = cos(bank);
      float distanceScale = clamp(14.5 / projected.w, 0.80, 1.20);
      float compression = 1.0 - 0.35 * smoothstep(impactAt - 0.38, impactAt + 0.19, age);
      float scale = mix(1.0, 0.39 * distanceScale * compression, entry);
      mat2 turn = mat2(facing.x, facing.y * 0.17 * aspect, 0.0, 1.0);
      mat2 roll = mat2(c, s * aspect, -s / aspect, c);
      vec2 sideways = roll * vec2(scale * facing.y, 0.0);
      return SleighPose(center, pivot, fit, roll * turn * scale, sideways, facing.y * 0.34,
                        entry, mix(0.982, projected.z / projected.w, entry));
    }

    vec2 sleighPoint(SleighPose pose, vec2 point, float thickness) {
      vec2 local = (point - pose.pivot) * pose.fit;
      vec2 silhouette = pose.transform * local + pose.sideways * thickness * pose.fit.x;
      return pose.center + silhouette / (1.0 + pose.perspective * local.x);
    }

    float carriageAge(float age, float alongRein) {
      float tension = smoothstep(0.32, 0.83, age)
                    * (1.0 - smoothstep(impactAt - 0.18, impactAt + 0.08, age));
      return age - mix(-0.023, 0.062, alongRein) * tension;
    }

    vec3 risingRibbon(float age) {
      float t = clamp((age - riseAt) / (spiralEnd - riseAt), 0.0, 1.0);
      float rise = t * t * (3.0 - 2.0 * t);
      float a = 1.57 + t * 20.42;
      float r = 2.64 * smoothstep(0.0, 0.20, t) * pow(1.0 - rise * 0.988, 0.88);
      return vec3(r * cos(a), mix(0.09, 6.56, rise), r * sin(a));
    }
  `;

  const cometReplayPts = 320;
  const cometMaxPts = isSmallScreen ? 2300 : 3440;
  const cometPos = new Float32Array(cometMaxPts * 3);
  const cometBirth = new Float32Array(cometMaxPts);
  const cometSeed = new Float32Array(cometMaxPts);
  for (let i = 0; i < cometMaxPts; i++) {
    cometBirth[i] = -100;
    cometSeed[i] = i < cometReplayPts ? rand() : (i * 0.61803398875) % 1;
  }
  const cometGeo = new THREE.BufferGeometry();
  cometGeo.setAttribute("position", new THREE.BufferAttribute(cometPos, 3));
  cometGeo.setAttribute("birthTime", new THREE.BufferAttribute(cometBirth, 1));
  cometGeo.setAttribute("pSeed", new THREE.BufferAttribute(cometSeed, 1));
  const ribbonProgress = Float32Array.from(cometSeed, (_, i) => i / (cometMaxPts - 1));
  cometGeo.setAttribute("ribbonProgress", new THREE.BufferAttribute(ribbonProgress, 1));

  const cometMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uRibbonTime: { value: -1 },
      uSleighBounds: { value: sleighBounds },
      uSleighAspect: sleighAspect,
      px: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime, uRibbonTime, px;
      attribute float birthTime, pSeed, ribbonProgress;
      ${sleighFlightGLSL}
      varying float vAlpha, vSeed, vGlint;
      void main() {
        vSeed = pSeed;
        vGlint = 0.0;
        if (uRibbonTime >= 0.0) {
          bool atHitch = ribbonProgress == 0.0;
          float birth = atHitch ? uRibbonTime : mix(0.27, spiralEnd, ribbonProgress);
          if (atHitch && birth > impactAt + 0.08) {
            vAlpha = 0.0;
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            gl_PointSize = 0.0;
            return;
          }
          float age = uRibbonTime - birth;
          if (age < 0.0 || age > 2.75) {
            vAlpha = 0.0;
            gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
            gl_PointSize = 0.0;
            return;
          }
          SleighPose pose = sleighPoseAt(carriageAge(birth, 1.0));
          vec2 hitch = mix(uSleighBounds.xy, uSleighBounds.zw, vec2(0.96, 0.28));
          float join = smoothstep(impactAt - 0.22, riseAt, birth);
          hitch = mix(hitch, pose.pivot, join);
          vec2 point = sleighPoint(pose, hitch, 0.0);
          float depth = pose.depth;
          if (birth > impactAt - 0.22) {
            vec4 ofTree = projectionMatrix * viewMatrix * vec4(risingRibbon(birth), 1.0);
            point = mix(point, ofTree.xy / ofTree.w, join);
            depth = mix(depth, ofTree.z / ofTree.w, join);
          }
          float bloom = 0.009 + min(age, 1.6) * 0.040;
          float twirl = ribbonProgress * 1938.0 + pSeed * 6.28;
          point += vec2(cos(twirl) / viewportAspect(), sin(twirl)) * bloom * pow(pSeed, 1.65);
          gl_Position = vec4(point, depth, 1.0);
          if (atHitch) {
            float fade = smoothstep(0.31, 0.62, birth) * (1.0 - smoothstep(impactAt - 0.18, impactAt + 0.08, birth));
            gl_PointSize = px * (24.0 + 5.0 * sin(uTime * 4.4));
            vGlint = 1.0;
            vSeed = 0.84;
            vAlpha = 0.95 * fade;
            return;
          }
          float life = (1.0 - smoothstep(0.52, 2.75, age)) * smoothstep(0.0, 0.040, age);
          float twinkle = 0.80 + 0.20 * sin(uTime * 7.5 + twirl);
          vGlint = step(0.973, pSeed) * life;
          gl_PointSize = px * (2.05 + 4.2 * pow(pSeed, 2.45) + vGlint * 4.0) * mix(0.58, 1.0, life);
          vSeed = 0.38 + pSeed * 0.62;
          vAlpha = life * twinkle * (0.60 + 0.61 * (1.0 - pSeed));
          return;
        }
        float age = uTime - birthTime;
        if (birthTime < 0.0 || age < 0.0 || age > 1.35) {
          vAlpha = 0.0;
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 0.0;
          return;
        }
        float life = 1.0 - age / 1.35;
        vAlpha = pow(life, 1.5) * (0.72 + 0.28 * sin(uTime * 14.0 + pSeed * 25.0));
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(px * (11.5 + 8.5 * pSeed) * (0.45 + 0.55 * life) / max(-mv.z, 2.5), 1.4, 24.0);
      }
    `,
    fragmentShader: `
      varying float vAlpha, vSeed, vGlint;
      void main() {
        if (vAlpha <= 0.01) discard;
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float r = dot(p, p);
        if (r > 1.0) discard;
        float core = exp(-11.5 * r);
        float halo = exp(-3.5 * r);
        float cross = exp(-31.0 * min(abs(p.x), abs(p.y))) * exp(-2.9 * sqrt(r)) * vGlint;
        vec3 col = mix(vec3(1.0, 0.86, 0.44), vec3(1.0, 0.98, 0.92), vSeed);
        gl_FragColor = vec4(col, vAlpha * (core * 0.95 + halo * 0.48 + cross * 0.62));
        #include <colorspace_fragment>
      }
    `
  });
  const cometTrailPoints = new THREE.Points(cometGeo, cometMat);
  cometTrailPoints.frustumCulled = false;
  scene.add(cometTrailPoints);
  let cometCursor = 0;

  const flightSnow = Array.from({ length: isSmallScreen ? 4 : 6 }, (_, i) => {
    const flake = new THREE.Sprite(new THREE.SpriteMaterial({
      map: flakeTexture, color: 0xe1efff, transparent: true, depthWrite: false
    }));
    flake.visible = false;
    flake.renderOrder = 6;
    scene.add(flake);
    const direction = i % 2 === 0 ? -1 : 1;
    return { flake, direction, begins: 0.96 + i * (isSmallScreen ? 0.54 : 0.36), i };
  });

  function evalCometPos(u) {
    const a0 = 0.4;
    const r0 = 2.6;
    const endLeg1X = Math.cos(a0) * r0;
    const endLeg1Z = Math.sin(a0) * r0;
    if (u < 0.36) {
      const p = u / 0.36;
      const e = smoothstep(0, 1, p);
      const arc = Math.sin(p * Math.PI);
      return V(
        mix(0, endLeg1X, e) - 4.6 * arc,
        mix(2.35, 1.60, e) - 0.65 * arc,
        mix(0, endLeg1Z, e) + 4.2 * arc
      );
    }
    if (u < 0.84) {
      const s = (u - 0.36) / 0.48;
      const angle = a0 + s * tau * 2.35;
      const r = mix(r0, 0.16, Math.pow(s, 0.82));
      const y = mix(1.60, 5.65, smoothstep(0, 1, s));
      return V(Math.cos(angle) * r, y, Math.sin(angle) * r);
    }
    const d = (u - 0.84) / 0.16;
    const endAngle = a0 + tau * 2.35;
    const r = 0.16 * (1 - d);
    const y = mix(5.65, 0.08, d * d);
    return V(Math.cos(endAngle) * r, y, Math.sin(endAngle) * r);
  }

  /* =========================================================
   * 1.8 极光星河雪原 v2：远山雪脊 × 星河冰镜溪流 × 3D 起伏风痕雪丘
   * ========================================================= */
  function evalSnowDuneY(x, z) {
    const r = Math.hypot(x, z);
    const mask = smoothstep(2.65, 5.60, r);
    const backRise = smoothstep(-1.2, -13.5, z) * 0.46;
    const flankRise = smoothstep(3.8, 17.5, Math.abs(x)) * 0.34;
    const alpineMask = smoothstep(-9.2, -19.5, z) * smoothstep(3.2, 9.0, Math.abs(x));
    const alpinePeaks = alpineMask * (1.05 + 0.48 * Math.sin(x * 0.36 + 0.6) + 0.26 * Math.cos(x * 0.82 - 0.4));
    const w1 = Math.sin(x * 0.38 + z * 0.28 + 0.7) * 0.19;
    const w2 = Math.cos(x * 0.72 - z * 0.52 + 1.4) * 0.10;
    const w3 = Math.sin(x * 1.25 + z * 0.95) * 0.04;
    return mask * Math.max(0, 0.11 + backRise + flankRise + alpinePeaks + w1 + w2 + w3);
  }

  const extras = createSceneExtras({
    THREE, scene, tree, camera, canvas, softTexture,
    terrainHeight: (x, z) => evalSnowDuneY(x, z) - 0.03
  });
  const snowGroundGeo = new THREE.PlaneGeometry(58, 38, 128, 84);
  snowGroundGeo.rotateX(-Math.PI / 2);
  snowGroundGeo.translate(0, -0.03, -4.4);
  {
    const gPos = snowGroundGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const wx = gPos.getX(i);
      const wz = gPos.getZ(i);
      gPos.setY(i, -0.03 + evalSnowDuneY(wx, wz));
    }
    gPos.needsUpdate = true;
    snowGroundGeo.computeVertexNormals();
  }

  const snowGroundMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      uGroundIntro: { value: 0 },
      auroraIntro: { value: 0 },
      disperse: { value: 0 },
      uCol1: { value: initialTheme.c1.clone() },
      uCol2: { value: initialTheme.c2.clone() },
      uCol3: { value: initialTheme.c3.clone() }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    vertexShader: `
      varying vec3 vWorld;
      varying vec3 vNorm;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        vNorm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float time, uGroundIntro, auroraIntro, disperse;
      uniform vec3 uCol1, uCol2, uCol3;
      varying vec3 vWorld;
      varying vec3 vNorm;

      float hash2(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash2(i + vec2(0.0, 0.0)), hash2(i + vec2(1.0, 0.0)), u.x),
          mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * vnoise(p);
          p = p * 2.03 + vec2(17.1, 31.7);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float noiseEdge = (fbm(vWorld.xz * 0.18) - 0.5) * 0.18;
        float oval = length(vec2(vWorld.x / 27.0, (vWorld.z + 4.4) / 17.5)) + noiseEdge;
        float edgeFade = (1.0 - smoothstep(0.48, 0.98, oval)) * smoothstep(12.2, 5.4, vWorld.z);
        float vis = edgeFade * uGroundIntro * (1.0 - smoothstep(0.04, 0.68, disperse));
        if (vis <= 0.004) discard;

        vec3 N = normalize(vNorm);
        vec3 moonDir = normalize(vec3(-0.28, 0.86, 0.42));
        float moonLit = clamp(dot(N, moonDir) * 0.5 + 0.5, 0.0, 1.0);
        float crest = smoothstep(0.04, 0.65, vWorld.y);

        float r = length(vWorld.xz);
        float driftTex = fbm(vWorld.xz * 0.42 + vec2(0.0, -0.15));
        float windRipple = 0.5 + 0.5 * sin(vWorld.x * 1.85 + vWorld.z * 3.2 + driftTex * 3.4);
        float snowShade = clamp(moonLit * 0.70 + crest * 0.36 + driftTex * 0.16 + windRipple * 0.08 * smoothstep(2.8, 6.0, r), 0.0, 1.0);

        vec3 snowTrough = vec3(0.0025, 0.0078, 0.019);
        vec3 snowCrest = vec3(0.0098, 0.024, 0.048);
        vec3 snowCol = mix(snowTrough, snowCrest, snowShade);

        // 远景雪山轮廓月色与极光高光脊线
        float alpineRim = smoothstep(0.65, 1.65, vWorld.y) * smoothstep(0.4, 0.9, moonLit);
        snowCol += mix(vec3(0.028, 0.068, 0.115), uCol1, 0.35 * auroraIntro) * alpineRim * 0.055;

        // 极光映雪微光
        float auroraSheen = (0.35 + 0.65 * moonLit) * (0.45 + 0.55 * crest) * auroraIntro;
        vec3 auroraTint = mix(uCol1, uCol2, smoothstep(-14.0, 14.0, vWorld.x + sin(time * 0.16) * 3.0));
        snowCol += auroraTint * 0.026 * auroraSheen;

        // 树底深邃暗影与微暖烛光衬底（保持圣诞树下摆粒子层理分明）
        float hearth = exp(-pow(r / 3.05, 1.65));
        float treeShadow = 1.0 - 0.72 * exp(-pow(r / 2.75, 1.65));
        snowCol *= treeShadow;
        snowCol += vec3(1.00, 0.80, 0.42) * hearth * 0.042;

        // 星河冰镜溪流（S 型穿行于雪原两侧与远景之间，绕开树正下方）
        float riverCenterZ = -1.35 + 2.35 * sin(vWorld.x * 0.18 - 0.35) - 0.10 * vWorld.x;
        float riverDist = abs(vWorld.z - riverCenterZ);
        float streamGate = smoothstep(2.45, 4.25, r);
        float iceMask = exp(-pow(riverDist / 1.12, 2.3)) * streamGate;
        float frostBank = exp(-pow((riverDist - 1.06) / 0.30, 2.0)) * streamGate;

        float cloudA = fbm(vWorld.xz * 0.36 + vec2(time * 0.032, -time * 0.018));
        float cloudB = fbm(vWorld.xz * 0.78 - vec2(time * 0.022, time * 0.028));

        vec3 iceBase = vec3(0.004, 0.018, 0.042);
        vec3 iceWaveTint = mix(uCol1, uCol2, 0.5 + 0.5 * sin(vWorld.x * 0.45 - time * 0.35));
        float iceShimmer = 0.048 + 0.042 * sin(vWorld.z * 7.5 + cloudB * 5.0 + time * 0.8);
        vec3 iceMirror = iceBase + iceWaveTint * iceShimmer * (0.45 + 0.55 * auroraIntro) + vec3(1.0, 0.88, 0.62) * pow(cloudA, 2.4) * 0.035;
        snowCol = mix(snowCol, iceMirror, iceMask * 0.82);
        snowCol += vec3(0.020, 0.044, 0.076) * frostBank * (0.55 + 0.45 * moonLit);

        // 流动银河星云带
        float riverBand = exp(-pow(riverDist / 3.25, 1.65));
        float ang = atan(vWorld.z, vWorld.x);
        float spiralArm = 0.5 + 0.5 * cos(ang * 3.0 - log(1.0 + r * 0.85) * 4.2 + time * 0.14);
        float spiralDisc = exp(-pow((r - 3.6) / 6.2, 2.0)) * pow(spiralArm, 1.65) * 0.58;
        float galaxyMask = clamp((riverBand * (0.45 + 0.85 * cloudA) + spiralDisc * (0.40 + 0.75 * cloudB)) * smoothstep(22.5, 5.2, r), 0.0, 1.0);

        vec3 galGold = vec3(1.00, 0.87, 0.58);
        vec3 galLav = mix(uCol2, vec3(0.66, 0.60, 0.98), 0.45);
        vec3 galCol = mix(mix(uCol1, galLav, cloudB), galGold, smoothstep(0.38, 0.82, cloudA * 0.65 + hearth * 0.45));
        snowCol += galCol * galaxyMask * 0.078;

        // 碎钻雪粒微晶闪烁
        vec2 glintCell = floor(vWorld.xz * 5.4);
        vec2 glintLocal = fract(vWorld.xz * 5.4) - 0.5;
        float h = hash2(glintCell);
        float glintPeak = step(0.942, h) * exp(-dot(glintLocal, glintLocal) * 28.0);
        float glintTwinkle = 0.45 + 0.55 * sin(time * (1.8 + h * 3.4) + h * 50.0);
        snowCol += mix(vec3(0.88, 0.96, 1.0), vec3(1.0, 0.90, 0.64), fract(h * 13.7)) * glintPeak * glintTwinkle * (0.44 + 0.25 * iceMask);

        // 远景雾化无缝融入极光夜空
        float skyFog = smoothstep(-10.0, -20.5, vWorld.z);
        vec3 horizonMistCol = vec3(0.003, 0.010, 0.022) + uCol1 * 0.012 * auroraIntro;
        snowCol = mix(snowCol, horizonMistCol, skyFog * 0.65);

        float alpha = clamp(vis * (0.82 + 0.16 * max(galaxyMask, iceMask)), 0.0, 0.95);
        gl_FragColor = vec4(snowCol, alpha);
        #include <colorspace_fragment>
      }
    `
  });
  const snowGroundMesh = new THREE.Mesh(snowGroundGeo, snowGroundMat);
  snowGroundMesh.renderOrder = -2;
  snowGroundMesh.frustumCulled = false;
  snowGroundMesh.visible = false;
  scene.add(snowGroundMesh);

  /* =========================================================
   * 2. 第二幕与全景星河：22,000 粒子漩涡 + 雪原银河星带 + 3D 冰晶流萤
   * ========================================================= */
  const vortexCount = isSmallScreen ? 13000 : 22000;
  const vRadius = new Float32Array(vortexCount);
  const vAngle = new Float32Array(vortexCount);
  const vZone = new Float32Array(vortexCount);
  const vSeed = new Float32Array(vortexCount * 3);
  const vPos = new Float32Array(vortexCount * 3);

  const innerCut = Math.floor(vortexCount * 0.40);
  const midCut = Math.floor(vortexCount * 0.58);
  const galCut = Math.floor(vortexCount * 0.84);

  for (let i = 0; i < vortexCount; i++) {
    let r, a, zone;
    if (i < innerCut) {
      zone = 0;
      r = 0.08 + Math.pow(rand(), 0.78) * 2.60;
      if (i % 10 < 7) {
        const arm = (i % 3) * (tau / 3);
        a = arm + r * 0.95 + (rand() - 0.5) * 1.35;
      } else {
        a = rand() * tau;
      }
    } else if (i < midCut) {
      zone = 0;
      r = 3.05 + Math.pow(rand(), 0.90) * 2.50;
      a = rand() * tau;
    } else if (i < galCut) {
      zone = 1;
      if (rand() < 0.65) {
        r = 5.45 + Math.pow(rand(), 0.86) * 15.0;
        const arm = (i % 4) * (tau / 4);
        a = arm + Math.log(1 + r) * 1.45 + (rand() - 0.5) * 0.95;
      } else {
        const sx = (rand() - 0.5) * 40.0;
        const riverZ = -1.35 + 2.35 * Math.sin(sx * 0.18 - 0.35) - 0.10 * sx;
        const sz = riverZ + (rand() - 0.5) * 6.4;
        r = Math.max(5.55, Math.hypot(sx, sz));
        a = Math.atan2(sz, sx);
      }
    } else {
      zone = 2;
      let fx = (rand() - 0.5) * 35.0;
      if (Math.abs(fx) < 3.4) fx += fx < 0 ? -3.4 : 3.4;
      const fz = -12.5 + rand() * 17.3;
      r = Math.max(3.4, Math.hypot(fx, fz));
      a = Math.atan2(fz, fx);
    }
    vRadius[i] = r;
    vAngle[i] = a;
    vZone[i] = zone;
    vPos[i * 3] = Math.cos(a) * r;
    vPos[i * 3 + 1] = (rand() - 0.5) * 0.045;
    vPos[i * 3 + 2] = Math.sin(a) * r;
    vSeed[i * 3] = rand();
    vSeed[i * 3 + 1] = rand();
    vSeed[i * 3 + 2] = rand();
  }

  const vortexGeo = geometry(vPos);
  vortexGeo.setAttribute("vRadius", new THREE.BufferAttribute(vRadius, 1));
  vortexGeo.setAttribute("vAngle", new THREE.BufferAttribute(vAngle, 1));
  vortexGeo.setAttribute("vZone", new THREE.BufferAttribute(vZone, 1));
  vortexGeo.setAttribute("vSeed", new THREE.BufferAttribute(vSeed, 3));

  const vortexMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      px: { value: 1 },
      auroraIntro: { value: 0 },
      uVortexIntro: { value: 0 },
      uVortexExpand: { value: 0 },
      uGalaxyIntro: { value: 0 },
      uTreeBuilt: { value: 0 },
      disperse: { value: 0 },
      motion: { value: 1 },
      uCol1: { value: initialTheme.c1.clone() },
      uCol2: { value: initialTheme.c2.clone() }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, px, auroraIntro, uVortexIntro, uVortexExpand, uGalaxyIntro, uTreeBuilt, disperse, motion;
      uniform vec3 uCol1, uCol2;
      attribute float vRadius, vAngle, vZone;
      attribute vec3 vSeed;
      varying vec3 vColor;
      varying float vAlpha;

      float evalSnowDuneY(float x, float z) {
        float r = length(vec2(x, z));
        float mask = smoothstep(2.65, 5.60, r);
        float backRise = smoothstep(-1.2, -13.5, z) * 0.46;
        float flankRise = smoothstep(3.8, 17.5, abs(x)) * 0.34;
        float alpineMask = smoothstep(-9.2, -19.5, z) * smoothstep(3.2, 9.0, abs(x));
        float alpinePeaks = alpineMask * (1.05 + 0.48 * sin(x * 0.36 + 0.6) + 0.26 * cos(x * 0.82 - 0.4));
        float w1 = sin(x * 0.38 + z * 0.28 + 0.7) * 0.19;
        float w2 = cos(x * 0.72 - z * 0.52 + 1.4) * 0.10;
        float w3 = sin(x * 1.25 + z * 0.95) * 0.04;
        return mask * max(0.0, 0.11 + backRise + flankRise + alpinePeaks + w1 + w2 + w3);
      }

      void main() {
        float isGal = step(0.5, vZone) * (1.0 - step(1.5, vZone));
        float isFirefly = step(1.5, vZone);
        float isOuter = step(0.5, vZone);

        float expandVal = mix(uVortexExpand, smoothstep(0.0, 0.85, uGalaxyIntro), isOuter);
        float curR = vRadius * mix(0.02, 1.0, expandVal);
        float baseSpeed = (0.12 + 0.42 / (0.65 + curR * 0.45)) * motion;
        float angSpeed = mix(baseSpeed, mix(baseSpeed * 0.22, 0.02, isFirefly), isOuter);
        float a = vAngle - time * angSpeed + (1.0 - expandVal) * mix(3.8, 0.9, isOuter);
        float spiralWave = sin(curR * 2.1 - a * 3.0 + time * 0.4) * 0.035;

        float pxW = cos(a) * curR + isFirefly * sin(time * 0.55 + vSeed.x * 6.28) * 0.28 * motion;
        float pzW = sin(a) * curR + isFirefly * cos(time * 0.48 + vSeed.y * 6.28) * 0.24 * motion;
        float duneY = evalSnowDuneY(pxW, pzW);
        float outerLift = duneY + 0.04 + vSeed.z * 0.24;
        float fireflyLift = duneY + 0.16 + vSeed.z * 1.38 + sin(time * (0.9 + vSeed.y) + vSeed.x * 6.28) * 0.14 * motion;
        float pyW = mix(position.y + spiralWave * smoothstep(1.2, 5.0, curR), mix(outerLift + spiralWave * 0.5, fireflyLift, isFirefly), isOuter);
        vec3 p = vec3(pxW, pyW, pzW);

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;

        float innerCore = exp(-pow(max(vRadius - 1.35, 0.0) / 1.45, 1.6));
        float outerRing = exp(-pow((vRadius - 4.15) / 0.85, 2.0)) * 0.88;
        float twinkle = mix(
          0.62 + 0.38 * sin(time * (1.3 + vSeed.x * 2.4) + vSeed.y * 62.0),
          0.38 + 0.62 * pow(0.5 + 0.5 * sin(time * (1.6 + vSeed.y * 2.0) + vSeed.x * 40.0), 2.0),
          isFirefly
        );

        float ptSize = (1.85 + vSeed.z * 2.85 + innerCore * 1.8 + isGal * 0.45 + isFirefly * 2.4) * px * 11.2 / max(-mv.z, 2.8);
        gl_PointSize = clamp(ptSize, 1.2, 18.0);

        vec3 richGold = mix(vec3(1.0, 0.82, 0.32), vec3(1.0, 0.91, 0.62), vSeed.x);
        vec3 diamondWhite = mix(vec3(0.92, 0.97, 1.0), vec3(1.0, 1.0, 1.0), vSeed.x);
        vec3 goldWhite = mix(diamondWhite, richGold, step(0.55, vSeed.y));
        vec3 auroraReflect = mix(uCol1, uCol2, vSeed.z);
        float reflectAmt = mix(
          auroraIntro * smoothstep(3.1, 5.5, vRadius) * step(0.72, vSeed.z) * 0.32,
          auroraIntro * step(0.45, vSeed.z) * mix(0.44, 0.52, isFirefly),
          isOuter
        );

        vColor = mix(goldWhite, auroraReflect, reflectAmt);

        float innerDim = mix(1.0, 0.58, uTreeBuilt * smoothstep(2.35, 0.55, vRadius));
        float innerAlpha = uVortexIntro * (0.36 + 0.72 * innerCore + 0.52 * outerRing + 0.22 * vSeed.y) * 1.32 * innerDim;
        float outerTaper = smoothstep(21.5, 6.5, curR) * smoothstep(11.8, 5.2, pzW);
        float galAlpha = uGalaxyIntro * outerTaper * (0.36 + 0.48 * vSeed.y);
        float ffAlpha = uGalaxyIntro * smoothstep(20.5, 8.0, curR) * (0.45 + 0.50 * vSeed.z) * smoothstep(3.0, 4.6, curR);
        vAlpha = clamp(mix(innerAlpha, mix(galAlpha, ffAlpha, isFirefly), isOuter) * twinkle * (1.0 - disperse), 0.0, 1.0);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.008) discard;
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float r = dot(p, p);
        if (r > 1.0) discard;
        float glow = exp(-5.4 * r);
        gl_FragColor = vec4(vColor, vAlpha * glow);
        #include <colorspace_fragment>
      }
    `
  });
  const vortexPoints = new THREE.Points(vortexGeo, vortexMat);
  vortexPoints.frustumCulled = false;
  scene.add(vortexPoints);

  // Three travelling crests spread over the original rotating galaxy at touchdown.
  const rippleCount = isSmallScreen ? 2420 : 4180;
  const rippleSeeds = new Float32Array(rippleCount * 3);
  let rippleSeed = 874821;
  for (let i = 0; i < rippleCount; i++) {
    rippleSeeds[i * 3] = i / rippleCount;
    rippleSeed = (Math.imul(rippleSeed, 1664525) + 1013904223) >>> 0;
    rippleSeeds[i * 3 + 1] = rippleSeed / 4294967296;
    rippleSeed = (Math.imul(rippleSeed, 1664525) + 1013904223) >>> 0;
    rippleSeeds[i * 3 + 2] = rippleSeed / 4294967296;
  }
  const rippleMat = new THREE.ShaderMaterial({
    uniforms: { age: { value: -1 }, px: { value: 1 }, brightness: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float age, px;
      varying vec3 vColor;
      varying float vAlpha, vGlint;

      void main() {
        float echo = step(0.44, position.x);
        float inner = step(0.77, position.x);
        float localAge = age - 0.19 * echo - 0.24 * inner;
        vAlpha = 0.0;
        vGlint = 0.0;
        vColor = vec3(1.0);
        if (localAge <= 0.0 || localAge >= 1.85) {
          gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
          gl_PointSize = 1.0;
          return;
        }

        float fine = fract(position.y * 41.27 + position.z * 17.93);
        float maxRadius = 7.75 - 0.94 * echo - 1.62 * inner;
        float r = 0.14 + maxRadius * (1.0 - exp(-1.62 * localAge));
        float angle = position.y * 6.2831853 + localAge * (0.34 + inner * 0.18);
        float bandWidth = 0.23 + 0.61 * localAge;
        r = max(0.02, r + (position.z - 0.5) * bandWidth
                         + sin(angle * 3.0 - r * 1.7) * 0.13 * smoothstep(0.0, 0.5, localAge));
        float loft = (0.025 + 0.24 * fine * fine) * sin(localAge * 1.55);
        vec4 mv = modelViewMatrix * vec4(cos(angle) * r, loft, sin(angle) * r, 1.0);
        gl_Position = projectionMatrix * mv;
        vGlint = step(0.962, fine);
        gl_PointSize = clamp(px * (2.0 + fine * fine * 2.7 + 3.3 * vGlint) * 13.8 / max(5.0, -mv.z), 1.0, 15.0);
        float fade = smoothstep(0.0, 0.15, localAge) * (1.0 - smoothstep(0.55, 1.85, localAge));
        float arcs = 0.68 + 0.32 * cos(angle * 3.0 + r * 1.1);
        vAlpha = fade * arcs * (0.61 + 0.39 * fine);
        vec3 silver = mix(vec3(0.44, 0.70, 1.0), vec3(0.93, 0.98, 1.0), fine);
        vec3 blush = mix(vec3(0.52, 0.28, 1.0), vec3(1.0, 0.66, 0.87), fine);
        vec3 gold = mix(vec3(1.0, 0.64, 0.36), vec3(1.0, 0.95, 0.79), fine);
        vColor = mix(mix(silver, blush, echo), gold, inner);
      }
    `,
    fragmentShader: `
      uniform float brightness;
      varying vec3 vColor;
      varying float vAlpha, vGlint;
      void main() {
        if (vAlpha <= 0.008) discard;
        vec2 point = gl_PointCoord * 2.0 - 1.0;
        float r = dot(point, point);
        if (r > 1.0) discard;
        float core = exp(-10.0 * r);
        float glow = exp(-3.65 * r);
        float cross = vGlint * exp(-30.0 * min(abs(point.x), abs(point.y)) - 2.75 * sqrt(r));
        gl_FragColor = vec4(vColor, vAlpha * brightness * (0.98 * core + 0.26 * glow + 0.55 * cross));
        #include <colorspace_fragment>
      }
    `
  });
  const impactRipples = new THREE.Points(geometry(rippleSeeds), rippleMat);
  impactRipples.position.copy(impactPosition);
  impactRipples.frustumCulled = false;
  impactRipples.visible = false;
  scene.add(impactRipples);

  /* =========================================================
   * 3. 第三幕：32,000 粒子「三维雕塑感金白圣诞树」+ 散开星海 + 跳动爱心
   * ========================================================= */
  const count = isSmallScreen ? 19000 : 32000;
  const initial = [], scatter = [], heart = [], tints = [], grain = [], seaCols = [];

  const pureWhite = new THREE.Color("#ffffff");
  const warmWhite = new THREE.Color("#fffdf4");
  const brightGold = new THREE.Color("#ffd859");
  const champGold = new THREE.Color("#ffe496");
  const amberGold = new THREE.Color("#ffba26");
  const winterMint = new THREE.Color("#b8f2df");
  const pearlGold = new THREE.Color("#fff5d6");
  const jewelRuby = new THREE.Color("#ff597b");
  const jewelEmerald = new THREE.Color("#42f5a5");
  const seaPalette = ["#ffe396", "#ffc45c", "#fff5db", "#ff688c", "#66f5cc"].map(c => new THREE.Color(c));

  const clusterCenters = [];
  for (let k = 0; k < 88; k++) {
    const t = 0.04 + (1 - Math.pow(1 - k / 88, 0.68)) * 0.82;
    const angle = k * 2.399963;
    const r = 2.38 * Math.pow(1 - t * 0.93, 0.79);
    const y = 0.68 + t * 5.45;
    clusterCenters.push({ x: Math.cos(angle) * r, y, z: Math.sin(angle) * r, isJewel: k % 4 === 0 });
  }

  function heartOutline(a) {
    return [
      16 * Math.pow(Math.sin(a), 3) * 0.132,
      (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a) + 2.5) * 0.124
    ];
  }
  const heartRim = [heartOutline(0)], arcLengths = [0];
  for (let i = 1; i <= 512; i++) {
    const p = heartOutline(i * tau / 512), previous = heartRim[i - 1];
    heartRim.push(p);
    arcLengths.push(arcLengths[i - 1] + Math.hypot(p[0] - previous[0], p[1] - previous[1]));
  }
  function rimAt(fraction) {
    const distance = fraction * arcLengths[512];
    let lo = 0, hi = 512;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (arcLengths[mid] < distance) lo = mid;
      else hi = mid;
    }
    const progress = (distance - arcLengths[lo]) / (arcLengths[hi] - arcLengths[lo]);
    return [mix(heartRim[lo][0], heartRim[hi][0], progress), mix(heartRim[lo][1], heartRim[hi][1], progress)];
  }

  const crown = 6.50;
  const tierCount = 19;

  for (let i = 0; i < count; i++) {
    let tx, ty, tz, treeCol;

    if (i < count * 0.50) {
      // 50% 19 层三维弧面垂坠松枝裙摆（拒绝水平条纹，强化枝脊高光）
      const tier = Math.min(tierCount - 1, Math.floor((1 - Math.pow(rand(), 0.72)) * tierCount));
      const h = tier / (tierCount - 1);
      const yBase = 0.54 + h * 5.74;
      const tierMaxR = 2.60 * Math.pow(1 - h * 0.94, 0.78);
      const lobes = Math.round(15 - 6 * h);
      const tierRot = tier * 0.92;
      const a = rand() * tau;
      const radialFrac = Math.pow(rand(), 0.38);
      const ridge = Math.pow(0.5 + 0.5 * Math.cos(a * lobes + tierRot), 1.5);
      const scallopOut = 0.78 + 0.24 * ridge;
      const r = tierMaxR * radialFrac * scallopOut;
      const conicalSweep = 0.22 * (1 - radialFrac) * (0.4 + 0.6 * (1 - h))
                         - 0.25 * Math.pow(radialFrac, 1.4) * (0.45 + 0.55 * (1 - h));
      const jitter = (rand() - 0.5) * 0.05;

      tx = Math.cos(a) * r;
      ty = yBase + conicalSweep + jitter;
      tz = Math.sin(a) * r;

      const cr = rand();
      if (radialFrac > 0.78 || ridge > 0.75) {
        if (cr < 0.50) treeCol = pureWhite;
        else if (cr < 0.92) treeCol = cr < 0.72 ? brightGold : champGold;
        else treeCol = winterMint;
      } else {
        if (cr < 0.40) treeCol = warmWhite;
        else if (cr < 0.84) treeCol = cr < 0.65 ? champGold : amberGold;
        else if (cr < 0.92) treeCol = winterMint;
        else treeCol = cr < 0.96 ? jewelRuby : jewelEmerald;
      }
    } else if (i < count * 0.68) {
      // 18% 双股交织 5.5 圈 24K 暖金与钻石白丝带彩带
      const strand = i % 2;
      const t = 1 - Math.pow(rand(), 0.70);
      const angle = strand * Math.PI + 0.35 + t * tau * 5.5;
      const r = 2.62 * Math.pow(1 - t * 0.96, 0.80) + (rand() - 0.5) * 0.055;
      tx = Math.cos(angle) * r;
      ty = 0.52 + t * 5.90 + (rand() - 0.5) * 0.05;
      tz = Math.sin(angle) * r;
      const cr = rand();
      treeCol = cr < 0.78 ? (cr < 0.34 ? brightGold : (cr < 0.56 ? amberGold : champGold)) : pureWhite;
    } else if (i < count * 0.84) {
      // 16% 8 层波浪垂坠金色珍珠挂链（Catenary Pearl Swags）
      const swagIdx = Math.min(7, Math.floor((1 - Math.pow(rand(), 0.68)) * 8));
      const h = 0.07 + (swagIdx / 7) * 0.78;
      const tierR = 2.58 * Math.pow(1 - h * 0.94, 0.78);
      const swags = Math.round(11 - 4 * h);
      const a = rand() * tau;
      const u = (a * swags) / tau;
      const frac = u - Math.floor(u);
      const sag = -0.18 * (1 - 0.50 * h) * Math.sin(frac * Math.PI);
      const r = tierR * (0.96 + 0.05 * Math.cos(frac * tau)) + (rand() - 0.5) * 0.03;

      tx = Math.cos(a) * r;
      ty = 0.54 + h * 5.74 + sag + (rand() - 0.5) * 0.025;
      tz = Math.sin(a) * r;
      treeCol = rand() < 0.58 ? brightGold : pearlGold;
    } else if (i < count * 0.91) {
      // 7% 88 簇金色与红绿宝石星光微团
      const cluster = clusterCenters[i % clusterCenters.length];
      const u = rand() * tau;
      const v = rand() * 2 - 1;
      const sinV = Math.sqrt(1 - v * v);
      const crR = Math.pow(rand(), 0.6) * 0.08;
      tx = cluster.x + Math.cos(u) * sinV * crR;
      ty = cluster.y + v * crR;
      tz = cluster.z + Math.sin(u) * sinV * crR;
      treeCol = cluster.isJewel
        ? ((i % 2 === 0) ? jewelRuby : jewelEmerald)
        : (rand() < 0.58 ? brightGold : champGold);
    } else if (i < count * 0.97) {
      // 6% 温暖香槟内芯辉光
      const h = (1 - Math.pow(rand(), 0.55)) * 0.86;
      ty = 0.58 + h * 5.60;
      const maxR = 2.15 * Math.pow(1 - h * 0.95, 0.82);
      const r = maxR * Math.sqrt(rand()) * 0.68;
      const a = rand() * tau;
      tx = Math.cos(a) * r;
      tz = Math.sin(a) * r;
      treeCol = rand() < 0.58 ? champGold : warmWhite;
    } else {
      // 3% 树顶纤巧金色锥形星冠尖塔（无缝衔接 3D 切面顶星底座）
      const s = rand();
      ty = 5.85 + s * 0.70;
      const r = mix(0.42, 0.03, s) * Math.pow(rand(), 0.45);
      const a = rand() * tau;
      tx = Math.cos(a) * r;
      tz = Math.sin(a) * r;
      treeCol = rand() < 0.64 ? brightGold : pureWhite;
    }

    initial.push(tx, ty, tz);

    // 散开态 360° 记忆星海目标点
    const aSea = rand() * tau;
    const band = rand(), lane = Math.floor(rand() * 3);
    let seaCol;
    if (band < 0.52) {
      const theta = aSea + lane * 0.42;
      const ring = 2.5 + 1.85 * lane + (rand() - 0.5) * 3.1;
      const wave = (0.85 + lane * 0.34) * Math.sin(theta * 1.5 + lane * 0.45);
      scatter.push(
        Math.cos(theta) * ring * 1.28,
        1.55 + lane * 1.35 + wave + 1.05 * (rand() - 0.5),
        Math.sin(theta) * ring * 1.28
      );
    } else {
      const phi = rand() * tau;
      const cosT = rand() * 2 - 1;
      const sinT = Math.sqrt(1 - cosT * cosT);
      const rad = 2.0 + Math.pow(rand(), 0.72) * 11.5;
      scatter.push(
        Math.cos(phi) * sinT * rad,
        3.25 + cosT * rad * 0.62,
        Math.sin(phi) * sinT * rad
      );
    }

    const crSea = rand();
    if (crSea < 0.65) seaCol = crSea < 0.36 ? seaPalette[0] : seaPalette[1];
    else if (crSea < 0.80) seaCol = seaPalette[2];
    else if (crSea < 0.90) seaCol = seaPalette[3];
    else seaCol = seaPalette[4];

    const hHeart = rand() * 2 - 1, section = Math.sqrt(1 - hHeart * hHeart);
    const [hx, hy] = rimAt(aSea / tau);
    heart.push(hx * section, 3.55 + hy * section + 0.08 * hHeart * hHeart, hHeart * (0.86 + 0.15 * Math.cos(aSea * 2)));

    tints.push(treeCol.r, treeCol.g, treeCol.b);
    grain.push(rand(), rand(), rand());
    seaCols.push(seaCol.r, seaCol.g, seaCol.b);
  }

  const sparkGeo = geometry(initial, tints);
  sparkGeo.setAttribute("outPosition", new THREE.Float32BufferAttribute(scatter, 3));
  sparkGeo.setAttribute("heartPosition", new THREE.Float32BufferAttribute(heart, 3));
  sparkGeo.setAttribute("seaColor", new THREE.Float32BufferAttribute(seaCols, 3));
  sparkGeo.setAttribute("grain", new THREE.Float32BufferAttribute(grain, 3));
  const sleighOrigin = new THREE.BufferAttribute(new Float32Array(count * 4), 4);
  const sleighColor = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
  const sleighRole = new THREE.BufferAttribute(new Float32Array(count), 1);
  sparkGeo.setAttribute("sleighOrigin", sleighOrigin);
  sparkGeo.setAttribute("sleighColor", sleighColor);
  sparkGeo.setAttribute("sleighRole", sleighRole);

  const spark = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      uBuild: { value: 0 },
      uSleighTime: { value: -1 },
      uTreeSpin: { value: 0 },
      uSleighOrbit: { value: 0 },
      uSleighBounds: { value: sleighBounds },
      uSleighAspect: sleighAspect,
      disperse: { value: 0 },
      finale: { value: 0 },
      px: { value: 1 },
      pulse: { value: 4 },
      unboxWave: { value: 4 },
      motion: { value: 1 }
    },
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, uBuild, uSleighTime, disperse, finale, px, pulse, unboxWave, motion;
      uniform float uSleighOrbit, uTreeSpin;
      ${sleighFlightGLSL}
      attribute vec3 outPosition, heartPosition, seaColor, grain, sleighColor;
      attribute vec4 sleighOrigin;
      attribute float sleighRole;
      varying vec3 tint;
      varying float shimmer, flare, bokeh;

      vec2 flyingSleighStar(float age, float starSeed) {
        vec2 proportions = (sleighOrigin.xy - uSleighBounds.xy) / max(uSleighBounds.zw - uSleighBounds.xy, vec2(0.001));
        // The carriage follows the deer. Every point along the reins interpolates their motion.
        float alongRein = smoothstep(0.17, 0.62, proportions.x);
        SleighPose pose = sleighPoseAt(carriageAge(age, alongRein));
        float deer = 1.0 - smoothstep(0.43, 0.53, proportions.x);
        float legs = deer * (1.0 - smoothstep(0.14, 0.36, proportions.y));
        float beat = age * 13.0 + step(0.30, proportions.x) * 3.14159265;
        float gait = pose.entry * (1.0 - smoothstep(impactAt - 0.36, impactAt + 0.08, age));
        vec2 hoof = vec2(sin(beat) * 0.032, cos(beat) * 0.018) * legs * gait;
        vec2 artSize = uSleighBounds.zw - uSleighBounds.xy;
        float rein = sin(alongRein * 3.14159265)
                   * smoothstep(0.28, 0.39, proportions.y) * (1.0 - smoothstep(0.50, 0.61, proportions.y));
        hoof.y += (0.018 * sin(age * 10.0) + 0.030 * smoothstep(diveAt - 0.08, diveAt + 0.21, age))
                * rein * artSize.y * gait;
        float sack = smoothstep(0.77, 0.84, proportions.x) * smoothstep(0.37, 0.60, proportions.y);
        float dip = smoothstep(diveAt - 0.12, diveAt + 0.22, age)
                  * (1.0 - smoothstep(diveAt + 0.26, impactAt, age));
        hoof += vec2(0.020 * sin(age * 7.2 - 0.7) + 0.054 * dip, 0.036 * sin(age * 8.3 - 1.2))
              * artSize * sack * gait;

        // A shallow volume keeps the runners and antlers visible through both turns.
        float antlers = deer * smoothstep(0.63, 0.92, proportions.y);
        float halfWidth = mix(mix(0.185, 0.135, smoothstep(0.20, 0.55, proportions.y)), 0.091, deer);
        float crossSection = mix(starSeed * 2.0 - 1.0, 2.0 * step(0.50, starSeed) - 1.0, antlers * 0.65);
        float thickness = (halfWidth + antlers * 0.132) * crossSection * (uSleighBounds.z - uSleighBounds.x);
        return sleighPoint(pose, sleighOrigin.xy + hoof, thickness);
      }

      void main() {
        float hNorm = clamp((position.y - 0.42) / 6.12, 0.0, 1.0);
        float grow = uSleighTime >= 0.0 ? 1.0 : smoothstep(hNorm * 0.84, hNorm * 0.84 + 0.16, uBuild);
        float swirlA = atan(position.z, position.x) + (1.0 - grow) * 7.2;
        vec3 originRing = vec3(cos(swirlA) * 1.15, 0.06, sin(swirlA) * 1.15);
        vec3 treePos = mix(originRing, position, grow);
        treePos.xz += vec2(cos(time * 0.95 + grain.y * 6.28), sin(time * 0.85 + grain.x * 6.28)) * 0.014 * grow * motion;
        if (sleighRole == 1.0) {
          // Ruby sparks sit on the fixed baubles while the particle branches rotate behind them.
          float c = cos(uTreeSpin), s = sin(uTreeSpin);
          treePos.xz = mat2(c, s, -s, c) * treePos.xz;
        }

        float spread = smoothstep(grain.x * 0.21, 0.75 + grain.x * 0.25, disperse);
        float mid = sin(spread * 3.14159);
        vec3 p = mix(treePos, outPosition, spread);
        p.xz += vec2(-p.z, p.x) * mid * (0.20 + grain.z * 0.32);
        p.y += mid * 0.62 * sin(grain.z * 15.0 + grain.x * 9.0);
        p.xz += spread * vec2(cos(0.36 * time + grain.z * 25.0), sin(0.36 * time + grain.z * 25.0)) * 0.26 * motion;
        p.y += spread * 0.31 * sin(time * 0.38 + grain.y * 25.0) * motion;

        float phase = mod(time, 2.75) / 2.75;
        float beat = exp(-pow(abs(phase - 0.19) / 0.039, 2.0)) + 0.52 * exp(-pow(abs(phase - 0.34) / 0.043, 2.0));
        vec3 heartP = vec3(0.0, 3.55, 0.0) + (heartPosition - vec3(0.0, 3.55, 0.0)) * (1.0 + beat * 0.056 * motion);
        p = mix(p, heartP, smoothstep(grain.z * 0.24, 0.8 + grain.z * 0.2, finale));

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;

        vec4 mvCenter = modelViewMatrix * vec4(0.0, p.y, 0.0, 1.0);
        float front3D = smoothstep(-1.75, 1.55, mv.z - mvCenter.z);
        float depthShade = mix(mix(0.30, 1.06, front3D), 1.0, max(spread, finale));

        flare = step(0.905, grain.y);
        bokeh = smoothstep(0.86, 0.99, grain.z) * spread * (1.0 - finale * 0.7);
        float front = smoothstep(-2.2, 2.5, p.z);
        float wave = exp(-9.0 * abs(p.y - pulse * 7.5)) * (1.0 - smoothstep(0.82, 1.0, pulse));
        float radialDist = length(p.xy - vec2(0.0, 3.5));
        float unboxBurst = exp(-4.5 * abs(radialDist - unboxWave * 8.5)) * (1.0 - smoothstep(0.85, 1.0, unboxWave));

        float frontWave = exp(-pow((hNorm - uBuild * 1.04) / 0.055, 2.0)) * step(0.01, uBuild) * (1.0 - smoothstep(0.96, 1.0, uBuild));
        if (uSleighTime >= 0.0) frontWave *= 0.38;

        float topSizeScale = mix(1.0, 0.68, smoothstep(0.28, 0.96, hNorm));
        float treePt = (2.35 + 5.0 * pow(grain.y, 2.6) + flare * 11.0) * topSizeScale;
        if (sleighRole == 1.0) treePt *= 0.66;
        float seaPt = 2.8 + 6.0 * pow(grain.y, 2.7) + flare * 13.0 + bokeh * 18.0;
        float baseSize = mix(treePt, seaPt, spread) + (wave + unboxBurst + frontWave * 1.45) * 6.5 + mid * 2.0;
        gl_PointSize = clamp(px * baseSize * 12.2 / max(-mv.z, 2.8), 1.4, 46.0);

        float flicker = 0.68 + 0.32 * sin(grain.x * 68.0 + time * (1.0 + grain.y * 2.2));
        float topSoft = mix(0.96, 0.50, smoothstep(0.24, 0.94, hNorm));
        float treeAlpha = grow * ((0.56 + 0.38 * step(0.32, grain.z)) * topSoft * depthShade + frontWave * 0.45);
        shimmer = (flicker * 0.88 + 0.12) * max(max(treeAlpha, spread * (0.98 - bokeh * 0.42)), finale * 0.92) * (0.82 + 0.18 * front) + (wave + unboxBurst) * 0.58;
        vec3 baseCol = mix(color, seaColor, spread);
        baseCol = mix(baseCol, vec3(1.0, 0.97, 0.84), frontWave * 0.65);

        vec3 heartTint = mix(vec3(1.0, 0.78, 0.42), vec3(1.0, 0.32, 0.58), smoothstep(-2.0, 0.2, heartP.x));
        heartTint = mix(heartTint, vec3(0.75, 0.42, 1.0), smoothstep(0.15, 2.1, heartP.x + heartP.y * 0.08));
        tint = mix(mix(baseCol, vec3(1.0, 0.90, 0.56), (wave + unboxBurst) * 0.64), heartTint, finale);

        if (uSleighTime >= 0.0) {
          float side = smoothstep(-0.40, 0.64, sleighOrigin.x);
          float peel = 0.58 + 0.62 * grain.x + 0.69 * hNorm + 0.69 * side;
          float duration = 1.35 + 1.52 * hNorm + 0.20 * grain.z;
          vec2 departure = sleighOrigin.xy;
          vec2 velocity = vec2(0.0);
          float startSize = 1.0;
          float starSeed = 0.0;
          if (uSleighOrbit > 0.5) {
            // Copies of the same sleigh star depart together, then settle at different tree heights.
            starSeed = fract(sin(dot(sleighOrigin.xy, vec2(127.1, 311.7))) * 43758.5453);
            peel = impactAt - 0.70 + 0.21 * (1.0 - side) + 1.34 * sqrt(starSeed);
            float tracedAt = mix(riseAt + 1.12, spiralEnd, hNorm) + 0.17 * grain.z;
            if (sleighRole == 1.0) tracedAt = mix(6.82, 6.96, grain.y);
            duration = max(0.78, tracedAt - peel);
          }
          float travel = clamp((uSleighTime - peel) / duration, 0.0, 1.0);
          if (uSleighOrbit > 0.5 && travel < 1.0) {
            if (sleighOrigin.w == 0.0 && travel <= 0.07) {
              shimmer = 0.0;
              gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
              gl_PointSize = 1.0;
              return;
            }
            float originAge = min(uSleighTime, peel);
            departure = flyingSleighStar(originAge, starSeed);
            startSize = mix(1.0, 0.79, smoothstep(0.18, 1.04, originAge));
            if (travel > 0.0) {
              velocity = (flyingSleighStar(peel + 0.014, starSeed) - departure) / 0.014;
              velocity /= max(1.0, length(velocity) * 0.88);
            }
          }
          float eased = smoothstep(0.0, 1.0, travel);
          float tail = 1.0 - travel;
          float arc = 16.0 * travel * travel * tail * tail;
          vec2 target = gl_Position.xy / gl_Position.w;
          vec2 bend = vec2(-departure.x * 0.10 + (grain.x - 0.5) * 0.19,
                            0.03 + (grain.z - 0.5) * 0.20);
          if (uSleighOrbit > 0.5) {
            // Lower branches catch the sparks from the ripple first, then the higher tiers.
            bend.x += (grain.x - 0.5) * sin(grain.y * 6.28) * 0.28;
            bend.y += 0.07 + 0.08 * grain.y;
          }
          // Hermite motion gives each star the sleigh's actual velocity as it comes off.
          vec2 moving = mix(departure, target, eased) + velocity * (duration * travel * tail * tail) + bend * arc;
          vec2 dissolving = mix(departure, target, step(0.5, travel));
          gl_Position.xy = mix(dissolving, moving, motion) * gl_Position.w;

          float settled = smoothstep(0.07, 0.81, travel);
          float strength = mix(sleighOrigin.w * mix(1.08, 1.15, uSleighOrbit), shimmer, settled);
          float trace = smoothstep(0.10, 0.40, travel) * (1.0 - smoothstep(0.73, 1.0, travel));
          if (sleighRole > 0.5 && uSleighOrbit > 0.5) {
            strength += 0.47 * trace;
            arc += 0.46 * trace;
          }
          shimmer = strength * mix(abs(travel * 2.0 - 1.0), 1.0, motion);
          gl_PointSize = clamp(mix(px * sleighOrigin.z * startSize, gl_PointSize, settled) + arc * settled * 1.35 * px, 1.0, 46.0);
          flare *= settled;
          tint = mix(sleighColor, tint, smoothstep(0.29, 1.0, travel));
        } else if (uBuild < 0.005) {
          shimmer = 0.0;
        }
      }
    `,
    fragmentShader: `
      varying vec3 tint;
      varying float shimmer, flare, bokeh;
      void main() {
        if (shimmer <= 0.005) discard;
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float r = dot(p, p);
        if (r > 1.0) discard;
        float core = exp(-14.5 * r);
        float halo = exp(-4.2 * r);
        float softBokeh = smoothstep(1.0, 0.15, r) * 0.36 * bokeh;
        float rays = exp(-54.0 * min(abs(p.x), abs(p.y))) * exp(-3.1 * sqrt(r)) * flare;
        vec3 col = mix(tint, vec3(1.0, 0.98, 0.88), 0.30 * core + 0.36 * rays);
        float alpha = clamp(shimmer * (0.88 * core + 0.22 * halo + 0.58 * rays + softBokeh), 0.0, 1.0);
        gl_FragColor = vec4(col, alpha);
        #include <colorspace_fragment>
      }
    `
  });
  const particles = new THREE.Points(sparkGeo, spark);
  particles.frustumCulled = false;
  treeSpinGroup.add(particles);

  /* =========================================================
   * 3.5 围绕树身盘旋升起的 420 颗金色萤火微粒（增加粒子层叠灵动感）
   * ========================================================= */
  const emberCount = isSmallScreen ? 260 : 420;
  const emberBase = new Float32Array(emberCount * 3);
  const emberSeed = new Float32Array(emberCount * 3);
  for (let i = 0; i < emberCount; i++) {
    emberBase[i * 3] = rand() * tau;
    emberBase[i * 3 + 1] = 0.1 + rand() * 6.7;
    emberBase[i * 3 + 2] = 0.45 + rand() * 3.15;
    emberSeed[i * 3] = rand();
    emberSeed[i * 3 + 1] = rand();
    emberSeed[i * 3 + 2] = rand();
  }
  const emberGeo = geometry(emberBase);
  emberGeo.setAttribute("eSeed", new THREE.BufferAttribute(emberSeed, 3));
  const emberMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      px: { value: 1 },
      uEmberIntro: { value: 0 },
      disperse: { value: 0 },
      motion: { value: 1 }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, px, uEmberIntro, disperse, motion;
      attribute vec3 eSeed;
      varying float vAlpha, vSeed;
      void main() {
        vSeed = eSeed.z;
        float speed = 0.28 + eSeed.x * 0.42;
        float y = mod(position.y + time * speed * motion, 6.8);
        float yNorm = clamp(y / 6.8, 0.0, 1.0);
        float angle = position.x + time * (0.28 + eSeed.y * 0.35) * motion + y * 0.55;
        float rad = position.z * (1.0 - yNorm * 0.58) + 0.18 * sin(time * 1.4 + eSeed.x * 12.0);
        vec3 p = vec3(cos(angle) * rad, y, sin(angle) * rad);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;

        float arch = sin(yNorm * 3.14159);
        float twinkle = 0.58 + 0.42 * sin(time * 3.2 + eSeed.y * 40.0);
        vAlpha = uEmberIntro * (1.0 - disperse) * arch * twinkle * 0.92;
        gl_PointSize = clamp(px * (8.5 + 8.0 * eSeed.z) / max(-mv.z, 2.5), 1.4, 20.0);
      }
    `,
    fragmentShader: `
      varying float vAlpha, vSeed;
      void main() {
        if (vAlpha <= 0.01) discard;
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float r = dot(p, p);
        if (r > 1.0) discard;
        float core = exp(-12.0 * r);
        float halo = exp(-3.5 * r);
        vec3 col = mix(vec3(1.0, 0.84, 0.33), vec3(1.0, 0.94, 0.69), vSeed);
        gl_FragColor = vec4(col, vAlpha * (core * 0.9 + halo * 0.45));
        #include <colorspace_fragment>
      }
    `
  });
  const risingEmbers = new THREE.Points(emberGeo, emberMat);
  risingEmbers.frustumCulled = false;
  tree.add(risingEmbers);

  // 树顶圆润自发光奶金五角星 + 柔和暖金光晕
  const starP = V(0, crown + 0.17, 0);
  const letterStar = new THREE.Sprite(new THREE.SpriteMaterial({
    map: starburstTexture, color: 0xffe1ac, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false
  }));
  letterStar.position.copy(starP);
  letterStar.visible = false;
  scene.add(letterStar);
  const starPts = [];
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * tau / 10;
    const r = i % 2 === 0 ? 0.29 : 0.142;
    starPts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  const starShape = new THREE.Shape();
  const roundFrac = 0.28;
  const p0Next = starPts[1];
  starShape.moveTo(
    mix(starPts[0].x, p0Next.x, roundFrac),
    mix(starPts[0].y, p0Next.y, roundFrac)
  );
  for (let i = 1; i <= 10; i++) {
    const prev = starPts[(i + 9) % 10];
    const curr = starPts[i % 10];
    const next = starPts[(i + 1) % 10];
    starShape.lineTo(mix(curr.x, prev.x, roundFrac), mix(curr.y, prev.y, roundFrac));
    starShape.quadraticCurveTo(
      curr.x, curr.y,
      mix(curr.x, next.x, roundFrac), mix(curr.y, next.y, roundFrac)
    );
  }
  const starGeo = new THREE.ExtrudeGeometry(starShape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.024,
    bevelSize: 0.022,
    bevelSegments: 3,
    curveSegments: 8
  });
  starGeo.center();

  const starMat = new THREE.ShaderMaterial({
    uniforms: {
      uOpacity: { value: 0 },
      uPulse: { value: 1 },
      uCoreCol: { value: new THREE.Color("#fffbe6") },
      uMidCol: { value: new THREE.Color("#ffe285") },
      uTipCol: { value: new THREE.Color("#f6be48") }
    },
    transparent: true,
    vertexShader: `
      varying float vR, vZ;
      void main() {
        vR = clamp(length(position.xy) / 0.31, 0.0, 1.0);
        vZ = clamp(abs(position.z) / 0.048, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uOpacity, uPulse;
      uniform vec3 uCoreCol, uMidCol, uTipCol;
      varying float vR, vZ;
      void main() {
        if (uOpacity <= 0.01) discard;
        vec3 col = mix(uCoreCol, uMidCol, smoothstep(0.08, 0.58, vR));
        col = mix(col, uTipCol, smoothstep(0.58, 1.0, vR));
        col += vec3(0.06, 0.05, 0.02) * vZ;
        col *= uPulse;
        gl_FragColor = vec4(col, uOpacity);
        #include <colorspace_fragment>
      }
    `
  });

  const starModel = part(starGeo, starMat, starP.x, starP.y, starP.z);
  starModel.visible = false;

  const starGlowMat = new THREE.SpriteMaterial({
    color: 0xffd269,
    map: softTexture,
    opacity: 0,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const starGlow = new THREE.Sprite(starGlowMat);
  starGlow.position.copy(starP);
  starGlow.scale.set(1.55, 1.55, 1);
  starGlow.visible = false;
  tree.add(starGlow);

  const starRaysMat = new THREE.SpriteMaterial({
    color: 0xffe8a6,
    map: starburstTexture,
    opacity: 0,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const starRaysSprite = new THREE.Sprite(starRaysMat);
  starRaysSprite.position.copy(starP);
  starRaysSprite.scale.set(1.95, 1.95, 1);
  starRaysSprite.visible = false;
  tree.add(starRaysSprite);

  const starRaysInnerMat = new THREE.SpriteMaterial({
    color: 0xffd978,
    map: starburstTexture,
    opacity: 0,
    rotation: Math.PI / 4,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const starRaysInner = new THREE.Sprite(starRaysInnerMat);
  starRaysInner.position.copy(starP);
  starRaysInner.scale.set(1.0, 1.0, 1);
  starRaysInner.visible = false;
  tree.add(starRaysInner);

  /* =========================================================
   * 4. 恢复树侧礼物盒、小兔子、棉花糖、拍立得相卡与记忆宝石
   * ========================================================= */
  const propMats = [];
  function propMat(color, roughness = 0.45, metalness = 0.12) {
    const m = material(color, roughness, metalness);
    m.opacity = 0;
    propMats.push(m);
    return m;
  }

  let portraitGroup = null;
  function addPortrait(src) {
    const photograph = new Image();
    photograph.onload = () => {
      const note = new THREE.Group();
      note.position.set(-1.18, 2.85, 1.32);
      note.rotation.set(-0.05, -0.22, 0.11);
      note.scale.setScalar(0.76);
      tree.add(note);
      portraitGroup = note;
      const cardMap = texture((ctx, s) => {
        ctx.fillStyle = "#f9ecd5";
        ctx.fillRect(0, 0, s, s);
        const imageWidth = s * 0.86, imageHeight = s * 0.76;
        const compression = Math.max(imageWidth / photograph.width, imageHeight / photograph.height);
        ctx.save();
        ctx.beginPath();
        ctx.rect(s * 0.07, s * 0.052, imageWidth, imageHeight);
        ctx.clip();
        ctx.drawImage(
          photograph,
          s * 0.50 - photograph.width * compression / 2,
          s * 0.424 - photograph.height * compression * 0.39,
          photograph.width * compression,
          photograph.height * compression
        );
        ctx.restore();
        ctx.fillStyle = "#654d55";
        ctx.font = "25px SimSun, serif";
        ctx.textAlign = "center";
        ctx.fillText("恋恋  ♡", s * 0.50, s * 0.94);
      }, 256);
      const card = new THREE.MeshBasicMaterial({ map: cardMap, color: 0xfae8d1, transparent: true, opacity: 0, side: THREE.DoubleSide });
      propMats.push(card);
      part(new THREE.PlaneGeometry(0.63, 0.74), card, 0, 0, 0, note);
    };
    photograph.src = src;
  }

  const ballGeo = new THREE.SphereGeometry(1, 20, 14);
  const capGeo = new THREE.CylinderGeometry(0.7, 0.84, 1, 9);
  const goldCapMat = propMat("#e8b65e", 0.18, 0.78);
  const ornamentJewelColors = ["#d82e48", "#f4c44e", "#f29cb8", "#28a47c", "#fff0d4"];
  const portraitAvoidPos = V(-1.18, 2.85, 1.32);

  const mementoSpecs = [
    { angle: 0.83, y: 2.05 },
    { angle: 2.25, y: 1.32 },
    { angle: 3.74, y: 4.18 },
    { angle: 5.29, y: 2.74 },
    { angle: 0.25, y: 1.48 },
    { angle: -0.45, y: 2.38 },
    { angle: 1.15, y: 3.12 },
    { angle: 2.95, y: 2.02 },
    { angle: -1.35, y: 3.55 },
    { angle: 0.58, y: 4.55 },
    { angle: 1.85, y: 4.92 },
    { angle: -0.95, y: 5.22 },
    { angle: 3.10, y: 3.62 },
    { angle: 4.45, y: 1.65 }
  ];

  const branchMemories = [];
  const rubyBaubles = [];
  mementoSpecs.forEach((spec, i) => {
    const h = clamp((spec.y - 0.55) / 5.75, 0, 0.92);
    const r = 2.38 * Math.pow(1 - h * 0.94, 0.78);
    const p = V(Math.cos(spec.angle) * r, spec.y, Math.sin(spec.angle) * r);
    if (i >= 4 && p.distanceTo(portraitAvoidPos) < 0.55) return;

    const hex = ornamentJewelColors[i % ornamentJewelColors.length];
    const col = new THREE.Color(hex);
    const mat = propMat(col, 0.18, 0.56);
    mat.emissive.copy(col);
    mat.emissiveIntensity = 0.22;

    const radius = mix(0.105, 0.068, h);
    const bauble = new THREE.Group();
    bauble.position.copy(p);
    tree.add(bauble);
    part(ballGeo, mat, 0, 0, 0, bauble).scale.setScalar(radius);
    part(capGeo, goldCapMat, 0, radius, 0, bauble).scale.set(0.036, 0.034, 0.036);
    if (hex === ornamentJewelColors[0] && p.z > 0) {
      rubyBaubles.push({ point: p, radius });
    }

    if (i < 4) {
      branchMemories.push({ mat, point: p, color: col, lit: false });
    }
  });

  const lastLight = new THREE.Sprite(new THREE.SpriteMaterial({
    map: starburstTexture,
    color: 0xffdf9e,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0
  }));
  lastLight.position.set(1.56, 2.43, -0.56);
  lastLight.scale.setScalar(0.64);
  lastLight.visible = false;
  tree.add(lastLight);

  const mementos = new THREE.Group();
  tree.add(mementos);

  const giftBoxes = [];
  function makeGiftMesh(size, color, ribbon) {
    const box = new THREE.Group();
    const paper = propMat(color, 0.45, 0.08), trim = propMat(ribbon, 0.28, 0.5);
    part(new THREE.BoxGeometry(size, size * 0.84, size), paper, 0, size * 0.42, 0, box);
    part(new THREE.BoxGeometry(size * 1.05, size * 0.12, size * 1.05), paper, 0, size * 0.84, 0, box);
    part(new THREE.BoxGeometry(size * 0.17, size * 0.91, size * 1.065), trim, 0, size * 0.445, 0, box);
    part(new THREE.BoxGeometry(size * 1.065, size * 0.91, size * 0.15), trim, 0, size * 0.445, 0, box);
    for (const sign of [-1, 1]) {
      const bow = part(new THREE.TorusGeometry(size * 0.16, size * 0.034, 6, 18), trim, sign * size * 0.115, size * 0.99, 0, box);
      bow.scale.y = 0.66;
      bow.rotation.z = sign * 0.42;
    }
    return box;
  }
  function gift(x, y, z, size, color, ribbon, turn) {
    const box = makeGiftMesh(size, color, ribbon);
    box.position.set(x, y, z);
    box.rotation.y = turn;
    mementos.add(box);
    giftBoxes.push({ mesh: box, baseY: y, hopAt: -100, size });
  }
  gift(-2.35, 0.03, 1.05, 0.38, "#c8283c", "#ffe08a", 0.32);
  gift(-2.78, 0.03, 0.42, 0.30, "#1f7a58", "#ffdf96", -0.24);
  gift(-1.88, 0.03, 1.52, 0.28, "#f6ebd6", "#d8384d", 0.55);
  gift(2.38, 0.03, 1.02, 0.36, "#217f62", "#f6d887", -0.35);
  gift(2.82, 0.03, 0.38, 0.31, "#c93145", "#fff0c2", 0.42);
  gift(1.88, 0.03, 1.50, 0.28, "#df9e48", "#fff4d9", -0.52);

  const goldMat = material("#e8b65e", 0.18, 0.78);
  const rabbit = new THREE.Group();
  rabbit.position.set(2.05, 0.04, 1.85);
  rabbit.rotation.y = -0.45;
  rabbit.scale.setScalar(0.64);
  mementos.add(rabbit);
  const fur = propMat("#f3ebe2"), lining = propMat("#f59fb0"), eye = propMat("#3c2b33");
  function plush(x, y, z, rx, ry, rz, mat = fur) {
    const mesh = part(ballGeo, mat, x, y, z, rabbit);
    mesh.scale.set(rx, ry, rz);
    return mesh;
  }
  plush(0, 0.23, 0, 0.21, 0.23, 0.18);
  plush(0, 0.47, 0.015, 0.20, 0.17, 0.17);
  for (const sign of [-1, 1]) {
    plush(sign * 0.11, 0.67, 0, 0.064, 0.20, 0.054).rotation.z = -sign * 0.35;
    plush(sign * 0.115, 0.682, 0.041, 0.035, 0.147, 0.013, lining).rotation.z = -sign * 0.35;
    plush(sign * 0.12, 0.10, 0.115, 0.098, 0.076, 0.108);
    plush(sign * 0.065, 0.49, 0.168, 0.014, 0.019, 0.012, eye);
  }
  plush(0, 0.452, 0.182, 0.023, 0.014, 0.01, lining);

  const floss = new THREE.Group();
  floss.position.set(-2.05, 0.16, 1.84);
  floss.rotation.z = 0.21;
  floss.scale.setScalar(0.65);
  mementos.add(floss);
  const stick = propMat("#e3b36b"), candy = propMat("#f7bed4"), sugar = propMat("#faebe5");
  part(new THREE.CylinderGeometry(0.018, 0.018, 0.66, 7), stick, 0, 0.13, 0, floss);
  for (let i = 0; i < 10; i++) {
    const a = i * 2.52;
    part(ballGeo, i % 3 === 0 ? sugar : candy, 0.11 * Math.cos(a), 0.54 + 0.16 * rand(), 0.098 * Math.sin(a), floss)
      .scale.set(0.14 + 0.06 * rand(), 0.16 + 0.065 * rand(), 0.135);
  }

  /* =========================================================
   * 4.2 雪原环境 v2：星尘霜雪松林 + 极光地面薄雾 + 鎏金六角宫灯与花彩灯串 + 树侧小雪人
   * ========================================================= */
  const snowEnvGroup = new THREE.Group();
  snowEnvGroup.visible = false;
  scene.add(snowEnvGroup);
  const snowEnvGlowMats = [];
  const snowLanterns = [];

  // A. 7,360 粒子「雕塑感星辰霜雪松林」（与主圣诞树粒子语言完全统一）
  const pineForestSpecs = [
    [-6.3, -4.3, 1.52, 0.56], [-8.0, -5.6, 1.88, 0.68], [-9.9, -6.9, 1.66, 0.60], [-12.1, -8.3, 2.08, 0.76],
    [-14.6, -9.8, 1.82, 0.66], [-7.4, -8.1, 1.38, 0.50], [-10.8, -4.8, 1.24, 0.46], [-15.8, -6.5, 1.44, 0.52],
    [6.4, -4.4, 1.56, 0.58], [8.2, -5.7, 1.94, 0.70], [10.1, -6.8, 1.64, 0.59], [12.3, -8.2, 2.14, 0.78],
    [14.8, -9.6, 1.80, 0.65], [7.6, -8.0, 1.36, 0.49], [11.0, -4.7, 1.22, 0.45], [16.0, -6.4, 1.46, 0.53]
  ];
  const ptsPerPine = isSmallScreen ? 280 : 460;
  const forestCount = pineForestSpecs.length * ptsPerPine;
  const forestPos = new Float32Array(forestCount * 3);
  const forestSeed = new Float32Array(forestCount * 3);
  const forestLocalH = new Float32Array(forestCount);

  pineForestSpecs.forEach(([px, pz, pHeight, pRadius], tIdx) => {
    const baseY = -0.03 + evalSnowDuneY(px, pz);
    const tierCount = 6;
    for (let j = 0; j < ptsPerPine; j++) {
      const idx = tIdx * ptsPerPine + j;
      let lx, ly, lz, localH;
      if (j < 6) {
        const a = j * tau / 6;
        const r = j === 0 ? 0 : 0.032 * rand();
        lx = Math.cos(a) * r;
        lz = Math.sin(a) * r;
        localH = 0.98 + rand() * 0.04;
        ly = pHeight * localH;
      } else {
        const tier = j % tierCount;
        const tierT = tier / tierCount;
        const radialT = Math.pow(rand(), 0.72);
        const branchA = rand() * tau;
        const whorl = 1 + 0.14 * Math.sin(branchA * 7.0 + tIdx);
        const coneR = pRadius * Math.pow(1 - tierT * 0.86, 0.82) * radialT * whorl;
        const droop = 0.10 * pHeight * Math.pow(radialT, 1.45) * (1 - tierT * 0.45);
        localH = clamp(0.10 + tierT * 0.84 + (rand() - 0.5) * 0.08 - droop / pHeight, 0.04, 0.99);
        lx = Math.cos(branchA) * coneR;
        lz = Math.sin(branchA) * coneR;
        ly = localH * pHeight;
      }
      forestPos[idx * 3] = px + lx;
      forestPos[idx * 3 + 1] = baseY + ly;
      forestPos[idx * 3 + 2] = pz + lz;
      forestSeed[idx * 3] = rand();
      forestSeed[idx * 3 + 1] = rand();
      forestSeed[idx * 3 + 2] = rand();
      forestLocalH[idx] = localH;
    }
  });

  const forestGeo = geometry(forestPos);
  forestGeo.setAttribute("fSeed", new THREE.BufferAttribute(forestSeed, 3));
  forestGeo.setAttribute("fLocalH", new THREE.BufferAttribute(forestLocalH, 1));

  const forestMat = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      px: { value: 1 },
      uForestIntro: { value: 0 },
      auroraIntro: { value: 0 },
      disperse: { value: 0 },
      motion: { value: 1 },
      uCol1: { value: initialTheme.c1.clone() },
      uCol2: { value: initialTheme.c2.clone() }
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float time, px, uForestIntro, auroraIntro, disperse, motion;
      uniform vec3 uCol1, uCol2;
      attribute vec3 fSeed;
      attribute float fLocalH;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vec3 p = position;
        float sway = sin(time * 1.15 + fSeed.y * 6.28 + p.x * 0.4) * 0.038 * fLocalH * motion;
        p.x += sway;
        p.z += cos(time * 0.9 + fSeed.x * 6.28) * 0.020 * fLocalH * motion;

        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;

        float twinkle = 0.58 + 0.42 * sin(time * (1.2 + fSeed.x * 2.4) + fSeed.y * 50.0);
        float tipBoost = smoothstep(0.75, 0.99, fLocalH) * 0.9;
        float ptSize = (1.65 + fSeed.z * 2.45 + tipBoost) * px * 11.4 / max(-mv.z, 3.0);
        gl_PointSize = clamp(ptSize, 1.2, 13.0);

        vec3 frostSilver = mix(vec3(0.76, 0.90, 1.0), vec3(0.95, 0.99, 1.0), fLocalH);
        vec3 auroraFrost = mix(uCol1, vec3(0.78, 0.95, 1.0), 0.42);
        vec3 warmDew = vec3(1.0, 0.86, 0.52);

        vec3 baseCol = mix(frostSilver, auroraFrost, smoothstep(0.58, 0.86, fSeed.x) * (0.45 + 0.55 * auroraIntro));
        vColor = mix(baseCol, warmDew, step(0.84, fSeed.y));

        float vis = uForestIntro * (1.0 - smoothstep(0.05, 0.65, disperse));
        vAlpha = clamp(vis * (0.34 + 0.52 * fSeed.z + 0.28 * fLocalH) * twinkle, 0.0, 0.92);
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      void main() {
        if (vAlpha <= 0.008) discard;
        vec2 p = gl_PointCoord * 2.0 - 1.0;
        float r = dot(p, p);
        if (r > 1.0) discard;
        float glow = exp(-5.2 * r);
        gl_FragColor = vec4(vColor, vAlpha * glow);
        #include <colorspace_fragment>
      }
    `
  });
  const forestPoints = new THREE.Points(forestGeo, forestMat);
  forestPoints.frustumCulled = false;
  forestPoints.visible = false;
  scene.add(forestPoints);

  // B. 8 缕极光地面轻雾飘带（柔化远山与雪林过渡）
  const mistTexture = texture((ctx, size) => {
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.scale(1, 0.34);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, size * 0.46);
    g.addColorStop(0, "rgba(255, 255, 255, 0.52)");
    g.addColorStop(0.45, "rgba(220, 245, 255, 0.22)");
    g.addColorStop(1, "rgba(180, 230, 255, 0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, size * 0.46, 0, tau);
    ctx.fill();
    ctx.restore();
  }, 256);

  const mistGroup = new THREE.Group();
  mistGroup.visible = false;
  scene.add(mistGroup);
  const mistEntries = [];
  const mistSpecs = [
    [-13.5, -11.2, 10.5, 2.1, 0.075],
    [-8.8, -7.2, 8.2, 1.65, 0.085],
    [-11.2, -9.4, 9.4, 1.85, 0.070],
    [-6.6, -5.2, 7.6, 1.50, 0.068],
    [6.8, -5.4, 7.8, 1.55, 0.068],
    [9.2, -7.5, 8.6, 1.70, 0.085],
    [11.6, -9.6, 9.6, 1.90, 0.072],
    [13.8, -11.6, 10.8, 2.15, 0.075]
  ];
  mistSpecs.forEach(([mx, mz, sx, sy, baseOp], idx) => {
    const my = -0.03 + evalSnowDuneY(mx, mz) + sy * 0.34;
    const mat = new THREE.SpriteMaterial({
      map: mistTexture,
      color: 0x8ad8f0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const sp = new THREE.Sprite(mat);
    sp.position.set(mx, my, mz);
    sp.scale.set(sx, sy, 1);
    mistGroup.add(sp);
    mistEntries.push({ sprite: sp, mat, baseX: mx, baseOp, phase: idx * 0.95 });
  });

  // C. 6 盏鎏金六角宫灯 + 2 条垂落星光串灯花环
  const filigreeGoldMat = propMat("#e6b65c", 0.24, 0.78);
  const lanternGlassMat = propMat("#ffe4a3", 0.16, 0.08);
  lanternGlassMat.emissive.set("#ffb944");
  lanternGlassMat.emissiveIntensity = 0.62;
  lanternGlassMat.opacity = 0;

  const flameCoreMat = propMat("#fff9e2", 0.10, 0.05);
  flameCoreMat.emissive.set("#ffd97a");
  flameCoreMat.emissiveIntensity = 0.95;

  const lBaseGeo = new THREE.CylinderGeometry(0.115, 0.140, 0.042, 6);
  const lGlassGeo = new THREE.CylinderGeometry(0.080, 0.066, 0.185, 6);
  const lRibGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.195, 5);
  const lRoofGeo = new THREE.ConeGeometry(0.132, 0.092, 6);
  const lLoopGeo = new THREE.TorusGeometry(0.025, 0.006, 6, 14);
  const lFlameGeo = new THREE.SphereGeometry(0.034, 10, 8);

  const lanternSpecs = [
    [-3.65, 1.22, 1.00],
    [-4.95, 0.12, 0.94],
    [-4.38, -1.72, 0.88],
    [3.72, 1.16, 1.00],
    [5.05, 0.18, 0.94],
    [4.48, -1.66, 0.88]
  ];
  lanternSpecs.forEach(([lx, lz, sc], idx) => {
    const ly = -0.02 + evalSnowDuneY(lx, lz);
    const lantern = new THREE.Group();
    lantern.position.set(lx, ly, lz);
    lantern.scale.setScalar(sc);
    lantern.rotation.y = idx * 0.52;
    snowEnvGroup.add(lantern);

    part(lBaseGeo, filigreeGoldMat, 0, 0.021, 0, lantern);
    part(lGlassGeo, lanternGlassMat, 0, 0.132, 0, lantern);
    for (let k = 0; k < 3; k++) {
      const a = k * (tau / 3) + Math.PI / 6;
      part(lRibGeo, filigreeGoldMat, Math.cos(a) * 0.082, 0.135, Math.sin(a) * 0.082, lantern);
    }
    part(lRoofGeo, filigreeGoldMat, 0, 0.270, 0, lantern);
    part(lLoopGeo, filigreeGoldMat, 0, 0.326, 0, lantern);
    part(lFlameGeo, flameCoreMat, 0, 0.132, 0, lantern);

    const glowMat = new THREE.SpriteMaterial({
      map: softTexture,
      color: 0xffd87c,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    const glowSp = new THREE.Sprite(glowMat);
    glowSp.position.set(0, 0.14, 0);
    glowSp.scale.set(0.62, 0.62, 1);
    lantern.add(glowSp);
    snowEnvGlowMats.push({ mat: glowMat, baseOp: 0.36, phase: idx * 1.15 });
    snowLanterns.push({ mesh: lantern, baseY: ly, hopAt: -100, worldPos: V(lx, ly + 0.16 * sc, lz) });
  });

  // 垂落星光串灯花环连接左右两翼宫灯
  const fairyGoldMat = propMat("#ffe9aa", 0.12, 0.1);
  fairyGoldMat.emissive.set("#ffcf68");
  fairyGoldMat.emissiveIntensity = 0.90;
  const fairyRoseMat = propMat("#ffd4e2", 0.12, 0.1);
  fairyRoseMat.emissive.set("#ff9ec0");
  fairyRoseMat.emissiveIntensity = 0.85;
  const fairyBulbGeo = new THREE.SphereGeometry(0.022, 8, 6);

  function buildFairyGarland(waypoints, phaseOffset) {
    const pts = [];
    for (let i = 0; i < waypoints.length - 1; i++) {
      const [ax, az, ayOff] = waypoints[i];
      const [bx, bz, byOff] = waypoints[i + 1];
      const ay = -0.02 + evalSnowDuneY(ax, az) + ayOff;
      const by = -0.02 + evalSnowDuneY(bx, bz) + byOff;
      const segs = 6;
      for (let s = 0; s < segs; s++) {
        if (i > 0 && s === 0) continue;
        const t = s / segs;
        const px = mix(ax, bx, t);
        const pz = mix(az, bz, t);
        const sag = Math.sin(t * Math.PI) * 0.12;
        const groundFloor = -0.02 + evalSnowDuneY(px, pz) + 0.045;
        const py = Math.max(groundFloor, mix(ay, by, t) - sag);
        pts.push(V(px, py, pz));
      }
    }
    const lastWp = waypoints[waypoints.length - 1];
    pts.push(V(lastWp[0], -0.02 + evalSnowDuneY(lastWp[0], lastWp[1]) + lastWp[2], lastWp[1]));

    const curve = new THREE.CatmullRomCurve3(pts);
    const tubeMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.0075, 5, false), filigreeGoldMat);
    snowEnvGroup.add(tubeMesh);

    const bulbCount = 10;
    for (let b = 1; b < bulbCount; b++) {
      const u = b / bulbCount;
      const bp = curve.getPoint(u);
      const isGold = b % 3 !== 0;
      part(fairyBulbGeo, isGold ? fairyGoldMat : fairyRoseMat, bp.x, bp.y - 0.015, bp.z, snowEnvGroup);
      const bMat = new THREE.SpriteMaterial({
        map: softTexture,
        color: isGold ? 0xffe394 : 0xffcad8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      });
      const bSp = new THREE.Sprite(bMat);
      bSp.position.set(bp.x, bp.y - 0.015, bp.z);
      bSp.scale.set(0.24, 0.24, 1);
      snowEnvGroup.add(bSp);
      snowEnvGlowMats.push({ mat: bMat, baseOp: 0.42, phase: phaseOffset + b * 0.72 });
    }
  }
  buildFairyGarland([[-2.80, 1.15, 0.14], [-3.65, 1.22, 0.22], [-4.95, 0.12, 0.21], [-4.38, -1.72, 0.20]], 0.2);
  buildFairyGarland([[2.82, 1.12, 0.14], [3.72, 1.16, 0.22], [5.05, 0.18, 0.21], [4.48, -1.66, 0.20]], 1.7);

  // D. 树侧互动红围巾小雪人（左侧与右侧小兔子对称守护）
  const snowman = new THREE.Group();
  const snowmanX = -2.96, snowmanZ = 1.56;
  const snowmanBaseY = -0.02 + evalSnowDuneY(snowmanX, snowmanZ);
  snowman.position.set(snowmanX, snowmanBaseY, snowmanZ);
  snowman.rotation.y = 0.44;
  snowman.scale.setScalar(0.68);
  mementos.add(snowman);

  const smSnow = propMat("#f3f8ff", 0.56, 0.06);
  smSnow.emissive.set("#264666");
  smSnow.emissiveIntensity = 0.12;
  const smRed = propMat("#d63246", 0.42, 0.10);
  const smCarrot = propMat("#f48838", 0.40, 0.08);
  const smCoal = propMat("#2c232e", 0.35, 0.15);
  const smBlush = propMat("#f79eb2", 0.50, 0.05);
  const smTwig = propMat("#7a543e", 0.75, 0.04);

  part(ballGeo, smSnow, 0, 0.21, 0, snowman).scale.set(0.24, 0.21, 0.23);
  part(ballGeo, smSnow, 0, 0.49, 0.01, snowman).scale.set(0.175, 0.165, 0.17);
  // 红围巾与金边尾带
  const scarfRing = part(new THREE.TorusGeometry(0.128, 0.032, 8, 18), smRed, 0, 0.36, 0.01, snowman);
  scarfRing.rotation.x = Math.PI / 2;
  const scarfTail = part(new THREE.BoxGeometry(0.055, 0.15, 0.022), smRed, 0.095, 0.28, 0.125, snowman);
  scarfTail.rotation.set(-0.22, 0, -0.18);
  part(new THREE.BoxGeometry(0.058, 0.024, 0.026), filigreeGoldMat, 0.105, 0.225, 0.14, snowman).rotation.set(-0.22, 0, -0.18);
  // 圣诞帽
  const smHat = new THREE.Group();
  smHat.position.set(-0.02, 0.635, 0.01);
  smHat.rotation.z = 0.16;
  snowman.add(smHat);
  part(new THREE.TorusGeometry(0.118, 0.026, 7, 16), smSnow, 0, 0, 0, smHat).rotation.x = Math.PI / 2;
  part(new THREE.ConeGeometry(0.112, 0.22, 12), smRed, 0, 0.105, 0, smHat);
  part(ballGeo, smSnow, 0, 0.22, 0, smHat).scale.setScalar(0.036);
  // 五官、腮红、金扣与小树枝手
  const nose = part(new THREE.ConeGeometry(0.022, 0.095, 8), smCarrot, 0, 0.49, 0.205, snowman);
  nose.rotation.x = Math.PI / 2;
  for (const sign of [-1, 1]) {
    part(ballGeo, smCoal, sign * 0.058, 0.535, 0.158, snowman).scale.setScalar(0.017);
    part(ballGeo, smBlush, sign * 0.092, 0.485, 0.145, snowman).scale.set(0.026, 0.018, 0.012);
    const arm = part(new THREE.CylinderGeometry(0.009, 0.012, 0.22, 6), smTwig, sign * 0.25, 0.30, 0.02, snowman);
    arm.rotation.z = -sign * 0.92;
    arm.rotation.y = sign * 0.25;
  }
  part(ballGeo, filigreeGoldMat, 0, 0.26, 0.222, snowman).scale.setScalar(0.020);
  part(ballGeo, filigreeGoldMat, 0, 0.18, 0.232, snowman).scale.setScalar(0.020);

  /* =========================================================
   * 4.5 散开态 3D 悬浮微缩礼盒与鎏金彩球 + 3D 记忆碎片 + 星座连线
   * ========================================================= */
  const charmGroup = new THREE.Group();
  charmGroup.visible = false;
  tree.add(charmGroup);
  const charms = [];
  const charmBoxColors = ["#d62e42", "#20805c", "#f3c168", "#f7ecd5"];
  const charmRibbonColors = ["#ffe293", "#ffd87b", "#c92b3f", "#d6354a"];
  const charmBallMats = [
    new THREE.MeshStandardMaterial({ color: 0xffd37a, roughness: 0.18, metalness: 0.78, transparent: true }),
    new THREE.MeshStandardMaterial({ color: 0xd93048, roughness: 0.22, metalness: 0.55, transparent: true }),
    new THREE.MeshStandardMaterial({ color: 0x38ba8b, roughness: 0.25, metalness: 0.48, transparent: true }),
    new THREE.MeshStandardMaterial({ color: 0xfff0cc, roughness: 0.20, metalness: 0.65, transparent: true })
  ];
  const miniStarShape = new THREE.Shape();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI / 2 + i * tau / 10, r = i % 2 === 0 ? 0.16 : 0.07;
    if (!i) miniStarShape.moveTo(r * Math.cos(a), r * Math.sin(a));
    else miniStarShape.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  const miniStarGeo = new THREE.ExtrudeGeometry(miniStarShape, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 1 });

  function pickScatterPos(idx, total) {
    const angle = (idx / total) * tau * 2.39996 + rand() * 0.45;
    const radius = 2.4 + rand() * 7.8;
    const elev = (rand() - 0.5) * 6.8;
    return V(Math.cos(angle) * radius, 3.25 + elev, Math.sin(angle) * radius);
  }

  const totalCharms = isSmallScreen ? 28 : 40;
  for (let i = 0; i < totalCharms; i++) {
    const t = 0.08 + rand() * 0.78;
    const a = rand() * tau;
    const r = 1.95 * Math.pow(1 - t, 0.82);
    const treePos = V(Math.cos(a) * r, 0.72 + t * 4.85, Math.sin(a) * r);
    const scatterPos = pickScatterPos(i, totalCharms);

    let mesh;
    const ownMats = [];
    if (i < 20) {
      const ci = i % charmBoxColors.length;
      const boxPaper = new THREE.MeshStandardMaterial({ color: charmBoxColors[ci], roughness: 0.42, metalness: 0.14, transparent: true });
      const boxTrim = new THREE.MeshStandardMaterial({ color: charmRibbonColors[ci], roughness: 0.25, metalness: 0.58, transparent: true });
      ownMats.push(boxPaper, boxTrim);
      const s = 0.19 + rand() * 0.11;
      mesh = new THREE.Group();
      part(new THREE.BoxGeometry(s, s * 0.86, s), boxPaper, 0, 0, 0, mesh);
      part(new THREE.BoxGeometry(s * 0.18, s * 0.92, s * 1.05), boxTrim, 0, 0, 0, mesh);
      part(new THREE.BoxGeometry(s * 1.05, s * 0.92, s * 0.16), boxTrim, 0, 0, 0, mesh);
      for (const sign of [-1, 1]) {
        const bow = part(new THREE.TorusGeometry(s * 0.16, s * 0.036, 5, 14), boxTrim, sign * s * 0.11, s * 0.50, 0, mesh);
        bow.scale.y = 0.65;
        bow.rotation.z = sign * 0.4;
      }
    } else if (i < 34) {
      const m = charmBallMats[i % charmBallMats.length].clone();
      ownMats.push(m);
      mesh = new THREE.Group();
      const s = 0.11 + rand() * 0.065;
      part(ballGeo, m, 0, 0, 0, mesh).scale.setScalar(s);
      part(capGeo, goldMat, 0, s, 0, mesh).scale.set(0.04, 0.035, 0.04);
    } else {
      const m = new THREE.MeshStandardMaterial({
        color: 0xffe18f,
        emissive: 0xffb347,
        emissiveIntensity: 0.55,
        roughness: 0.22,
        metalness: 0.6,
        transparent: true
      });
      ownMats.push(m);
      mesh = new THREE.Mesh(miniStarGeo, m);
      mesh.scale.setScalar(0.85 + rand() * 0.35);
    }

    mesh.position.copy(treePos);
    charmGroup.add(mesh);
    charms.push({
      mesh,
      mats: ownMats,
      treePos,
      scatterPos,
      phase: rand() * tau,
      spinX: (rand() - 0.5) * 0.7,
      spinY: (rand() - 0.5) * 1.1,
      arc: 0.65 + rand() * 0.9
    });
  }

  const shardGroup = new THREE.Group();
  shardGroup.visible = false;
  tree.add(shardGroup);

  const memoryShards = [];
  const unlockedOrder = [];
  let hoveredShard = null;
  let activeShard = null;
  const seenShards = new Set();
  const favoriteShards = new Set();
  let favoriteGlowAt = -100;
  let relatedShard = null;

  const cLineGeo = new THREE.BufferGeometry();
  cLineGeo.setDrawRange(0, 0);
  const cLineMat = new THREE.LineBasicMaterial({
    color: 0xffe49e,
    transparent: true,
    opacity: 0.58,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const constellationLine = new THREE.Line(cLineGeo, cLineMat);
  constellationLine.frustumCulled = false;
  shardGroup.add(constellationLine);

  const cSparkCount = 36;
  const cSparkPositions = new Float32Array(cSparkCount * 3);
  const cSparkGeo = new THREE.BufferGeometry();
  cSparkGeo.setAttribute("position", new THREE.BufferAttribute(cSparkPositions, 3));
  const cSparkMat = new THREE.PointsMaterial({
    map: softTexture,
    size: 0.24,
    color: 0xffeba8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const constellationSparks = new THREE.Points(cSparkGeo, cSparkMat);
  constellationSparks.frustumCulled = false;
  shardGroup.add(constellationSparks);

  function parseObjectPos(posStr) {
    const parts = String(posStr || "50% 50%").trim().split(/\s+/);
    const px = parseFloat(parts[0]) || 50;
    const py = parseFloat(parts[1] || parts[0]) || 50;
    return [clamp(px / 100, 0, 1), clamp(py / 100, 0, 1)];
  }

  function paintShardCanvas(ctx, size, img, posStr) {
    const half = size / 2;
    ctx.clearRect(0, 0, size, size);

    const outerGlow = ctx.createRadialGradient(half, half, size * 0.34, half, half, half);
    outerGlow.addColorStop(0, "rgba(255, 224, 152, 0.55)");
    outerGlow.addColorStop(0.65, "rgba(255, 200, 108, 0.16)");
    outerGlow.addColorStop(1, "rgba(255, 200, 108, 0)");
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(half, half, half, 0, tau);
    ctx.fill();

    const photoR = size * 0.375;
    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, photoR, 0, tau);
    ctx.clip();

    if (img && img.naturalWidth > 0) {
      const [fx, fy] = parseObjectPos(posStr);
      const diam = photoR * 2;
      const scale = Math.max(diam / img.naturalWidth, diam / img.naturalHeight);
      const dw = img.naturalWidth * scale;
      const dh = img.naturalHeight * scale;
      const dx = half - photoR - (dw - diam) * fx;
      const dy = half - photoR - (dh - diam) * fy;
      ctx.drawImage(img, dx, dy, dw, dh);

      const innerRim = ctx.createRadialGradient(half, half, photoR * 0.68, half, half, photoR);
      innerRim.addColorStop(0, "rgba(255, 232, 180, 0)");
      innerRim.addColorStop(1, "rgba(255, 214, 130, 0.28)");
      ctx.fillStyle = innerRim;
      ctx.fillRect(half - photoR, half - photoR, diam, diam);
    } else {
      const bg = ctx.createRadialGradient(half, half, 0, half, half, photoR);
      bg.addColorStop(0, "#244958");
      bg.addColorStop(1, "#0b1e29");
      ctx.fillStyle = bg;
      ctx.fillRect(half - photoR, half - photoR, photoR * 2, photoR * 2);
    }
    ctx.restore();

    const ringGrad = ctx.createLinearGradient(half - photoR, half - photoR, half + photoR, half + photoR);
    ringGrad.addColorStop(0, "#fff8e0");
    ringGrad.addColorStop(0.45, "#ffd078");
    ringGrad.addColorStop(1, "#ffe8ae");

    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = size * 0.022;
    ctx.beginPath();
    ctx.arc(half, half, photoR, 0, tau);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 236, 182, 0.55)";
    ctx.lineWidth = size * 0.008;
    ctx.setLineDash([size * 0.032, size * 0.024]);
    ctx.beginPath();
    ctx.arc(half, half, photoR * 1.11, 0, tau);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function setMemories(photoList) {
    for (const s of memoryShards) shardGroup.remove(s.holder);
    memoryShards.length = 0;
    unlockedOrder.length = 0;
    seenShards.clear();
    // Leave room to close the constellation by returning to its first photo.
    const linePositions = new Float32Array((photoList.length + 1) * 3);
    cLineGeo.setAttribute("position", new THREE.BufferAttribute(linePositions, 3).setUsage(THREE.DynamicDrawUsage));
    cLineGeo.setDrawRange(0, 0);

    const layoutSpecs = [
      { az: 0.08, rad: 4.1, y: 3.95 },
      { az: 0.62, rad: 5.3, y: 2.35 },
      { az: -0.58, rad: 4.8, y: 4.75 },
      { az: 1.24, rad: 4.5, y: 3.35 },
      { az: -1.18, rad: 5.9, y: 2.15 },
      { az: 0.24, rad: 6.4, y: 1.55 },
      { az: 1.88, rad: 4.9, y: 4.65 },
      { az: -1.85, rad: 4.4, y: 3.65 },
      { az: 2.52, rad: 5.7, y: 2.55 },
      { az: -2.48, rad: 5.1, y: 4.85 },
      { az: 3.12, rad: 4.2, y: 3.15 },
      { az: -0.26, rad: 4.3, y: 2.85 }
    ];

    // Keep the original slots. Additional memories fill staggered upper and lower bands.
    function layoutFor(index) {
      if (index < layoutSpecs.length) return layoutSpecs[index];
      const offset = index - layoutSpecs.length;
      const upper = offset % 2 === 1;
      const az = Math.floor(offset / 2) * Math.PI * (3 - Math.sqrt(5)) + (upper ? 0.82 : 0.21);
      return {
        az,
        rad: (upper ? 4.84 : 5.28) + 0.35 * Math.sin(az * 2),
        y: (upper ? 5.86 : 0.96) + 0.24 * Math.cos(az * 1.7)
      };
    }

    photoList.forEach((item, i) => {
      const spec = layoutFor(i);
      const seaPos = V(Math.sin(spec.az) * spec.rad, spec.y, Math.cos(spec.az) * spec.rad);
      const treePos = V(Math.sin(spec.az) * 0.7, 2.2 + (i % 5) * 0.55, Math.cos(spec.az) * 0.7);

      const cvs = document.createElement("canvas");
      cvs.width = cvs.height = 512;
      const ctx = cvs.getContext("2d");
      paintShardCanvas(ctx, 512, null, item.position);

      const tex = new THREE.CanvasTexture(cvs);
      tex.colorSpace = THREE.SRGBColorSpace;

      const img = new Image();
      img.onload = () => {
        paintShardCanvas(ctx, 512, img, item.position);
        tex.needsUpdate = true;
      };
      img.src = item.src;

      const holder = new THREE.Group();
      holder.position.copy(treePos);
      shardGroup.add(holder);

      const auraMat = new THREE.SpriteMaterial({
        map: softTexture, color: 0xffd886, transparent: true, opacity: 0.45,
        depthWrite: false, blending: THREE.AdditiveBlending
      });
      const auraSprite = new THREE.Sprite(auraMat);
      auraSprite.scale.setScalar(2.15);
      holder.add(auraSprite);

      const shardMat = new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false });
      const shardSprite = new THREE.Sprite(shardMat);
      const baseScale = isSmallScreen ? 1.24 : 1.38;
      shardSprite.scale.setScalar(baseScale);
      holder.add(shardSprite);

      memoryShards.push({
        index: i, holder, auraSprite, auraMat, shardSprite, shardMat,
        treePos, seaPos, baseScale, hoverLerp: 0, phase: i * 1.15
      });
    });
  }

  /* =========================================================
   * 5. 第五幕：细丝弧线垂柳烟花（300 射线 × 3 段曲线拖尾）& 迷你星火
   * ========================================================= */
  const fireworkGroup = new THREE.Group();
  scene.add(fireworkGroup);
  const activeFireworks = [];
  const fwPalette = [
    ["#ffdf94", "#fff8e6"],
    ["#bfeaff", "#ffffff"],
    ["#ffd0e2", "#fff5f9"],
    ["#9ff7d6", "#ffffff"]
  ];
  let fwSeed = 0;

  function launchFirework(customOrigin = null, forceWillow = false) {
    const isHeartShape = !forceWillow && (fwSeed % 4 === 3);
    const pair = fwPalette[fwSeed % fwPalette.length];
    fwSeed++;

    const origin = customOrigin || V(
      (Math.random() - 0.5) * 9.0,
      4.5 + Math.random() * 2.5,
      -6.0 + Math.random() * 4.5
    );
    const pCount = 300;
    const pPos = new Float32Array(pCount * 3);
    const vel = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    const hist = new Float32Array(pCount * 4 * 3);
    const segCount = 3;
    const lPos = new Float32Array(pCount * segCount * 2 * 3);
    const lCol = new Float32Array(pCount * segCount * 2 * 3);

    const cPrimary = new THREE.Color(pair[0]);
    const cTip = new THREE.Color(pair[1]);

    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = origin.x;
      pPos[i * 3 + 1] = origin.y;
      pPos[i * 3 + 2] = origin.z;

      for (let h = 0; h < 4; h++) {
        const hi = (i * 4 + h) * 3;
        hist[hi] = origin.x;
        hist[hi + 1] = origin.y;
        hist[hi + 2] = origin.z;
      }

      let vx, vy, vz;
      if (isHeartShape) {
        const t = (i / pCount) * tau;
        const jit = 0.90 + Math.random() * 0.20;
        vx = 16 * Math.pow(Math.sin(t), 3) * 0.18 * jit;
        vy = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) * 0.18 * jit + 0.35;
        vz = (Math.random() - 0.5) * 1.0;
      } else {
        const u = Math.random() * 2 - 1;
        const phi = Math.random() * tau;
        const sinT = Math.sqrt(1 - u * u);
        const speed = (i % 5 === 0 ? 1.85 : 2.95) + Math.random() * 2.25;
        vx = Math.cos(phi) * sinT * speed;
        vy = u * speed + 0.45;
        vz = Math.sin(phi) * sinT * speed;
      }
      vel[i * 3] = vx;
      vel[i * 3 + 1] = vy;
      vel[i * 3 + 2] = vz;

      const c = i % 3 === 0 ? cTip : cPrimary;
      pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b;

      const brightLevels = [0.98, 0.62, 0.28, 0.08];
      for (let seg = 0; seg < segCount; seg++) {
        const baseL = (i * segCount + seg) * 6;
        lPos[baseL] = origin.x; lPos[baseL + 1] = origin.y; lPos[baseL + 2] = origin.z;
        lPos[baseL + 3] = origin.x; lPos[baseL + 4] = origin.y; lPos[baseL + 5] = origin.z;

        const wA = brightLevels[seg];
        const wB = brightLevels[seg + 1];
        const srcA = seg === 0 ? cTip : c;
        lCol[baseL] = srcA.r * wA; lCol[baseL + 1] = srcA.g * wA; lCol[baseL + 2] = srcA.b * wA;
        lCol[baseL + 3] = c.r * wB; lCol[baseL + 4] = c.g * wB; lCol[baseL + 5] = c.b * wB;
      }
    }

    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    ptGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
    const ptMat = new THREE.PointsMaterial({
      map: softTexture, size: 0.22, vertexColors: true, transparent: true, opacity: 1,
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(ptGeo, ptMat);
    points.frustumCulled = false;

    const lnGeo = new THREE.BufferGeometry();
    lnGeo.setAttribute("position", new THREE.BufferAttribute(lPos, 3));
    lnGeo.setAttribute("color", new THREE.BufferAttribute(lCol, 3));
    const lnMat = new THREE.LineBasicMaterial({
      vertexColors: true, transparent: true, opacity: 0.90,
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    const lines = new THREE.LineSegments(lnGeo, lnMat);
    lines.frustumCulled = false;

    fireworkGroup.add(points, lines);
    activeFireworks.push({
      points, ptGeo, ptMat,
      lines, lnGeo, lnMat,
      pPos, lPos, hist, vel, segCount,
      age: 0, life: 2.25
    });
    onFirework?.({
      pan: clamp(origin.x / 5.7, -1, 1),
      distance: clamp((camera.position.distanceTo(origin) - 11.8) / 13.5, 0, 1)
    });
  }

  function launchMiniSpark(worldPos, colorHex = "#ffe39a") {
    const pCount = 34;
    const pPos = new Float32Array(pCount * 3);
    const vel = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    const c = new THREE.Color(colorHex);
    for (let i = 0; i < pCount; i++) {
      pPos[i * 3] = worldPos.x;
      pPos[i * 3 + 1] = worldPos.y;
      pPos[i * 3 + 2] = worldPos.z;
      const a = Math.random() * tau;
      const sp = 0.8 + Math.random() * 1.5;
      vel[i * 3] = Math.cos(a) * sp;
      vel[i * 3 + 1] = 1.5 + Math.random() * 1.8;
      vel[i * 3 + 2] = Math.sin(a) * sp;
      pCol[i * 3] = c.r; pCol[i * 3 + 1] = c.g; pCol[i * 3 + 2] = c.b;
    }
    const ptGeo = new THREE.BufferGeometry();
    ptGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    ptGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));
    const ptMat = new THREE.PointsMaterial({
      map: softTexture, size: 0.24, vertexColors: true, transparent: true, opacity: 1,
      depthWrite: false, blending: THREE.AdditiveBlending
    });
    const points = new THREE.Points(ptGeo, ptMat);
    points.frustumCulled = false;
    fireworkGroup.add(points);
    activeFireworks.push({
      points, ptGeo, ptMat,
      lines: null, lnGeo: null, lnMat: null,
      pPos, lPos: null, hist: null, vel, segCount: 0,
      age: 0, life: 0.95
    });
  }

  /* =========================================================
   * 6. 自适应雪花系统（树生长起同步飘落 + 指尖拂雪）
   * ========================================================= */
  function makeAmbientSnowLayer(countSnow, near, map) {
    const positions = new Float32Array(countSnow * 3), phases = new Float32Array(countSnow * 3);
    for (let i = 0; i < countSnow; i++) {
      positions.set([(rand() - 0.5) * 34, rand() * 14, near ? -4 + rand() * 11 : -20 + rand() * 16], i * 3);
      phases.set([rand(), rand(), rand()], i * 3);
    }
    const geo = geometry(positions);
    geo.setAttribute("phase", new THREE.BufferAttribute(phases, 3));
    const mat = new THREE.ShaderMaterial({
      uniforms: { map: { value: map }, time: { value: 0 }, px: { value: 1 }, near: { value: near ? 1 : 0 }, disperse: { value: 0 }, snowIntro: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        uniform float time, px, near, disperse, snowIntro;
        attribute vec3 phase;
        varying float spin, opacity;
        void main() {
          vec3 p = position;
          float fallSpeed = (.26 + phase.x * .56) * mix(1.0, 0.34, disperse);
          p.y = mod(p.y - time * fallSpeed, 14.0) - 2.5;
          p.x += .58 * sin(time * (.28 * mix(1.0, 0.5, disperse)) + 6.28 * phase.y);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float basePt = mix(2.2 + phase.y * 3.4, (5.5 + phase.y * 9.5) * 11.5 / max(2.2, -mv.z), near);
          gl_PointSize = clamp(px * basePt, 1.2, 20.0);
          spin = time * (phase.z - 0.5) * 0.55 + phase.y * 6.28;
          opacity = mix(0.28 + phase.x * 0.34, 0.28 + phase.x * 0.45, near) * mix(1.0, 0.55, disperse) * snowIntro;
        }
      `,
      fragmentShader: `
        uniform sampler2D map;
        uniform float disperse;
        varying float spin, opacity;
        void main() {
          if (opacity <= 0.01) discard;
          vec2 v = gl_PointCoord - 0.5;
          vec2 uv = 0.5 + mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * v;
          if (length(v) > 0.5) discard;
          vec4 ice = texture2D(map, uv);
          vec3 tint = mix(vec3(0.95, 0.99, 1.0), vec3(1.0, 0.93, 0.78), disperse);
          gl_FragColor = vec4(ice.rgb * tint, ice.a * opacity);
        }
      `
    });
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);
    return mat;
  }

  const ambientSnowLayers = [
    makeAmbientSnowLayer(460, false, softTexture),
    makeAmbientSnowLayer(115, true, flakeTexture)
  ];

  const interactiveSnowCount = isSmallScreen ? 110 : 165;
  const iSnowPos = new Float32Array(interactiveSnowCount * 3);
  const iSnowVel = new Float32Array(interactiveSnowCount * 3);
  const iSnowMeta = new Float32Array(interactiveSnowCount * 3);
  for (let i = 0; i < interactiveSnowCount; i++) {
    iSnowPos[i * 3] = (rand() - 0.5) * 16;
    iSnowPos[i * 3 + 1] = -1.0 + rand() * 11.5;
    iSnowPos[i * 3 + 2] = 1.5 + rand() * 7.2;
    iSnowMeta[i * 3] = rand() * tau;
    iSnowMeta[i * 3 + 1] = 0.42 + rand() * 0.55;
    iSnowMeta[i * 3 + 2] = rand();
  }
  const iSnowGeo = geometry(iSnowPos);
  iSnowGeo.setAttribute("meta", new THREE.BufferAttribute(iSnowMeta, 3));
  const iSnowMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: flakeTexture }, time: { value: 0 }, px: { value: 1 }, disperse: { value: 0 }, snowIntro: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float time, px, disperse, snowIntro;
      attribute vec3 meta;
      varying float spin, alpha;
      void main() {
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(px * (10.0 + meta.z * 11.0) * 10.2 / max(2.2, -mv.z), 3.0, 26.0);
        spin = time * (meta.z - 0.5) * 0.8 + meta.x;
        alpha = (0.45 + 0.45 * meta.z) * mix(1.0, 0.72, disperse) * snowIntro;
      }
    `,
    fragmentShader: `
      uniform sampler2D map;
      uniform float disperse;
      varying float spin, alpha;
      void main() {
        if (alpha <= 0.01) discard;
        vec2 v = gl_PointCoord - 0.5;
        vec2 uv = 0.5 + mat2(cos(spin), -sin(spin), sin(spin), cos(spin)) * v;
        if (length(v) > 0.5) discard;
        vec4 tex = texture2D(map, uv);
        vec3 tint = mix(vec3(0.94, 0.99, 1.0), vec3(1.0, 0.92, 0.78), disperse * 0.7);
        gl_FragColor = vec4(tex.rgb * tint, tex.a * alpha);
      }
    `
  });
  const interactiveSnowPoints = new THREE.Points(iSnowGeo, iSnowMat);
  interactiveSnowPoints.frustumCulled = false;
  scene.add(interactiveSnowPoints);

  /* =========================================================
   * 7. 相机、交互拾取与五幕编排循环（真实时钟锁定）
   * ========================================================= */
  let w = 1, h = 1, px = 1, small = false;
  let elapsed = performance.now() / 1000, last = 0, expanding = 0, ending = 0;
  let yaw = 0.10, aimYaw = 0.10, pitch = 0, aimPitch = 0, zoomOffset = 0, aimZoom = 0;
  let mood = "tree", crownAt = -100, pulseAt = -100, auroraAt = -100, unboxAt = -100;
  let heartCharge = 0;
  let rabbitHopAt = -100, snowmanHopAt = -100, flossSpinAt = -100, portraitShakeAt = -100;
  let flight = null, frame = 0;

  let introStarted = false;
  let fromSleigh = false;
  let animateSleigh = false;
  let introStartAt = -100;
  let openingFireworkStep = 0;
  let nextAmbientMeteorAt = 16;

  const seenColor = new THREE.Color();
  const flightGlow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: softTexture, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
  }));
  flightGlow.visible = false;
  flightGlow.scale.setScalar(0.62);
  tree.add(flightGlow);

  const wind = { active: false, nx: 0.5, ny: 0.5, vx: 0, vy: 0, lastAt: -10 };
  const tmpProj = new THREE.Vector3();

  function resize() {
    w = Math.max(1, canvas.clientWidth);
    h = Math.max(1, canvas.clientHeight);
    small = w <= 760;
    px = Math.min(devicePixelRatio || 1, small ? 1.35 : 1.5);
    renderer.setPixelRatio(px);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    spark.uniforms.px.value = px;
    vortexMat.uniforms.px.value = px;
    rippleMat.uniforms.px.value = px;
    forestMat.uniforms.px.value = px;
    cometMat.uniforms.px.value = px;
    emberMat.uniforms.px.value = px;
    iSnowMat.uniforms.px.value = px;
    ambientSnowLayers.forEach(mat => { mat.uniforms.px.value = px; });
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function project(v) {
    const p = tree.localToWorld(v.clone()).project(camera);
    return { x: (p.x + 1) * w / 2, y: (1 - p.y) * h / 2 };
  }

  function projectWorld(worldPos) {
    const p = worldPos.clone().project(camera);
    return { x: (p.x + 1) * w / 2, y: (1 - p.y) * h / 2, z: p.z };
  }

  function updateInteractiveSnow(dt, movement) {
    const speedScale = mix(1.0, 0.34, expanding);
    const windFresh = wind.active && (elapsed - wind.lastAt < 0.35);
    const windNdcX = wind.nx * 2 - 1;
    const windNdcY = -(wind.ny * 2 - 1);
    const windMag = Math.min(3.5, Math.hypot(wind.vx, wind.vy));

    for (let i = 0; i < interactiveSnowCount; i++) {
      const idx = i * 3;
      const phase = iSnowMeta[idx];
      const baseFall = iSnowMeta[idx + 1];

      let x = iSnowPos[idx];
      let y = iSnowPos[idx + 1];
      let z = iSnowPos[idx + 2];

      const sway = Math.sin(elapsed * 0.85 + phase) * 0.22 * speedScale;
      y -= baseFall * speedScale * dt * movement;
      x += sway * dt * movement;

      if (windFresh && movement > 0) {
        tmpProj.set(x, y, z).project(camera);
        const dx = tmpProj.x - windNdcX;
        const dy = tmpProj.y - windNdcY;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.34) {
          const influence = Math.pow(1 - dist / 0.34, 1.7);
          const inv = 1 / Math.max(0.025, dist);
          const swirlX = (-dy * inv * 1.45 + dx * inv * 0.95) * (0.9 + windMag * 0.85);
          const swirlY = (dx * inv * 1.45 + dy * inv * 0.95) * (0.9 + windMag * 0.85);
          iSnowVel[idx] += (swirlX + wind.vx * 1.6) * influence * dt * 8.5;
          iSnowVel[idx + 1] += (swirlY - wind.vy * 1.6 + 0.5) * influence * dt * 8.5;
          iSnowVel[idx + 2] += (Math.sin(phase + elapsed * 3.0) * 0.8) * influence * dt * 5.0;
        }
      }

      const damp = Math.exp(-dt * 2.6);
      iSnowVel[idx] *= damp;
      iSnowVel[idx + 1] *= damp;
      iSnowVel[idx + 2] *= damp;

      x += iSnowVel[idx] * dt;
      y += iSnowVel[idx + 1] * dt;
      z += iSnowVel[idx + 2] * dt;

      if (y < -1.4) {
        y = 10.2 + (i % 5) * 0.35;
        x = ((i * 37 % 100) / 100 - 0.5) * 16;
        iSnowVel[idx] = iSnowVel[idx + 1] = iSnowVel[idx + 2] = 0;
      }
      if (x < -9.5) x += 19;
      if (x > 9.5) x -= 19;

      iSnowPos[idx] = x;
      iSnowPos[idx + 1] = y;
      iSnowPos[idx + 2] = z;
    }
    iSnowGeo.attributes.position.needsUpdate = true;
    wind.vx *= Math.exp(-dt * 6);
    wind.vy *= Math.exp(-dt * 6);
  }

  const shardWorldPos = new THREE.Vector3();
  function getShardScreenRect(index) {
    const s = memoryShards[index];
    if (!s || !shardGroup.visible) return null;
    s.holder.getWorldPosition(shardWorldPos);
    const camDist = shardWorldPos.distanceTo(camera.position);
    const projected = shardWorldPos.clone().project(camera);
    const x = (projected.x + 1) * w / 2;
    const y = (1 - projected.y) * h / 2;
    const visible = projected.z > -1 && projected.z < 1 && x > -80 && x < w + 80 && y > -80 && y < h + 80;
    const worldScale = s.shardSprite.scale.x * 0.78;
    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const pixelSize = (worldScale / (2 * Math.max(1.2, camDist) * Math.tan(fovRad / 2))) * h;
    return { x, y, size: pixelSize, zNdc: projected.z, visible };
  }

  function pickShard(clientX, clientY) {
    if (mood !== "scatter" || expanding < 0.45 || !shardGroup.visible) return null;
    let best = null;
    for (let i = 0; i < memoryShards.length; i++) {
      if (i === activeShard) continue;
      const rect = getShardScreenRect(i);
      if (!rect || rect.zNdc >= 0.99 || rect.zNdc <= -1) continue;
      const dist = Math.hypot(clientX - rect.x, clientY - rect.y);
      const hitRadius = Math.max(rect.size * 0.56, 30);
      if (dist <= hitRadius) {
        if (!best || rect.zNdc < best.zNdc) best = { index: i, ...rect };
      }
    }
    return best;
  }

  function findNearestShard(clientX, clientY, maxPx = 115) {
    if (mood !== "scatter" || expanding < 0.45 || !shardGroup.visible) return null;
    let best = null;
    let bestScore = Infinity;
    for (let i = 0; i < memoryShards.length; i++) {
      if (i === activeShard) continue;
      const rect = getShardScreenRect(i);
      if (!rect || !rect.visible || rect.zNdc >= 0.99) continue;
      const dist = Math.hypot(clientX - rect.x, clientY - rect.y);
      if (dist <= maxPx && dist < bestScore) {
        bestScore = dist;
        best = { index: i, ...rect };
      }
    }
    return best;
  }

  function pickTreeProp(clientX, clientY) {
    if (!introStarted || (elapsed - introStartAt) < 5.9 || mood !== "tree" || expanding > 0.2) return null;
    const extra = extras.pick(clientX, clientY);
    if (extra) return extra;
    const wp = new THREE.Vector3();

    if (starGlow.visible) {
      starGlow.getWorldPosition(wp);
      const stScr = projectWorld(wp);
      if (stScr.z < 1 && Math.hypot(clientX - stScr.x, clientY - stScr.y) < 44) {
        return { type: "topstar", index: 0, worldPos: wp.clone() };
      }
    }

    rabbit.getWorldPosition(wp);
    const rScr = projectWorld(wp.clone().add(V(0, 0.25, 0)));
    if (rScr.z < 1 && Math.hypot(clientX - rScr.x, clientY - rScr.y) < 38) {
      return { type: "rabbit", index: 0, worldPos: wp.clone() };
    }
    snowman.getWorldPosition(wp);
    const smScr = projectWorld(wp.clone().add(V(0, 0.30, 0)));
    if (smScr.z < 1 && Math.hypot(clientX - smScr.x, clientY - smScr.y) < 38) {
      return { type: "snowman", index: 0, worldPos: wp.clone() };
    }
    floss.getWorldPosition(wp);
    const fScr = projectWorld(wp.clone().add(V(0, 0.35, 0)));
    if (fScr.z < 1 && Math.hypot(clientX - fScr.x, clientY - fScr.y) < 36) {
      return { type: "floss", index: 0, worldPos: wp.clone() };
    }
    if (portraitGroup) {
      portraitGroup.getWorldPosition(wp);
      const pScr = projectWorld(wp);
      if (pScr.z < 1 && Math.hypot(clientX - pScr.x, clientY - pScr.y) < 34) {
        return { type: "portrait", worldPos: wp.clone() };
      }
    }
    for (let i = 0; i < giftBoxes.length; i++) {
      giftBoxes[i].mesh.getWorldPosition(wp);
      const gScr = projectWorld(wp.clone().add(V(0, giftBoxes[i].size * 0.45, 0)));
      if (gScr.z < 1 && Math.hypot(clientX - gScr.x, clientY - gScr.y) < 32) {
        return { type: "gift", index: i, worldPos: wp.clone() };
      }
    }
    for (let i = 0; i < snowLanterns.length; i++) {
      snowLanterns[i].mesh.getWorldPosition(wp);
      const lScr = projectWorld(wp.clone().add(V(0, 0.16, 0)));
      if (lScr.z < 1 && Math.hypot(clientX - lScr.x, clientY - lScr.y) < 28) {
        return { type: "lantern", index: i, worldPos: wp.clone().add(V(0, 0.16, 0)) };
      }
    }

    const leoScr = projectWorld(leoConst.center);
    if (leoScr.z < 1 && Math.hypot(clientX - leoScr.x, clientY - leoScr.y) < 68) {
      return { type: "zodiac", index: 0, worldPos: leoConst.center.clone() };
    }
    const sagScr = projectWorld(sagConst.center);
    if (sagScr.z < 1 && Math.hypot(clientX - sagScr.x, clientY - sagScr.y) < 68) {
      return { type: "zodiac", index: 1, worldPos: sagConst.center.clone() };
    }

    const botScr = projectWorld(V(0, 0.55, 0));
    const topScr = projectWorld(V(0, 6.25, 0));
    const edgeBotScr = projectWorld(V(2.55, 0.55, 0));
    const totalH = botScr.y - topScr.y;
    if (totalH > 20 && clientY >= topScr.y && clientY <= botScr.y) {
      const hFrac = clamp((botScr.y - clientY) / totalH, 0, 1);
      const halfBaseW = Math.max(40, Math.abs(edgeBotScr.x - botScr.x));
      const coneHalfW = halfBaseW * Math.pow(1 - hFrac * 0.94, 0.84) + 18;
      if (Math.abs(clientX - botScr.x) <= coneHalfW) {
        const y3d = 0.55 + hFrac * 5.70;
        const r3d = 2.45 * Math.pow(1 - hFrac * 0.94, 0.84);
        const xOff = clamp((clientX - botScr.x) / Math.max(1, coneHalfW), -0.92, 0.92) * r3d;
        const zOff = Math.sqrt(Math.max(0.05, r3d * r3d - xOff * xOff)) * 0.88;
        return { type: "treebody", index: Math.round(hFrac * 10), worldPos: V(xOff, y3d, zOff) };
      }
    }
    return null;
  }

  function hoverTreeProp(clientX, clientY) {
    return Boolean(pickTreeProp(clientX, clientY));
  }

  function triggerTreeProp(clientX, clientY) {
    const hit = pickTreeProp(clientX, clientY);
    if (!hit) return null;
    if (hit.type === "topstar") {
      launchMiniSpark(hit.worldPos, "#fff4c8");
    } else if (hit.type === "rabbit") {
      rabbitHopAt = elapsed;
      launchMiniSpark(hit.worldPos, "#ff99c8");
    } else if (hit.type === "snowman") {
      snowmanHopAt = elapsed;
      launchMiniSpark(hit.worldPos, "#ffdfe8");
    } else if (hit.type === "lantern") {
      snowLanterns[hit.index].hopAt = elapsed;
      launchMiniSpark(hit.worldPos, "#ffe28a");
    } else if (hit.type === "floss") {
      flossSpinAt = elapsed;
      launchMiniSpark(hit.worldPos.clone().add(V(0, 0.35, 0)), "#ffc8e2");
    } else if (hit.type === "portrait") {
      portraitShakeAt = elapsed;
      launchMiniSpark(hit.worldPos, "#ffe4a0");
    } else if (hit.type === "gift") {
      giftBoxes[hit.index].hopAt = elapsed;
      launchMiniSpark(hit.worldPos, "#ffe08c");
    } else if (hit.type === "treebody") {
      pulseAt = elapsed;
      launchMiniSpark(hit.worldPos, "#ffe694");
    } else if (hit.type === "zodiac") {
      triggerZodiacBridge();
    }
    return hit;
  }

  function celebrateWish() {
    auroraAt = elapsed;
    pulseAt = elapsed;
    for (let i = 0; i < 5; i++) {
      setTimeout(() => { launchFirework(); }, i * 380);
    }
    for (let i = 0; i < 8; i++) {
      setTimeout(() => {
        spawnMeteor({
          color: i % 2 === 0 ? 0xffe49c : 0xff9ec4,
          duration: 1.05 + Math.random() * 0.45
        });
      }, i * 240);
    }
  }

  function startOpening(sleigh = null) {
    if (sleigh?.shades?.length) {
      fromSleigh = true;
      sleighAspect.value = w / h;
      let left = 1, bottom = 1, right = -1, top = -1;
      for (let offset = 0; offset < sleigh.layout.length; offset += 4) {
        const x = sleigh.layout[offset];
        const y = sleigh.layout[offset + 1];
        left = Math.min(left, x);
        right = Math.max(right, x);
        bottom = Math.min(bottom, y);
        top = Math.max(top, y);
      }
      sleighBounds.set(left, bottom, right, top);
      const palette = sleigh.palette.map(hex => new THREE.Color(hex));
      const sourceCount = sleigh.shades.length;
      const positions = sparkGeo.attributes.position;
      const colors = sparkGeo.attributes.color;
      const ribbonStart = Math.ceil(count * 0.50);
      const ribbonLength = Math.ceil(count * 0.68) - ribbonStart;
      const snowyTips = [];
      for (let i = 0; i < ribbonStart; i++) {
        const tipRadius = 2.60 * Math.pow(1 - clamp((initial[i * 3 + 1] - 0.54) / 5.74, 0, 0.97) * 0.94, 0.78);
        const distance = Math.hypot(initial[i * 3], initial[i * 3 + 2]);
        if (distance > tipRadius * 0.74 && tints[i * 3 + 2] > 0.91) snowyTips.push(i);
      }
      for (let i = 0; i < count; i++) {
        const source = i % sourceCount;
        const offset = source * 4;
        // One visible star per source point. The extra tree points fan out after touchdown.
        sleighOrigin.setXYZW(i, sleigh.layout[offset], sleigh.layout[offset + 1],
          sleigh.layout[offset + 2], i < sourceCount ? sleigh.layout[offset + 3] : 0);
        const shade = sleigh.shades[source];
        const color = palette[shade];
        sleighColor.setXYZ(i, color.r, color.g, color.b);
        sleighRole.setX(i, 0);
        positions.setXYZ(i, initial[i * 3], initial[i * 3 + 1], initial[i * 3 + 2]);
        colors.setXYZ(i, tints[i * 3], tints[i * 3 + 1], tints[i * 3 + 2]);
        if (i >= sourceCount) continue;

        // Match the visible drawn parts in normalized source coordinates.
        const x = (sleigh.layout[offset] - left) / Math.max(right - left, 0.001);
        const y = (sleigh.layout[offset + 1] - bottom) / Math.max(top - bottom, 0.001);
        const onRedHat = x > 0.68 && x < 0.82 && y > 0.70 && (shade === 3 || shade === 4);
        const onAntler = x < 0.20 && y > 0.65 && (shade === 0 || shade === 2 || shade === 8);
        const onBeard = x > 0.68 && x < 0.78 && y > 0.48 && y < 0.66 && (shade === 5 || shade === 0);

        if (onRedHat && rubyBaubles.length) {
          const { point, radius } = rubyBaubles[i % rubyBaubles.length];
          const angle = i * 2.399963;
          const tilt = Math.asin((i * 0.61803399 % 1) * 2 - 1);
          const edge = radius * 1.07;
          positions.setXYZ(i, point.x + Math.cos(angle) * Math.cos(tilt) * edge,
            point.y + Math.sin(tilt) * edge, point.z + Math.sin(angle) * Math.cos(tilt) * edge);
          colors.setXYZ(i, jewelRuby.r, jewelRuby.g, jewelRuby.b);
          sleighRole.setX(i, 1);
        } else if (onAntler || (onBeard && snowyTips.length)) {
          const tip = onAntler ? ribbonStart + (i * 103 % ribbonLength) : snowyTips[i * 103 % snowyTips.length];
          const glow = onAntler ? champGold : pureWhite;
          positions.setXYZ(i, initial[tip * 3], initial[tip * 3 + 1], initial[tip * 3 + 2]);
          colors.setXYZ(i, glow.r, glow.g, glow.b);
          sleighRole.setX(i, onAntler ? 2 : 3);
        }
      }
      sleighOrigin.needsUpdate = true;
      sleighColor.needsUpdate = true;
      sleighRole.needsUpdate = true;
      positions.needsUpdate = true;
      colors.needsUpdate = true;
    }
    animateSleigh = fromSleigh && !reducedMotion.matches;
    spark.uniforms.uSleighOrbit.value = animateSleigh ? 1 : 0;
    elapsed = performance.now() / 1000;
    introStarted = true;
    introStartAt = elapsed;
    openingFireworkStep = 0;
    nextAmbientMeteorAt = elapsed + 13.0 + (animateSleigh ? sleighSceneDelay : 0);
    cometBirth.fill(-100);
    cometGeo.attributes.birthTime.needsUpdate = true;
    cometCursor = 0;
    mood = "tree";
    aimYaw = 0.10;
    aimPitch = 0;
    aimZoom = 0;
    return { impactAt: animateSleigh ? sleighImpactAt : 2.10, sceneDelay: animateSleigh ? sleighSceneDelay : 0 };
  }

  const openingFireworks = [
    { t: 8.6, pos: V(-4.3, 5.2, -5.2) },
    { t: 9.2, pos: V(4.4, 5.5, -5.0) },
    { t: 9.8, pos: V(-3.2, 6.2, -6.2) },
    { t: 10.4, pos: V(3.4, 4.9, -4.8) },
    { t: 11.0, pos: V(-5.1, 4.7, -4.6) },
    { t: 11.6, pos: V(5.0, 6.0, -5.8) }
  ];

  let prevCometU = 0;
  let reading = false;
  let readingAmount = 0;
  let driftingTime = 0;
  let softLight = false;
  let quietView = false;
  let letterEchoAt = -100;

  function frameRender(now) {
    const wallNow = now / 1000;
    const rawDt = last ? Math.max(0.001, wallNow - last) : 1 / 60;
    last = wallNow;
    elapsed = wallNow;
    const dt = Math.min(rawDt, 0.075);
    const camDt = Math.min(rawDt, 0.25);
    const movement = reducedMotion.matches ? 0 : 1;
    const k = 1 - Math.exp(-camDt * (movement ? 4.2 : 16));
    readingAmount = mix(readingAmount, reading ? 1 : 0, k);
    driftingTime += dt * movement * (1 - 0.78 * readingAmount);
    const lightLimit = softLight ? 0.55 : 1;

    const introAge = introStarted ? Math.max(0, elapsed - introStartAt) : -1;
    const sceneAge = introAge - (animateSleigh ? sleighSceneDelay : 0);
    const impactAge = animateSleigh ? introAge - sleighImpactAt : -1;
    const buildEnd = animateSleigh ? sleighBuildEnd : stillBuildEnd;
    const uComet = introStarted ? clamp(introAge / 2.20, 0, 1) : 0;
    const camStage1 = introStarted ? smoothstep(2.0, 3.2, introAge) : 0;
    const camStage2 = fromSleigh ? 1 : introStarted ? smoothstep(3.2, 5.1, introAge) : 0;
    const vortexIntro = animateSleigh ? smoothstep(0, 0.45, impactAge)
      : fromSleigh ? smoothstep(1.48, 3.65, introAge) : smoothstep(2.05, 2.38, introAge);
    const vortexExpand = animateSleigh ? mix(0.11, 1, smoothstep(0, 1.32, impactAge))
      : fromSleigh ? 1 : smoothstep(2.08, 3.20, introAge);
    const buildStart = animateSleigh ? sleighRiseAt + 0.32 : fromSleigh ? 1.7 : 3.2;
    const buildProgress = smoothstep(buildStart, fromSleigh ? buildEnd : 6.1, introAge);
    const groundIntro = smoothstep(3.35, 5.95, sceneAge);
    const forestIntro = smoothstep(5.0, 6.9, sceneAge);
    const emberIntro = smoothstep(3.6, 5.6, sceneAge);
    const auroraIntro = smoothstep(4.2, 6.5, sceneAge);
    const snowIntro = smoothstep(3.5, 5.5, sceneAge);
    const starProgress = smoothstep(5.85, 6.45, sceneAge);
    const propIntro = smoothstep(5.9, 7.1, sceneAge);

    // 第一幕：星光火种与三维流星螺旋轨迹
    cometMat.uniforms.uTime.value = elapsed;
    const ribbonActive = animateSleigh && mood === "tree" && introAge < sleighSpiralEnd + 2.75;
    cometMat.uniforms.uRibbonTime.value = ribbonActive ? introAge : -1;
    cometTrailPoints.visible = ribbonActive || (!fromSleigh && introStarted && introAge <= 3.75);
    if (!introStarted) {
      seedOrbGroup.visible = true;
      seedOrbGroup.position.set(0, 2.35, 0);
      const pulseS = 1 + 0.09 * Math.sin(elapsed * 2.4) * movement;
      seedOrbGroup.scale.setScalar(pulseS);
      seedCoreMat.opacity = 0.76;
      seedHaloMat.opacity = 0.36;
      seedCrossMat.opacity = 0.52;
      seedCrossMat.rotation = elapsed * 0.25 * movement;
      prevCometU = 0;
    } else if (!fromSleigh && introAge <= 2.40) {
      seedOrbGroup.visible = true;
      const curPos = evalCometPos(uComet);
      seedOrbGroup.position.copy(curPos);
      const orbFade = 1 - smoothstep(2.12, 2.40, introAge);
      seedOrbGroup.scale.setScalar(0.88 + 0.22 * orbFade);
      seedCoreMat.opacity = 0.76 * orbFade;
      seedHaloMat.opacity = 0.36 * orbFade;
      seedCrossMat.opacity = 0.52 * orbFade;
      seedCrossMat.rotation = elapsed * 1.4 * movement;

      if (introAge <= 2.23) {
        const steps = Math.min(28, Math.max(6, Math.round(rawDt * 55)));
        const span = Math.min(rawDt, 0.22);
        for (let s = 1; s <= steps; s++) {
          const su = mix(prevCometU, uComet, s / steps);
          const sp = evalCometPos(su);
          const idx = cometCursor;
          cometPos[idx * 3] = sp.x + (Math.random() - 0.5) * 0.09;
          cometPos[idx * 3 + 1] = sp.y + (Math.random() - 0.5) * 0.09;
          cometPos[idx * 3 + 2] = sp.z + (Math.random() - 0.5) * 0.09;
          cometBirth[idx] = elapsed - (1 - s / steps) * span;
          cometCursor = (cometCursor + 1) % cometReplayPts;
        }
        cometGeo.attributes.position.needsUpdate = true;
        cometGeo.attributes.birthTime.needsUpdate = true;
      }
      prevCometU = uComet;
    } else if (mood === "tree" && impactAge >= 0 && impactAge < 0.63) {
      const glow = smoothstep(0, 0.075, impactAge) * (1 - smoothstep(0.09, 0.63, impactAge));
      seedOrbGroup.visible = true;
      seedOrbGroup.position.copy(impactPosition);
      seedOrbGroup.scale.setScalar(0.49 + 0.32 * smoothstep(0, 0.44, impactAge));
      seedCoreMat.opacity = glow * 0.73 * lightLimit;
      seedHaloMat.opacity = glow * 0.33 * lightLimit;
      seedCrossMat.opacity = glow * 0.52 * lightLimit;
      seedCrossMat.rotation = 0.64 + impactAge * 0.20;
    } else {
      seedOrbGroup.visible = false;
    }

    // 第五幕：两侧 6 簇错峰垂柳细丝烟花 + 夜空偶发流星
    if (introStarted && mood === "tree") {
      while (openingFireworkStep < openingFireworks.length && sceneAge >= openingFireworks[openingFireworkStep].t) {
        if (!quietView) launchFirework(openingFireworks[openingFireworkStep].pos, true);
        openingFireworkStep++;
      }
    }
    if (!quietView && introStarted && introAge > 12.2 && mood !== "heart" && movement > 0 && elapsed >= nextAmbientMeteorAt) {
      spawnMeteor({
        duration: 1.35 + Math.random() * 0.45,
        color: Math.random() > 0.35 ? 0xffe8a8 : 0x9ef6e0
      });
      nextAmbientMeteorAt = elapsed + 8.5 + Math.random() * 5.0;
    }

    expanding = mix(expanding, mood === "scatter" || mood === "heart" ? 1 : 0, k * 0.78);
    ending = mix(ending, mood === "heart" ? 1 : 0, k * 0.82);
    yaw = mix(yaw, aimYaw, k * 0.78);
    pitch = mix(pitch, aimPitch, k * 0.76);
    zoomOffset = mix(zoomOffset, aimZoom, k * 0.78);

    const autoYaw = Math.max(0, sceneAge - 3.2) * 0.16 * movement;

    // 极光三主题平滑插值
    const themeSpeed = Math.min(1, camDt * 3.0);
    auroraMat.uniforms.uCol1.value.lerp(targetTheme.c1, themeSpeed);
    auroraMat.uniforms.uCol2.value.lerp(targetTheme.c2, themeSpeed);
    auroraMat.uniforms.uCol3.value.lerp(targetTheme.c3, themeSpeed);
    auroraRimLight.color.lerp(targetTheme.rim, themeSpeed);
    vortexMat.uniforms.uCol1.value.copy(auroraMat.uniforms.uCol1.value);
    vortexMat.uniforms.uCol2.value.copy(auroraMat.uniforms.uCol2.value);
    forestMat.uniforms.uCol1.value.copy(auroraMat.uniforms.uCol1.value);
    forestMat.uniforms.uCol2.value.copy(auroraMat.uniforms.uCol2.value);
    snowGroundMat.uniforms.uCol1.value.copy(auroraMat.uniforms.uCol1.value);
    snowGroundMat.uniforms.uCol2.value.copy(auroraMat.uniforms.uCol2.value);
    snowGroundMat.uniforms.uCol3.value.copy(auroraMat.uniforms.uCol3.value);

    // 手动拖拽旋转整棵树（含礼物与小兔），自动轻旋只转动粒子树体（保持前景礼物朝前）
    tree.rotation.y = yaw;
    tree.rotation.x = pitch * (0.22 + 0.52 * expanding);
    treeSpinGroup.rotation.y = autoYaw * (1 - expanding);

    // 相机轨迹
    const widthFit = (h / w) * (small ? 7.8 : 4.2);
    const stdDist = Math.max(small ? 15.6 : 14.45, widthFit) + (small ? 0.4 : 0.1) * expanding - 0.35 * ending;
    const stdDistance = clamp(stdDist + zoomOffset * expanding * (1 - ending), 6.2, 22.5);

    const camY1 = mix(3.10, 4.15, camStage1);
    const camZ1 = mix(14.5, 13.5, camStage1);
    const lookY1 = mix(2.35, 0.70, camStage1);

    const groundView = animateSleigh
      ? smoothstep(-0.23, 0.74, impactAge) * (1 - smoothstep(1.17, 2.34, impactAge))
      : 0;
    const camY = mix(camY1, 3.72 + 0.32 * groundView + pitch * 0.5 * expanding, camStage2);
    const camZ = mix(camZ1, stdDistance, camStage2);
    const lookY = mix(lookY1, 2.86 - 0.68 * groundView + 0.22 * ending, camStage2);
    camera.position.set(0, camY, camZ);
    camera.lookAt(0, lookY, 0);
    camera.updateMatrixWorld();

    for (const { flake, direction, begins, i } of flightSnow) {
      const passed = (introAge - begins) / (0.58 - (i % 3) * 0.047);
      flake.visible = animateSleigh && movement > 0 && mood === "tree" && passed > 0 && passed < 1;
      if (!flake.visible) continue;
      // Near-camera flakes move much faster than the distant stars during the turn.
      const depth = mix(6.35, 2.45, passed);
      const halfHeight = depth * Math.tan(camera.fov * Math.PI / 360);
      const x = direction * mix(0.57, 1.23, passed * passed);
      const y = (i % 3 - 1) * 0.48 + mix(0.22, -0.27, passed);
      flake.position.set(x * halfHeight * camera.aspect, y * halfHeight, -depth).applyMatrix4(camera.matrixWorld);
      const size = 0.17 + (i % 3) * 0.065;
      flake.scale.set(size * mix(1, 1.6, passed), size, 1);
      flake.material.rotation = i * 1.18 + direction * passed * 2.4;
      flake.material.opacity = Math.sin(passed * Math.PI) * 0.59 * lightLimit;
    }

    // 极光更新
    const auroraElapsed = elapsed - auroraAt;
    const auroraBoost = auroraElapsed >= 0 && auroraElapsed < 2.4
      ? Math.sin((auroraElapsed / 2.4) * Math.PI) * 1.15
      : 0;
    auroraMat.uniforms.time.value = elapsed * movement;
    auroraMat.uniforms.disperse.value = expanding;
    auroraMat.uniforms.auroraIntro.value = auroraIntro;
    auroraMat.uniforms.auroraBoost.value = auroraBoost;

    // 极光星河雪原 3D 地面更新
    snowGroundMesh.visible = groundIntro > 0.004 && expanding < 0.72;
    if (snowGroundMesh.visible) {
      snowGroundMat.uniforms.time.value = elapsed * movement;
      snowGroundMat.uniforms.uGroundIntro.value = groundIntro;
      snowGroundMat.uniforms.auroraIntro.value = auroraIntro;
      snowGroundMat.uniforms.disperse.value = expanding;
    }

    // 守护星座渐显与闪烁
    const zElapsed = elapsed - zodiacPulseAt;
    const zGlow = zElapsed >= 0 && zElapsed < 3.0 ? Math.sin((zElapsed / 3.0) * Math.PI) * 0.55 : 0;
    const zVis = auroraIntro * (1 - ending * 0.5);
    [leoConst, sagConst].forEach((c, idx) => {
      const breath = 0.48 + 0.14 * Math.sin(elapsed * 1.4 + idx * 1.2) + zGlow;
      c.lineMat.opacity = clamp(breath * zVis, 0, 1);
      c.starMat.opacity = clamp((0.85 + zGlow) * zVis, 0, 1);
      c.labelMat.opacity = clamp((0.68 + zGlow * 0.5) * zVis, 0, 1);
    });

    // 地面金白双环星海漩涡 + 全景雪原银河星尘 + 冰晶流萤更新
    vortexMat.uniforms.time.value = elapsed * movement;
    vortexMat.uniforms.auroraIntro.value = auroraIntro;
    const impactBrightness = animateSleigh ? mix(lightLimit, 1, smoothstep(0.76, 2.2, impactAge)) : 1;
    vortexMat.uniforms.uVortexIntro.value = vortexIntro * impactBrightness;
    vortexMat.uniforms.uVortexExpand.value = vortexExpand;
    vortexMat.uniforms.uGalaxyIntro.value = groundIntro;
    vortexMat.uniforms.uTreeBuilt.value = buildProgress;
    vortexMat.uniforms.disperse.value = expanding;
    vortexMat.uniforms.motion.value = movement;
    vortexPoints.visible = vortexIntro + groundIntro > 0.001;
    impactRipples.visible = mood === "tree" && impactAge >= 0 && impactAge < 2.28;
    rippleMat.uniforms.age.value = impactAge;
    rippleMat.uniforms.brightness.value = lightLimit;

    // 7,360 粒子星辰霜雪松林 & 极光地面薄雾更新
    const fade = Math.pow(1 - expanding, 1.85);
    forestPoints.visible = forestIntro > 0.01 && expanding < 0.72;
    if (forestPoints.visible) {
      forestMat.uniforms.time.value = elapsed * movement;
      forestMat.uniforms.uForestIntro.value = forestIntro;
      forestMat.uniforms.auroraIntro.value = auroraIntro;
      forestMat.uniforms.disperse.value = expanding;
      forestMat.uniforms.motion.value = movement;
    }
    const mistVis = groundIntro * fade;
    mistGroup.visible = mistVis > 0.015;
    if (mistGroup.visible) {
      for (const me of mistEntries) {
        me.sprite.position.x = me.baseX + Math.sin(elapsed * 0.14 + me.phase) * 0.85 * movement;
        me.mat.color.copy(auroraMat.uniforms.uCol1.value).lerp(seenColor.set(0x88c4ea), 0.58);
        me.mat.opacity = me.baseOp * mistVis * (0.85 + 0.15 * Math.sin(elapsed * 0.45 + me.phase));
      }
    }

    // 树侧礼盒、兔子、小雪人、棉花糖、挂卡与鎏金宫灯/花彩灯串淡入
    const propVis = propIntro * fade;
    extras.update({ time: elapsed, openingAge: sceneAge, visibility: propVis, motion: movement, soft: softLight });
    for (const mat of propMats) {
      mat.opacity = propVis;
      mat.visible = propVis > 0.015;
    }
    lanternGlassMat.opacity = propVis * 0.82;
    snowEnvGroup.visible = propVis > 0.015;
    if (snowEnvGroup.visible) {
      for (const entry of snowEnvGlowMats) {
        entry.mat.opacity = entry.baseOp * propVis * (0.82 + 0.18 * Math.sin(elapsed * 2.1 + entry.phase) * movement);
      }
      for (const ln of snowLanterns) {
        const lAge = elapsed - ln.hopAt;
        ln.mesh.position.y = (lAge >= 0 && lAge < 0.65)
          ? ln.baseY + Math.abs(Math.sin(lAge * Math.PI * 2.1)) * 0.12 * (1 - lAge / 0.65)
          : ln.baseY;
      }
    }
    treeBaseLight.intensity = 2.1 * propIntro * fade;

    const lastLightAge = sceneAge - 7.10;
    const lastLightOn = smoothstep(0.55, 0.94, lastLightAge);
    const blink = movement * (0.72 * Math.exp(-Math.pow((lastLightAge - 0.12) / 0.066, 2))
                            + 0.49 * Math.exp(-Math.pow((lastLightAge - 0.38) / 0.085, 2)));
    const lastLightOpacity = (lastLightOn * 0.85 + blink) * propVis;
    lastLight.visible = lastLightAge > 0 && lastLightOpacity > 0.012;
    lastLight.material.opacity = lastLightOpacity;
    lastLight.scale.setScalar(0.49 + 0.21 * blink);

    // 3D 记忆碎片与星座连线更新
    const shardVisFactor = clamp((expanding - 0.14) / 0.65, 0, 1) * (1 - ending);
    shardGroup.visible = memoryShards.length > 0 && shardVisFactor > 0.02;
    if (shardGroup.visible) {
      const spreadT = Math.pow(expanding, 0.85);
      for (const s of memoryShards) {
        const arc = Math.sin(spreadT * Math.PI) * 1.1;
        s.holder.position.set(
          mix(s.treePos.x, s.seaPos.x, spreadT) + Math.cos(s.phase) * arc * 0.4,
          mix(s.treePos.y, s.seaPos.y, spreadT) + Math.sin(driftingTime * 0.72 + s.phase) * 0.19 * movement,
          mix(s.treePos.z, s.seaPos.z, spreadT) + Math.sin(s.phase) * arc * 0.4
        );
        const isHover = hoveredShard === s.index && activeShard !== s.index;
        s.hoverLerp = mix(s.hoverLerp, isHover ? 1 : 0, Math.min(1, camDt * 11));
        const isHiddenActive = activeShard === s.index;
        const seenBoost = seenShards.has(s.index) ? 1.06 : 1.0;
        const favorite = favoriteShards.has(s.index);
        const glowAge = elapsed - favoriteGlowAt;
        const bookmarkGlow = favorite && glowAge < 2.35
          ? (1 - smoothstep(1.28, 2.35, glowAge)) * (0.56 + 0.44 * Math.sin(glowAge * 4.6 + s.phase))
          : 0;
        const relatedGlow = relatedShard === s.index ? 0.46 : 0;
        const targetScale = s.baseScale * (1 + 0.26 * s.hoverLerp + 0.09 * bookmarkGlow) * seenBoost;
        s.shardSprite.scale.setScalar(targetScale);
        s.auraSprite.scale.setScalar(targetScale * (1.58 + 0.36 * s.hoverLerp));

        const op = isHiddenActive ? 0 : shardVisFactor;
        s.shardMat.opacity = op;
        s.auraMat.opacity = Math.min(1, op * (0.42 + 0.38 * s.hoverLerp + relatedGlow +
          (seenShards.has(s.index) ? 0.14 : 0) + (favorite ? 0.14 : 0) + 0.55 * bookmarkGlow));
      }

      if (unlockedOrder.length >= 2) {
        const closed = unlockedOrder.length === memoryShards.length;
        const vertCount = unlockedOrder.length + (closed ? 1 : 0);
        const cLinePositions = cLineGeo.attributes.position.array;
        for (let kIdx = 0; kIdx < vertCount; kIdx++) {
          const shardIdx = unlockedOrder[kIdx % unlockedOrder.length];
          const p = memoryShards[shardIdx].holder.position;
          cLinePositions[kIdx * 3] = p.x;
          cLinePositions[kIdx * 3 + 1] = p.y;
          cLinePositions[kIdx * 3 + 2] = p.z;
        }
        cLineGeo.attributes.position.needsUpdate = true;
        cLineGeo.setDrawRange(0, vertCount);
        cLineMat.opacity = 0.62 * shardVisFactor;

        const segCount = vertCount - 1;
        for (let i = 0; i < cSparkCount; i++) {
          const prog = ((elapsed * 0.22 + i / cSparkCount) % 1) * segCount;
          const segIdx = Math.min(segCount - 1, Math.floor(prog));
          const frac = prog - segIdx;
          const a = memoryShards[unlockedOrder[segIdx % unlockedOrder.length]].holder.position;
          const b = memoryShards[unlockedOrder[(segIdx + 1) % unlockedOrder.length]].holder.position;
          cSparkPositions[i * 3] = mix(a.x, b.x, frac);
          cSparkPositions[i * 3 + 1] = mix(a.y, b.y, frac);
          cSparkPositions[i * 3 + 2] = mix(a.z, b.z, frac);
        }
        cSparkGeo.attributes.position.needsUpdate = true;
        cSparkMat.opacity = 0.85 * shardVisFactor;
      } else {
        cLineGeo.setDrawRange(0, 0);
        cSparkMat.opacity = 0;
      }
    }

    // 更新 300 射线细丝垂柳烟花 & 交互火花（分步积分保持真实时间流速与曲线丝滑）
    const fxDt = Math.min(rawDt, 0.22);
    const fxSubSteps = fxDt > 0.045 ? Math.min(5, Math.ceil(fxDt / 0.038)) : 1;
    const stepDt = fxDt / fxSubSteps;
    const trailLag = clamp(stepDt * 12.5, 0.08, 0.55);
    const stepDrag = Math.exp(-stepDt * 1.35);
    for (let i = activeFireworks.length - 1; i >= 0; i--) {
      const fw = activeFireworks[i];
      fw.age += fxDt;
      if (fw.age >= fw.life) {
        fireworkGroup.remove(fw.points);
        fw.ptGeo.dispose();
        fw.ptMat.dispose();
        if (fw.lines) {
          fireworkGroup.remove(fw.lines);
          fw.lnGeo.dispose();
          fw.lnMat.dispose();
        }
        activeFireworks.splice(i, 1);
        continue;
      }
      const pPos = fw.pPos;
      const lPos = fw.lPos;
      const hist = fw.hist;
      const vel = fw.vel;
      const countPts = pPos.length / 3;

      for (let sub = 0; sub < fxSubSteps; sub++) {
        for (let j = 0; j < countPts; j++) {
          const j3 = j * 3;
          vel[j3] *= stepDrag;
          vel[j3 + 1] = vel[j3 + 1] * stepDrag - 1.55 * stepDt;
          vel[j3 + 2] *= stepDrag;
          pPos[j3] += vel[j3] * stepDt;
          pPos[j3 + 1] += vel[j3 + 1] * stepDt;
          pPos[j3 + 2] += vel[j3 + 2] * stepDt;

          if (lPos && hist) {
            const h0 = j * 12;
            hist[h0] = pPos[j3];
            hist[h0 + 1] = pPos[j3 + 1];
            hist[h0 + 2] = pPos[j3 + 2];

            for (let h = 1; h < 4; h++) {
              const cur = h0 + h * 3;
              const prev = cur - 3;
              hist[cur] = mix(hist[cur], hist[prev], trailLag);
              hist[cur + 1] = mix(hist[cur + 1], hist[prev + 1], trailLag);
              hist[cur + 2] = mix(hist[cur + 2], hist[prev + 2], trailLag);
            }
          }
        }
      }

      if (lPos && hist) {
        for (let j = 0; j < countPts; j++) {
          const h0 = j * 12;
          for (let seg = 0; seg < fw.segCount; seg++) {
            const aIdx = h0 + seg * 3;
            const bIdx = aIdx + 3;
            const lBase = (j * fw.segCount + seg) * 6;
            lPos[lBase] = hist[aIdx];
            lPos[lBase + 1] = hist[aIdx + 1];
            lPos[lBase + 2] = hist[aIdx + 2];
            lPos[lBase + 3] = hist[bIdx];
            lPos[lBase + 4] = hist[bIdx + 1];
            lPos[lBase + 5] = hist[bIdx + 2];
          }
        }
      }
      fw.ptGeo.attributes.position.needsUpdate = true;
      if (fw.lnGeo) fw.lnGeo.attributes.position.needsUpdate = true;

      const tNorm = fw.age / fw.life;
      const burstAlpha = tNorm < 0.12 ? tNorm / 0.12 : Math.pow(1 - (tNorm - 0.12) / 0.88, 1.35);
      const alpha = quietView ? 0 : burstAlpha * lightLimit * (1 - 0.84 * readingAmount);
      fw.ptMat.opacity = alpha;
      fw.ptMat.size = 0.22 * (1 - 0.28 * tNorm);
      if (fw.lnMat) fw.lnMat.opacity = alpha * 0.90;
    }

    // 更新活跃流星
    for (let i = activeMeteors.length - 1; i >= 0; i--) {
      const m = activeMeteors[i];
      m.age += fxDt;
      if (m.age >= m.duration) {
        meteorGroup.remove(m.line, m.head);
        m.lineGeo.dispose(); m.lineMat.dispose(); m.headMat.dispose();
        activeMeteors.splice(i, 1);
        continue;
      }
      const t = m.age / m.duration;
      const tailT = Math.max(0, t - 0.18);
      const evalArc = u => [
        mix(m.start.x, m.end.x, u),
        mix(m.start.y, m.end.y, u) + Math.sin(u * Math.PI) * m.arcHeight,
        mix(m.start.z, m.end.z, u)
      ];
      const [hx, hy, hz] = evalArc(t);
      const [tx, ty, tz] = evalArc(tailT);
      m.linePos[0] = tx; m.linePos[1] = ty; m.linePos[2] = tz;
      m.linePos[3] = hx; m.linePos[4] = hy; m.linePos[5] = hz;
      m.lineGeo.attributes.position.needsUpdate = true;
      m.head.position.set(hx, hy, hz);
      const alpha = Math.sin(t * Math.PI);
      m.lineMat.opacity = alpha * 0.95;
      m.headMat.opacity = alpha;
    }

    // 树侧玩偶礼盒点击弹跳动画
    const rAge = elapsed - rabbitHopAt;
    if (rAge >= 0 && rAge < 0.85) {
      rabbit.position.y = 0.04 + Math.abs(Math.sin(rAge * Math.PI * 2.35)) * 0.28 * (1 - rAge / 0.85);
      rabbit.rotation.y = -0.45 + Math.sin(rAge * 14) * 0.22;
    } else {
      rabbit.position.y = 0.04;
      rabbit.rotation.y = -0.45;
    }
    const smAge = elapsed - snowmanHopAt;
    if (smAge >= 0 && smAge < 0.85) {
      snowman.position.y = snowmanBaseY + Math.abs(Math.sin(smAge * Math.PI * 2.2)) * 0.24 * (1 - smAge / 0.85);
      snowman.rotation.y = 0.44 + Math.sin(smAge * 12) * 0.24;
    } else {
      snowman.position.y = snowmanBaseY;
      snowman.rotation.y = 0.44;
    }
    const fAge = elapsed - flossSpinAt;
    if (fAge >= 0 && fAge < 0.9) {
      floss.rotation.y = fAge * tau * 1.5;
      floss.rotation.z = 0.21 + Math.sin(fAge * 16) * 0.14;
    } else {
      floss.rotation.y = 0;
      floss.rotation.z = 0.21;
    }
    if (portraitGroup) {
      const pAge = elapsed - portraitShakeAt;
      portraitGroup.rotation.z = (pAge >= 0 && pAge < 0.7) ? 0.11 + Math.sin(pAge * 24) * 0.16 * (1 - pAge / 0.7) : 0.11;
    }
    for (const gb of giftBoxes) {
      const gAge = elapsed - gb.hopAt;
      gb.mesh.position.y = (gAge >= 0 && gAge < 0.65)
        ? gb.baseY + Math.abs(Math.sin(gAge * Math.PI * 2.2)) * 0.18 * (1 - gAge / 0.65)
        : gb.baseY;
    }

    // 散开星海 3D 微缩礼盒与彩球
    const charmVis = expanding * (1 - ending);
    charmGroup.visible = charmVis > 0.02;
    if (charmGroup.visible) {
      for (const c of charms) {
        const arcWave = Math.sin(expanding * Math.PI) * c.arc;
        c.mesh.position.set(
          mix(c.treePos.x, c.scatterPos.x, expanding) + Math.cos(c.phase) * arcWave * 0.35,
          mix(c.treePos.y, c.scatterPos.y, expanding) + Math.sin(elapsed * 0.85 + c.phase) * 0.22 * expanding * movement,
          mix(c.treePos.z, c.scatterPos.z, expanding) + Math.sin(c.phase) * arcWave * 0.35
        );
        c.mesh.rotation.x = c.spinX * elapsed * expanding * movement;
        c.mesh.rotation.y = c.phase + c.spinY * elapsed * (0.2 + expanding) * movement;
        for (const m of c.mats) m.opacity = charmVis;
      }
    }

    // 树顶圆润自发光奶金五角星与柔和暖金光晕（登顶后点亮）
    const wave = (elapsed - pulseAt) / 1.35;
    const unboxWave = (elapsed - unboxAt) / 1.15;
    const shining = crownAt >= 0 && elapsed - crownAt < 1.1;
    const starFade = starProgress * Math.max(1 - expanding * 1.25, shining ? 1 : 0);
    starModel.visible = starFade > 0.02;
    starMat.uniforms.uOpacity.value = clamp(starFade, 0, 1);
    starMat.uniforms.uPulse.value = 0.96 + 0.06 * Math.sin(elapsed * 1.6) * movement;
    starModel.rotation.y = Math.sin(elapsed * 0.45) * 0.22 * movement;

    starGlow.visible = starFade > 0.02;
    starRaysSprite.visible = starFade > 0.02;
    starRaysInner.visible = starFade > 0.02;

    starGlowMat.opacity = (shining ? 0.62 : 0.38 + 0.05 * Math.sin(elapsed * 1.6)) * starFade;
    starRaysMat.opacity = (0.26 + 0.05 * Math.sin(elapsed * 1.9)) * starFade;
    starRaysInnerMat.opacity = 0.12 * starFade;
    starRaysMat.rotation = Math.sin(elapsed * 0.35) * 0.06 * movement;
    starRaysInnerMat.rotation = Math.PI / 4 - Math.sin(elapsed * 0.35) * 0.06 * movement;

    const rayScale = (1.95 + 0.12 * Math.sin(elapsed * 1.7) * movement) * (0.35 + 0.65 * starProgress);
    starRaysSprite.scale.set(rayScale, rayScale, 1);
    starRaysInner.scale.set(rayScale * 0.50, rayScale * 0.50, 1);
    starGlow.scale.set(1.55 * (0.4 + 0.6 * starProgress), 1.55 * (0.4 + 0.6 * starProgress), 1);

    // 30,000 主粒子 + 420 金色上升星尘同步
    const letterAge = elapsed - letterEchoAt;
    letterStar.visible = mood === "heart" && letterAge >= 0 && letterAge < 2.1;
    if (letterStar.visible) {
      letterStar.material.opacity = Math.sin(letterAge / 2.1 * Math.PI) * 0.77 * lightLimit;
      letterStar.scale.setScalar(1.38 + 0.28 * Math.sin(letterAge * 2.4));
    }
    spark.uniforms.time.value = driftingTime;
    spark.uniforms.uTreeSpin.value = treeSpinGroup.rotation.y;
    spark.uniforms.uBuild.value = mood === "tree" ? buildProgress : 1.0;
    spark.uniforms.uSleighTime.value = fromSleigh && mood === "tree" && introAge < buildEnd ? introAge : -1;
    spark.uniforms.disperse.value = expanding;
    spark.uniforms.finale.value = clamp(ending + heartCharge * 0.16, 0, 1);
    spark.uniforms.pulse.value = movement ? wave : 4;
    spark.uniforms.unboxWave.value = movement ? unboxWave : 4;
    spark.uniforms.motion.value = movement;

    emberMat.uniforms.time.value = elapsed * movement;
    emberMat.uniforms.uEmberIntro.value = mood === "tree" ? emberIntro : 1.0;
    emberMat.uniforms.disperse.value = expanding;
    emberMat.uniforms.motion.value = movement;

    ambientSnowLayers.forEach((mat, index) => {
      mat.uniforms.time.value = driftingTime;
      mat.uniforms.disperse.value = expanding;
      mat.uniforms.snowIntro.value = snowIntro * (index === 0 ? 1 : lightLimit);
    });
    iSnowMat.uniforms.time.value = driftingTime;
    iSnowMat.uniforms.disperse.value = expanding;
    iSnowMat.uniforms.snowIntro.value = snowIntro * lightLimit;
    updateInteractiveSnow(dt, movement * (1 - 0.78 * readingAmount));

    if (flight) {
      const t = clamp((elapsed - flight.begin) / 0.82, 0, 1);
      const target = branchMemories[flight.index].point;
      flightGlow.position.copy(target).add(V(-Math.sin(t * Math.PI) * 1.6, (1 - t) * 3.0, (1 - t) * 4.7));
      flightGlow.material.opacity = 0.87 * Math.sin(0.13 + Math.PI * t * 0.94);
      if (t === 1) { flightGlow.visible = false; flight = null; }
    }
    for (const record of branchMemories) {
      record.mat.emissiveIntensity = record.lit ? 0.72 + 0.24 * Math.sin(elapsed * 2) * movement : 0.25;
    }

    renderer.render(scene, camera);
    frame = requestAnimationFrame(frameRender);
  }
  function resume() {
    if (frame) return;
    frame = requestAnimationFrame(frameRender);
  }
  if (!paused) resume();

  return {
    resume,
    setMood(value) {
      if (value === "scatter" && mood === "tree") pulseAt = elapsed;
      if (value === "scatter") favoriteGlowAt = elapsed;
      mood = value;
      if (!introStarted && value !== "tree") startOpening();
    },
    startOpening,
    replayOpening: startOpening,
    light() { if (!introStarted) startOpening(); },
    igniteCeremony() { startOpening(); },
    setAuroraTheme(key) { if (auroraThemes[key]) targetTheme = auroraThemes[key]; },
    setMemoryLights: extras.setMemoryLights,
    setSoftLight(value) { softLight = value; },
    setQuiet(value) { quietView = value; },
    setReading(value) { reading = value; },
    setFavorite(index, value) {
      if (value) favoriteShards.add(index);
      else favoriteShards.delete(index);
    },
    setRelatedShard(index) { relatedShard = index; },
    finishLetter() { letterEchoAt = elapsed; },
    setHeartCharge(p) { heartCharge = clamp(p, 0, 1); },
    triggerZodiacBridge,
    celebrateWish,
    hoverTreeProp,
    triggerTreeProp,
    addPortrait,
    setMemories,
    crown() { crownAt = elapsed; pulseAt = elapsed; },
    pulseAurora() { auroraAt = elapsed; pulseAt = elapsed; },
    pulseUnbox() { unboxAt = elapsed; },
    rotate(angle, tilt = 0) { aimYaw = angle; aimPitch = tilt; },
    setZoom(z) { aimZoom = clamp(z, -5.2, 4.5); },
    addZoom(dz) { aimZoom = clamp(aimZoom + dz, -5.2, 4.5); },
    setHoveredShard(index) { hoveredShard = index; },
    setActiveShard(index) { activeShard = index; },
    markShardSeen(index) {
      if (!seenShards.has(index)) {
        seenShards.add(index);
        unlockedOrder.push(index);
      }
    },
    launchFirework,
    captureCanvas() {
      renderer.render(scene, camera);
      return canvas;
    },
    getShardScreenRect,
    pickShard,
    findNearestShard,
    setWind(nx, ny, vx = 0, vy = 0) {
      wind.active = true;
      wind.nx = clamp(nx, 0, 1);
      wind.ny = clamp(ny, 0, 1);
      wind.vx = vx;
      wind.vy = vy;
      wind.lastAt = elapsed;
    },
    setSeen(index) {
      const record = branchMemories[index];
      if (!record) return;
      record.lit = true;
      flight = { index, begin: elapsed };
      flightGlow.visible = true;
      flightGlow.material.color.copy(seenColor.copy(record.color));
      pulseAt = elapsed;
    },
    projectStar() { return project(starP); },
    starTarget() { return project(starP); },
    dispose() {
      cancelAnimationFrame(frame);
      observer.disconnect();
      extras.dispose();
      letterStar.material.dispose();
      renderer.dispose();
    }
  };
}
