// 곡선 수학: r(t) → 호의 길이 표, T·N·B, 곡률 κ, 비틀림 τ, 회전 최소 틀(비숍 틀)
// 세계 좌표는 오른손 좌표계, y 가 위쪽이고 단위는 m 이다.

export const CURVES = [
  {
    id: 'coaster', name: '8자 롤러코스터', closed: true, t0: 0, t1: 2 * Math.PI,
    note: '두 언덕과 교차로가 있는 닫힌 트랙. 가장 높은 곳에서 출발한다.',
    r: (t) => [48 * Math.cos(t), 16 + 8 * Math.sin(3 * t + 0.6) + 4 * Math.cos(t), 30 * Math.sin(2 * t)],
  },
  {
    id: 'helix', name: '원기둥 나선', closed: false, t0: 0, t1: 6 * Math.PI,
    note: '곡률과 비틀림이 모두 일정한 곡선. a = 14, b = 2.4',
    r: (t) => [14 * Math.cos(t), 4 + 2.4 * t, -14 * Math.sin(t)],
    exact: { a: 14, b: 2.4 },
  },
  {
    id: 'trefoil', name: '세잎 매듭', closed: true, t0: 0, t1: 2 * Math.PI,
    note: '스스로를 세 번 감아 도는 매듭. 비틀림의 부호가 바뀐다.',
    r: (t) => [9 * (Math.sin(t) + 2 * Math.sin(2 * t)), 20 - 9 * Math.sin(3 * t), 9 * (Math.cos(t) - 2 * Math.cos(2 * t))],
  },
  {
    id: 'torusknot', name: '원환 매듭 (2, 5)', closed: true, t0: 0, t1: 2 * Math.PI,
    note: '도넛 겉면을 두 바퀴 돌며 다섯 번 감는다.',
    r: (t) => { const R = 22 + 7 * Math.cos(5 * t); return [R * Math.cos(2 * t), 16 + 7 * Math.sin(5 * t), R * Math.sin(2 * t)]; },
  },
  {
    id: 'viviani', name: '비비아니 곡선', closed: true, t0: 0, t1: 4 * Math.PI,
    note: '구와 원기둥이 만나는 곳. 8자 모양으로 구면을 돈다.',
    r: (t) => [12 * Math.cos(t), 27 + 24 * Math.sin(t / 2), 12 * Math.sin(t)],
  },
  {
    id: 'wave', name: '물결 트랙 (변곡점)', closed: false, t0: 0, t1: 1,
    note: '곡률이 0 이 되는 변곡점이 있다. 프레네 틀의 N 이 뒤집힌다.',
    r: (t) => { const x = -70 + 140 * t; return [x, 14 + 5 * Math.sin(x / 9), 12 * Math.sin(x / 22)]; },
  },
];

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const V = { sub, add, mul, dot, cross, len, norm };

// r', r'', r''' 를 7점 중심 차분으로 (해석적 미분과 1e-9 수준으로 같다)
function derivs(r, t, h) {
  const p = [-3, -2, -1, 0, 1, 2, 3].map((k) => r(t + k * h));
  const c = (w, d) => [0, 1, 2].map((i) => w.reduce((s, wk, k) => s + wk * p[k][i], 0) / d);
  const d1 = c([-1, 9, -45, 0, 45, -9, 1], 60 * h);
  const d2 = c([2, -27, 270, -490, 270, -27, 2], 180 * h * h);
  const d3 = c([1, -8, 13, 0, -13, 8, -1], 8 * h * h * h);
  return { p: p[3], d1, d2, d3 };
}

