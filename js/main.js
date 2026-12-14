// TNB 틀 위에 타기 — 1인칭 시점(three.js) + 관찰자 시점(Babylon.js) + 이론(KaTeX) + 해설(Azure 음성)
import * as THREE from 'three';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { CURVES, buildCurve, sample, V } from './curves.js';
import { buildTheory, focusSection, renderLive } from './theory.js';
import { Tour } from './tour.js';
import { Overview } from './overview.js';

const $ = (id) => document.getElementById(id);
const COL = { T: 0xff5c6c, N: 0x3ee08f, B: 0x4fa3ff, K: 0xffc94d, Tau: 0xb98cff };
const G = 9.8, V0 = 6, EYE = 1.25, LOOK = 8, AHEAD = 3.2;   // LOOK: 시선이 향하는 앞쪽 거리, AHEAD: 틀을 붙인 트랙 지점
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const S = {
  curveId: 'coaster', c: null, s: 0, v: 8, aT: 0, mode: 'const', vConst: 12, frame: 'world', timeScale: 1, paused: false,
  show: { T: 1, N: 1, B: 1, circle: 1, plane: 0, comb: 0, pillars: 1, dust: 1 }, quality: '2',
  look: { yaw: 0, pitch: 0, drag: false, last: 0 }, fade: 0, snap: true, voiceOn: true, f: [0, G, 0],
};
const cache = new Map();
const curveOf = (id) => { if (!cache.has(id)) cache.set(id, buildCurve(CURVES.find((d) => d.id === id))); return cache.get(id); };

/* ---------- 1인칭 렌더러 ---------- */
const canvas = $('fp');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene();
const FOG = new THREE.Color(0x1a1e4c);
scene.fog = new THREE.FogExp2(FOG, 0.0036);
const camera = new THREE.PerspectiveCamera(72, 1, 0.05, 5000);
scene.add(camera);

function pixelRatio(w) {
  const dpr = window.devicePixelRatio || 1;
  if (S.quality === '1') return Math.min(dpr, 1);
  if (S.quality === '4k') return Math.min(3, Math.max(dpr, 3840 / Math.max(w, 1)));
  return Math.min(2, Math.max(dpr, 1.5));
}
const lineMats = [];
function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  renderer.setPixelRatio(pixelRatio(w));
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  lineMats.forEach((m) => m.resolution.set(w, h));
}
new ResizeObserver(resize).observe(canvas);

