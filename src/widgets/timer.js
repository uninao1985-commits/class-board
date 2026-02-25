/* ============================================
   ふつうタイマー v11
   - +/− 小さく・枠なし・スタート時に非表示
   - 数字の間隔を広く・視認性UP
   ============================================ */
function createTimerWidget(opts) {
  opts = opts || {};
  const content = document.createElement('div');
  content.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;';
  content.innerHTML = `
    <div class="timer-setter" style="display:flex;align-items:center;gap:0;">
      <div class="timer-digit-col">
        <span class="timer-pm-btn timer-plus" data-target="m10">＋</span>
        <span class="timer-digit timer-m10">0</span>
        <span class="timer-pm-btn timer-minus" data-target="m10">−</span>
      </div>
      <div class="timer-digit-col">
        <span class="timer-pm-btn timer-plus" data-target="m1">＋</span>
        <span class="timer-digit timer-m1">5</span>
        <span class="timer-pm-btn timer-minus" data-target="m1">−</span>
      </div>
      <span class="timer-digit timer-colon">:</span>
      <div class="timer-digit-col">
        <span class="timer-pm-btn timer-plus" data-target="s10">＋</span>
        <span class="timer-digit timer-s10">0</span>
        <span class="timer-pm-btn timer-minus" data-target="s10">−</span>
      </div>
      <div class="timer-digit-col">
        <span class="timer-pm-btn timer-plus" data-target="s1">＋</span>
        <span class="timer-digit timer-s1">0</span>
        <span class="timer-pm-btn timer-minus" data-target="s1">−</span>
      </div>
    </div>
    <div class="timer-progress"><div class="timer-progress-bar" style="width:100%"></div></div>
    <div class="timer-controls" style="justify-content:center;flex-shrink:0;">
      <button class="btn btn-primary timer-start-btn" style="min-width:100px;min-height:44px;font-size:16px;">▶ スタート</button>
      <button class="btn btn-secondary timer-reset-btn" style="min-width:44px;min-height:44px;font-size:18px;">↻</button>
    </div>
  `;

  const { id, element, body } = WidgetManager.create('timer', 'タイマー', '⏱️', content, Object.assign({ width: 320, height: 220 }, opts));

  const m10 = body.querySelector('.timer-m10');
  const m1 = body.querySelector('.timer-m1');
  const s10 = body.querySelector('.timer-s10');
  const s1 = body.querySelector('.timer-s1');
  const progressBar = body.querySelector('.timer-progress-bar');
  const startBtn = body.querySelector('.timer-start-btn');
  const resetBtn = body.querySelector('.timer-reset-btn');
  const pmBtns = body.querySelectorAll('.timer-pm-btn');

  let totalTime = 300, remaining = 300, interval = null, running = false;

  function getDigits() {
    const m = Math.floor(remaining / 60);
    const s = remaining % 60;
    return { m10: Math.floor(m / 10), m1: m % 10, s10: Math.floor(s / 10), s1: s % 10 };
  }

  function setDigits() {
    const d = getDigits();
    m10.textContent = d.m10; m1.textContent = d.m1;
    s10.textContent = d.s10; s1.textContent = d.s1;
  }

  function getTimerColor() {
    if (!running || totalTime <= 0) return '';
    const ratio = remaining / totalTime;
    if (ratio > 0.5) return '';
    if (ratio > 0.15) return '#fbbf24';
    if (remaining > 0) return '#f87171';
    return '';
  }

  function updateDisplay() {
    setDigits();
    const pct = totalTime > 0 ? (remaining / totalTime) * 100 : 0;
    progressBar.style.width = `${pct}%`;
    const color = getTimerColor();
    body.querySelectorAll('.timer-digit').forEach(d => d.style.color = color || '');
    progressBar.style.background = color
      ? `linear-gradient(90deg, ${color}, ${color}dd)`
      : 'linear-gradient(90deg, var(--accent), var(--accent-light))';
    scaleFont();
  }

  function scaleFont() {
    const bw = body.clientWidth;
    const bh = body.clientHeight;
    const digitSize = Math.max(36, Math.min(120, Math.min(bw * 0.18, bh * 0.3)));
    body.querySelectorAll('.timer-digit').forEach(d => d.style.fontSize = digitSize + 'px');
    const pmSize = Math.max(12, Math.min(20, digitSize * 0.25));
    pmBtns.forEach(b => b.style.fontSize = pmSize + 'px');
  }

  function showPM(show) {
    pmBtns.forEach(b => b.style.visibility = show ? '' : 'hidden');
  }

  function stopAll() {
    clearInterval(interval); running = false;
    startBtn.textContent = '▶ スタート';
    showPM(true);
    element.classList.remove('running');
  }

  function startTimer() {
    if (remaining <= 0) return;
    if (running) { stopAll(); startBtn.textContent = '▶ つづき'; return; }
    totalTime = remaining;
    running = true; startBtn.textContent = '⏸';
    element.classList.add('running');
    showPM(false);
    interval = setInterval(() => {
      remaining--;
      updateDisplay();
      if (remaining <= 0) { stopAll(); startBtn.textContent = '▶'; playChimeAlarm(element); }
    }, 1000);
  }

  function resetTimer() {
    stopAll(); remaining = totalTime;
    body.querySelectorAll('.timer-digit').forEach(d => d.style.color = '');
    progressBar.style.background = '';
    startBtn.textContent = '▶ スタート';
    updateDisplay();
  }

  pmBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (running) return;
      const target = btn.dataset.target;
      const isPlus = btn.classList.contains('timer-plus');
      const d = getDigits();
      if (isPlus) {
        if (target === 'm10') d.m10 = (d.m10 + 1) % 10;
        if (target === 'm1') d.m1 = (d.m1 + 1) % 10;
        if (target === 's10') d.s10 = (d.s10 + 1) % 6;
        if (target === 's1') d.s1 = (d.s1 + 1) % 10;
      } else {
        if (target === 'm10') d.m10 = (d.m10 + 9) % 10;
        if (target === 'm1') d.m1 = (d.m1 + 9) % 10;
        if (target === 's10') d.s10 = (d.s10 + 5) % 6;
        if (target === 's1') d.s1 = (d.s1 + 9) % 10;
      }
      remaining = (d.m10 * 10 + d.m1) * 60 + d.s10 * 10 + d.s1;
      totalTime = remaining;
      updateDisplay();
    });
  });

  startBtn.addEventListener('click', startTimer);
  resetBtn.addEventListener('click', resetTimer);
  element.addEventListener('widget-resize', scaleFont);
  updateDisplay();
  WidgetManager.setCleanup(id, () => stopAll());
}

function playChimeAlarm(element) {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = 'triangle'; osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.25, ctx.currentTime + i * 0.25);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.25 + 1.2);
      osc.start(ctx.currentTime + i * 0.25);
      osc.stop(ctx.currentTime + i * 0.25 + 1.2);
    });
    setTimeout(() => {
      notes.forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain); gain.connect(ctx.destination);
        osc.type = 'triangle'; osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.2, ctx.currentTime + i * 0.25);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.25 + 1.5);
        osc.start(ctx.currentTime + i * 0.25);
        osc.stop(ctx.currentTime + i * 0.25 + 1.5);
      });
    }, 1500);
  } catch (e) { }
  if (element) {
    element.style.boxShadow = '0 0 40px rgba(248,113,113,0.5)';
    setTimeout(() => { element.style.boxShadow = ''; }, 4000);
  }
}
