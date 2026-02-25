/* ============================================
   効果音ウィジェット v4
   - Mixkitフリー音源（CC0）のWAVファイルを使用
   - 8種の本格的な効果音
   ============================================ */
function createSoundWidget(opts) {
    opts = opts || {};
    const content = document.createElement('div');
    content.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;gap:0;overflow-y:auto;padding:8px;';

    const sounds = [
        { id: 'correct', emoji: '⭕', label: 'ピンポーン', color: '#22c55e', file: 'sounds/correct.wav' },
        { id: 'wrong', emoji: '❌', label: 'ブッブー', color: '#ef4444', file: 'sounds/wrong.wav' },
        { id: 'drumroll', emoji: '🥁', label: 'ドラムロール', color: '#f59e0b', file: 'sounds/drumroll.wav' },
        { id: 'clap', emoji: '👏', label: 'はくしゅ', color: '#3b82f6', file: 'sounds/clap.wav' },
        { id: 'deflate', emoji: '😂', label: 'ズコッ', color: '#a855f7', file: 'sounds/deflate.wav' },
        { id: 'fanfare', emoji: '🎺', label: 'ファンファーレ', color: '#f97316', file: 'sounds/fanfare.wav' },
        { id: 'chime', emoji: '🔔', label: 'チーン', color: '#ec4899', file: 'sounds/chime.wav' },
        { id: 'whistle', emoji: '⚽', label: 'ピーッ', color: '#14b8a6', file: 'sounds/whistle.wav' },
    ];

    content.innerHTML = `
    <div class="sound-grid" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;flex:1;">
      ${sounds.map(s => `
        <button class="sound-btn" data-sound="${s.id}"
          style="background:${s.color};border:none;border-radius:16px;padding:12px 8px;cursor:pointer;
          display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
          transition:all 0.15s ease;min-height:60px;color:white;font-family:inherit;box-shadow:0 4px 12px rgba(0,0,0,0.2);">
          <span style="font-size:28px;line-height:1;">${s.emoji}</span>
          <span style="font-size:13px;font-weight:700;">${s.label}</span>
        </button>
      `).join('')}
    </div>
  `;

    const { id, element, body } = WidgetManager.create('sound', 'こうかおん', '🔊', content, Object.assign({ width: 280, height: 340 }, opts));
    element.classList.add('always-active');

    // WAVファイルをプリロード
    const audioCache = {};
    sounds.forEach(s => {
        const audio = new Audio(s.file);
        audio.preload = 'auto';
        audioCache[s.id] = audio;
    });

    function playSound(soundId) {
        const audio = audioCache[soundId];
        if (!audio) return;
        // 同じ音を連続再生できるようにリセット
        audio.currentTime = 0;
        audio.play().catch(err => {
            console.warn('Audio play failed:', err);
        });
    }

    body.querySelectorAll('.sound-btn').forEach(btn => {
        // タッチ時にウィジェット選択を抑制
        btn.addEventListener('pointerdown', (e) => { e.stopPropagation(); });
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            playSound(btn.dataset.sound);
            // ボタンアニメーション
            btn.style.transform = 'scale(0.92)';
            setTimeout(() => { btn.style.transform = ''; }, 150);
        });
    });

    function scaleButtons() {
        const bw = body.clientWidth;
        const fs = Math.max(11, Math.min(16, bw * 0.05));
        const ef = Math.max(18, Math.min(36, bw * 0.09));
        body.querySelectorAll('.sound-btn').forEach(btn => {
            btn.querySelector('span:last-child').style.fontSize = fs + 'px';
            btn.querySelector('span:first-child').style.fontSize = ef + 'px';
        });
    }

    element.addEventListener('widget-resize', scaleButtons);
    scaleButtons();
    WidgetManager.setCleanup(id, () => {
        // 再生中の音声を停止
        Object.values(audioCache).forEach(a => { a.pause(); a.currentTime = 0; });
    });
}
