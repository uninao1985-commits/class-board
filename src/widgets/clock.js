/* ============================================
   時計ウィジェット v8
   知育: 分の数字を外側に配置、パステルを濃く、
   デジタルを「〇じ〇ふん」表示
   ============================================ */
function createClockWidget(opts) {
  opts = opts || {};
  const content = document.createElement('div');
  content.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;';
  content.innerHTML = `
    <div class="analog-clock-container" style="flex:1;width:100%;min-height:0;padding-top:4px;"></div>
    <div class="clock-digital-below" style="text-align:center;flex-shrink:0;padding:4px 0;">
      <div class="clock-display" style="font-size:26px;line-height:1;"></div>
    </div>
    <div class="widget-settings" style="gap:4px;justify-content:center;flex-wrap:wrap;padding:4px;">
      <button class="btn btn-sm btn-secondary clock-type-btn">知育</button>
      <button class="btn btn-sm btn-secondary clock-mode-btn">デジタルのみ</button>
      <button class="btn btn-sm btn-secondary clock-format-btn">24h</button>
    </div>
  `;

  const { id, element, body } = WidgetManager.create('clock', '時計', '🕐', content, Object.assign({ width: 320, height: 340 }, opts));
  element.classList.add('white-bg');

  const analogContainer = body.querySelector('.analog-clock-container');
  const display = body.querySelector('.clock-display');
  const typeBtn = body.querySelector('.clock-type-btn');
  const modeBtn = body.querySelector('.clock-mode-btn');
  const formatBtn = body.querySelector('.clock-format-btn');

  let clockType = 'normal';
  let is24h = true;

  function renderAnalogSVG(now) {
    const cW = analogContainer.clientWidth;
    const cH = analogContainer.clientHeight;
    const size = Math.min(cW, cH) || 200;
    const cx = size / 2, cy = size / 2;
    const r = size * 0.42;  // 少し小さく（外側の分数字の余白確保）
    const isEdu = clockType === 'edu';

    const h = now.getHours() % 12, m = now.getMinutes(), s = now.getSeconds();
    const toRad = (d) => d * Math.PI / 180;

    const hourAngle = (h + m / 60) * 30 - 90;
    const minAngle = (m + s / 60) * 6 - 90;
    const secAngle = s * 6 - 90;

    const hourLen = r * 0.55;
    const minLen = r * 0.78;
    const secLen = r * 0.85;

    const hourX = cx + hourLen * Math.cos(toRad(hourAngle));
    const hourY = cy + hourLen * Math.sin(toRad(hourAngle));
    const minX = cx + minLen * Math.cos(toRad(minAngle));
    const minY = cy + minLen * Math.sin(toRad(minAngle));
    const secX = cx + secLen * Math.cos(toRad(secAngle));
    const secY = cy + secLen * Math.sin(toRad(secAngle));

    const faceColor = '#ffffff';
    const borderColor = '#3a73d4';
    const borderWidth = size * 0.015;
    const numColor = '#1a2a4a';
    const tickColor = '#3a73d4';
    const hourHandColor = '#2d3436';
    const minHandColor = '#2d3436';

    // 時間の数字
    let numbers = '';
    const numR = isEdu ? r * 0.70 : r * 0.76;
    const numSize = isEdu ? size * 0.08 : size * 0.08;
    for (let i = 1; i <= 12; i++) {
      const a = i * 30 - 90;
      const nx = cx + numR * Math.cos(toRad(a));
      const ny = cy + numR * Math.sin(toRad(a));
      numbers += `<text x="${nx}" y="${ny}" text-anchor="middle" dominant-baseline="central"
        font-size="${numSize}" font-weight="500" fill="${numColor}"
        font-family="'BIZ UDPGothic','Inter',sans-serif">${i}</text>`;
    }

    // 🌟 知育: 分の数字を「外側」に配置 🌟
    let minuteNumbers = '';
    if (isEdu) {
      for (let i = 0; i < 12; i++) {
        const minVal = i * 5;
        const a = i * 30 - 90;
        const mr = r * 1.15; // 外側に配置（円の外）
        const mx = cx + mr * Math.cos(toRad(a));
        const my = cy + mr * Math.sin(toRad(a));
        const mSize = size * 0.055;
        minuteNumbers += `<text x="${mx}" y="${my}" text-anchor="middle" dominant-baseline="central"
          font-size="${mSize}" font-weight="700" fill="#3a73d4"
          font-family="'BIZ UDPGothic',sans-serif">${String(minVal).padStart(2, '0')}</text>`;
      }
    }

    // 目盛り
    let ticks = '';
    for (let i = 0; i < 60; i++) {
      const a = i * 6 - 90;
      const isH = i % 5 === 0;
      const innerR = isH ? r * 0.90 : r * 0.94;
      const outerR = r * 0.98;
      const x1 = cx + innerR * Math.cos(toRad(a));
      const y1 = cy + innerR * Math.sin(toRad(a));
      const x2 = cx + outerR * Math.cos(toRad(a));
      const y2 = cy + outerR * Math.sin(toRad(a));
      const sw = isH ? size * 0.008 : size * 0.003;
      ticks += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${tickColor}" stroke-width="${sw}" stroke-linecap="round"/>`;
    }

    // 🌟 知育: パステル色を濃くする 🌟
    let eduSections = '';
    if (isEdu) {
      const pastel = [
        '#b3d8fd', '#a5c8f7', '#bdb4f0', '#d4a8ec', '#f0a8d8', '#f5a0b8',
        '#f7b0a0', '#f5c898', '#f0dca0', '#c8e8a0', '#a0ddb8', '#98d0e8'
      ];
      for (let i = 0; i < 12; i++) {
        const sa = (i * 30 - 90) * Math.PI / 180;
        const ea = ((i + 1) * 30 - 90) * Math.PI / 180;
        const ir = r * 0.25;
        const or2 = r * 0.55;
        const x1b = cx + ir * Math.cos(sa), y1b = cy + ir * Math.sin(sa);
        const x2b = cx + or2 * Math.cos(sa), y2b = cy + or2 * Math.sin(sa);
        const x3b = cx + or2 * Math.cos(ea), y3b = cy + or2 * Math.sin(ea);
        const x4b = cx + ir * Math.cos(ea), y4b = cy + ir * Math.sin(ea);
        eduSections += `<path d="M ${x1b} ${y1b} L ${x2b} ${y2b} A ${or2} ${or2} 0 0 1 ${x3b} ${y3b} L ${x4b} ${y4b} A ${ir} ${ir} 0 0 0 ${x1b} ${y1b}" fill="${pastel[i]}" opacity="0.85"/>`;
      }
    }

    const hourW = size * 0.022;
    const minW = size * 0.012;
    const secW = size * 0.006;

    // viewBoxを少し大きくして外側の分数字も描画
    const viewSize = isEdu ? size * 1.22 : size;
    const offset = isEdu ? (viewSize - size) / 2 : 0;

    analogContainer.innerHTML = `
      <svg viewBox="${-offset} ${-offset} ${viewSize} ${viewSize}" width="100%" height="100%" style="max-width:${viewSize}px;max-height:${viewSize}px;">
        <circle cx="${cx}" cy="${cy}" r="${r}" fill="${faceColor}" stroke="${borderColor}" stroke-width="${borderWidth}"/>
        ${eduSections}
        ${ticks}
        ${minuteNumbers}
        ${numbers}
        <line x1="${cx}" y1="${cy}" x2="${hourX}" y2="${hourY}" stroke="${hourHandColor}" stroke-width="${hourW}" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${minX}" y2="${minY}" stroke="${minHandColor}" stroke-width="${minW}" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${secX}" y2="${secY}" stroke="#e53e3e" stroke-width="${secW}" stroke-linecap="round"/>
        <circle cx="${cx}" cy="${cy}" r="${size * 0.014}" fill="${hourHandColor}"/>
        <circle cx="${cx}" cy="${cy}" r="${size * 0.006}" fill="#fff"/>
      </svg>
    `;
  }

  function updateDigital() {
    const now = new Date();
    let h = now.getHours();
    const m = String(now.getMinutes()).padStart(2, '0');

    if (clockType === 'edu') {
      // 🌟 知育モード: 〇じ〇ふん 表記 🌟
      const h12 = h % 12 || 12;
      display.textContent = `${h12}じ ${parseInt(m)}ふん`;
    } else {
      let suffix = '';
      if (!is24h) { suffix = h >= 12 ? ' PM' : ' AM'; h = h % 12 || 12; }
      display.textContent = `${String(h).padStart(2, '0')}:${m}${suffix}`;
    }

    const bw = body.clientWidth;
    if (clockType === 'digital') {
      display.style.fontSize = Math.max(48, Math.min(120, bw * 0.28)) + 'px';
    } else {
      display.style.fontSize = Math.max(16, Math.min(32, bw * 0.09)) + 'px';
    }
  }

  function update() {
    const now = new Date();
    if (clockType !== 'digital') renderAnalogSVG(now);
    updateDigital();
  }

  typeBtn.addEventListener('click', () => {
    if (clockType === 'normal') { clockType = 'edu'; typeBtn.textContent = '通常'; }
    else { clockType = 'normal'; typeBtn.textContent = '知育'; }
    if (clockType !== 'digital') {
      analogContainer.style.display = 'flex';
      modeBtn.textContent = 'デジタルのみ';
    }
    update();
  });

  modeBtn.addEventListener('click', () => {
    if (clockType === 'digital') {
      clockType = 'normal';
      analogContainer.style.display = 'flex';
      modeBtn.textContent = 'デジタルのみ';
    } else {
      clockType = 'digital';
      analogContainer.style.display = 'none';
      modeBtn.textContent = 'アナログ';
    }
    update();
  });

  formatBtn.addEventListener('click', () => {
    is24h = !is24h;
    formatBtn.textContent = is24h ? '24h' : '12h';
    update();
  });

  update();
  const interval = setInterval(update, 1000);
  element.addEventListener('widget-resize', () => update());
  WidgetManager.setCleanup(id, () => clearInterval(interval));
}
