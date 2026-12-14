// 관찰자 시점 (Babylon.js): 곡선 전체를 곡률 색으로 칠하고, 탑승자와 그 TNB 틀, 접촉원을 보여 준다.
import { sample } from './curves.js';

const COL = { T: '#ff5c6c', N: '#3ee08f', B: '#4fa3ff', K: '#ffc94d' };

// 곡률 색: 작음(남색) → 금색 → 분홍
function kColor(u) {
  const stops = [[0, [0.22, 0.32, 0.85]], [0.45, [0.25, 0.75, 0.95]], [0.75, [1.0, 0.79, 0.3]], [1, [1.0, 0.36, 0.42]]];
  for (let i = 1; i < stops.length; i++) if (u <= stops[i][0]) {
    const [a, ca] = stops[i - 1], [b, cb] = stops[i], w = (u - a) / (b - a);
    return ca.map((x, k) => x + (cb[k] - x) * w);
  }
  return stops[stops.length - 1][1];
}

export class Overview {
  constructor(canvas) {
    const B = window.BABYLON;
    this.B = B; this.canvas = canvas;
    this.engine = new B.Engine(canvas, true, { stencil: true, preserveDrawingBuffer: false }, true);
    this.engine.setHardwareScalingLevel(1 / Math.min(2, window.devicePixelRatio || 1));
    const scene = this.scene = new B.Scene(this.engine);
    scene.useRightHandedSystem = true;
    scene.clearColor = new B.Color4(0.035, 0.05, 0.14, 1);
    scene.fogMode = B.Scene.FOGMODE_EXP2; scene.fogDensity = 0.0035; scene.fogColor = new B.Color3(0.035, 0.05, 0.14);
    const cam = this.cam = new B.ArcRotateCamera('cam', -Math.PI / 3, 1.05, 140, new B.Vector3(0, 15, 0), scene);
    cam.attachControl(canvas, true);
    cam.wheelPrecision = 6; cam.lowerRadiusLimit = 20; cam.upperRadiusLimit = 400; cam.minZ = 0.5; cam.panningSensibility = 60;
    cam.useAutoRotationBehavior = true;
    cam.autoRotationBehavior.idleRotationSpeed = 0.12; cam.autoRotationBehavior.idleRotationWaitTime = 4000;
    const hemi = new B.HemisphericLight('h', new B.Vector3(0.2, 1, 0.3), scene); hemi.intensity = 0.85; hemi.groundColor = new B.Color3(0.12, 0.12, 0.3);
    const dir = new B.DirectionalLight('d', new B.Vector3(-0.4, -1, -0.3), scene); dir.intensity = 0.6;
    this.glow = new B.GlowLayer('glow', scene, { blurKernelSize: 32 }); this.glow.intensity = 0.3;

    // 바닥 격자 (선만)
    const lines = [];
    for (let k = -200; k <= 200; k += 10) { lines.push([new B.Vector3(k, 0, -200), new B.Vector3(k, 0, 200)]); lines.push([new B.Vector3(-200, 0, k), new B.Vector3(200, 0, k)]); }
    const grid = B.MeshBuilder.CreateLineSystem('grid', { lines }, scene);
    grid.color = new B.Color3(0.25, 0.32, 0.65); grid.alpha = 0.35; grid.isPickable = false;

    // 탑승자
    const mat = (hex, a = 1) => { const m = new B.StandardMaterial('m' + hex, scene); const c = B.Color3.FromHexString(hex); m.diffuseColor = B.Color3.Black(); m.emissiveColor = c; m.disableLighting = true; m.specularColor = B.Color3.Black(); m.alpha = a; return m; };
    this.mat = mat;
    this.rider = B.MeshBuilder.CreateSphere('rider', { diameter: 2.4, segments: 16 }, scene);
    this.rider.material = mat('#ffffff');
    this.arrows = {};
    for (const k of ['T', 'N', 'B']) {
      const shaft = B.MeshBuilder.CreateCylinder('s' + k, { height: 1, diameter: 0.5, tessellation: 10 }, scene);
      const head = B.MeshBuilder.CreateCylinder('h' + k, { height: 1, diameterTop: 0, diameterBottom: 1.6, tessellation: 14 }, scene);
      shaft.material = head.material = mat(COL[k]);
      const root = new B.TransformNode('a' + k, scene);
      shaft.parent = root; head.parent = root;
      shaft.scaling.y = 9; shaft.position.y = 4.5; head.scaling.y = 2.4; head.position.y = 10.2;
      root.rotationQuaternion = B.Quaternion.Identity();
      this.arrows[k] = root;
    }
    // 접촉원 (선) + 중심
    this.circPts = Array.from({ length: 129 }, () => new B.Vector3());
    this.circle = B.MeshBuilder.CreateLines('circ', { points: this.circPts, updatable: true }, scene);
    this.circle.color = B.Color3.FromHexString(COL.K);
    this.center = B.MeshBuilder.CreateSphere('ctr', { diameter: 1.2 }, scene); this.center.material = mat(COL.K);
    this.radius = B.MeshBuilder.CreateLines('rad', { points: [B.Vector3.Zero(), B.Vector3.One()], updatable: true }, scene);
    this.radius.color = B.Color3.FromHexString(COL.K); this.radius.alpha = 0.6;
    this.tube = null; this.show = { circle: true, T: true, N: true, B: true };
    this.engine.runRenderLoop(() => { if (this.c) scene.render(); });
    new ResizeObserver(() => this.engine.resize()).observe(canvas);
  }

