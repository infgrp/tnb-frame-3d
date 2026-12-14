// 이론 패널: KaTeX 로 TNB 틀의 정의와 공식을 쓰고, 지금 지점의 값을 실시간으로 보여 준다.
const cT = '\\color{#ff5c6c}', cN = '\\color{#3ee08f}', cB = '\\color{#4fa3ff}', cK = '\\color{#ffc94d}', cTau = '\\color{#b98cff}';
const T = `{${cT}\\mathbf T}`, N = `{${cN}\\mathbf N}`, B = `{${cB}\\mathbf B}`, K = `{${cK}\\kappa}`, TAU = `{${cTau}\\tau}`;

export const SECTIONS = [
  {
    id: 'sec-curve', title: '곡선과 호의 길이',
    html: `<p>시각 \\(t\\)에서 탑승자의 위치를 위치벡터 \\(\\mathbf r(t)\\)로 나타냅니다. 속도와 속력은</p>
      $$\\mathbf v=\\mathbf r'(t),\\qquad v=\\lVert\\mathbf r'(t)\\rVert=\\frac{ds}{dt}$$
      <p>입니다. 출발점에서부터 곡선을 따라 잰 거리 \\(s\\)를 <b>호의 길이</b>라 하고, 곡선의 모양만 따질 때는 \\(s\\)를 매개변수로 씁니다.</p>
      $$s(t)=\\int_{t_0}^{t}\\lVert\\mathbf r'(u)\\rVert\\,du$$`,
  },
  {
    id: 'sec-T', title: `단위접선벡터 \\(${T}\\)`,
    html: `<div class="box">$$${T}=\\frac{\\mathbf r'(t)}{\\lVert\\mathbf r'(t)\\rVert}=\\frac{d\\mathbf r}{ds}$$</div>
      <p>속도벡터를 그 크기로 나눈, 길이 1인 벡터입니다. 그 점에서 탑승자가 나아가는 방향, 곧 <b class="cT">레일에 접하는 방향</b>입니다. 탑승자는 앞쪽 트랙을 바라보므로 커브에서는 시선과 \\(${T}\\)가 어긋나는 것이 보입니다.</p>`,
  },
  {
    id: 'sec-k', title: `곡률 \\(${K}\\)과 접촉원`,
    html: `<p>곡선이 휘는 정도는 \\(${T}\\)가 단위 거리마다 방향을 얼마나 바꾸는지로 잽니다.</p>
      <div class="box">$$${K}=\\left\\lVert\\frac{d${T}}{ds}\\right\\rVert=\\frac{\\lVert\\mathbf r'\\times\\mathbf r''\\rVert}{\\lVert\\mathbf r'\\rVert^{3}}$$</div>
      <p>곡률의 역수 \\(R=1/${K}\\)을 <b>곡률 반지름</b>이라 합니다. 그 점에서 곡선과 접하고, 같은 곡률을 가지며, 휘는 쪽에 중심이 있는 원이 <b class="cK">접촉원</b>입니다. 반지름 \\(R\\)인 원의 곡률은 \\(1/R\\)이므로, 접촉원은 그 점 근처의 곡선을 가장 잘 흉내 내는 원입니다.</p>
      <p class="note">직선은 \\(${T}\\)가 변하지 않으므로 \\(${K}=0\\), 접촉원의 반지름은 무한대입니다.</p>`,
  },
  {
    id: 'sec-N', title: `주법선벡터 \\(${N}\\)`,
    html: `<div class="box">$$${N}=\\frac{1}{${K}}\\frac{d${T}}{ds}=\\frac{d${T}/dt}{\\lVert d${T}/dt\\rVert}\\qquad(${K}\\neq0)$$</div>
      <p>\\(${T}\\cdot${T}=1\\)을 미분하면 \\(2\\,${T}\\cdot\\dfrac{d${T}}{ds}=0\\)이므로 \\(\\dfrac{d${T}}{ds}\\perp${T}\\)입니다. 따라서 \\(${N}\\perp${T}\\)이고, \\(${N}\\)은 언제나 <b class="cN">접촉원의 중심</b>, 곧 곡선이 휘어 들어가는 쪽을 가리킵니다.</p>
      $$\\text{접촉원의 중심}=\\mathbf r+\\frac{1}{${K}}\\,${N}$$`,
  },
  {
    id: 'sec-B', title: `종법선벡터 \\(${B}\\)와 접촉평면`,
    html: `<div class="box">$$${B}=${T}\\times${N}=\\frac{\\mathbf r'\\times\\mathbf r''}{\\lVert\\mathbf r'\\times\\mathbf r''\\rVert}$$</div>
      <p>\\(${T},${N},${B}\\)는 서로 수직인 단위벡터이고 이 순서로 오른손 좌표계를 이룹니다. \\(${T}\\)와 \\(${N}\\)이 펼치는 평면이 <b class="cK">접촉평면</b>이며, 접촉원이 이 평면 위에 놓입니다. \\(${B}\\)는 접촉평면의 법선벡터입니다.</p>
      <p class="note">\\(${T},${N}\\)이 펼치는 평면을 접촉평면, \\(${N},${B}\\)는 법평면, \\(${T},${B}\\)는 전직평면이라 합니다.</p>`,
  },
  {
    id: 'sec-tau', title: `비틀림 \\(${TAU}\\)`,
    html: `<p>\\(${B}\\cdot${B}=1\\)이므로 \\(d${B}/ds\\perp${B}\\)이고, \\(${B}=${T}\\times${N}\\)을 미분하면</p>
      $$\\frac{d${B}}{ds}=\\underbrace{\\frac{d${T}}{ds}\\times${N}}_{=${K}${N}\\times${N}=\\mathbf 0}+${T}\\times\\frac{d${N}}{ds}\\;\\perp\\;${T}$$
      <p>입니다. 따라서 \\(d${B}/ds\\)는 \\(${N}\\)과 나란하고, 그 비율을 비틀림이라 합니다.</p>
      <div class="box">$$\\frac{d${B}}{ds}=-${TAU}\\,${N},\\qquad ${TAU}=\\frac{(\\mathbf r'\\times\\mathbf r'')\\cdot\\mathbf r'''}{\\lVert\\mathbf r'\\times\\mathbf r''\\rVert^{2}}$$</div>
      <p>\\(${TAU}\\)는 곡선이 접촉평면에서 벗어나 비틀리는 정도입니다. 평면 곡선이면 \\(${B}\\)가 변하지 않아 \\(${TAU}=0\\)이고, 거꾸로 \\(${TAU}\\equiv0\\)이면 곡선은 한 평면 위에 있습니다. 부호는 감기는 방향(오른나사 \\(+\\), 왼나사 \\(-\\))을 알려 줍니다.</p>`,
  },
  {
    id: 'sec-FS', title: '프레네–세레 공식',
    html: `<p>\\(d${N}/ds=d(${B}\\times${T})/ds\\)까지 계산하면 세 식이 한 묶음이 됩니다.</p>
      <div class="box">$$\\frac{d}{ds}\\begin{pmatrix}${T}\\\\${N}\\\\${B}\\end{pmatrix}=\\begin{pmatrix}0&${K}&0\\\\-${K}&0&${TAU}\\\\0&-${TAU}&0\\end{pmatrix}\\begin{pmatrix}${T}\\\\${N}\\\\${B}\\end{pmatrix}$$</div>
      <p>계수 행렬이 <b>반대칭</b>인 것은 \\(${T},${N},${B}\\)가 늘 직교하는 단위벡터라서 \\(\\frac{d}{ds}(\\mathbf e_i\\cdot\\mathbf e_j)=0\\)이기 때문입니다.</p>
      <p>이 공식은 틀 전체가 <b>다르부 벡터</b> \\(\\boldsymbol\\omega\\)를 축으로 도는 회전과 같다는 뜻입니다.</p>
      $$\\boldsymbol\\omega=${TAU}\\,${T}+${K}\\,${B},\\qquad \\frac{d\\mathbf e}{ds}=\\boldsymbol\\omega\\times\\mathbf e\\quad(\\mathbf e=${T},${N},${B})$$
      <p class="note">시간으로 바꾸면 각속도는 \\(v\\,\\boldsymbol\\omega\\)입니다. \\(${K}\\)는 \\(${B}\\)축 둘레의 돌기(요), \\(${TAU}\\)는 \\(${T}\\)축 둘레의 구르기(롤)입니다. 1인칭 화면에서 프레네 틀로 타면 바로 이 회전을 겪습니다.</p>
      <p class="note"><b>곡선론의 기본 정리</b>: \\(${K}(s)>0\\)과 \\(${TAU}(s)\\)가 주어지면 곡선은 위치와 방향을 빼고 하나로 정해집니다.</p>`,
  },
  {
    id: 'sec-helix', title: '예: 원기둥 나선',
    html: `$$\\mathbf r(t)=(a\\cos t,\\;bt,\\;-a\\sin t)\\qquad(a>0)$$
      <p>\\(\\lVert\\mathbf r'\\rVert=\\sqrt{a^2+b^2}\\)로 일정하고, 계산하면</p>
      <div class="box">$$${K}=\\frac{a}{a^{2}+b^{2}},\\qquad ${TAU}=\\frac{b}{a^{2}+b^{2}}$$</div>
      <p>로 둘 다 상수입니다. \\(${N}\\)은 언제나 원기둥의 축을 향해 수평으로 들어가고, \\(${B}\\)는 축과 일정한 각을 이룹니다. 이 앱의 나선은 \\(a=14,\\;b=2.4\\)이므로 \\(${K}\\approx0.0694,\\;${TAU}\\approx0.0119\\)입니다. 아래 그래프의 두 선이 평평한지 확인해 보세요.</p>
      <p class="note">\\(b\\to0\\)이면 반지름 \\(a\\)인 원(\\(${TAU}=0\\)), \\(a\\to0\\)이면 직선(\\(${K}=0\\))이 됩니다.</p>`,
  },
  {
    id: 'sec-acc', title: '가속도의 분해와 몸이 느끼는 힘',
    html: `<p>\\(\\mathbf v=v\\,${T}\\)를 시간으로 미분하고 \\(\\dfrac{d${T}}{dt}=\\dfrac{d${T}}{ds}\\dfrac{ds}{dt}=${K}v\\,${N}\\)을 쓰면</p>
      <div class="box">$$\\mathbf a=\\underbrace{\\frac{dv}{dt}}_{a_T}${T}+\\underbrace{${K}v^{2}}_{a_N}${N}$$</div>
      <p>가속도에는 \\(${B}\\) 성분이 없습니다. 가속도는 언제나 접촉평면 안에 있습니다. 같은 커브에서 두 배로 빨리 달리면 \\(a_N\\)은 네 배가 됩니다.</p>
      <p>중력 모드에서는 에너지 보존 \\(\\tfrac12v^2+gy=\\text{일정}\\)으로 속력을 정하므로 \\(a_T=-g\\,(${T}\\cdot\\hat{\\mathbf y})\\)입니다. 탑승자가 의자에서 받는 힘(1 kg당)은</p>
      $$\\mathbf f=\\mathbf a-\\mathbf g,\\qquad \\mathbf g=(0,-9.8,0)$$
      <p>이고, 계기판의 <b>G 미터</b>는 \\(\\mathbf f/9.8\\)을 탑승자의 앞·위·옆 방향으로 나눠 보여 줍니다. 서 있을 때는 위로 1 G입니다.</p>`,
  },
  {
    id: 'sec-rmf', title: '변곡점과 회전 최소 틀',
    html: `<p>\\(${K}=0\\)인 점(변곡점)에서는 \\(${N}\\)을 정할 수 없습니다. 그 점을 지나면 \\(${N}\\)과 \\(${B}\\)가 순식간에 반대로 뒤집히고, \\(${TAU}\\)는 매우 커집니다. 물결 트랙에서 확인해 보세요.</p>
      <p>그래서 레일, 카메라, 관 모양 모델링에서는 <b>회전 최소 틀</b>(비숍 틀)을 씁니다. \\(${T}\\)는 같고, 나머지 두 벡터 \\(\\mathbf M_1,\\mathbf M_2\\)는 \\(${T}\\) 둘레로 쓸데없이 돌지 않게 고릅니다.</p>
      $$\\frac{d}{ds}\\begin{pmatrix}${T}\\\\\\mathbf M_1\\\\\\mathbf M_2\\end{pmatrix}=\\begin{pmatrix}0&k_1&k_2\\\\-k_1&0&0\\\\-k_2&0&0\\end{pmatrix}\\begin{pmatrix}${T}\\\\\\mathbf M_1\\\\\\mathbf M_2\\end{pmatrix},\\qquad k_1^2+k_2^2=${K}^2$$
      <p>두 틀은 \\(${T}\\) 둘레의 각 \\(\\theta\\)만큼 어긋나 있고, \\(\\theta'(s)=${TAU}\\)입니다. 이 앱의 레일은 회전 최소 틀로 놓았습니다. 그래서 프레네 틀로 타면 레일에 대해 화면이 \\(${TAU}\\)만큼씩 구르는 것이 보입니다.</p>
      <p class="note">닫힌 곡선을 한 바퀴 돌면 회전 최소 틀은 처음과 어떤 각만큼 어긋나 돌아옵니다. 이 앱은 그 각을 길이에 고르게 나눠 레일 이음매를 없앴습니다.</p>`,
  },
];

