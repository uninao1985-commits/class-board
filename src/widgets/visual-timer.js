/* ============================================
   ビジュアルタイマー v13
   - ダイヤル: 1分刻み、0-55全数字表示
   - りんご: ウィジェット拡大でスケーリング
   - スタート時にモード切替タブを非表示
   ============================================ */
function createVisualTimerWidget(opts) {
    opts = opts || {};
    const content = document.createElement('div');
    content.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;';
    content.innerHTML = `
    <div class="vt-mode-switch" style="display:flex;gap:6px;margin-bottom:4px;flex-shrink:0;">
      <button class="btn btn-sm btn-primary vt-mode-btn" data-mode="dial">⏰ まる</button>
      <button class="btn btn-sm btn-secondary vt-mode-btn" data-mode="apple">🍎 りんご</button>
    </div>
    
    <div class="dial-area" style="flex:1;width:100%;display:flex;align-items:center;justify-content:center;min-height:0;padding:4px;cursor:pointer;touch-action:none;"></div>
    
    <div class="apple-area hidden" style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;gap:4px;overflow:hidden;">
      <div class="apple-settings-panel" style="display:flex;flex-direction:column;gap:8px;align-items:center;">
        <div class="apple-time-setter" style="display:flex;gap:8px;align-items:center;justify-content:center;flex-shrink:0;">
          <button class="btn btn-sm vt-time-minus" style="min-width:44px;min-height:44px;font-size:20px;font-weight:bold;">−</button>
          <span class="vt-time-display" style="font-size:28px;font-weight:700;min-width:80px;text-align:center;">5ふん</span>
          <button class="btn btn-sm vt-time-plus" style="min-width:44px;min-height:44px;font-size:20px;font-weight:bold;">＋</button>
        </div>
        <div class="apple-count-setter" style="display:flex;gap:8px;align-items:center;flex-shrink:0;">
          <button class="btn btn-sm vt-apple-minus" style="min-width:44px;min-height:44px;font-size:20px;font-weight:bold;">−</button>
          <span class="vt-apple-display" style="font-size:24px;font-weight:700;min-width:80px;text-align:center;">🍎5こ</span>
          <button class="btn btn-sm vt-apple-plus" style="min-width:44px;min-height:44px;font-size:20px;font-weight:bold;">＋</button>
        </div>
      </div>
      <div class="visual-timer-grid" style="margin:4px 0;display:flex;flex-wrap:wrap;justify-content:center;gap:4px;"></div>
      <div class="visual-timer-mouse">🐭</div>
      <div class="visual-timer-remaining" style="font-weight:700;">のこり 5こ</div>
    </div>
    
    <div class="vt-controls" style="display:flex;gap:8px;justify-content:center;flex-shrink:0;padding:4px;">
      <button class="btn btn-primary vt-start-btn" style="min-width:100px;min-height:48px;font-size:16px;">▶ スタート</button>
      <button class="btn btn-secondary vt-reset-btn" style="min-width:48px;min-height:48px;font-size:20px;">↻</button>
    </div>
  `;

    const { id, element, body } = WidgetManager.create('vtimer', 'ビジュアル', '⏰', content, Object.assign({ width: 340, height: 380 }, opts));

    const dialArea = body.querySelector('.dial-area');
    const appleArea = body.querySelector('.apple-area');
    const appleSettings = body.querySelector('.apple-settings-panel');
    const modeSwitch = body.querySelector('.vt-mode-switch');
    const vtGrid = body.querySelector('.visual-timer-grid');
    const vtMouse = body.querySelector('.visual-timer-mouse');
    const vtRemaining = body.querySelector('.visual-timer-remaining');
    const startBtn = body.querySelector('.vt-start-btn');
    const resetBtn = body.querySelector('.vt-reset-btn');
    const timeDisplay = body.querySelector('.vt-time-display');
    const appleDisplay = body.querySelector('.vt-apple-display');

    let mode = 'dial';
    let totalTime = 300, remaining = 300;
    let running = false, interval = null, animationInterval = null;
    let vtMinutes = 5, vtAppleCount = 5, vtEaten = 0;
    let dialSetMinutes = 5;

    function fmt(s) { return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }

    function stopAll() {
        clearInterval(interval); clearInterval(animationInterval);
        running = false; startBtn.textContent = '▶ スタート';
        element.classList.remove('running');
        modeSwitch.style.display = '';
    }

    // ============ ダイヤル（1分刻み、0-55全数字） ============
    function renderDial() {
        const w = dialArea.clientWidth || 250;
        const h = dialArea.clientHeight || 250;
        const size = Math.min(w, h);
        if (size < 10) return;
        const cx = size / 2, cy = size / 2;
        const r = size * 0.38;
        const toRad = (d) => d * Math.PI / 180;
        function pc(ang, radius) {
            return { x: cx + radius * Math.cos(toRad(ang)), y: cy + radius * Math.sin(toRad(ang)) };
        }

        const maxAngle = (dialSetMinutes / 60) * 360;
        const currentAngle = running ? (totalTime > 0 ? (remaining / totalTime) : 0) * maxAngle : maxAngle;

        const startA = -90;
        const endA = -90 + currentAngle;
        const s = pc(startA, r);
        const e = pc(endA, r);
        const large = currentAngle > 180 ? 1 : 0;
        const piePath = currentAngle >= 359.9
            ? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
            : currentAngle > 0.1
                ? `M ${cx} ${cy} L ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y} Z`
                : '';

        let pieColor = '#6366f1';
        if (running) {
            const ratio = remaining / totalTime;
            if (ratio <= 0.15 && remaining > 0) pieColor = '#f87171';
            else if (ratio <= 0.5) pieColor = '#fbbf24';
        }

        // 目盛り
        let ticks = '';
        for (let i = 0; i < 60; i++) {
            const a = i * 6 - 90;
            const isH = i % 5 === 0;
            const ir = isH ? r * 0.86 : r * 0.93;
            ticks += `<line x1="${cx + ir * Math.cos(toRad(a))}" y1="${cy + ir * Math.sin(toRad(a))}"
        x2="${cx + r * Math.cos(toRad(a))}" y2="${cy + r * Math.sin(toRad(a))}"
        stroke="#1a2a4a" stroke-width="${isH ? size * 0.007 : size * 0.003}" stroke-linecap="round"/>`;
        }

        // 数字: 0,5,10,15,20,25,30,35,40,45,50,55（全12個）
        let nums = '';
        for (let i = 0; i < 12; i++) {
            const v = i * 5;
            const a = i * 30 - 90;
            const nr = r * 1.18;
            const isActive = !running && v === dialSetMinutes;
            nums += `<text x="${cx + nr * Math.cos(toRad(a))}" y="${cy + nr * Math.sin(toRad(a))}"
        text-anchor="middle" dominant-baseline="central"
        font-size="${size * 0.07}" font-weight="${isActive ? '800' : '600'}" fill="${isActive ? '#6366f1' : '#1a2a4a'}"
        font-family="'BIZ UDPGothic',sans-serif">${v}</text>`;
        }

        // ドラッグハンドル
        let handle = '';
        if (!running) {
            const hp = pc(endA, r);
            handle = `
        <circle cx="${hp.x}" cy="${hp.y}" r="${size * 0.05}" fill="white" stroke="#6366f1" stroke-width="2.5"
          filter="url(#dialShadow)" style="cursor:grab;"/>
      `;
        }

        const viewSize = size * 1.4;
        const offset = (viewSize - size) / 2;

        dialArea.innerHTML = `
      <svg viewBox="${-offset} ${-offset} ${viewSize} ${viewSize}" width="100%" height="100%"
        style="max-width:${viewSize}px;max-height:${viewSize}px;">
        <defs>
          <filter id="dialShadow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="1" stdDeviation="2" flood-opacity="0.25"/>
          </filter>
        </defs>
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="#eef2ff" stroke="#c7d2fe" stroke-width="${size * 0.008}"/>
        ${piePath ? `<path d="${piePath}" fill="${pieColor}" opacity="0.82"/>` : ''}
        ${ticks}
        ${nums}
        <circle cx="${cx}" cy="${cy}" r="${size * 0.015}" fill="#1a2a4a"/>
        ${handle}
      </svg>
    `;
    }

    // ドラッグで1分刻み設定
    function setupDialDrag() {
        function getAngle(e) {
            const rect = dialArea.getBoundingClientRect();
            const cx2 = rect.left + rect.width / 2;
            const cy2 = rect.top + rect.height / 2;
            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
            const clientY = e.touches ? e.touches[0].clientY : e.clientY;
            let angle = Math.atan2(clientY - cy2, clientX - cx2) * 180 / Math.PI + 90;
            if (angle < 0) angle += 360;
            return angle;
        }

        function setTimeFromAngle(angle) {
            // 1分刻みにスナップ（0-60分）
            const rawMinutes = (angle / 360) * 60;
            const snapped = Math.round(rawMinutes);
            dialSetMinutes = Math.max(0, Math.min(60, snapped));
            totalTime = dialSetMinutes * 60;
            remaining = totalTime;
            renderDial();
        }

        let dragging = false;
        function onStart(e) {
            if (running) return;
            e.preventDefault(); e.stopPropagation();
            dragging = true;
            setTimeFromAngle(getAngle(e));
        }
        function onMove(e) {
            if (!dragging) return;
            e.preventDefault();
            setTimeFromAngle(getAngle(e));
        }
        function onEnd() { dragging = false; }

        dialArea.addEventListener('mousedown', onStart);
        dialArea.addEventListener('touchstart', onStart, { passive: false });
        window.addEventListener('mousemove', onMove);
        window.addEventListener('touchmove', onMove, { passive: false });
        window.addEventListener('mouseup', onEnd);
        window.addEventListener('touchend', onEnd);
    }
    setupDialDrag();

    function startDial() {
        if (remaining <= 0) return;
        if (running) { stopAll(); startBtn.textContent = '▶ つづき'; return; }
        totalTime = dialSetMinutes * 60; remaining = totalTime;
        running = true; startBtn.textContent = '⏸';
        element.classList.add('running');
        modeSwitch.style.display = 'none';
        interval = setInterval(() => {
            remaining--;
            renderDial();
            if (remaining <= 0) { stopAll(); startBtn.textContent = '▶'; playChimeAlarm(element); renderDial(); }
        }, 1000);
    }

    function resetDial() { stopAll(); remaining = totalTime; startBtn.textContent = '▶ スタート'; renderDial(); }

    // ============ りんごモード ============
    function updateAppleDisplay() {
        timeDisplay.textContent = `${vtMinutes}ふん`;
        appleDisplay.textContent = `🍎${vtAppleCount}こ`;
    }

    function scaleApples() {
        const bw = body.clientWidth;
        const bh = body.clientHeight;
        const availH = bh * 0.45; // りんご表示に使える高さ
        const cols = Math.min(vtAppleCount, Math.ceil(Math.sqrt(vtAppleCount * 1.5)));
        const rows = Math.ceil(vtAppleCount / cols);
        const itemW = (bw * 0.85) / cols;
        const itemH = availH / (rows + 1.5); // ねずみ分を確保
        const itemSize = Math.max(20, Math.min(itemW, itemH, 100));
        body.querySelectorAll('.visual-timer-item').forEach(el => { el.style.fontSize = itemSize + 'px'; });
        vtMouse.style.fontSize = Math.max(24, itemSize * 0.9) + 'px';
        vtRemaining.style.fontSize = Math.max(14, Math.min(28, bw * 0.06)) + 'px';
    }

    function buildApples() {
        vtGrid.innerHTML = '';
        for (let i = 0; i < vtAppleCount; i++) {
            const sp = document.createElement('div');
            sp.className = 'visual-timer-item';
            sp.style.position = 'relative'; sp.style.display = 'inline-block';
            const baseObj = document.createElement('div');
            baseObj.textContent = '🍎'; baseObj.style.opacity = '0.15'; baseObj.style.filter = 'grayscale(100%)';
            const coverObj = document.createElement('div');
            coverObj.textContent = '🍎'; coverObj.className = 'apple-cover';
            coverObj.style.cssText = 'position:absolute;top:0;left:0;clip-path:inset(0 0 0 0);';
            sp.appendChild(baseObj); sp.appendChild(coverObj);
            vtGrid.appendChild(sp);
        }
        vtEaten = 0;
        vtRemaining.textContent = `のこり ${vtAppleCount}こ`;
        vtMouse.textContent = '🐭';
        scaleApples();
    }

    function startApple() {
        if (running) { stopAll(); appleSettings.style.display = ''; startBtn.textContent = '▶ つづき'; return; }
        if (vtEaten >= vtAppleCount) return;
        totalTime = vtMinutes * 60; remaining = totalTime;
        running = true; startBtn.textContent = '⏸';
        element.classList.add('running');
        modeSwitch.style.display = 'none';
        appleSettings.style.display = 'none';

        const items = vtGrid.querySelectorAll('.visual-timer-item');
        let targetApple = items[vtEaten];
        let cover = targetApple ? targetApple.querySelector('.apple-cover') : null;
        const updateFreqMs = 50;
        const secPerApple = totalTime / vtAppleCount;
        const stepPercent = 100 / (secPerApple * (1000 / updateFreqMs));
        let coverPercent = 0;

        animationInterval = setInterval(() => {
            coverPercent += stepPercent;
            remaining = Math.max(0, remaining - (updateFreqMs / 1000));
            if (coverPercent >= 100) {
                if (targetApple) { targetApple.classList.add('eaten'); cover.style.clipPath = 'inset(0 100% 0 0)'; }
                vtEaten++;
                vtRemaining.textContent = `のこり ${vtAppleCount - vtEaten}こ`;
                coverPercent = 0;
                if (vtEaten >= vtAppleCount) {
                    stopAll(); startBtn.textContent = '▶';
                    vtMouse.textContent = '🐭💤';
                    vtRemaining.textContent = 'ぜんぶたべた！🎉';
                    playChimeAlarm(element);
                } else {
                    targetApple = items[vtEaten];
                    cover = targetApple ? targetApple.querySelector('.apple-cover') : null;
                }
            } else if (cover) {
                cover.style.clipPath = `inset(0 ${coverPercent}% 0 0)`;
            }
        }, updateFreqMs);
    }

    function resetApple() {
        stopAll(); remaining = vtMinutes * 60; totalTime = remaining;
        startBtn.textContent = '▶ スタート';
        appleSettings.style.display = '';
        buildApples();
    }

    body.querySelector('.vt-time-plus').addEventListener('click', () => { if (!running) { vtMinutes = Math.min(60, vtMinutes + 1); updateAppleDisplay(); } });
    body.querySelector('.vt-time-minus').addEventListener('click', () => { if (!running) { vtMinutes = Math.max(1, vtMinutes - 1); updateAppleDisplay(); } });
    body.querySelector('.vt-apple-plus').addEventListener('click', () => { if (!running) { vtAppleCount = Math.min(20, vtAppleCount + 1); updateAppleDisplay(); buildApples(); } });
    body.querySelector('.vt-apple-minus').addEventListener('click', () => { if (!running) { vtAppleCount = Math.max(1, vtAppleCount - 1); updateAppleDisplay(); buildApples(); } });

    function switchMode(m) {
        stopAll(); mode = m;
        dialArea.classList.toggle('hidden', m !== 'dial');
        appleArea.classList.toggle('hidden', m !== 'apple');
        appleSettings.style.display = '';
        body.querySelectorAll('.vt-mode-btn').forEach(b => {
            b.classList.toggle('btn-primary', b.dataset.mode === m);
            b.classList.toggle('btn-secondary', b.dataset.mode !== m);
        });
        startBtn.textContent = '▶ スタート';
        if (m === 'dial') renderDial();
        if (m === 'apple') { updateAppleDisplay(); buildApples(); }
    }

    body.querySelectorAll('.vt-mode-btn').forEach(b => b.addEventListener('click', () => switchMode(b.dataset.mode)));
    startBtn.addEventListener('click', () => { if (mode === 'apple') startApple(); else startDial(); });
    resetBtn.addEventListener('click', () => { if (mode === 'apple') resetApple(); else resetDial(); });

    element.addEventListener('widget-resize', () => {
        if (mode === 'dial') renderDial();
        if (mode === 'apple') scaleApples();
    });
    // ResizeObserverでりんごスケーリングを確実に追従
    try {
        const ro = new ResizeObserver(() => {
            if (mode === 'dial') renderDial();
            if (mode === 'apple') scaleApples();
        });
        ro.observe(element);
    } catch (e) { }
    renderDial(); updateAppleDisplay(); buildApples();
    WidgetManager.setCleanup(id, () => stopAll());
}
