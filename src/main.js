/* ============================================
   クラスタイムスクリーン - メインアプリ v4
   - 状態保存/復元対応（JSON方式）
   - ウィジェットの位置・サイズ・設定が永続化
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
    const widgetFactories = {
        clock: createClockWidget,
        timer: createTimerWidget,
        vtimer: createVisualTimerWidget,
        stopwatch: createStopwatchWidget,
        calendar: createCalendarWidget,
        text: createTextWidget,
        randomizer: createRandomizerWidget,
        image: createImageWidget,
        sound: createSoundWidget
    };

    // --- ドックボタン ---
    document.querySelectorAll('.dock-btn[data-widget]').forEach(btn => {
        btn.addEventListener('click', () => {
            const type = btn.dataset.widget;
            if (widgetFactories[type]) {
                widgetFactories[type]();
                schedSave();
                btn.style.transform = 'translateY(-5px) scale(1.12)';
                btn.style.boxShadow = '0 10px 28px rgba(124,92,252,0.4)';
                setTimeout(() => { btn.style.transform = ''; btn.style.boxShadow = ''; }, 300);
            }
        });
    });

    // --- 全クリア ---
    document.getElementById('clearAllBtn').addEventListener('click', () => {
        WidgetManager.clearAll();
        schedSave();
    });

    // --- 全画面モード ---
    let isFullscreen = false;
    const exitBtn = document.createElement('button');
    exitBtn.className = 'fullscreen-exit-btn';
    exitBtn.textContent = '✕';
    exitBtn.title = '全画面解除';
    document.getElementById('app').appendChild(exitBtn);

    function toggleFullscreen() {
        isFullscreen = !isFullscreen;
        document.body.classList.toggle('fullscreen-mode', isFullscreen);
    }

    document.getElementById('fullscreenBtn').addEventListener('click', toggleFullscreen);
    exitBtn.addEventListener('click', toggleFullscreen);

    // --- Ctrl+V 画像ペースト ---
    document.addEventListener('paste', (e) => {
        const items = e.clipboardData && e.clipboardData.items;
        if (!items) return;
        for (const item of items) {
            if (item.type.startsWith('image/')) {
                e.preventDefault();
                const blob = item.getAsFile();
                const reader = new FileReader();
                reader.onload = (ev) => {
                    createImageWidget(ev.target.result);
                    schedSave();
                };
                reader.readAsDataURL(blob);
                return;
            }
        }
    });

    // ============================
    // 背景設定
    // ============================
    const backgrounds = {
        gradient1: 'linear-gradient(135deg,#0f0c29,#302b63,#24243e)',
        gradient2: 'linear-gradient(135deg,#141e30,#243b55)',
        gradient3: 'linear-gradient(135deg,#1a1a2e,#16213e,#0f3460)',
        gradient4: 'linear-gradient(135deg,#2d1b69,#11998e)',
        gradient5: 'linear-gradient(135deg,#232526,#414345)',
        pastel1: 'linear-gradient(135deg,#ffecd2,#fcb69f)',
        pastel2: 'linear-gradient(135deg,#a1c4fd,#c2e9fb)',
        pastel3: 'linear-gradient(135deg,#fbc2eb,#a6c1ee)',
        pastel4: 'linear-gradient(135deg,#d4fc79,#96e6a1)',
        pastel5: 'linear-gradient(135deg,#fdcbf1,#e6dee9)',
        pastel6: 'linear-gradient(135deg,#fff1eb,#ace0f9)',
        pastel7: 'linear-gradient(135deg,#ffeaa7,#dfe6e9)',
        solid1: '#1a1a2e',
        solid2: '#f8f9fa',
        solid3: '#e8f4f8',
        solid4: '#fff8e7'
    };

    const lightBgs = ['pastel1', 'pastel2', 'pastel3', 'pastel4', 'pastel5', 'pastel6', 'pastel7', 'solid2', 'solid3', 'solid4'];

    const bgModal = document.getElementById('bgModal');
    document.getElementById('bgSettingsBtn').addEventListener('click', () => bgModal.classList.remove('hidden'));
    document.getElementById('bgModalClose').addEventListener('click', () => bgModal.classList.add('hidden'));
    bgModal.querySelector('.modal-overlay').addEventListener('click', () => bgModal.classList.add('hidden'));

    function applyBg(key) {
        const val = backgrounds[key];
        if (!val) return;
        document.body.style.background = val;
        document.body.classList.toggle('light-mode', lightBgs.includes(key));
        document.querySelectorAll('.bg-option').forEach(o => o.classList.remove('active'));
        const opt = document.querySelector(`.bg-option[data-bg="${key}"]`);
        if (opt) opt.classList.add('active');
    }

    document.querySelectorAll('.bg-option').forEach(opt => {
        opt.addEventListener('click', () => {
            const key = opt.dataset.bg;
            applyBg(key);
            screens[currentScreenId].bg = key;
            saveScreens();
        });
    });

    // ============================
    // 🌟 状態保存/復元（JSON方式） 🌟
    // ============================
    let saveTimer = null;
    function schedSave() {
        clearTimeout(saveTimer);
        saveTimer = setTimeout(saveScreens, 300);
    }

    // WidgetManagerの変更時に自動保存
    WidgetManager.setOnChange(schedSave);

    // テキストウィジェットの内容変更も保存
    document.addEventListener('input', (e) => {
        if (e.target.closest('.text-editor') || e.target.closest('.randomizer-names')) {
            schedSave();
        }
    });

    function saveScreens() {
        if (currentScreenId && screens[currentScreenId]) {
            // ウィジェットの状態をJSON形式で保存
            screens[currentScreenId].widgets = WidgetManager.getState();

            // テキストウィジェットの内容を保存
            const textContents = {};
            document.querySelectorAll('.widget[data-type="text"]').forEach((el, idx) => {
                const editor = el.querySelector('.text-editor');
                if (editor) textContents[idx] = editor.innerHTML;
            });
            screens[currentScreenId].textContents = textContents;

            // ランダマイザーの名前を保存（既にlocalStorageで保存済みだが画面別にも）
            const randNames = {};
            document.querySelectorAll('.widget[data-type="randomizer"]').forEach((el, idx) => {
                const ta = el.querySelector('.randomizer-names');
                if (ta) randNames[idx] = ta.value;
            });
            screens[currentScreenId].randNames = randNames;
        }
        localStorage.setItem('cts-screens', JSON.stringify(screens));
        localStorage.setItem('cts-currentScreen', currentScreenId);
    }

    function loadScreens() {
        try {
            const data = JSON.parse(localStorage.getItem('cts-screens'));
            const cur = localStorage.getItem('cts-currentScreen');
            if (data && Object.keys(data).length > 0) {
                screens = data;
                currentScreenId = cur && screens[cur] ? cur : Object.keys(screens)[0];
            } else {
                initDefaultScreen();
            }
        } catch {
            initDefaultScreen();
        }
    }

    function initDefaultScreen() {
        const id = generateId();
        screens = {};
        screens[id] = { name: 'メイン', widgets: [], bg: 'gradient1' };
        currentScreenId = id;
    }

    // 🌟 ウィジェットをJSON状態から復元 🌟
    function restoreWidgets(screenData) {
        const widgetsList = screenData.widgets || [];
        widgetsList.forEach((ws, idx) => {
            const factory = widgetFactories[ws.type];
            if (!factory) return;

            // ウィジェット作成のオプション
            const opts = {
                x: ws.x, y: ws.y,
                width: ws.width, height: ws.height,
                bgState: ws.bgState
            };

            // 画像ウィジェットはスキップ（dataURLがないため復元不可）
            if (ws.type === 'image') return;

            try {
                factory(opts);
            } catch (e) {
                console.warn('Widget restore failed:', ws.type, e);
            }
        });

        // テキスト内容を復元
        if (screenData.textContents) {
            setTimeout(() => {
                document.querySelectorAll('.widget[data-type="text"]').forEach((el, idx) => {
                    const editor = el.querySelector('.text-editor');
                    if (editor && screenData.textContents[idx]) {
                        editor.innerHTML = screenData.textContents[idx];
                    }
                });
            }, 100);
        }

        // ランダマイザーの名前を復元
        if (screenData.randNames) {
            setTimeout(() => {
                document.querySelectorAll('.widget[data-type="randomizer"]').forEach((el, idx) => {
                    const ta = el.querySelector('.randomizer-names');
                    if (ta && screenData.randNames[idx]) {
                        ta.value = screenData.randNames[idx];
                    }
                });
            }, 100);
        }
    }

    // ============================
    // 画面切替
    // ============================
    const tabsInner = document.getElementById('screenTabsInner');
    const addScreenBtn = document.getElementById('addScreenBtn');
    const renameModal = document.getElementById('renameModal');
    const renameInput = document.getElementById('renameInput');
    const renameOkBtn = document.getElementById('renameOkBtn');
    const renameCancelBtn = document.getElementById('renameCancelBtn');
    renameModal.querySelector('.modal-overlay').addEventListener('click', () => renameModal.classList.add('hidden'));

    let screens = {};
    let currentScreenId = null;
    let renameTargetId = null;

    function generateId() { return 'scr-' + Date.now() + '-' + Math.random().toString(36).substr(2, 4); }

    function renderTabs() {
        tabsInner.innerHTML = '';
        Object.keys(screens).forEach(sid => {
            const s = screens[sid];
            const tab = document.createElement('button');
            tab.className = 'screen-tab' + (sid === currentScreenId ? ' active' : '');
            tab.dataset.sid = sid;
            tab.innerHTML = `<span>${s.name}</span>`;

            if (Object.keys(screens).length > 1) {
                const closeSpan = document.createElement('span');
                closeSpan.className = 'screen-tab-close';
                closeSpan.textContent = '✕';
                closeSpan.addEventListener('click', (e) => {
                    e.stopPropagation();
                    deleteScreen(sid);
                });
                tab.appendChild(closeSpan);
            }

            tab.addEventListener('click', () => switchScreen(sid));
            tab.addEventListener('dblclick', (e) => {
                e.stopPropagation();
                renameTargetId = sid;
                renameInput.value = s.name;
                renameModal.classList.remove('hidden');
                renameInput.focus();
            });

            tabsInner.appendChild(tab);
        });
    }

    function switchScreen(sid) {
        if (sid === currentScreenId) return;
        // 現在の画面の状態を保存
        saveScreens();
        WidgetManager.clearAll();
        document.getElementById('canvas').innerHTML = '';

        currentScreenId = sid;

        // ウィジェットを復元
        restoreWidgets(screens[sid] || {});

        if (screens[sid].bg) applyBg(screens[sid].bg);

        localStorage.setItem('cts-currentScreen', currentScreenId);
        renderTabs();
    }

    function addScreen() {
        saveScreens();

        const id = generateId();
        screens[id] = { name: '画面' + (Object.keys(screens).length + 1), widgets: [], bg: screens[currentScreenId].bg || 'gradient1' };

        WidgetManager.clearAll();
        document.getElementById('canvas').innerHTML = '';
        currentScreenId = id;

        saveScreens();
        renderTabs();
    }

    function deleteScreen(sid) {
        if (Object.keys(screens).length <= 1) return;
        delete screens[sid];
        if (currentScreenId === sid) {
            currentScreenId = Object.keys(screens)[0];
            WidgetManager.clearAll();
            document.getElementById('canvas').innerHTML = '';
            restoreWidgets(screens[currentScreenId] || {});
            if (screens[currentScreenId].bg) applyBg(screens[currentScreenId].bg);
        }
        saveScreens();
        renderTabs();
    }

    renameOkBtn.addEventListener('click', () => {
        if (renameTargetId && renameInput.value.trim()) {
            screens[renameTargetId].name = renameInput.value.trim();
            saveScreens();
            renderTabs();
        }
        renameModal.classList.add('hidden');
    });

    renameCancelBtn.addEventListener('click', () => renameModal.classList.add('hidden'));

    renameInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') renameOkBtn.click();
    });

    addScreenBtn.addEventListener('click', addScreen);

    // ============================
    // 🌟 初期化：保存済み状態を復元 🌟
    // ============================
    loadScreens();
    renderTabs();

    // 現在の画面のウィジェットを復元
    const currentScreen = screens[currentScreenId];
    if (currentScreen) {
        if (currentScreen.bg) applyBg(currentScreen.bg);

        // ウィジェット配列が存在する場合のみ復元
        if (currentScreen.widgets && currentScreen.widgets.length > 0) {
            restoreWidgets(currentScreen);
        }
        // 旧式のHTMLデータがある場合はスキップ（JSON方式で上書きされる）
    }

    // ページ離脱時にも保存
    window.addEventListener('beforeunload', () => {
        saveScreens();
    });
});