export function buildTheory(el) {
  el.innerHTML = SECTIONS.map((s, i) => `<section id="${s.id}"><h3><span class="no">${String(i + 1).padStart(2, '0')}</span>${s.title}</h3>${s.html}</section>`).join('');
  const go = () => {
    if (!window.renderMathInElement) return setTimeout(go, 100);
    window.renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '\\(', right: '\\)', display: false }], throwOnError: false });
  };
  go();
}

export function focusSection(id) {
  document.querySelectorAll('.th-body section').forEach((s) => s.classList.toggle('focus', s.id === id));
  const el = document.getElementById(id);
  const body = document.getElementById('thBody');
  if (el && body) body.scrollTo({ top: el.offsetTop - 6, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

// 지금 지점의 값: 벡터 세 개와 κ, τ, 직교 확인
const f = (x, d = 2) => (Math.abs(x) < 0.5 * 10 ** -d ? (0).toFixed(d) : x.toFixed(d));
const vec = (v) => `\\begin{pmatrix}${f(v[0])}\\\\${f(v[1])}\\\\${f(v[2])}\\end{pmatrix}`;
export function renderLive(el, q, extra) {
  if (!window.katex) return;
  const kOk = q.k > 2e-3;
  const tex = `${T}=${vec(q.T)}\\;${N}=${vec(q.N)}\\;${B}=${vec(q.B)}`;
  const tex2 = `${K}=${q.k.toFixed(4)}\\;\\;R=${kOk ? (1 / q.k).toFixed(1) : '\\infty'}\\;\\;${TAU}=${kOk ? q.tau.toFixed(4) : '\\text{—}'}`;
  const tex3 = `${T}\\cdot${N}=${f(q.T[0] * q.N[0] + q.T[1] * q.N[1] + q.T[2] * q.N[2], 3)},\\;\\lVert${B}\\rVert=${f(Math.hypot(...q.B), 3)}`;
  el.innerHTML = `<div class="live-h"><span>지금 지점 (s = ${q.s.toFixed(1)} m)</span><span>${extra || ''}</span></div><div id="lv1"></div><div id="lv2"></div><div id="lv3" class="note"></div>`;
  window.katex.render(tex, el.querySelector('#lv1'), { throwOnError: false });
  window.katex.render(tex2, el.querySelector('#lv2'), { throwOnError: false });
  window.katex.render(tex3, el.querySelector('#lv3'), { throwOnError: false });
}