// 곡선 하나를 표로 만든다. 표의 칸은 매개변수 t 를 고르게 나눈 점이고, 조회는 호의 길이 s 로 한다.
export function buildCurve(def, M = 6000) {
  const span = def.t1 - def.t0;
  const h = span * 2e-4;
  const n = def.closed ? M : M + 1;
  const P = [], T = [], N = [], B = [], K = new Float64Array(n), Tau = new Float64Array(n), S = new Float64Array(n), Sp = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const t = def.t0 + (span * i) / M;
    const { p, d1, d2, d3 } = derivs(def.r, t, h);
    const c12 = cross(d1, d2);
    const sp = len(d1), lc = len(c12);
    P.push(p); Sp[i] = sp;
    const Ti = norm(d1);
    K[i] = lc / (sp * sp * sp);
    Tau[i] = lc > 1e-12 ? dot(c12, d3) / (lc * lc) : 0;
    let Bi = lc > 1e-12 ? mul(c12, 1 / lc) : (B[i - 1] || [0, 1, 0]);
    T.push(Ti); B.push(Bi); N.push(cross(Bi, Ti));
  }
  // 호의 길이 (사다리꼴, 속력 |r'| 적분)
  const dt = span / M;
  for (let i = 1; i < n; i++) S[i] = S[i - 1] + 0.5 * (Sp[i - 1] + Sp[i]) * dt;
  const L = def.closed ? S[n - 1] + 0.5 * (Sp[n - 1] + Sp[0]) * dt : S[n - 1];

  // 회전 최소 틀 (이중 반사법, Wang et al. 2008)
  const R = new Array(n);
  let r0 = sub([0, 1, 0], mul(T[0], T[0][1]));
  if (len(r0) < 1e-3) r0 = N[0];
  R[0] = norm(r0);
  for (let i = 0; i < n - 1; i++) {
    const v1 = sub(P[i + 1], P[i]); const c1 = dot(v1, v1) || 1e-12;
    const rL = sub(R[i], mul(v1, (2 / c1) * dot(v1, R[i])));
    const tL = sub(T[i], mul(v1, (2 / c1) * dot(v1, T[i])));
    const v2 = sub(T[i + 1], tL); const c2 = dot(v2, v2) || 1e-12;
    R[i + 1] = norm(sub(rL, mul(v2, (2 / c2) * dot(v2, rL))));
  }
  // 닫힌 곡선: 한 바퀴 돌았을 때 남는 각(홀로노미)을 길이에 고르게 나눠 이음매를 없앤다
  let twist = 0;
  if (def.closed) {
    const i = n - 1;
    const v1 = sub(P[0], P[i]); const c1 = dot(v1, v1) || 1e-12;
    const rL = sub(R[i], mul(v1, (2 / c1) * dot(v1, R[i])));
    const tL = sub(T[i], mul(v1, (2 / c1) * dot(v1, T[i])));
    const v2 = sub(T[0], tL); const c2 = dot(v2, v2) || 1e-12;
    const rEnd = norm(sub(rL, mul(v2, (2 / c2) * dot(v2, rL))));
    twist = Math.atan2(dot(cross(rEnd, R[0]), T[0]), dot(rEnd, R[0]));
    for (let k = 0; k < n; k++) {
      const a = (twist * S[k]) / L;
      const tk = T[k], rk = R[k], ok = cross(tk, rk);
      R[k] = norm(add(mul(rk, Math.cos(a)), mul(ok, Math.sin(a))));
    }
  }
  let kMax = 0, tMax = 0, yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < n; i++) { kMax = Math.max(kMax, K[i]); tMax = Math.max(tMax, Math.abs(Tau[i])); yMin = Math.min(yMin, P[i][1]); yMax = Math.max(yMax, P[i][1]); }
  let iTop = 0; for (let i = 0; i < n; i++) if (P[i][1] > P[iTop][1]) iTop = i;
  return { def, n, M, P, T, N, B, R, K, Tau, S, L, twist, kMax, tMax, yMin, yMax, sTop: S[iTop], closed: def.closed };
}

const lerp = (a, b, u) => a + (b - a) * u;
const lerp3 = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];

// 호의 길이 s 에서 값을 보간한다. 닫힌 곡선은 s 를 한 바퀴로 감는다.
export function sample(c, s) {
  if (c.closed) s = ((s % c.L) + c.L) % c.L; else s = Math.min(Math.max(s, 0), c.L);
  const S = c.S; let lo = 0, hi = c.n - 1;
  if (c.closed && s >= S[c.n - 1]) { lo = c.n - 1; hi = 0; }
  else { while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; } }
  const s0 = S[lo], s1 = hi === 0 ? c.L : S[hi];
  const u = s1 > s0 ? (s - s0) / (s1 - s0) : 0;
  const T = norm(lerp3(c.T[lo], c.T[hi], u));
  let B = lerp3(c.B[lo], c.B[hi], u);
  B = norm(sub(B, mul(T, dot(B, T))));
  const N = cross(B, T);
  let Rm = lerp3(c.R[lo], c.R[hi], u); Rm = norm(sub(Rm, mul(T, dot(Rm, T))));
  return { s, p: lerp3(c.P[lo], c.P[hi], u), T, N, B, R: Rm, k: lerp(c.K[lo], c.K[hi], u), tau: lerp(c.Tau[lo], c.Tau[hi], u) };
}
