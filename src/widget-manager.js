/* ============================================
   ウィジェットマネージャー v8
   - スナップ整列機能
   - 状態保存/復元対応（getState）
   ============================================ */

const WidgetManager = (() => {
  let widgets = [];
  let nextId = 1;
  let nextZ = 1;
  let selectedId = null;
  const SNAP_DISTANCE = 12;

  const canvas = () => document.getElementById('canvas');

  function deselectAll() {
    document.querySelectorAll('.widget.selected').forEach(w => w.classList.remove('selected'));
    selectedId = null;
  }

  function selectWidget(id) {
    deselectAll();
    const el = document.getElementById(id);
    if (el) { el.classList.add('selected'); selectedId = id; }
  }

  document.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.widget') && !e.target.closest('.dock') && !e.target.closest('.modal') && !e.target.closest('.screen-tabs')) {
      deselectAll();
    }
  });

  function calcSnap(draggingEl, currentX, currentY) {
    const canvasRect = canvas().getBoundingClientRect();
    const dw = draggingEl.offsetWidth;
    const dh = draggingEl.offsetHeight;
    let snapX = currentX, snapY = currentY;
    let snappedH = false, snappedV = false;

    const canvasEdges = {
      left: 0, centerX: (canvasRect.width - dw) / 2, right: canvasRect.width - dw,
      top: 0, centerY: (canvasRect.height - dh) / 2, bottom: canvasRect.height - dh,
    };

    if (!snappedH && Math.abs(currentX - canvasEdges.left) < SNAP_DISTANCE) { snapX = canvasEdges.left; snappedH = true; }
    if (!snappedH && Math.abs(currentX - canvasEdges.centerX) < SNAP_DISTANCE) { snapX = canvasEdges.centerX; snappedH = true; }
    if (!snappedH && Math.abs(currentX - canvasEdges.right) < SNAP_DISTANCE) { snapX = canvasEdges.right; snappedH = true; }
    if (!snappedV && Math.abs(currentY - canvasEdges.top) < SNAP_DISTANCE) { snapY = canvasEdges.top; snappedV = true; }
    if (!snappedV && Math.abs(currentY - canvasEdges.centerY) < SNAP_DISTANCE) { snapY = canvasEdges.centerY; snappedV = true; }
    if (!snappedV && Math.abs(currentY - canvasEdges.bottom) < SNAP_DISTANCE) { snapY = canvasEdges.bottom; snappedV = true; }

    widgets.forEach(w => {
      if (w.element === draggingEl || !w.element.parentElement) return;
      const ow = w.element.offsetWidth, oh = w.element.offsetHeight;
      const ox = parseInt(w.element.style.left) || 0, oy = parseInt(w.element.style.top) || 0;

      if (!snappedH && Math.abs(currentX - ox) < SNAP_DISTANCE) { snapX = ox; snappedH = true; }
      if (!snappedH && Math.abs((currentX + dw) - (ox + ow)) < SNAP_DISTANCE) { snapX = ox + ow - dw; snappedH = true; }
      if (!snappedH && Math.abs(currentX - (ox + ow + 8)) < SNAP_DISTANCE) { snapX = ox + ow + 8; snappedH = true; }
      if (!snappedH && Math.abs((currentX + dw) - (ox - 8)) < SNAP_DISTANCE) { snapX = ox - dw - 8; snappedH = true; }
      if (!snappedV && Math.abs(currentY - oy) < SNAP_DISTANCE) { snapY = oy; snappedV = true; }
      if (!snappedV && Math.abs((currentY + dh) - (oy + oh)) < SNAP_DISTANCE) { snapY = oy + oh - dh; snappedV = true; }
      if (!snappedV && Math.abs(currentY - (oy + oh + 8)) < SNAP_DISTANCE) { snapY = oy + oh + 8; snappedV = true; }
      if (!snappedV && Math.abs((currentY + dh) - (oy - 8)) < SNAP_DISTANCE) { snapY = oy - dh - 8; snappedV = true; }
    });

    return { x: snapX, y: snapY };
  }

  // 🌟 状態変更時のコールバック（自動保存用） 🌟
  let onChangeCallback = null;
  function onChange() { if (onChangeCallback) onChangeCallback(); }

  function createWidgetWrapper(type, title, icon, content, options = {}) {
    const id = `widget-${nextId++}`;
    const el = document.createElement('div');
    el.className = 'widget';
    el.id = id;
    el.dataset.type = type;

    const w = options.width || 280;
    const h = options.height || 200;
    const canvasRect = canvas().getBoundingClientRect();
    const x = options.x !== undefined ? options.x : Math.random() * (canvasRect.width - w - 40) + 20;
    const y = options.y !== undefined ? options.y : Math.random() * (canvasRect.height - h - 40) + 20;

    el.style.left = `${Math.max(0, x)}px`;
    el.style.top = `${Math.max(0, y)}px`;
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.zIndex = nextZ++;

    // 背景状態の復元
    if (options.bgState === 1) el.classList.add('transparent-bg');
    else if (options.bgState === 2) el.classList.add('white-bg');

    el.innerHTML = `
      <div class="widget-header">
        <div class="widget-title">
          <span class="widget-title-icon">${icon}</span>
          ${title}
        </div>
        <div class="widget-controls">
          <button class="widget-ctrl-btn bg-toggle-btn" title="背景切替">◐</button>
          <button class="widget-ctrl-btn close-btn" title="閉じる">✕</button>
        </div>
      </div>
      <div class="widget-body"></div>
      <div class="widget-resize"></div>
    `;

    const body = el.querySelector('.widget-body');
    if (typeof content === 'string') body.innerHTML = content;
    else if (content instanceof HTMLElement) body.appendChild(content);

    el.querySelector('.close-btn').addEventListener('click', (e) => { e.stopPropagation(); removeWidget(id); });

    let bgState = options.bgState || 0;
    el.querySelector('.bg-toggle-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      bgState = (bgState + 1) % 3;
      el.classList.remove('transparent-bg', 'white-bg');
      if (bgState === 1) el.classList.add('transparent-bg');
      else if (bgState === 2) el.classList.add('white-bg');
      // bgStateをwidgetDataに反映
      const wd = widgets.find(ww => ww.id === id);
      if (wd) wd.bgState = bgState;
      onChange();
    });

    el.addEventListener('pointerdown', (e) => {
      el.style.zIndex = nextZ++;
      if (!el.classList.contains('selected')) selectWidget(id);
    });

    setupDrag(el);
    setupResize(el);

    canvas().appendChild(el);
    const widgetData = { id, type, element: el, options, bgState };
    widgets.push(widgetData);
    selectWidget(id);
    onChange();

    return { id, element: el, body };
  }

  function setupDrag(el) {
    const header = el.querySelector('.widget-header');
    function startDrag(e, fromBody) {
      if (e.target.closest('.widget-ctrl-btn, button, input, select, textarea, [contenteditable]')) return;
      e.preventDefault();
      el.classList.add('dragging');
      el.style.zIndex = nextZ++;

      const startX = e.clientX, startY = e.clientY;
      const origX = parseInt(el.style.left) || 0;
      const origY = parseInt(el.style.top) || 0;

      const onMove = (e2) => {
        const rawX = origX + e2.clientX - startX;
        const rawY = origY + e2.clientY - startY;
        const snapped = calcSnap(el, rawX, rawY);
        el.style.left = `${snapped.x}px`;
        el.style.top = `${snapped.y}px`;
      };
      const onUp = () => {
        el.classList.remove('dragging');
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        onChange(); // 移動完了時に保存
      };
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    }

    header.addEventListener('pointerdown', (e) => startDrag(e, false));
    el.querySelector('.widget-body').addEventListener('pointerdown', (e) => {
      if (!el.classList.contains('selected') || document.body.classList.contains('fullscreen-mode')) {
        startDrag(e, true);
      }
    });
  }

  function setupResize(el) {
    const handle = el.querySelector('.widget-resize');
    handle.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      const startX = e.clientX, startY = e.clientY;
      const origW = el.offsetWidth, origH = el.offsetHeight;

      const onMove = (e2) => {
        el.style.width = `${Math.max(120, origW + e2.clientX - startX)}px`;
        el.style.height = `${Math.max(80, origH + e2.clientY - startY)}px`;
        el.dispatchEvent(new CustomEvent('widget-resize'));
      };
      const onUp = () => {
        document.removeEventListener('pointermove', onMove);
        document.removeEventListener('pointerup', onUp);
        onChange(); // リサイズ完了時に保存
      };
      document.addEventListener('pointermove', onMove);
      document.addEventListener('pointerup', onUp);
    });
  }

  function removeWidget(id) {
    const idx = widgets.findIndex(w => w.id === id);
    if (idx === -1) return;
    const w = widgets[idx];
    w.element.style.transition = 'all 0.3s ease';
    w.element.style.opacity = '0';
    w.element.style.transform = 'scale(0.8)';
    setTimeout(() => { w.element.remove(); if (w.cleanup) w.cleanup(); }, 300);
    widgets.splice(idx, 1);
    if (selectedId === id) selectedId = null;
    onChange();
  }

  function setCleanup(id, fn) { const w = widgets.find(w => w.id === id); if (w) w.cleanup = fn; }

  function clearAll() { [...widgets].forEach(w => removeWidget(w.id)); }

  // 🌟 現在の全ウィジェットの状態をJSON化可能な形式で取得 🌟
  function getState() {
    return widgets.map(w => {
      const el = w.element;
      return {
        type: w.type,
        x: parseInt(el.style.left) || 0,
        y: parseInt(el.style.top) || 0,
        width: el.offsetWidth,
        height: el.offsetHeight,
        bgState: w.bgState || 0,
      };
    });
  }

  // 🌟 状態変更コールバックを登録 🌟
  function setOnChange(fn) { onChangeCallback = fn; }

  return {
    create: createWidgetWrapper,
    remove: removeWidget,
    setCleanup,
    clearAll,
    deselectAll,
    getState,
    setOnChange,
  };
})();
