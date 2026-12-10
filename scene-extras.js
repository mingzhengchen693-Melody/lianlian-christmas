// Ground and branch details owned by the winter scene.
export function createSceneExtras({
  THREE, scene, tree, camera, canvas, terrainHeight, softTexture, anniversary = "2026.09.12"
}) {
  const ground = new THREE.Group();
  const ornaments = new THREE.Group();
  ground.name = "Shared footsteps";
  ornaments.name = "CMZ and LL keepsakes";
  scene.add(ground);
  tree.add(ornaments);

  const textures = [];
  const ease = THREE.MathUtils.smoothstep;
  const vec = (x, y, z) => new THREE.Vector3(x, y, z);
  const point = (x, z) => new THREE.Vector2(x, z);

  function paint(width, height, draw) {
    const surface = document.createElement("canvas");
    surface.width = width;
    surface.height = height;
    draw(surface.getContext("2d"), width, height);
    const texture = new THREE.CanvasTexture(surface);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    textures.push(texture);
    return texture;
  }

  const bootprint = paint(128, 256, ctx => {
    ctx.translate(64, 128);
    ctx.beginPath();
    ctx.moveTo(-22, 3);
    ctx.bezierCurveTo(-42, -28, -47, -65, -28, -98);
    ctx.bezierCurveTo(-16, -119, 18, -110, 29, -89);
    ctx.bezierCurveTo(44, -58, 25, -19, 20, 1);
    ctx.bezierCurveTo(15, 13, -14, 16, -22, 3);
    ctx.roundRect(-21, 29, 40, 63, 15);
    const snow = ctx.createLinearGradient(-34, -66, 43, 69);
    snow.addColorStop(0, "#30364e");
    snow.addColorStop(0.52, "#535374");
    snow.addColorStop(1, "#a18ca8");
    ctx.lineJoin = "round";
    ctx.lineWidth = 8;
    ctx.strokeStyle = "#d4c9e2ad";
    ctx.stroke();
    ctx.fillStyle = snow;
    ctx.fill();
    ctx.lineWidth = 5.8;
    ctx.strokeStyle = "#c9b9d180";
    for (const y of [-84, -63, -41, -19, 46, 64, 79]) {
      const width = y < 0 ? 19 : 11;
      ctx.beginPath();
      ctx.moveTo(-width, y - 4);
      ctx.lineTo(0, y + 2);
      ctx.lineTo(width, y - 4);
      ctx.stroke();
    }
  });

  const arrivals = [
    new THREE.CubicBezierCurve(point(-2.55, 4.95), point(-1.93, 4.17), point(-0.38, 4.25), point(-0.32, 3.33)),
    new THREE.CubicBezierCurve(point(2.48, 4.88), point(1.73, 4.12), point(0.43, 4.21), point(0.26, 3.30))
  ];
  const shared = new THREE.CubicBezierCurve(point(-0.02, 3.30), point(-0.06, 2.86), point(0.55, 2.34), point(1.58, 2.38));
  const footprints = { positions: [], uvs: [], order: [], index: [] };

  function addPrint(center, direction, foot, size, order) {
    const first = footprints.order.length;
    const right = point(-direction.y, direction.x);
    const side = foot % 2 === 0 ? -1 : 1;
    const halfWidth = (foot % 2 === 0 ? 0.132 : 0.145) * size;
    const halfLength = 0.23 * size;
    const stagger = 0.073 * side;
    for (const [lx, ly] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const across = lx * halfWidth + stagger;
      const along = ly * halfLength + lx * 0.024 * side;
      const x = center.x + right.x * across + direction.x * along;
      const z = center.y + right.y * across + direction.y * along;
      footprints.positions.push(x, terrainHeight(x, z) + 0.022, z);
      footprints.uvs.push((lx + 1) / 2, (ly + 1) / 2);
      footprints.order.push(order);
    }
    footprints.index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }

  for (const [person, arrival] of arrivals.entries()) {
    const size = person === 0 ? 1 : 0.86;
    for (let i = 0; i < 7; i++) {
      const progress = (i + 0.25 + person * 0.18) / 7.4;
      addPrint(arrival.getPointAt(progress), arrival.getTangentAt(progress), i + person, size, progress * 0.58);
    }
    for (let i = 0; i < 5; i++) {
      const progress = (i + 0.30 + person * 0.25) / 5.4;
      const heading = shared.getTangentAt(progress);
      const offset = person === 0 ? -0.28 : 0.28;
      const step = shared.getPointAt(progress).addScaledVector(point(-heading.y, heading.x), offset);
      addPrint(step, heading, i + person + 7, size, 0.57 + progress * 0.43);
    }
  }

  const footprintsGeo = new THREE.BufferGeometry();
  footprintsGeo.setAttribute("position", new THREE.Float32BufferAttribute(footprints.positions, 3));
  footprintsGeo.setAttribute("uv", new THREE.Float32BufferAttribute(footprints.uvs, 2));
  footprintsGeo.setAttribute("stepOrder", new THREE.Float32BufferAttribute(footprints.order, 1));
  footprintsGeo.setIndex(footprints.index);
  const footprintsMat = new THREE.ShaderMaterial({
    uniforms: { ink: { value: bootprint }, reveal: { value: 0 }, alpha: { value: 0 } },
    vertexShader: `
      attribute float stepOrder;
      varying vec2 soleUV;
      varying float steppedAt;
      void main() {
        soleUV = uv;
        steppedAt = stepOrder;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform sampler2D ink;
      uniform float reveal, alpha;
      varying vec2 soleUV;
      varying float steppedAt;
      void main() {
        vec4 impression = texture2D(ink, soleUV);
        float strength = smoothstep(steppedAt, steppedAt + 0.10, reveal);
        gl_FragColor = vec4(impression.rgb, impression.a * strength * alpha);
        #include <colorspace_fragment>
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  const tracks = new THREE.Mesh(footprintsGeo, footprintsMat);
  tracks.renderOrder = 3;
  ground.add(tracks);

  const endingPoint = shared.getPointAt(1);
  const groundY = terrainHeight(endingPoint.x, endingPoint.y);
  const endingBadge = paint(96, 96, ctx => {
    ctx.beginPath();
    ctx.arc(48, 48, 40, 0, Math.PI * 2);
    ctx.fillStyle = "#21152bc8";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#ffeac6";
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(48, 17);
    ctx.quadraticCurveTo(52, 42, 79, 48);
    ctx.quadraticCurveTo(52, 54, 48, 79);
    ctx.quadraticCurveTo(44, 54, 17, 48);
    ctx.quadraticCurveTo(44, 42, 48, 17);
    ctx.fillStyle = "#fff1d3";
    ctx.fill();
  });
  const endingLight = new THREE.Sprite(new THREE.SpriteMaterial({
    map: endingBadge, transparent: true, depthWrite: false
  }));
  endingLight.position.set(endingPoint.x, groundY + 0.14, endingPoint.y);
  endingLight.scale.setScalar(0.37);
  endingLight.renderOrder = 4;
  ground.add(endingLight);
  const footprintMessage = "想每天都跟你在一起";
  const trailCaption = new THREE.Sprite(new THREE.SpriteMaterial({
    map: paint(512, 112, (ctx, w, h) => {
      ctx.beginPath();
      ctx.roundRect(18, 10, w - 36, h - 20, 41);
      ctx.fillStyle = "#15132ce8";
      ctx.fill();
      ctx.strokeStyle = "#dcb49d9e";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#ffefdf";
      ctx.font = "31px 'Microsoft YaHei', sans-serif";
      ctx.fillText(footprintMessage, w / 2, h / 2 + 1);
    }),
    transparent: true, depthWrite: false
  }));
  trailCaption.position.set(endingPoint.x - 0.63, groundY + 0.46, endingPoint.y + 0.22);
  trailCaption.scale.set(2.25, 0.492, 1);
  trailCaption.renderOrder = 4;
  ground.add(trailCaption);

  const plaque = new THREE.Group();
  plaque.name = "CMZ ♡ LL";
  plaque.position.set(-0.31, 1.99, -2.02);
  plaque.rotation.set(0.03, Math.PI + 0.13, -0.055);
  ornaments.add(plaque);
  const plaqueWidth = 1.15;
  const plaqueHeight = 0.60;
  const wood = new THREE.MeshStandardMaterial({ color: "#875038", roughness: 0.78, transparent: true });
  plaque.add(new THREE.Mesh(new THREE.BoxGeometry(plaqueWidth, plaqueHeight, 0.07), wood));
  const plaqueFace = new THREE.Mesh(new THREE.PlaneGeometry(plaqueWidth, plaqueHeight), new THREE.MeshBasicMaterial({
    map: paint(672, 352, (ctx, w, h) => {
      const grain = ctx.createLinearGradient(0, 0, 52, h);
      grain.addColorStop(0, "#69422c");
      grain.addColorStop(0.42, "#98694c");
      grain.addColorStop(1, "#5c3727");
      ctx.fillStyle = grain;
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 54; i++) {
        const y = i * 6.8;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(w * 0.28, y + Math.sin(i * 8) * 36, w * 0.65, y + Math.cos(i * 5) * 24, w, y + 11);
        ctx.lineWidth = 0.9 + i % 4;
        ctx.strokeStyle = i % 3 === 0 ? "#21141250" : "#e2b88930";
        ctx.stroke();
      }
      ctx.strokeStyle = "#cbb487";
      ctx.lineWidth = 4;
      ctx.strokeRect(21, 19, w - 42, h - 38);
      for (const x of [45, w - 45]) {
        ctx.beginPath();
        ctx.arc(x, 44, 7, 0, Math.PI * 2);
        ctx.fillStyle = "#d1b481";
        ctx.fill();
      }
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff0ca";
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 3;
      ctx.shadowColor = "#3a2119";
      ctx.font = "600 96px Georgia, 'Microsoft YaHei', serif";
      ctx.fillText("CMZ ♡ LL", w / 2, 185);
      ctx.font = "46px Georgia, serif";
      ctx.fillText(anniversary, w / 2, 269);
    }),
    transparent: true, depthWrite: false
  }));
  plaqueFace.position.z = 0.037;
  plaque.add(plaqueFace);

  const emptyFrame = new THREE.Group();
  emptyFrame.name = "Frame for the next photo";
  emptyFrame.position.set(1.15, 3.54, 1.20);
  emptyFrame.rotation.y = 0.28;
  ornaments.add(emptyFrame);
  const frameEdge = new THREE.MeshStandardMaterial({
    color: "#b48142", roughness: 0.32, metalness: 0.38, emissive: "#2a1005", transparent: true
  });
  for (const x of [-0.302, 0.302]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.76, 0.052), frameEdge);
    edge.position.x = x;
    emptyFrame.add(edge);
  }
  for (const y of [-0.35, 0.35]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.068, 0.052), frameEdge);
    edge.position.y = y;
    emptyFrame.add(edge);
  }
  const frameFace = new THREE.Mesh(new THREE.PlaneGeometry(0.67, 0.76), new THREE.MeshBasicMaterial({
    map: paint(384, 440, (ctx, w, h) => {
      const gold = ctx.createLinearGradient(0, 0, w, h);
      gold.addColorStop(0, "#f4d89a");
      gold.addColorStop(0.46, "#aa7340");
      gold.addColorStop(0.62, "#f8dab0");
      gold.addColorStop(1, "#a97948");
      ctx.fillStyle = gold;
      ctx.fillRect(0, 0, w, h);
      ctx.clearRect(31, 30, w - 62, h - 108);
      ctx.strokeStyle = "#fff1d7";
      ctx.lineWidth = 2;
      ctx.strokeRect(11, 11, w - 22, h - 22);
      for (const [x, y, sx, sy] of [[42, 41, 1, 1], [w - 42, 41, -1, 1], [42, h - 88, 1, -1], [w - 42, h - 88, -1, -1]]) {
        ctx.beginPath();
        ctx.moveTo(x, y + 28 * sy);
        ctx.lineTo(x, y);
        ctx.lineTo(x + 28 * sx, y);
        ctx.stroke();
      }
      ctx.textAlign = "center";
      ctx.fillStyle = "#543c38";
      ctx.font = "28px 'Microsoft YaHei', sans-serif";
      ctx.fillText("留给下次的合照", w / 2, h - 28);
    }),
    transparent: true, depthWrite: false,
    alphaTest: 0.02
  }));
  frameFace.position.z = 0.027;
  emptyFrame.add(frameFace);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.156, 0.070), frameEdge);
  clip.position.set(0, 0.37, 0.038);
  emptyFrame.add(clip);
  const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.24, 6), frameEdge);
  thread.position.y = 0.52;
  emptyFrame.add(thread);

  // Sampled from the cotton candy, the blue Pokémon bag handle and the green bicycle basket.
  const sampledColors = ["#c9beb8", "#6a93b0", "#25463d"].map(hex => new THREE.Color(hex));
  const bulbColors = sampledColors.map((color, i) => color.clone().offsetHSL(0, [0.17, 0.25, 0.32][i], [0.17, 0.24, 0.28][i]));
  const wirePoint = fraction => {
    const y = 0.90 + 4.33 * fraction;
    const a = 2.45 + fraction * Math.PI * 6.7;
    const r = 2.50 * Math.pow(1 - (y - 0.55) / 5.75 * 0.94, 0.78) + 0.11;
    return vec(r * Math.cos(a), y, r * Math.sin(a));
  };
  const wirePath = new THREE.CatmullRomCurve3(Array.from({ length: 57 }, (_, i) => wirePoint(i / 56)));
  const lightString = new THREE.Group();
  lightString.name = "Cotton candy, bag and bicycle lights";
  ornaments.add(lightString);
  const wireMat = new THREE.MeshBasicMaterial({ color: "#896451", transparent: true, depthWrite: false });
  lightString.add(new THREE.Mesh(new THREE.TubeGeometry(wirePath, 128, 0.014, 4, false), wireMat));
  const bulbMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const bulbCount = 39;
  const bulbMesh = new THREE.InstancedMesh(new THREE.SphereGeometry(0.043, 9, 6), bulbMat, bulbCount);
  const dotPositions = [], dotColors = [];
  const bulbTransform = new THREE.Matrix4();
  for (let i = 0; i < bulbCount; i++) {
    const position = wirePath.getPointAt((i + 0.32) / bulbCount);
    const color = bulbColors[i % bulbColors.length];
    bulbMesh.setMatrixAt(i, bulbTransform.makeTranslation(position.x, position.y, position.z));
    bulbMesh.setColorAt(i, color);
    dotPositions.push(position.x, position.y, position.z);
    dotColors.push(color.r, color.g, color.b);
  }
  lightString.add(bulbMesh);
  const bulbsGlowGeo = new THREE.BufferGeometry();
  bulbsGlowGeo.setAttribute("position", new THREE.Float32BufferAttribute(dotPositions, 3));
  bulbsGlowGeo.setAttribute("color", new THREE.Float32BufferAttribute(dotColors, 3));
  const bulbsGlowMat = new THREE.PointsMaterial({
    size: 0.31, map: softTexture, vertexColors: true, transparent: true,
    depthWrite: false, blending: THREE.AdditiveBlending
  });
  lightString.add(new THREE.Points(bulbsGlowGeo, bulbsGlowMat));

  let lightsOn = false;
  let lightAmount = 0;
  let lastTime = 0;
  ground.visible = ornaments.visible = false;
  const raycaster = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  const markers = [
    { target: frameFace, group: emptyFrame, type: "future-frame", title: "第 26 个相框",
      note: "恋恋，下次一起散步的时候，给这里拍一张好不好？" },
    { target: plaqueFace, group: plaque, type: "plaque", title: "CMZ ♡ LL", note: `CMZ ♡ LL · ${anniversary}` },
    { target: endingLight, group: ground, type: "footsteps", title: "一起走",
      note: footprintMessage }
  ];

  function update({ time, openingAge, visibility, motion, soft = false }) {
    const trail = motion ? ease(openingAge, 6.20, 9.70) : 1;
    ground.visible = ornaments.visible = visibility > 0.015;
    footprintsMat.uniforms.reveal.value = trail * 1.12;
    footprintsMat.uniforms.alpha.value = visibility * 0.96;
    const ended = ease(trail, 0.88, 1) * visibility;
    endingLight.visible = ended > 0.04;
    endingLight.material.opacity = ended * (soft ? 0.75 : 0.92) * (0.95 + 0.05 * motion * Math.sin(time * 2.8));
    const caption = ease(openingAge, 9.2, 10.02) * (1 - ease(openingAge, 13.8, 14.8)) * visibility;
    trailCaption.visible = caption > 0.02;
    trailCaption.material.opacity = caption;

    const rear = visibility * ease(-Math.cos(tree.rotation.y + 0.13), 0.14, 0.62);
    wood.opacity = plaqueFace.material.opacity = rear;
    plaque.visible = rear > 0.04;
    const front = visibility * ease(Math.cos(tree.rotation.y + 0.28), -0.02, 0.52);
    frameEdge.opacity = frameFace.material.opacity = front;
    emptyFrame.visible = front > 0.04;
    emptyFrame.rotation.z = 0.085 + 0.026 * motion * Math.sin(time * 1.68);

    const dt = lastTime > 0 ? Math.max(0, Math.min(time - lastTime, 0.10)) : 0;
    lastTime = time;
    lightAmount = motion ? THREE.MathUtils.lerp(lightAmount, Number(lightsOn), 1 - Math.exp(-dt * 5.7)) : Number(lightsOn);
    const apparentLight = lightAmount * visibility;
    lightString.visible = apparentLight > 0.015;
    wireMat.opacity = apparentLight * 0.56;
    bulbMat.opacity = apparentLight * 0.92;
    bulbsGlowMat.opacity = apparentLight * (soft ? 0.46 : 0.87);
  }

  function pick(x, y) {
    if (!ornaments.visible) return null;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    cursor.set((x - rect.left) / rect.width * 2 - 1, 1 - (y - rect.top) / rect.height * 2);
    raycaster.setFromCamera(cursor, camera);
    const targets = markers.filter(({ target, group }) => target.visible && group.visible).map(({ target }) => target);
    const hit = raycaster.intersectObjects(targets, false)[0];
    if (!hit) return null;
    const { type, title, note } = markers.find(({ target }) => target === hit.object);
    return { type, title, note, worldPos: hit.point };
  }

  function dispose() {
    const geometries = new Set();
    const materials = new Set();
    for (const group of [ground, ornaments]) {
      group.traverse(part => {
        if (part.geometry && !part.isSprite) geometries.add(part.geometry);
        if (part.material) materials.add(part.material);
        if (part.isInstancedMesh) part.dispose();
      });
      group.removeFromParent();
    }
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    for (const texture of textures) texture.dispose();
  }

  return { update, pick, dispose, setMemoryLights(enabled) { lightsOn = Boolean(enabled); } };
}
