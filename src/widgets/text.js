/* ============================================
   テキスト v9
   - ツールバー常時表示（widget-settingsから独立）
   - マーカー（ハイライト）機能追加
   - 太字・下線・色変更
   ============================================ */
function createTextWidget(opts) {
  opts = opts || {};
  const content = document.createElement('div');
  content.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;';
  content.innerHTML = `
    <div class="text-toolbar-always" style="
      display:flex;gap:4px;align-items:center;padding:6px 8px;flex-shrink:0;flex-wrap:wrap;
      background:rgba(0,0,0,0.15);border-bottom:1px solid rgba(255,255,255,0.1);
      border-radius:0;min-height:36px;z-index:5;">
      <button class="btn-icon text-bold" title="太字" style="font-weight:bold;font-size:14px;min-width:28px;min-height:28px;">B</button>
      <button class="btn-icon text-italic" title="斜体" style="font-style:italic;font-size:14px;min-width:28px;min-height:28px;">I</button>
      <button class="btn-icon text-underline" title="下線" style="text-decoration:underline;font-size:14px;min-width:28px;min-height:28px;">U</button>
      <div style="width:1px;height:20px;background:rgba(255,255,255,0.2);margin:0 2px;"></div>
      <button class="btn-icon text-marker text-marker-yellow" title="黄マーカー" style="font-size:11px;min-width:28px;min-height:28px;background:rgba(255,255,0,0.4);border-radius:4px;">黄</button>
      <button class="btn-icon text-marker text-marker-pink" title="ピンクマーカー" style="font-size:11px;min-width:28px;min-height:28px;background:rgba(255,100,150,0.4);border-radius:4px;">桃</button>
      <button class="btn-icon text-marker text-marker-green" title="緑マーカー" style="font-size:11px;min-width:28px;min-height:28px;background:rgba(100,255,100,0.4);border-radius:4px;">緑</button>
      <button class="btn-icon text-marker text-marker-blue" title="青マーカー" style="font-size:11px;min-width:28px;min-height:28px;background:rgba(100,180,255,0.4);border-radius:4px;">青</button>
      <button class="btn-icon text-marker-clear" title="マーカー消去" style="font-size:11px;min-width:28px;min-height:28px;">消</button>
      <div style="width:1px;height:20px;background:rgba(255,255,255,0.2);margin:0 2px;"></div>
      <button class="btn-icon text-checklist" title="チェックリスト追加" style="font-size:15px;line-height:1;min-width:28px;min-height:28px;">✅</button>
      <select class="input text-size-select" style="width:auto;padding:3px 6px;font-size:10px;">
        <option value="16px">小</option><option value="24px">中</option>
        <option value="36px" selected>大</option><option value="52px">特大</option>
        <option value="72px">巨大</option><option value="96px">超巨大</option>
      </select>
      <input type="color" class="text-color-picker" value="#ffffff" style="width:26px;height:26px;border:none;background:none;cursor:pointer;">
    </div>
    <div class="text-editor" contenteditable="true" style="flex:1;font-size:36px;cursor:text;padding:12px;line-height:1.5;overflow-y:auto;">テキストを入力...</div>
  `;

  const { id, element, body } = WidgetManager.create('text', 'テキスト', '📝', content, Object.assign({ width: 400, height: 240 }, opts));
  element.classList.add('transparent-bg');

  const editor = body.querySelector('.text-editor');
  const toolbar = body.querySelector('.text-toolbar-always');
  const checklistBtn = body.querySelector('.text-checklist');

  // ツールバーのクリックでポインターイベント伝播を止める
  toolbar.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
  editor.addEventListener('pointerdown', (e) => { e.stopPropagation(); });

  editor.addEventListener('focus', function () {
    if (this.textContent === 'テキストを入力...') this.textContent = '';
  });

  // 🌟 マーカー（ハイライト）機能 🌟
  const markerColors = {
    'text-marker-yellow': 'rgba(255, 255, 0, 0.45)',
    'text-marker-pink': 'rgba(255, 100, 150, 0.45)',
    'text-marker-green': 'rgba(100, 255, 100, 0.4)',
    'text-marker-blue': 'rgba(100, 180, 255, 0.45)',
  };

  body.querySelectorAll('.text-marker').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      editor.focus();
      const colorClass = Array.from(btn.classList).find(c => c.startsWith('text-marker-'));
      const color = markerColors[colorClass];
      if (color) {
        document.execCommand('hiliteColor', false, color);
      }
    });
  });

  body.querySelector('.text-marker-clear').addEventListener('click', (e) => {
    e.preventDefault();
    editor.focus();
    document.execCommand('hiliteColor', false, 'transparent');
  });

  // 🌟 チェックリスト追加ボタン 🌟
  checklistBtn.addEventListener('click', () => {
    if (editor.textContent === 'テキストを入力...') editor.textContent = '';

    const item = document.createElement('div');
    item.className = 'checklist-item';
    item.innerHTML = `
      <button class="checklist-btn" contenteditable="false" title="タッチで完了/未完了を切替">
        <span class="checklist-btn-icon">○</span>
      </button>
      <span class="checklist-text" contenteditable="true">ここに項目を入力</span>
    `;

    item.querySelector('.checklist-btn').addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      toggleCheckbox(this);
    });

    editor.appendChild(item);
    const textSpan = item.querySelector('.checklist-text');
    const range = document.createRange();
    range.selectNodeContents(textSpan);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  });

  function toggleCheckbox(btn) {
    const item = btn.parentElement;
    const icon = btn.querySelector('.checklist-btn-icon');

    if (item.classList.contains('checked')) {
      item.classList.remove('checked');
      icon.textContent = '○';
      btn.classList.remove('checklist-done');
    } else {
      item.classList.add('checked');
      icon.textContent = '✓';
      btn.classList.add('checklist-done');
    }
  }

  // Enterキーで新しいチェックリストアイテムを追加
  editor.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      const sel = window.getSelection();
      const anchor = sel.anchorNode;
      const closest = anchor?.closest ? anchor.closest('.checklist-item')
        : anchor?.parentElement?.closest('.checklist-item');
      if (closest) {
        e.preventDefault();
        const newItem = document.createElement('div');
        newItem.className = 'checklist-item';
        newItem.innerHTML = `
          <button class="checklist-btn" contenteditable="false" title="タッチで完了/未完了を切替">
            <span class="checklist-btn-icon">○</span>
          </button>
          <span class="checklist-text" contenteditable="true"></span>
        `;
        newItem.querySelector('.checklist-btn').addEventListener('click', function (e) {
          e.preventDefault();
          e.stopPropagation();
          toggleCheckbox(this);
        });
        closest.after(newItem);
        const range = document.createRange();
        range.selectNodeContents(newItem.querySelector('.checklist-text'));
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    }
  });

  body.querySelector('.text-bold').addEventListener('click', (e) => { e.preventDefault(); editor.focus(); document.execCommand('bold'); });
  body.querySelector('.text-italic').addEventListener('click', (e) => { e.preventDefault(); editor.focus(); document.execCommand('italic'); });
  body.querySelector('.text-underline').addEventListener('click', (e) => { e.preventDefault(); editor.focus(); document.execCommand('underline'); });
  body.querySelector('.text-size-select').addEventListener('change', (e) => {
    editor.style.fontSize = e.target.value;
  });
  body.querySelector('.text-color-picker').addEventListener('input', (e) => {
    editor.focus();
    document.execCommand('foreColor', false, e.target.value);
  });
}
