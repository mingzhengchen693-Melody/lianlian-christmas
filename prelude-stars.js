// An original sleigh illustration used only as a sampling mask. The visible scene is made of stars.
const artWidth = 1000;
const artHeight = 430;
const tones = [
  ["#fff9e1", "#ffd58b"], // pearl and gold
  ["#ffd18a", "#eaa04f"], // reindeer coat
  ["#f9a672", "#ba662e"], // amber shadow
  ["#ffaba7", "#f4484e"], // red velvet
  ["#ed8088", "#b6244b"], // burgundy
  ["#ecfbff", "#a2deff"], // silver and ice
  ["#ffd2a7", "#f89991"], // face
  ["#9ffee6", "#58caba"], // evergreen
  ["#fff0a7", "#ffc76a"], // rails
  ["#f3d2ff", "#c399ff"]  // scattered violet
];
const tau = Math.PI * 2;
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const lerp = (a, b, t) => a + (b - a) * t;

function seeded(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
}

function sampleSleigh(compact) {
  const mask = document.createElement("canvas");
  mask.width = artWidth;
  mask.height = artHeight;
  const pen = mask.getContext("2d", { willReadFrequently: true });
  const ink = shade => "rgb(" + ((shade + 1) * 22) + ",0,0)";
  function shape(shade, path) {
    pen.fillStyle = ink(shade);
    pen.fill(new Path2D(path));
  }
  function line(shade, weight, path) {
    pen.lineCap = pen.lineJoin = "round";
    pen.lineWidth = weight;
    pen.strokeStyle = ink(shade);
    pen.stroke(new Path2D(path));
  }
  function oval(shade, x, y, rx, ry, skew = 0) {
    pen.beginPath();
    pen.ellipse(x,y,rx,ry,skew,0,tau);
    pen.fillStyle = ink(shade);
    pen.fill();
  }

  // Runners and the load, behind the cabin and Santa.
  line(2, 6, "M539 318 Q544 352 603 357 L873 346 Q901 344 913 331");
  line(8, 7, "M522 333 C512 316 514 304 524 303 C538 302 540 315 530 317 M521 332 Q525 363 578 368 Q737 367 874 363 Q895 360 916 345");
  line(1, 5, "M597 322 L580 365 M789 324 L805 365 M704 330 L713 366");
  line(0, 2.7, "M546 361 Q695 383 878 363");
  shape(4, "M756 241 C762 211 784 184 805 190 C799 179 792 169 796 162 C804 152 820 163 825 167 C838 159 853 159 859 171 C862 178 842 184 840 195 C875 206 878 238 869 265 Z");
  line(8, 5.5, "M806 184 Q820 188 839 184 M816 186 Q811 199 803 203 M832 186 Q840 196 850 197");
  shape(7, "M854 229 L878 215 L903 224 L902 253 L855 261 Z");
  line(0, 4, "M879 219 L878 250 M855 237 L903 230 M879 218 Q870 204 865 214 M879 218 Q893 203 897 211");

  // Santa's coat, arm, fur trim, face and pom-pom.
  shape(4, "M644 253 Q642 224 652 200 Q664 176 700 178 C732 174 759 193 772 221 Q780 243 771 269 L672 277 Z");
  shape(3, "M652 248 Q653 220 668 204 Q680 184 706 181 Q742 184 757 207 Q771 224 769 250 L743 270 L674 270 Z");
  shape(3, "M668 199 C657 197 638 207 629 222 L608 222 Q602 226 602 235 Q618 244 636 239 Q661 229 675 214 Z");
  line(5, 9, "M615 220 L620 239");
  oval(6, 602, 230, 10, 8);
  line(5, 7, "M679 244 Q706 252 752 245 M689 221 Q695 235 696 249");
  shape(6, "M665 156 Q673 142 690 142 Q715 140 732 161 L729 190 L682 196 Q661 185 660 173 Q649 171 654 165 Z");
  oval(4, 674, 160, 3.3, 2.8);
  shape(5, "M668 168 C663 171 661 176 665 181 Q659 185 667 193 Q664 199 676 203 Q677 209 687 208 Q693 218 704 212 Q720 216 726 202 Q735 195 731 174 L723 165 Q717 177 707 173 Q695 168 686 176 Q675 178 668 174 Z");
  line(0, 3, "M666 171 Q675 165 681 172 Q691 166 699 172 M678 187 Q686 182 695 189 M696 200 Q706 206 717 194");
  shape(3, "M662 150 Q668 126 692 115 Q729 102 748 127 L764 145 Q759 152 750 150 L730 141 L724 154 Z");
  shape(4, "M696 118 Q732 102 748 128 L759 141 Q747 137 730 137 L720 141 Z");
  line(5, 10, "M660 152 Q695 142 725 154");
  oval(5, 762, 146, 10, 10);
  line(0, 3, "M670 139 Q678 126 694 122");

  // The carved sleigh sides and the sweep of the gold trim.
  shape(4, "M544 243 Q561 264 635 264 L805 264 Q865 257 886 231 Q898 226 909 235 C895 265 893 299 864 315 Q748 333 599 327 Q556 324 551 289 Q548 271 535 257 Z");
  shape(3, "M552 255 Q591 276 656 274 L815 270 Q871 261 889 241 Q889 274 868 297 Q816 320 613 318 Q567 316 562 285 Z");
  line(8, 5, "M536 249 C559 271 596 272 655 272 Q757 275 827 266 Q875 257 900 235 M566 302 Q582 328 674 322 Q818 323 868 307");
  line(0, 2.4, "M577 284 Q618 296 655 288 Q678 278 697 295 Q714 303 730 293 Q746 283 766 296 Q792 307 815 293 Q836 281 852 285");
  line(8, 3.4, "M621 315 Q596 304 603 295 Q609 291 619 302 M822 307 Q845 300 845 292 Q839 279 829 294");

  // The two reins join the mitten, bridle and front of the sleigh.
  line(2, 3.8, "M229 237 C337 285 423 313 547 264");
  line(8, 3.5, "M115 204 C212 258 351 273 448 250 Q521 232 601 228");
  line(0, 2.2, "M122 209 C242 283 353 284 456 255 Q520 238 601 234");

  // Four distinct legs, an arched neck, long muzzle and the velvet harness.
  shape(2, "M253 246 L274 260 Q261 279 240 292 L214 317 L193 328 L183 324 L205 310 L225 281 Z");
  shape(2, "M405 252 L428 262 Q418 285 436 297 L455 319 L455 345 L442 349 L439 322 L411 305 L391 279 Z");
  shape(1, "M229 216 C256 194 283 202 313 213 C346 226 377 209 410 215 C444 220 458 245 447 268 C437 284 405 292 365 289 C328 287 312 271 275 282 C252 280 228 265 213 243 Z");
  shape(2, "M246 253 C279 267 307 260 331 268 Q365 280 410 270 L426 275 Q408 296 353 286 L296 275 Q252 285 232 263 Z");
  shape(1, "M420 222 C439 220 457 201 464 185 Q470 192 468 204 Q467 223 444 242 Z");
  shape(1, "M236 252 C212 247 202 225 197 205 Q194 196 179 195 Q170 205 151 207 L112 211 Q102 211 102 203 L128 186 L147 169 Q160 155 180 162 Q201 167 211 187 Q222 206 253 218 Z");
  shape(0, "M112 204 L151 195 Q163 183 182 186 Q165 201 147 207 L112 212 Z");
  shape(1, "M173 170 Q181 147 204 149 Q199 162 185 174 Z");
  shape(0, "M176 168 Q188 152 200 152 L186 169 Z");
  shape(1, "M232 245 L255 268 Q251 283 227 301 L206 308 L182 338 L162 345 L151 339 L173 328 L194 301 L217 287 Z");
  shape(1, "M427 251 L449 266 Q461 280 466 292 L496 306 L510 324 L504 337 L491 321 L456 307 Q436 291 414 278 Z");
  line(0, 4, "M163 338 L152 342 M445 346 L456 345 M503 330 L510 326 M185 326 L195 326");
  line(0, 2.8, "M150 166 Q173 149 195 170 Q209 187 216 205 Q223 218 239 217 Q278 196 314 213 Q362 222 383 216 Q415 207 442 230");
  shape(4, "M203 194 Q217 183 220 192 Q220 218 249 238 L239 252 Q216 233 211 218 Z");
  line(0, 3.8, "M206 193 Q208 223 238 247 M120 195 L143 203 L166 190 L170 165");
  oval(8, 229, 236, 5, 6);
  oval(0, 161, 174, 3.8, 3.2);
  oval(3, 106, 203, 5.0, 4.3);
  for (const [x,y] of [[260,218],[274,226],[291,222],[312,226],[334,233],[365,224],[390,225],[407,233]]) {
    oval(0,x,y,2.2,2.5);
  }

  // The two branching antlers keep the silhouette readable even at phone size.
  line(2, 5.5, "M177 169 Q206 141 209 117 Q213 98 229 82 M203 135 Q222 133 240 112 M208 114 Q200 105 197 90 M218 97 Q234 94 245 78 M197 90 Q197 80 201 70");
  line(0, 6.0, "M163 164 C155 147 171 140 156 117 Q148 105 135 99 Q117 87 117 66 M155 119 Q173 115 169 93 Q166 78 174 67 M139 102 Q144 91 142 80 Q139 68 144 59 M129 94 Q105 94 98 79 Q93 73 91 66 M167 103 Q185 94 187 80 M157 116 Q143 127 127 122 Q114 117 109 109");
  line(8, 3.4, "M160 162 Q170 137 155 117 M130 95 Q118 84 117 74");

  const random = seeded(49712);
  const data = pen.getImageData(0, 0, artWidth, artHeight).data;
  const sampleStep = compact ? 4.1 : 3.45;
  const stars = [];
  for (let row = 44; row < 390; row += sampleStep) {
    for (let column = 84; column < 924; column += sampleStep) {
      const x = Math.floor(column + (random() - .5) * sampleStep);
      const y = Math.floor(row + (random() - .5) * sampleStep);
      const index = 4 * (y * artWidth + x);
      if (data[index + 3] < 132) continue;
      const shade = clamp(Math.round(data[index] / 22) - 1, 0, tones.length - 1);
      const edge = data[index - 8 + 3] < 128 || data[index + 8 + 3] < 128 ||
        data[index - artWidth * 8 + 3] < 128 || data[index + artWidth * 8 + 3] < 128;
      stars.push({
        x, y, shade, edge,
        sx: random(), sy: random(),
        phase: random() * tau, speed: .4 + random() * 1.4,
        size: .78 + 1.38 * Math.pow(random(), 2.4),
        delay: random() * .29,
        bend: .12 + random() * .28,
        scatterShade: random() < .18 ? 5 : random() < .11 ? 9 : 0
      });
    }
  }
  return stars;
}

