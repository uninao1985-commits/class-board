/* ============================================
   ストップウォッチ v6 - リサイズに応じた確実な文字拡大
   ============================================ */
function createStopwatchWidget(opts) {
  opts = opts || {};
  const content = document.createElement('div');
  content.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;';
  content.innerHTML = `
    <div class="stopwatch-display" style="flex:1;display:flex;align-items:center;justify-content:center;width:100%;">
      <span class="stopwatch-main" style="line-height:1;">00:00</span>
      <span class="stopwatch-ms" style="line-height:1;margin-top:auto;margin-bottom:10%;">.00</span>
    </div>
    <div class="widget-settings" style="gap:4px;justify-content:center;padding:4px;flex-direction:column;align-items:center;flex-shrink:0;">
      <div style="display:flex;gap:6px;">
        <button class="btn btn-primary sw-start-btn">▶ 開始</button>
        <button class="btn btn-secondary sw-lap-btn">🏁</button>
        <button class="btn btn-secondary sw-reset-btn">↻</button>
      </div>
      <div class="lap-list" style="width:100%;"></div>
    </div>
  `;

  // デフォルトサイズを少し大きめに
  const { id, element, body } = WidgetManager.create('stopwatch', 'SW', '⏲️', content, Object.assign({ width: 340, height: 200 }, opts));

  const mainDisplay = body.querySelector('.stopwatch-main');
  const msDisplay = body.querySelector('.stopwatch-ms');
  const startBtn = body.querySelector('.sw-start-btn');
  const lapBtn = body.querySelector('.sw-lap-btn');
  const resetBtn = body.querySelector('.sw-reset-btn');
  const lapList = body.querySelector('.lap-list');

  let elapsed = 0, running = false, startTime = 0, interval = null, laps = [];

  function scaleFont() {
    const bw = body.clientWidth;
    const bh = body.clientHeight;
    // 幅だけでなく高さの制約も考慮してフォントサイズを決定
    const targetSize = Math.min(bw * 0.28, bh * 0.45);
    mainDisplay.style.fontSize = Math.max(36, targetSize) + 'px';
    msDisplay.style.fontSize = Math.max(18, targetSize * 0.5) + 'px';
  }

  function fmtSW(ms) {
    const ts = Math.floor(ms / 1000), m = Math.floor(ts / 60), s = ts % 60, c = Math.floor((ms % 1000) / 10);
    return { main: `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`, ms: `.${String(c).padStart(2, '0')}` };
  }

  function update() {
    const f = fmtSW(elapsed + (Date.now() - startTime));
    mainDisplay.textContent = f.main; msDisplay.textContent = f.ms;
  }

  function toggle() {
    if (running) {
      elapsed += Date.now() - startTime;
      clearInterval(interval);
      running = false;
      startBtn.textContent = '▶ 再開';
    } else {
      startTime = Date.now();
      interval = setInterval(update, 50);
      running = true;
      startBtn.textContent = '⏸';
    }
  }

  function addLap() {
    if (!running && elapsed === 0) return;
    const cur = elapsed + (running ? Date.now() - startTime : 0); laps.push(cur);
    const f = fmtSW(cur);
    const item = document.createElement('div'); item.className = 'lap-item';
    item.innerHTML = `<span>ラップ ${laps.length}</span><span>${f.main}${f.ms}</span>`;
    lapList.prepend(item);
  }

  function reset() {
    clearInterval(interval); elapsed = 0; running = false; laps = [];
    mainDisplay.textContent = '00:00'; msDisplay.textContent = '.00';
    startBtn.textContent = '▶ 開始'; lapList.innerHTML = '';
  }

  startBtn.addEventListener('click', toggle);
  lapBtn.addEventListener('click', addLap);
  resetBtn.addEventListener('click', reset);

  element.addEventListener('widget-resize', scaleFont);
  // 初期リサイズ
  requestAnimationFrame(scaleFont);

  WidgetManager.setCleanup(id, () => clearInterval(interval));
}
