// 해설 투어: 단계마다 장면 설정 + Azure 음성(audio/stepNN.mp3) + 자막
// 장면 설정 키: curve, mode('gravity'|'const'), vConst, frame, show{...}, theory(섹션 id), hl(계기판 강조), at[{u, set}]
export const SCENES = [
  { curve: 'coaster', mode: 'const', vConst: 11, frame: 'frenetB', show: { T: 1, N: 1, B: 1, circle: 0, plane: 0, comb: 0 }, theory: 'sec-curve', restart: true },
  { curve: 'coaster', mode: 'const', vConst: 10, frame: 'frenetB', show: { T: 1, N: 0.3, B: 0.3, circle: 0, plane: 0, comb: 0 }, theory: 'sec-T' },
  { curve: 'coaster', mode: 'const', vConst: 10, frame: 'frenetB', show: { T: 1, N: 0.3, B: 0.3, circle: 1, plane: 0, comb: 0 }, theory: 'sec-k', hl: 'hK' },
  { curve: 'coaster', mode: 'const', vConst: 10, frame: 'frenetB', show: { T: 1, N: 1, B: 0.3, circle: 1, plane: 0, comb: 0 }, theory: 'sec-N' },
  { curve: 'coaster', mode: 'const', vConst: 10, frame: 'frenetB', show: { T: 1, N: 1, B: 1, circle: 1, plane: 1, comb: 0 }, theory: 'sec-B' },
  { curve: 'torusknot', mode: 'const', vConst: 10, frame: 'frenetB', show: { T: 1, N: 1, B: 1, circle: 0, plane: 1, comb: 1 }, theory: 'sec-tau', hl: 'hTau', restart: true },
  { curve: 'torusknot', mode: 'const', vConst: 10, frame: 'frenetB', show: { T: 1, N: 1, B: 1, circle: 0, plane: 0, comb: 1 }, theory: 'sec-FS' },
  { curve: 'helix', mode: 'const', vConst: 10, frame: 'frenetN', show: { T: 1, N: 1, B: 1, circle: 1, plane: 0, comb: 1 }, theory: 'sec-helix', hl: 'graph', restart: true },
  { curve: 'coaster', mode: 'gravity', frame: 'rmf', show: { T: 1, N: 1, B: 0.3, circle: 1, plane: 0, comb: 0 }, theory: 'sec-acc', hl: 'gmeter', restart: true },
  { curve: 'wave', mode: 'const', vConst: 9, frame: 'frenetB', show: { T: 1, N: 1, B: 1, circle: 1, plane: 0, comb: 1 }, theory: 'sec-rmf', restart: true, at: [{ u: 0.62, set: { frame: 'rmf' } }] },
  { curve: 'coaster', mode: 'gravity', frame: 'frenetB', show: { T: 1, N: 1, B: 1, circle: 1, plane: 0, comb: 0 }, theory: 'sec-FS', restart: true },
];

export class Tour {
  constructor(app, steps) {
    this.app = app; this.steps = steps; this.i = -1; this.on = false; this.paused = false;
    this.audio = new Audio(); this.audio.preload = 'auto';
    this.timer = 0; this.fired = new Set(); this.fakeStart = 0; this.fakeDur = 0;
    this.audio.addEventListener('ended', () => this.ended());
    this.audio.addEventListener('error', () => { if (this.on) this.fake(); });
    const $ = (id) => document.getElementById(id);
    this.el = { box: $('caption'), title: $('capTitle'), text: $('capText'), dots: $('capDots'), play: $('capPlay'), auto: $('capAuto') };
    this.el.dots.innerHTML = steps.map((s, k) => `<i data-k="${k}" title="${k + 1}. ${s.title}"></i>`).join('');
    this.el.dots.addEventListener('click', (e) => { const k = e.target.dataset.k; if (k != null) this.go(+k); });
    $('capPrev').onclick = () => this.go(Math.max(0, this.i - 1));
    $('capNext').onclick = () => this.go(Math.min(steps.length - 1, this.i + 1));
    $('capPlay').onclick = () => this.togglePause();
    $('capClose').onclick = () => this.stop();
  }
  start(k = 0) { this.on = true; this.el.box.hidden = false; document.getElementById('btnTour').classList.add('on'); this.go(k); }
  stop() {
    this.on = false; this.audio.pause(); clearTimeout(this.timer); this.el.box.hidden = true;
    document.getElementById('btnTour').classList.remove('on'); this.app.highlight(null);
    this.app.applyScene({ show: { T: 1, N: 1, B: 1 } }, true);
  }
  go(k) {
    clearTimeout(this.timer); this.i = k; this.fired.clear(); this.paused = false; this.el.play.textContent = '⏸ 멈춤';
    const st = this.steps[k], sc = SCENES[k] || {};
    this.el.title.textContent = `${k + 1}. ${st.title}`; this.el.text.textContent = st.text;
    [...this.el.dots.children].forEach((d, j) => { d.className = j === k ? 'on' : j < k ? 'done' : ''; });
    this.app.applyScene(sc);
    this.audio.pause(); this.useFake = false;
    if (this.app.voiceOn) {
      this.audio.src = `audio/step${String(k).padStart(2, '0')}.mp3`;
      this.audio.currentTime = 0;
      this.audio.play().catch(() => this.fake());
    } else this.fake();
  }
  fake() { this.audio.pause(); this.fakeStart = performance.now(); this.fakeDur = Math.max(6, this.steps[this.i].text.length * 0.12) * 1000; this.useFake = true; }
  progress() {
    if (!this.on) return 0;
    if (this.useFake) return Math.min(1, (performance.now() - this.fakeStart) / this.fakeDur);
    return this.audio.duration ? this.audio.currentTime / this.audio.duration : 0;
  }
  // 매 프레임: 단계 안의 시점 동작(at)과 음성 없는 경우의 타이머
  tick() {
    if (!this.on || this.paused) return;
    const u = this.progress(), sc = SCENES[this.i] || {};
    (sc.at || []).forEach((a, j) => { if (u >= a.u && !this.fired.has(j)) { this.fired.add(j); this.app.applyScene(a.set, true); } });
    if (this.useFake && u >= 1) { this.useFake = false; this.ended(); }
  }
  ended() {
    if (!this.on) return;
    if (this.el.auto.checked && this.i < this.steps.length - 1) this.timer = setTimeout(() => this.go(this.i + 1), 1600);
  }
  togglePause() {
    this.paused = !this.paused; this.el.play.textContent = this.paused ? '▶ 이어서' : '⏸ 멈춤';
    if (this.useFake) { if (this.paused) this.fakeLeft = this.fakeDur - (performance.now() - this.fakeStart); else { this.fakeStart = performance.now() - (this.fakeDur - this.fakeLeft); } }
    else if (this.paused) this.audio.pause(); else this.audio.play().catch(() => {});
    clearTimeout(this.timer);
  }
  setVoice(on) {
    if (!this.on) return;
    if (!on) { const u = this.progress(); this.audio.pause(); this.useFake = true; this.fakeDur = Math.max(6, this.steps[this.i].text.length * 0.12) * 1000; this.fakeStart = performance.now() - u * this.fakeDur; }
    else this.go(this.i);
  }
}