  setCurve(c) {
    const B = this.B;
    this.c = c;
    if (this.tube) this.tube.dispose();
    const step = Math.max(1, Math.floor(c.n / 900));
    const path = [], ks = [];
    for (let i = 0; i < c.n; i += step) { path.push(new B.Vector3(...c.P[i])); ks.push(c.K[i]); }
    if (c.closed) { path.push(path[0].clone()); ks.push(ks[0]); }
    const tube = this.tube = B.MeshBuilder.CreateTube('tube', { path, radius: 0.7, tessellation: 10, cap: B.Mesh.NO_CAP, updatable: false }, this.scene);
    const nv = tube.getTotalVertices(), ring = Math.round(nv / path.length);
    const colors = new Float32Array(nv * 4);
    for (let v = 0; v < nv; v++) {
      const k = ks[Math.min(ks.length - 1, Math.floor(v / ring))];
      const rgb = kColor(Math.min(1, k / (c.kMax || 1)));
      colors.set([rgb[0], rgb[1], rgb[2], 1], v * 4);
    }
    tube.setVerticesData(B.VertexBuffer.ColorKind, colors);
    const m = new B.StandardMaterial('tubeM', this.scene); m.diffuseColor = new B.Color3(1, 1, 1); m.emissiveColor = new B.Color3(0.25, 0.25, 0.3); m.specularColor = new B.Color3(0.2, 0.2, 0.2);
    tube.material = m;
    this.glow.addExcludedMesh(tube);
    // 카메라 거리: 곡선 크기에 맞춘다
    let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
    for (const p of c.P) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], p[k]); mx[k] = Math.max(mx[k], p[k]); }
    const ext = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]);
    this.cam.setTarget(new B.Vector3((mn[0] + mx[0]) / 2, (mn[1] + mx[1]) / 2, (mn[2] + mx[2]) / 2));
    this.cam.radius = ext * 1.45;
  }

  // 매 프레임: 탑승자 자리와 틀
  update(q, show) {
    if (!this.c) return;
    const B = this.B, P = new B.Vector3(...q.p);
    this.rider.position.copyFrom(P);
    const up = new B.Vector3(0, 1, 0);
    for (const k of ['T', 'N', 'B']) {
      const a = this.arrows[k]; a.position.copyFrom(P);
      const d = new B.Vector3(...q[k]);
      const axis = B.Vector3.Cross(up, d); const s = axis.length(); const c = B.Vector3.Dot(up, d);
      if (s < 1e-6) a.rotationQuaternion = c > 0 ? B.Quaternion.Identity() : B.Quaternion.RotationAxis(new B.Vector3(1, 0, 0), Math.PI);
      else a.rotationQuaternion = B.Quaternion.RotationAxis(axis.scale(1 / s), Math.atan2(s, c));
      a.setEnabled(!!show[k]);
    }
    const R = q.k > 1e-3 ? 1 / q.k : 0;
    const on = show.circle && R > 0 && R < 300;
    this.circle.setEnabled(on); this.center.setEnabled(on); this.radius.setEnabled(on);
    if (on) {
      const C = q.p.map((x, i) => x + q.N[i] * R);
      for (let j = 0; j <= 128; j++) {
        const th = (j / 128) * Math.PI * 2, cs = Math.cos(th), sn = Math.sin(th);
        this.circPts[j].set(C[0] + R * (-cs * q.N[0] + sn * q.T[0]), C[1] + R * (-cs * q.N[1] + sn * q.T[1]), C[2] + R * (-cs * q.N[2] + sn * q.T[2]));
      }
      this.circle = B.MeshBuilder.CreateLines('circ', { points: this.circPts, instance: this.circle });
      this.center.position.set(...C);
      this.radius = B.MeshBuilder.CreateLines('rad', { points: [P, new B.Vector3(...C)], instance: this.radius });
    }
  }
  pause(p) { p ? this.engine.stopRenderLoop() : this.engine.runRenderLoop(() => { if (this.c) this.scene.render(); }); }
}
export { sample };