function haloTexture(tone) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 40;
  const ctx = canvas.getContext("2d");
  const glow = ctx.createRadialGradient(20,20,0,20,20,20);
  glow.addColorStop(0, tone[0]);
  glow.addColorStop(.16, tone[0] + "eb");
  glow.addColorStop(.28, tone[1] + "8a");
  glow.addColorStop(.48, tone[1] + "35");
  glow.addColorStop(1, tone[1] + "00");
  ctx.fillStyle = glow;
  ctx.fillRect(0,0,40,40);
  return canvas;
}

export function createPreludeSky(canvas, onPosition) {
  const ctx = canvas.getContext("2d", { alpha: true });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const compact = matchMedia("(max-width: 620px)").matches;
  const stars = sampleSleigh(compact);
  const textures = tones.map(haloTexture);
  const random = seeded(61937);
  const distant = Array.from({ length: compact ? 175 : 315 }, () => ({
    x: random(), y: random(), alpha: .19 + random() * .61,
    phase: random() * tau, shade: [0,5,7,9][Math.floor(random() * 4)],
    r: .7 + Math.pow(random(), 7) * 3.2
  }));
  let w = 1, h = 1, scale = 1, ox = 0, oy = 0;
  let gatherAt = null, openingAt = null, frame = 0, stopped = false;
  let letter = { x: 0, y: 0 };

  function resize() {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, rect.width);
    h = Math.max(1, rect.height);
    scale = Math.min(w * (w <= 620 ? 1.04 : .90) / artWidth, h * .62 / artHeight, 1.56);
    ox = w * .5 - scale * artWidth * .5;
    oy = h * (w <= 620 ? .426 : .455) - scale * artHeight * .5;
    const dpr = Math.min(devicePixelRatio || 1, 1.6);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    placeLetter();
  }

  function placeLetter() {
    const boxWidth = w <= 620 ? 46 : 78;
    letter = {
      x: clamp(ox + 860 * scale, boxWidth * .7, w - boxWidth * .72),
      y: Math.max(93, oy + 108 * scale)
    };
    onPosition(letter);
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  resize();

  function texturePoint(shade, x, y, radius, alpha) {
    ctx.globalAlpha = clamp(alpha,0,1);
    ctx.drawImage(textures[shade],x-radius,y-radius,radius*2,radius*2);
  }

  function draw(now, capturedStars = null) {
    if (stopped) return;
    const seconds = motion.matches ? 0 : now / 1000;
    const t = gatherAt === null ? 0 : motion.matches ? 1 : clamp((now-gatherAt)/1740,0,1);
    const envelopePhase = openingAt === null ? 0 : motion.matches ? 1 : clamp((now-openingAt)/1080,0,1);
    const bob = Math.sin(seconds * 1.1) * Math.min(4.2, scale * 5) * t;
    ctx.clearRect(0,0,w,h);
    ctx.globalCompositeOperation = "lighter";

    for (const point of distant) {
      texturePoint(point.shade,point.x*w,point.y*h,point.r*2.15,
        point.alpha*(.76+.24*Math.sin(seconds*1.2+point.phase)));
    }
    if (t > .62) {
      const wake = envelopePhase > 0 ? 1-envelopePhase*.68 : 1;
      for (let i=0; i<100; i++) {
        const offset = ((i/100 + seconds*.11) % 1);
        const angle = i * 2.39996;
        const x = ox + (570 + offset * 470) * scale;
        const y = oy + (363 - 50*offset + Math.sin(offset*6.4)*13 + Math.cos(angle)*offset*16)*scale + bob;
        texturePoint(i % 7 ? 8 : 5, x, y, (1.7 + (i%9)*.235) * Math.max(.75,scale), (t-.62)*wake*(1-offset)*.81);
      }
    }
    let capturedOffset = 0;
    for (const point of stars) {
      const travel = clamp((t - point.delay) / (1 - point.delay), 0, 1);
      const eased = travel * travel * (3 - 2 * travel);
      const driftX = point.sx * w + Math.sin(seconds*.32+point.phase)*7;
      const driftY = point.sy * h + Math.cos(seconds*.27+point.phase)*5;
      const float = Math.sin(seconds * point.speed + point.phase);
      const toX = ox + point.x * scale + float * .54 * scale;
      const toY = oy + point.y * scale + bob + Math.cos(seconds + point.phase) * .5 * scale;
      const arc = Math.sin(Math.PI * eased) * point.bend;
      const x = lerp(driftX,toX,eased) + (driftY-h*.46)*arc;
      const y = lerp(driftY,toY,eased) - (driftX-w*.48)*arc*.58;
      const radius = point.size * lerp(2.35, Math.max(1.47,2.75*scale),eased) * (point.edge ? 1.19 : 1);
      const opacity = lerp(.36 + .21*float, (point.edge ? .84 : .70) + .13*float,eased);
      const brightness = opacity * (1 - envelopePhase * .20);
      texturePoint(eased > .48 ? point.shade : point.scatterShade, x, y, radius, brightness);
      if (capturedStars) {
        // Screen-space position, diameter in CSS pixels, and opacity of the same star.
        capturedStars[capturedOffset++] = x / w * 2 - 1;
        capturedStars[capturedOffset++] = 1 - y / h * 2;
        capturedStars[capturedOffset++] = radius * 2;
        capturedStars[capturedOffset++] = brightness;
      }
    }

    if (t > .86) {
      const reveal = (t - .86) / .14;
      // A tiny glint marks the letter and grows into the light that opens it.
      const radius = 11 + envelopePhase * 55;
      const progress = Math.min(1, envelopePhase * 1.5);
      const focus = 1 - (1 - progress) ** 2.5;
      const glowX = lerp(letter.x, w * .5, focus);
      const glowY = lerp(letter.y, h * .5, focus);
      texturePoint(8, glowX, glowY, radius, reveal * (.58 + .16 * Math.sin(seconds * 2.9)));
      if (openingAt !== null && envelopePhase < 1) {
        const ripple = Math.sin(envelopePhase * Math.PI);
        for (let i=0; i<24; i++) {
          const a = i / 24 * tau;
          texturePoint(i % 3 ? 8 : 5, glowX + Math.cos(a) * radius * 2, glowY + Math.sin(a) * radius * 1.43, 4.5, ripple * .76);
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  function animate(now) {
    draw(now);
    frame = requestAnimationFrame(animate);
  }

  function dispose() {
    if (stopped) return;
    stopped = true;
    cancelAnimationFrame(frame);
    observer.disconnect();
  }

  frame = requestAnimationFrame(animate);
  return {
    gather() { if (gatherAt === null) gatherAt = performance.now(); },
    openLetter() { openingAt = performance.now(); },
    takeSleighStars() {
      const layout = new Float32Array(stars.length * 4);
      draw(performance.now(), layout);
      dispose();
      return {
        layout,
        shades: Uint8Array.from(stars, point => point.shade),
        palette: tones.map(tone => tone[1])
      };
    },
    dispose
  };
}
