/* ============================================
   ランダマイザー v9
   - 選出中に名前リストを非表示
   - ウィジェット拡大時に結果名前も大きく
   ============================================ */
function createRandomizerWidget(opts) {
    opts = opts || {};
    const content = document.createElement('div');
    content.style.cssText = 'width:100%;position:relative;overflow:hidden;';
    content.innerHTML = `
    <div class="confetti-container" style="position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:10;"></div>
    <div class="randomizer-result" style="position:relative;z-index:1;">？</div>
    <div class="widget-settings" style="padding:6px;flex-direction:column;gap:6px;">
      <textarea class="input randomizer-names" rows="3" placeholder="名前を1行ずつ入力してください&#10;例:&#10;田中太郎&#10;山田花子&#10;佐藤一郎"></textarea>
      <div style="display:flex;gap:6px;justify-content:center;align-items:center;">
        <button class="btn btn-primary randomizer-pick">🎲 ランダム選出</button>
        <button class="btn btn-secondary randomizer-clear">クリア</button>
      </div>
      <div style="display:flex;gap:6px;align-items:center;justify-content:center;">
        <label style="font-size:11px;color:var(--text-secondary);display:flex;align-items:center;gap:4px;cursor:pointer;">
          <input type="checkbox" class="randomizer-no-repeat" checked> 重複なし
        </label>
      </div>
      <div class="randomizer-history" style="font-size:11px;color:var(--text-muted);max-height:60px;overflow-y:auto;"></div>
    </div>
  `;

    const { id, element, body } = WidgetManager.create('randomizer', 'ランダム', '🎲', content, Object.assign({
        width: 320, height: 340
    }, opts));

    const resultEl = body.querySelector('.randomizer-result');
    const namesArea = body.querySelector('.randomizer-names');
    const pickBtn = body.querySelector('.randomizer-pick');
    const clearBtn = body.querySelector('.randomizer-clear');
    const historyEl = body.querySelector('.randomizer-history');
    const noRepeatCb = body.querySelector('.randomizer-no-repeat');
    const confettiBox = body.querySelector('.confetti-container');
    const settingsPanel = body.querySelector('.widget-settings');

    const savedNames = localStorage.getItem('cts-randomizer-names');
    if (savedNames) namesArea.value = savedNames;
    namesArea.addEventListener('input', () => {
        localStorage.setItem('cts-randomizer-names', namesArea.value);
    });

    let history = [];
    let usedNames = [];

    // 🌟 ウィジェットサイズに合わせて結果文字を拡大 🌟
    function scaleResult() {
        const bw = body.clientWidth;
        const bh = body.clientHeight;
        const size = Math.max(28, Math.min(96, Math.min(bw * 0.16, bh * 0.22)));
        resultEl.style.fontSize = size + 'px';
    }

    function fireConfetti() {
        confettiBox.innerHTML = '';
        const colors = ['#ff6b6b', '#ffd93d', '#6bcf7f', '#4ecdc4', '#45b7d1', '#dda0dd', '#ff9f43', '#74b9ff'];
        for (let i = 0; i < 40; i++) {
            const piece = document.createElement('div');
            const color = colors[Math.floor(Math.random() * colors.length)];
            const size = 6 + Math.random() * 8;
            const left = Math.random() * 100;
            const delay = Math.random() * 0.3;
            const duration = 1.2 + Math.random() * 1;
            const rotation = Math.random() * 720;
            const shape = Math.random() > 0.5 ? '50%' : '2px';
            piece.style.cssText = `
        position:absolute; top:-10px; left:${left}%;
        width:${size}px; height:${size}px;
        background:${color}; border-radius:${shape};
        opacity:0.9;
        animation: confettiFall ${duration}s ease-in ${delay}s forwards;
        transform: rotate(${rotation}deg);
      `;
            confettiBox.appendChild(piece);
        }
        setTimeout(() => { confettiBox.innerHTML = ''; }, 3000);
    }

    function popResult() {
        resultEl.style.transition = 'none';
        resultEl.style.transform = 'scale(0.3)';
        resultEl.style.opacity = '0.3';
        requestAnimationFrame(() => {
            resultEl.style.transition = 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
            resultEl.style.transform = 'scale(1)';
            resultEl.style.opacity = '1';
        });
    }

    pickBtn.addEventListener('click', () => {
        const allNames = namesArea.value.split('\n').map(n => n.trim()).filter(n => n);
        if (allNames.length === 0) {
            resultEl.textContent = '名前を入力してください';
            resultEl.style.fontSize = '16px';
            return;
        }

        let availableNames = allNames;
        if (noRepeatCb.checked) {
            availableNames = allNames.filter(n => !usedNames.includes(n));
            if (availableNames.length === 0) {
                usedNames = [];
                availableNames = allNames;
            }
        }

        // 🌟 選出中に名前リストを隠す 🌟
        settingsPanel.style.display = 'none';

        let count = 0;
        const maxCount = 15;
        const spinInterval = setInterval(() => {
            const randomName = availableNames[Math.floor(Math.random() * availableNames.length)];
            resultEl.textContent = randomName;
            scaleResult(); // サイズに合わせてフォント調整
            count++;
            if (count >= maxCount) {
                clearInterval(spinInterval);
                const finalName = availableNames[Math.floor(Math.random() * availableNames.length)];
                resultEl.textContent = finalName;
                resultEl.style.color = 'var(--accent-light)';
                scaleResult();

                popResult();
                fireConfetti();

                setTimeout(() => { resultEl.style.color = ''; }, 3000);

                if (noRepeatCb.checked) usedNames.push(finalName);

                history.unshift(finalName);
                const remaining = noRepeatCb.checked ? allNames.length - usedNames.length : '';
                const remainText = noRepeatCb.checked ? ` (のこり${remaining}にん)` : '';
                historyEl.textContent = 'りれき: ' + history.slice(0, 10).join(' → ') + remainText;

                // 🌟 結果表示後に名前リストを再表示 🌟
                setTimeout(() => { settingsPanel.style.display = ''; }, 2000);
            }
        }, 80);
    });

    clearBtn.addEventListener('click', () => {
        resultEl.textContent = '？';
        scaleResult();
        history = [];
        usedNames = [];
        historyEl.textContent = '';
    });

    // ウィジェットリサイズ時にフォントスケーリング
    element.addEventListener('widget-resize', scaleResult);
    try { new ResizeObserver(scaleResult).observe(element); } catch (e) { }
    scaleResult();
}