/* ---------- 하늘: 남보라 그러데이션 + 노을 + 별 + 오로라 (GLSL) ---------- */
const sky = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, fog: false,
  uniforms: { uTime: { value: 0 } },
  vertexShader: `varying vec3 vDir; void main(){ vDir = position; vec4 p = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * p; gl_Position.z = gl_Position.w; }`,
  fragmentShader: `
    varying vec3 vDir; uniform float uTime;
    float hash(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
    void main(){
      vec3 d = normalize(vDir); float h = d.y;
      vec3 zen = vec3(0.025,0.03,0.11), mid = vec3(0.09,0.10,0.28), hor = vec3(0.30,0.20,0.42);
      vec3 col = mix(hor, mid, smoothstep(0.0,0.18,h)); col = mix(col, zen, smoothstep(0.18,0.75,h));
      vec3 sunDir = normalize(vec3(-0.8,0.0,-0.6));
      float sg = pow(max(dot(normalize(vec3(d.x,0.0,d.z)), sunDir),0.0), 6.0);
      col += vec3(1.0,0.45,0.28) * sg * exp(-abs(h)*9.0) * 0.55;
      col += vec3(0.95,0.55,0.45) * exp(-abs(h)*26.0) * 0.12;
      // 오로라
      float band = sin(d.x*3.1 + sin(d.z*2.3 + uTime*0.05)*1.6 + uTime*0.03)*0.5+0.5;
      float aur = smoothstep(0.12,0.3,h) * (1.0-smoothstep(0.35,0.75,h)) * pow(band,3.0);
      col += mix(vec3(0.15,0.9,0.6), vec3(0.55,0.35,1.0), smoothstep(0.2,0.6,h)) * aur * 0.22;
      // 별
      vec3 g = floor(d*420.0); float r = hash(g);
      float star = step(0.9965, r) * smoothstep(0.02,0.25,h);
      star *= 0.6 + 0.4*sin(uTime*2.0 + r*80.0);
      col += vec3(0.9,0.92,1.0) * star * (0.5 + 2.0*fract(r*911.0));
      if (h < 0.0) col = mix(hor*0.6, vec3(0.03,0.035,0.1), smoothstep(0.0,-0.25,h));
      gl_FragColor = vec4(col,1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
sky.frustumCulled = false; sky.renderOrder = -10;
scene.add(sky);

/* ---------- 바닥: 빛나는 모눈 (GLSL, fwidth 로 매끈하게) ---------- */
const ground = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  fog: false, transparent: false,
  uniforms: { uCam: { value: new THREE.Vector3() }, uFog: { value: FOG } },
  vertexShader: `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `
    varying vec3 vW; uniform vec3 uCam; uniform vec3 uFog;
    float grid(vec2 p, float s){ vec2 q = p/s; vec2 g = abs(fract(q-0.5)-0.5)/fwidth(q); return 1.0 - min(min(g.x,g.y),1.0); }
    void main(){
      float d = length(vW.xz - uCam.xz);
      vec3 base = vec3(0.03,0.035,0.09);
      float l = max(grid(vW.xz,5.0)*0.28, grid(vW.xz,25.0)*0.75);
      vec3 col = base + vec3(0.25,0.4,1.0)*l*exp(-d*0.0045);
      col += vec3(0.25,0.18,0.5) * exp(-d*0.01) * 0.08;
      float f = 1.0 - exp(-pow(d*0.0036,2.0));
      gl_FragColor = vec4(mix(col, uFog, f), 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
scene.add(ground);

/* ---------- 먼 산 그림자 (두 겹) ---------- */
function mountains(R, hBase, hVar, color, seed) {
  const n = 220, pos = [], idx = [];
  let a = seed;
  const rnd = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  const amp = Array.from({ length: 6 }, () => [rnd() * 6.28, 2 + Math.floor(rnd() * 9)]);
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI * 2;
    let h = hBase; amp.forEach(([ph, f], k) => { h += (hVar / (k + 1)) * Math.max(0, Math.sin(th * f + ph)); });
    pos.push(R * Math.cos(th), 0, R * Math.sin(th), R * Math.cos(th), h, R * Math.sin(th));
    if (i < n) { const b = i * 2; idx.push(b, b + 2, b + 1, b + 1, b + 2, b + 3); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, fog: true }));
  return m;
}
scene.add(mountains(1500, 40, 140, 0x161a44, 7), mountains(950, 20, 70, 0x0f1234, 19));

/* ---------- 빛 ---------- */
scene.add(new THREE.HemisphereLight(0x9fb0ff, 0x151833, 1.0));
const moon = new THREE.DirectionalLight(0xffd2b0, 1.4); moon.position.set(-300, 200, -220); scene.add(moon);
const headlamp = new THREE.SpotLight(0xfff1d6, 60, 70, 0.55, 0.6, 1.4);
headlamp.position.set(0, 0.2, 0); camera.add(headlamp); camera.add(headlamp.target); headlamp.target.position.set(0, -0.4, -10);

/* ---------- 떠다니는 빛 알갱이 (카메라 둘레 상자에서 감싸 돈다) ---------- */
const dustN = 1800, dustPos = new Float32Array(dustN * 3);
for (let i = 0; i < dustN * 3; i++) dustPos[i] = Math.random() * 140;
const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(dustGeo, new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  uniforms: { uCam: { value: new THREE.Vector3() }, uPR: { value: 1 } },
  vertexShader: `uniform vec3 uCam; uniform float uPR; varying float vA;
    void main(){ vec3 rel = mod(position - uCam + 70.0, 140.0) - 70.0; vec4 mv = viewMatrix * vec4(uCam + rel, 1.0);
      float d = length(rel); vA = (1.0 - smoothstep(30.0, 70.0, d));
      gl_PointSize = uPR * clamp(60.0 / -mv.z, 1.0, 7.0); gl_Position = projectionMatrix * mv; }`,
  fragmentShader: `varying float vA; void main(){ vec2 c = gl_PointCoord - 0.5; float a = smoothstep(0.5, 0.0, length(c)); gl_FragColor = vec4(vec3(0.75,0.82,1.0), a * vA * 0.55); }`,
}));
dust.frustumCulled = false;
scene.add(dust);

/* ---------- 화살표와 글자 ---------- */
function label(text, color) {
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const g = cv.getContext('2d');
  g.font = 'italic bold 92px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 10; g.strokeStyle = 'rgba(5,8,26,0.85)'; g.strokeText(text, 64, 68);
  g.fillStyle = '#' + color.toString(16).padStart(6, '0'); g.fillText(text, 64, 68);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, fog: false }));
  sp.renderOrder = 10;
  return sp;
}
function arrow(color, len, r, withLabel, text, onTop = false, lab = len * 0.32) {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.55, roughness: 0.4, transparent: true, depthTest: !onTop, depthWrite: !onTop });
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len * 0.8, 12), mat); shaft.position.y = len * 0.4;
  const head = new THREE.Mesh(new THREE.ConeGeometry(r * 2.8, len * 0.2, 16), mat); head.position.y = len * 0.9;
  if (onTop) { shaft.renderOrder = head.renderOrder = text === 'T' ? 9 : 8; }
  grp.add(shaft, head);
  grp.userData.mats = [mat];
  if (withLabel) { const l = label(text, color); l.position.y = len + r * 6; l.scale.setScalar(lab); grp.add(l); grp.userData.mats.push(l.material); }
  return grp;
}
const Y = new THREE.Vector3(0, 1, 0);
const tmpV = new THREE.Vector3();
function aim(obj, d) { obj.quaternion.setFromUnitVectors(Y, tmpV.set(d[0], d[1], d[2])); }

// 앞쪽 틀: T 는 시선과 거의 나란해 끝만 보이기 쉬우므로 길게, 틀은 레일 바로 위(눈높이보다 낮게) 둔다
const frameArrows = { T: arrow(COL.T, 2.6, 0.045, true, 'T', true, 0.42), N: arrow(COL.N, 1.6, 0.04, true, 'N', true, 0.42), B: arrow(COL.B, 1.6, 0.04, true, 'B', true, 0.42) };
const leadDot = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffffff, depthTest: false }));
leadDot.renderOrder = 9;
const frameGroup = new THREE.Group(); frameGroup.add(frameArrows.T, frameArrows.N, frameArrows.B, leadDot); scene.add(frameGroup);

/* ---------- 접촉원 · 접촉평면 · 중심 ---------- */
function fatMat(color, width, opts = {}) { const m = new LineMaterial({ color, linewidth: width, worldUnits: false, transparent: true, ...opts }); lineMats.push(m); return m; }
const circPts = [];
for (let j = 0; j <= 160; j++) { const th = (j / 160) * Math.PI * 2; circPts.push(Math.cos(th), Math.sin(th), 0); }
const circGeo = new LineGeometry(); circGeo.setPositions(circPts);
const oscCircle = new Line2(circGeo, fatMat(COL.K, 3.2, { opacity: 0.95 }));
oscCircle.matrixAutoUpdate = false; oscCircle.frustumCulled = false;
const oscPlane = new THREE.Mesh(new THREE.CircleGeometry(1, 160), new THREE.MeshBasicMaterial({ color: COL.K, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, fog: false }));
oscPlane.matrixAutoUpdate = false; oscPlane.frustumCulled = false;
const oscCenter = new THREE.Mesh(new THREE.SphereGeometry(0.35, 16, 12), new THREE.MeshBasicMaterial({ color: COL.K, fog: false }));
const radGeo = new LineGeometry(); radGeo.setPositions([0, 0, 0, 1, 1, 1]);
const radLine = new Line2(radGeo, fatMat(COL.K, 1.6, { opacity: 0.7, dashed: true, dashSize: 0.6, gapSize: 0.45 }));
radLine.frustumCulled = false;
scene.add(oscCircle, oscPlane, oscCenter, radLine);

/* ---------- 트랙 ---------- */
let track = null;
const railMat = new THREE.MeshStandardMaterial({ color: 0xc8d2ff, metalness: 0.55, roughness: 0.3, emissive: 0x2a4cff, emissiveIntensity: 0.35 });
const spineMat = new THREE.MeshStandardMaterial({ color: 0x343a78, metalness: 0.3, roughness: 0.55, emissive: 0x0d1030 });
const tieMat = new THREE.MeshStandardMaterial({ color: 0x8b93c9, metalness: 0.4, roughness: 0.45 });
const pillarMat = new THREE.MeshStandardMaterial({ color: 0x2c3166, metalness: 0.3, roughness: 0.6, emissive: 0x0a0c26 });

function buildTrack(c) {
  if (track) { track.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); scene.remove(track); }
  track = new THREE.Group();
  const step = 0.5, n = Math.max(40, Math.round(c.L / step));
  const L = [], Rr = [], Sp = [];
  const ties = [], pillars = [];
  for (let i = 0; i <= (c.closed ? n - 1 : n); i++) {
    const s = (c.L * i) / n, q = sample(c, s);
    const side = V.norm(V.cross(q.T, q.R));
    L.push(new THREE.Vector3(...V.add(q.p, V.mul(side, -0.8))));
    Rr.push(new THREE.Vector3(...V.add(q.p, V.mul(side, 0.8))));
    Sp.push(new THREE.Vector3(...V.add(q.p, V.mul(q.R, -0.55))));
    if (i % 3 === 0) ties.push(q);
    if (i % 14 === 0 && q.p[1] > 2 && q.R[1] > 0.25) pillars.push(q);
  }
  const tube = (pts, r, mat) => {
    const curve = new THREE.CatmullRomCurve3(pts, c.closed, 'centripetal');
    const m = new THREE.Mesh(new THREE.TubeGeometry(curve, pts.length * 2, r, 8, c.closed), mat);
    track.add(m); return m;
  };
  tube(L, 0.09, railMat); tube(Rr, 0.09, railMat); tube(Sp, 0.2, spineMat);
  const m4 = new THREE.Matrix4(), bx = new THREE.Vector3(), by = new THREE.Vector3(), bz = new THREE.Vector3(), pos = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), qq = new THREE.Quaternion();
  const tieMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1.8, 0.1, 0.26), tieMat, ties.length);
  const webMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.1, 0.5, 0.1), tieMat, ties.length);
  ties.forEach((q, k) => {
    const side = V.norm(V.cross(q.T, q.R));
    bx.set(...V.cross(q.R, q.T)); by.set(...q.R); bz.set(...q.T);   // 오른손 순서 (x = R×T) — 왼손 순서면 회전이 엉뚱하게 나온다
    m4.makeBasis(bx, by, bz); qq.setFromRotationMatrix(m4);
    pos.set(...V.add(q.p, V.mul(q.R, -0.06))); m4.compose(pos, qq, sc); tieMesh.setMatrixAt(k, m4);
    pos.set(...V.add(q.p, V.mul(q.R, -0.33))); m4.compose(pos, qq, sc); webMesh.setMatrixAt(k, m4);
  });
  track.add(tieMesh, webMesh);
  const pil = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.26, 1, 8), pillarMat, pillars.length);
  pillars.forEach((q, k) => {
    const top = q.p[1] - 0.6; pos.set(q.p[0] - q.R[0] * 0.6, top / 2, q.p[2] - q.R[2] * 0.6);
    m4.compose(pos, qq.identity(), sc.set(1, top, 1)); pil.setMatrixAt(k, m4);
  });
  sc.set(1, 1, 1);
  pil.visible = !!S.show.pillars; pil.name = 'pillars';
  track.add(pil);
  // 틀 이어 보기: 10 m 마다 작은 T·N·B (탑승자 바로 옆의 것은 숨긴다: 매 프레임 거리로 판정)
  const cT = new THREE.Color(COL.T), cN = new THREE.Color(COL.N), cB = new THREE.Color(COL.B);
  const combMat = fatMat(0xffffff, 2.4, { vertexColors: true });
  const comb = new THREE.Group(); comb.name = 'comb'; comb.visible = !!S.show.comb;
  const nComb = Math.floor(c.L / 10);
  for (let k = 0; k < nComb; k++) {
    const q = sample(c, k * 10 + 5), o = V.add(q.p, V.mul(q.R, 0.15));
    const seg = [], col = [];
    [[q.T, cT, 2.0], [q.N, cN, 2.4], [q.B, cB, 2.4]].forEach(([d, cc, l]) => {
      seg.push(0, 0, 0, ...V.mul(d, l)); col.push(cc.r, cc.g, cc.b, cc.r, cc.g, cc.b);
    });
    const cg = new LineSegmentsGeometry(); cg.setPositions(seg); cg.setColors(col);
    const one = new LineSegments2(cg, combMat); one.position.set(...o); one.frustumCulled = false;
    comb.add(one);
  }
  track.add(comb);
  scene.add(track);
  resize();
}

/* ---------- TNB 작은 창 (three.js 두 번째 렌더러) ---------- */
const gzCanvas = $('gz');
const gzR = new THREE.WebGLRenderer({ canvas: gzCanvas, antialias: true, alpha: true });
gzR.outputColorSpace = THREE.SRGBColorSpace;
const gzScene = new THREE.Scene();
const gzCam = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
gzScene.add(new THREE.HemisphereLight(0xffffff, 0x334, 1.6));
const gzA = { T: arrow(COL.T, 1.5, 0.05, true, 'T'), N: arrow(COL.N, 1.5, 0.05, true, 'N'), B: arrow(COL.B, 1.5, 0.05, true, 'B') };
gzScene.add(gzA.T, gzA.N, gzA.B);
const gzBall = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x666666 }));
const gzRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.008, 6, 96), new THREE.MeshBasicMaterial({ color: COL.K, transparent: true, opacity: 0.35 }));
gzScene.add(gzBall, gzRing);
function gzResize() { const w = gzCanvas.clientWidth, h = gzCanvas.clientHeight; if (!w) return; gzR.setPixelRatio(Math.min(3, (window.devicePixelRatio || 1) * 1.5)); gzR.setSize(w, h, false); gzCam.aspect = w / h; gzCam.updateProjectionMatrix(); }
new ResizeObserver(gzResize).observe(gzCanvas);

/* ---------- κ(s), τ(s) 그래프 (Canvas 2D) ---------- */
const gcv = $('graph'), gctx = gcv.getContext('2d');
let graphBg = null, tauScale = 0.05;
function drawGraph() {
  const c = S.c, w = gcv.clientWidth, h = gcv.clientHeight, pr = Math.min(2, window.devicePixelRatio || 1);
  if (!w) return;
  gcv.width = w * pr; gcv.height = h * pr;
  const off = document.createElement('canvas'); off.width = gcv.width; off.height = gcv.height;
  const g = off.getContext('2d'); g.scale(pr, pr);
  const taus = []; for (let i = 0; i < c.n; i++) if (c.K[i] > 2e-3) taus.push(Math.abs(c.Tau[i]));
  taus.sort((a, b) => a - b);
  tauScale = Math.max(0.01, (taus[Math.floor(taus.length * 0.97)] || 0.01) * 1.15);
  const kTop = c.kMax * 1.12 || 1, W = 600, yK = (k) => h - 4 - (k / kTop) * (h - 10), yT = (t) => h / 2 - Math.max(-1, Math.min(1, t / tauScale)) * (h / 2 - 5);
  g.strokeStyle = 'rgba(160,175,255,0.12)'; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke();
  g.beginPath(); g.moveTo(0, h - 4);
  for (let j = 0; j <= W; j++) { const q = sample(c, (c.L * j) / W); g.lineTo((j / W) * w, yK(q.k)); }
  g.lineTo(w, h - 4); g.closePath();
  const grd = g.createLinearGradient(0, 0, 0, h); grd.addColorStop(0, 'rgba(255,201,77,0.45)'); grd.addColorStop(1, 'rgba(255,201,77,0.02)');
  g.fillStyle = grd; g.fill();
  g.strokeStyle = '#ffc94d'; g.lineWidth = 1.5; g.beginPath();
  for (let j = 0; j <= W; j++) { const q = sample(c, (c.L * j) / W); const x = (j / W) * w; j ? g.lineTo(x, yK(q.k)) : g.moveTo(x, yK(q.k)); }
  g.stroke();
  g.strokeStyle = '#b98cff'; g.lineWidth = 1.5; g.beginPath();
  for (let j = 0; j <= W; j++) { const q = sample(c, (c.L * j) / W); const x = (j / W) * w; const y = q.k > 2e-3 ? yT(q.tau) : (q.tau > 0 ? 5 : h - 5); j ? g.lineTo(x, y) : g.moveTo(x, y); }
  g.stroke();
  g.fillStyle = 'rgba(169,176,214,0.7)'; g.font = '10px "JetBrains Mono", monospace';
  g.fillText(`κ max ${c.kMax.toFixed(3)}`, 4, 11); g.textAlign = 'right'; g.fillText(`τ ±${tauScale.toFixed(3)}`, w - 4, 11);
  graphBg = off;
}
function drawGraphMarker() {
  if (!graphBg) return;
  const w = gcv.width, h = gcv.height, x = (S.s / S.c.L) * w;
  gctx.clearRect(0, 0, w, h); gctx.drawImage(graphBg, 0, 0);
  gctx.fillStyle = 'rgba(255,255,255,0.9)'; gctx.fillRect(x - 1, 0, 2, h);
  gctx.beginPath(); gctx.arc(x, 6, 4, 0, Math.PI * 2); gctx.fill();
}
new ResizeObserver(() => S.c && drawGraph()).observe(gcv);
gcv.addEventListener('click', (e) => { const r = gcv.getBoundingClientRect(); S.s = ((e.clientX - r.left) / r.width) * S.c.L; S.snap = true; if (S.mode === 'gravity') S.v = gravV(S.s); });

/* ---------- 곡선 바꾸기 ---------- */
let ov = null;
function startS(c) { return c.closed ? c.sTop : 0; }
function gravV(s) { const q = sample(S.c, s); return Math.sqrt(V0 * V0 + 2 * G * Math.max(0, S.c.yMax - q.p[1])); }
function setCurve(id, restart = true) {
  S.curveId = id; S.c = curveOf(id);
  buildTrack(S.c);
  if (ov) ov.setCurve(S.c);
  if (restart) { S.s = startS(S.c); S.v = S.mode === 'gravity' ? gravV(S.s) : S.vConst; S.snap = true; }
  document.querySelectorAll('#curveChips .chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.id === id));
  drawGraph();
}
function changeCurve(id) {
  if (id === S.curveId) return;
  const fade = $('fade'); fade.classList.add('on');
  setTimeout(() => { setCurve(id); fade.classList.remove('on'); }, reduced ? 0 : 380);
}

/* ---------- 카메라 틀 ---------- */
const qCur = new THREE.Quaternion(), qTgt = new THREE.Quaternion(), qLook = new THREE.Quaternion(), qShake = new THREE.Quaternion();
const mB = new THREE.Matrix4(), eLook = new THREE.Euler(0, 0, 0, 'YXZ');
const vF = new THREE.Vector3(), vU = new THREE.Vector3(), vR = new THREE.Vector3(), vBack = new THREE.Vector3();
function upOf(q) {
  if (S.frame === 'frenetB') return q.B;
  if (S.frame === 'frenetN') return q.N;
  if (S.frame === 'rmf') return q.R;
  const w = V.sub([0, 1, 0], V.mul(q.T, q.T[1]));
  return V.len(w) > 0.2 ? V.norm(w) : q.R;
}

/* ---------- 시뮬레이션 ---------- */
function stepSim(dt) {
  const c = S.c;
  const sub = 4, h = dt / sub;
  for (let k = 0; k < sub; k++) {
    const q = sample(c, S.s);
    if (S.mode === 'gravity') { S.v = gravV(S.s); S.aT = -G * q.T[1]; }
    else { const a = (S.vConst - S.v) * 1.6; S.v += a * h; S.aT = a; }
    S.s += S.v * h;
    if (!c.closed && S.s >= c.L - 0.3 && !S.fade) {
      S.fade = 1; $('fade').classList.add('on');
      setTimeout(() => { S.s = 0; S.v = S.mode === 'gravity' ? gravV(0) : S.vConst; S.snap = true; S.fade = 0; $('fade').classList.remove('on'); }, reduced ? 0 : 450);
    }
  }
  if (c.closed) S.s = ((S.s % c.L) + c.L) % c.L; else S.s = Math.min(S.s, c.L);
}

/* ---------- 둘러보기 (끌기) ---------- */
canvas.addEventListener('pointerdown', (e) => { S.look.drag = true; S.look.px = e.clientX; S.look.py = e.clientY; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', (e) => {
  if (!S.look.drag) return;
  S.look.yaw = Math.max(-2.8, Math.min(2.8, S.look.yaw - (e.clientX - S.look.px) * 0.0045));
  S.look.pitch = Math.max(-1.3, Math.min(1.3, S.look.pitch - (e.clientY - S.look.py) * 0.0045));
  S.look.px = e.clientX; S.look.py = e.clientY; S.look.last = performance.now();
});
const endDrag = () => { S.look.drag = false; S.look.last = performance.now(); };
canvas.addEventListener('pointerup', endDrag); canvas.addEventListener('pointercancel', endDrag);

/* ---------- HUD ---------- */
const H = { v: $('hV'), kmh: $('hKmh'), k: $('hK'), r: $('hR'), tau: $('hTau'), tauN: $('hTauNote'), aT: $('hAT'), aN: $('hAN'), g: $('hG'), s: $('hS'), dot: $('gDot'), bar: $('gBar') };
let lastHud = 0, lastLive = 0;
const fx2 = (x, d) => { const t = x.toFixed(d); return /^-0\.0*$/.test(t) ? t.slice(1) : t; };
function hud(q, now) {
  if (now - lastHud < 70) return; lastHud = now;
  const kOk = q.k > 2e-3;
  H.v.textContent = S.v.toFixed(1); H.kmh.textContent = `${(S.v * 3.6).toFixed(0)} km/h`;
  H.k.textContent = q.k.toFixed(4); H.r.textContent = kOk ? `R = ${(1 / q.k).toFixed(1)} m` : 'R = ∞';
  H.tau.textContent = kOk ? fx2(q.tau, 4) : '—'; H.tauN.textContent = kOk ? (Math.abs(q.tau) < 1e-4 ? '평면 곡선' : q.tau > 0 ? '오른나사 감김' : '왼나사 감김') : '변곡점: N 정의 안 됨';
  H.aT.textContent = fx2(S.aT, 2); H.aN.textContent = (q.k * S.v * S.v).toFixed(2);
  const [fx, fy, fz] = S.f, fwd = fx * vF.x + fy * vF.y + fz * vF.z, up = fx * vU.x + fy * vU.y + fz * vU.z, rt = fx * vR.x + fy * vR.y + fz * vR.z;
  H.g.textContent = `${(Math.hypot(fx, fy, fz) / G).toFixed(2)} G`;
  const cl = (x) => Math.max(-44, Math.min(44, x));
  H.dot.setAttribute('cx', cl((rt / G) * 22)); H.dot.setAttribute('cy', cl((-up / G) * 22));
  const b = Math.min(1, Math.abs(fwd / G) / 2) * 33;
  H.bar.style.height = `${b}px`; H.bar.style.top = fwd >= 0 ? `${33 - b}px` : '33px';
  H.s.textContent = `s = ${S.s.toFixed(0)} / ${S.c.L.toFixed(0)} m`;
  drawGraphMarker();
  if (now - lastLive > 250 && !document.body.classList.contains('no-theory')) {
    lastLive = now;
    renderLive($('live'), q, `v = ${S.v.toFixed(1)} m/s`);
  }
}

/* ---------- 매 프레임 ---------- */
const clock = new THREE.Clock();
let fovNow = 72, tour = null;
function frame() {
  requestAnimationFrame(frame);
  const dtReal = Math.min(clock.getDelta(), 0.05), now = performance.now();
  if (!S.c) return;
  if (!S.paused && !S.fade) stepSim(dtReal * S.timeScale);
  const q = sample(S.c, S.s);
  // 탑승자 시점
  const eye = V.add(q.p, V.mul(q.R, EYE));
  camera.position.set(...eye);
  // 시선: 실제 탑승자처럼 LOOK m 앞의 트랙을 바라본다 (T 와 같지 않으므로 커브에서 T 가 시선과 어긋나며 움직인다)
  const qLk = sample(S.c, S.s + LOOK), tgt = V.add(qLk.p, V.mul(qLk.R, EYE));
  vF.set(...V.norm(V.sub(tgt, eye)));
  vU.set(...upOf(q)); vU.addScaledVector(vF, -vU.dot(vF)).normalize();
  vR.crossVectors(vF, vU).normalize();
  vBack.copy(vF).negate();
  mB.makeBasis(vR, vU, vBack); qTgt.setFromRotationMatrix(mB);
  if (S.snap) { qCur.copy(qTgt); S.snap = false; } else qCur.slerp(qTgt, 1 - Math.exp(-dtReal / 0.07));
  if (!S.look.drag && now - S.look.last > 1400) { const k = 1 - Math.exp(-dtReal / 0.5); S.look.yaw -= S.look.yaw * k; S.look.pitch -= S.look.pitch * k; }
  eLook.set(S.look.pitch, S.look.yaw, 0); qLook.setFromEuler(eLook);
  const rumble = reduced || S.paused ? 0 : Math.min(S.v, 35) * 0.00012;
  qShake.setFromEuler(new THREE.Euler((Math.random() - 0.5) * rumble, (Math.random() - 0.5) * rumble, (Math.random() - 0.5) * rumble * 2));
  camera.quaternion.copy(qCur).multiply(qLook).multiply(qShake);
  const fovT = 70 + Math.min(S.v, 35) * 0.42;
  fovNow += (fovT - fovNow) * (1 - Math.exp(-dtReal / 0.4));
  if (Math.abs(camera.fov - fovNow) > 0.05) { camera.fov = fovNow; camera.updateProjectionMatrix(); }
  // 몸이 느끼는 힘 f = a - g
  const aN = q.k * S.v * S.v;
  S.f = [S.aT * q.T[0] + aN * q.N[0], S.aT * q.T[1] + aN * q.N[1] + G, S.aT * q.T[2] + aN * q.N[2]];
  // TNB 틀: 탑승자 바로 앞 AHEAD m 지점의 레일 위에 붙인다. 트랙을 따라 함께 움직이고 돈다.
  const inRange = S.c.closed || S.s + AHEAD < S.c.L;
  frameGroup.visible = inRange && !!(S.show.T || S.show.N || S.show.B);
  if (frameGroup.visible) {
    const qa = sample(S.c, S.s + AHEAD), o = V.add(qa.p, V.mul(qa.R, 0.45));
    for (const k of ['T', 'N', 'B']) { const a = frameArrows[k]; a.position.set(...o); aim(a, qa[k]); a.visible = !!S.show[k]; const op = S.show[k] >= 1 ? 1 : 0.22; a.userData.mats.forEach((mm) => { mm.opacity = op; }); }
    leadDot.position.set(...o);
  }
  // 접촉원
  const R = q.k > 1e-3 ? 1 / q.k : 1e9, circOn = S.show.circle && R < 450, planeOn = S.show.plane && R < 450;
  oscCircle.visible = oscCenter.visible = radLine.visible = circOn; oscPlane.visible = planeOn;
  if (circOn || planeOn) {
    const C = V.add(q.p, V.mul(q.N, R));
    mB.makeBasis(tmpV.set(...V.mul(q.N, -1)), new THREE.Vector3(...q.T), new THREE.Vector3(...q.B));
    mB.scale(new THREE.Vector3(R, R, R)); mB.setPosition(...C);
    oscCircle.matrix.copy(mB); oscPlane.matrix.copy(mB);
    oscCenter.position.set(...C);
    radGeo.setPositions([...q.p, ...C]); radLine.computeLineDistances();
  }
  // 틀 이어 보기: 탑승자 8 m 안의 것은 숨김
  if (track && S.show.comb) { const cb = track.getObjectByName('comb'); if (cb) cb.children.forEach((o) => { o.visible = o.position.distanceTo(camera.position) > 8; }); }
  // 바닥·먼지·하늘
  ground.material.uniforms.uCam.value.copy(camera.position);
  dust.material.uniforms.uCam.value.copy(camera.position);
  dust.material.uniforms.uPR.value = renderer.getPixelRatio();
  dust.visible = !!S.show.dust;
  sky.position.copy(camera.position);
  sky.material.uniforms.uTime.value = now / 1000;
  renderer.render(scene, camera);
  // 작은 창
  for (const k of ['T', 'N', 'B']) aim(gzA[k], q[k]);
  mB.makeBasis(tmpV.set(...V.mul(q.N, -1)), new THREE.Vector3(...q.T), new THREE.Vector3(...q.B));
  gzRing.quaternion.setFromRotationMatrix(mB); gzRing.position.set(...V.mul(q.N, 1.5)); gzRing.visible = !!S.show.circle;
  const off = new THREE.Vector3(3.4, 2.4, 5.2).applyQuaternion(camera.quaternion);
  gzCam.position.copy(off); gzCam.up.copy(vU); gzCam.lookAt(0, 0, 0);
  gzR.render(gzScene, gzCam);
  if (ov) ov.update(q, S.show);
  hud(q, now);
  if (tour) tour.tick();
}

/* ---------- 설정 UI ---------- */
function setFrame(f) { S.frame = f; document.querySelectorAll('#frameSeg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.frame === f)); }
function setMode(m) {
  S.mode = m; document.querySelectorAll('#modeSeg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === m));
  $('vConst').disabled = m === 'gravity';
  if (m === 'gravity' && S.c) S.v = gravV(S.s);
}
function setVConst(v) { S.vConst = v; $('vConst').value = v; $('vConstOut').textContent = `${(+v).toFixed(1)} m/s`; }
function setShow(key, on) {
  S.show[key] = on === true ? 1 : on === false ? 0 : +on;
  const cb = document.querySelector(`#toggles input[data-show="${key}"]`); if (cb) cb.checked = !!on;
  if (track) { const o = track.getObjectByName(key); if (o) o.visible = !!on; }
}
function setQuality(q) { S.quality = q; document.querySelectorAll('#qualSeg button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.q === q)); resize(); }
function highlight(id) {
  document.querySelectorAll('.hl').forEach((e) => e.classList.remove('hl'));
  if (!id) return;
  const el = id === 'graph' ? document.querySelector('.graph') : $(id);
  if (el) (el.closest('.g') || el).classList.add('hl');
}
const app = {
  get voiceOn() { return S.voiceOn; },
  highlight,
  applyScene(sc, partial) {
    if (sc.mode) setMode(sc.mode);
    if (sc.vConst) setVConst(sc.vConst);
    if (sc.frame) setFrame(sc.frame);
    if (sc.show) for (const [k, v] of Object.entries(sc.show)) setShow(k, v);
    if (sc.curve && sc.curve !== S.curveId) changeCurve(sc.curve);
    else if (sc.restart && !partial) { S.s = startS(S.c); S.v = S.mode === 'gravity' ? gravV(S.s) : S.vConst; S.snap = true; }
    if (sc.theory) { if (document.body.classList.contains('no-theory') && innerWidth > 980) toggleTheory(true); focusSection(sc.theory); }
    if (!partial) highlight(sc.hl || null);
  },
};
function toggleTheory(on) {
  const show = on ?? document.body.classList.contains('no-theory');
  document.body.classList.toggle('no-theory', !show); $('btnTheory').setAttribute('aria-pressed', show);
  placeCaption();
}
// 자막: 이론 패널이 열려 있으면 패널 맨 위에 붙여 3D 화면을 가리지 않는다. 닫혀 있으면 계기판 바로 위에 작게.
function placeCaption() {
  const cap = $('caption'), dock = !document.body.classList.contains('no-theory') && innerWidth > 980;
  if (dock && cap.parentElement !== $('theory')) $('theory').insertBefore(cap, $('live'));
  if (!dock && cap.parentElement !== document.body) document.body.appendChild(cap);
  cap.classList.toggle('docked', dock);
}
addEventListener('resize', placeCaption);

function initUI() {
  $('curveChips').innerHTML = CURVES.map((d, i) => `<button class="chip" data-id="${d.id}" title="${d.note}"><kbd>${i + 1}</kbd>${d.name}</button>`).join('');
  $('curveChips').addEventListener('click', (e) => { const b = e.target.closest('[data-id]'); if (b) changeCurve(b.dataset.id); });
  $('frameSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-frame]'); if (b) setFrame(b.dataset.frame); });
  $('modeSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) setMode(b.dataset.mode); });
  $('qualSeg').addEventListener('click', (e) => { const b = e.target.closest('[data-q]'); if (b) setQuality(b.dataset.q); });
  $('vConst').addEventListener('input', (e) => setVConst(+e.target.value));
  $('timeScale').addEventListener('input', (e) => { S.timeScale = +e.target.value; $('timeOut').textContent = `${S.timeScale.toFixed(2)}×`; });
  $('toggles').addEventListener('change', (e) => { const k = e.target.dataset.show; if (k) setShow(k, e.target.checked); });
  $('btnSet').addEventListener('click', () => { const s = $('settings'); s.hidden = !s.hidden; $('btnSet').setAttribute('aria-expanded', !s.hidden); });
  $('btnTheory').addEventListener('click', () => toggleTheory());
  $('thClose').addEventListener('click', () => toggleTheory(false));
  $('btnVoice').addEventListener('click', () => { S.voiceOn = !S.voiceOn; $('btnVoice').setAttribute('aria-pressed', S.voiceOn); $('btnVoice').textContent = S.voiceOn ? '🔊 음성' : '🔇 음성'; tour.setVoice(S.voiceOn); });
  $('btnTour').addEventListener('click', () => (tour.on ? tour.stop() : tour.start(0)));
  $('swap').addEventListener('click', () => document.body.classList.toggle('swap'));
  addEventListener('keydown', (e) => {
    if (e.target.matches('input, select, textarea')) return;
    const k = e.key;
    if (k === ' ') { S.paused = !S.paused; e.preventDefault(); }
    else if (k === 'ArrowUp') { setMode('const'); setVConst(Math.min(30, S.vConst + 1)); e.preventDefault(); }
    else if (k === 'ArrowDown') { setMode('const'); setVConst(Math.max(2, S.vConst - 1)); e.preventDefault(); }
    else if (/^[1-6]$/.test(k)) changeCurve(CURVES[+k - 1].id);
    else if (k === 'f' || k === 'F') { const fr = ['frenetB', 'frenetN', 'rmf', 'world']; setFrame(fr[(fr.indexOf(S.frame) + 1) % fr.length]); }
    else if (k === 'v' || k === 'V') document.body.classList.toggle('swap');
    else if (k === 't' || k === 'T') toggleTheory();
    else if (k === 'r' || k === 'R') { S.s = startS(S.c); S.v = S.mode === 'gravity' ? gravV(S.s) : S.vConst; S.snap = true; }
    else if (k === 'Escape') { $('settings').hidden = true; }
  });
  if (innerWidth <= 1100) toggleTheory(false); else placeCaption();
}

/* ---------- 시작 ---------- */
async function boot() {
  initUI();
  setFrame(S.frame); setMode(S.mode); setVConst(S.vConst); setQuality(S.quality);
  buildTheory($('thBody'));
  try { ov = new Overview($('ov')); } catch (e) { console.error(e); $('ovWrap').hidden = true; }
  setCurve('coaster');
  resize(); gzResize();
  frame();
  const steps = await (await fetch('js/narration.json')).json();
  tour = new Tour(app, steps);
  const ld = $('loading'); ld.textContent = '준비되었습니다. 소리를 켜고 시작하세요.';
  $('startTour').disabled = $('startFree').disabled = false;
  $('startTour').onclick = () => { $('intro').classList.add('gone'); tour.start(0); };
  $('startFree').onclick = () => { $('intro').classList.add('gone'); };
  const p = new URLSearchParams(location.search);   // 확인용: ?free=1, ?curve=helix, ?s=120, ?frame=rmf, ?step=3
  if (p.get('curve')) setCurve(p.get('curve'));
  if (p.get('frame')) setFrame(p.get('frame'));
  if (p.get('mode')) setMode(p.get('mode'));
  if (p.get('s')) { S.s = +p.get('s'); S.snap = true; }
  if (p.get('show')) p.get('show').split(',').forEach((k) => setShow(k, 1));
  if (p.get('pause')) S.paused = true;
  if (p.get('swap')) document.body.classList.add('swap');
  if (p.get('free') || p.get('step')) $('intro').classList.add('gone');
  if (p.get('step')) { S.voiceOn = !p.get('mute'); tour.start(+p.get('step')); if (p.get('mute')) tour.setVoice(false); }
}
$('startTour').disabled = $('startFree').disabled = true;
boot().catch((e) => { console.error(e); const ld = $('loading'); ld.textContent = '3D 엔진을 불러오지 못했습니다. 인터넷 연결을 확인하고 새로 고침해 주세요.'; ld.classList.add('err'); });
window.__tnb = { S, sample, curveOf };
