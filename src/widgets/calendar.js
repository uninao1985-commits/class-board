/* ============================================
   カレンダー v6 - リサイズによるサイズ追従処理追加
   ============================================ */
function createCalendarWidget(opts) {
    opts = opts || {};
    const content = document.createElement('div');
    content.style.cssText = 'width:100%;height:100%;display:flex;flex-direction:column;padding:4px;';

    // Header sizes scaling logic will be applied via CSS or JS
    content.innerHTML = `
    <div class="calendar-header">
      <button class="btn-icon cal-prev">◀</button>
      <div class="calendar-header-title" style="flex:1;text-align:center;"></div>
      <button class="btn-icon cal-next">▶</button>
    </div>
    <div class="calendar-grid" style="flex:1;"></div>
    <div class="widget-settings" style="justify-content:center;margin-top:6px;">
      <button class="btn btn-sm btn-secondary cal-today-btn">今日に戻る</button>
    </div>
  `;

    const { id, element, body } = WidgetManager.create('calendar', 'カレンダー', '📅', content, Object.assign({ width: 340, height: 320 }, opts));

    const title = body.querySelector('.calendar-header-title');
    const grid = body.querySelector('.calendar-grid');
    const cssVarsTarget = body.querySelector('.calendar-grid'); // inline style target for scaling

    let currentDate = new Date();

    function scaleFont() {
        const bw = body.clientWidth;
        const bh = body.clientHeight;

        // カレンダーの大きさに応じてセルの文字サイズを変更
        const baseSize = Math.max(10, Math.min(32, (bw + bh) / 45));

        title.style.fontSize = Math.max(14, baseSize * 1.5) + 'px';

        const days = body.querySelectorAll('.calendar-day');
        days.forEach(d => {
            d.style.fontSize = baseSize + 'px';
            d.style.padding = (baseSize / 3) + 'px';
        });

        const headers = body.querySelectorAll('.calendar-day-header');
        headers.forEach(h => {
            h.style.fontSize = (baseSize * 0.8) + 'px';
        });
    }

    function render(date) {
        const y = date.getFullYear(), m = date.getMonth();
        title.textContent = `${y}年 ${m + 1}月`;
        grid.innerHTML = '';

        const days = ['日', '月', '火', '水', '木', '金', '土'];
        days.forEach(d => {
            const el = document.createElement('div');
            el.className = 'calendar-day-header';
            el.textContent = d;
            grid.appendChild(el);
        });

        const firstDayIndex = new Date(y, m, 1).getDay();
        const lastDate = new Date(y, m + 1, 0).getDate();
        const prevLastDate = new Date(y, m, 0).getDate();

        const today = new Date();
        const isThisMonth = today.getFullYear() === y && today.getMonth() === m;

        for (let i = firstDayIndex; i > 0; i--) {
            const el = document.createElement('div');
            el.className = 'calendar-day other-month';
            el.textContent = prevLastDate - i + 1;
            grid.appendChild(el);
        }

        for (let i = 1; i <= lastDate; i++) {
            const el = document.createElement('div');
            el.className = 'calendar-day';
            if (isThisMonth && i === today.getDate()) el.classList.add('today');
            el.textContent = i;
            grid.appendChild(el);
        }

        const totalCells = firstDayIndex + lastDate;
        const nextDays = 42 - totalCells;
        for (let i = 1; i <= nextDays; i++) {
            const el = document.createElement('div');
            el.className = 'calendar-day other-month';
            el.textContent = i;
            grid.appendChild(el);
        }

        // 描画直後にサイズ合わせ
        requestAnimationFrame(scaleFont);
    }

    body.querySelector('.cal-prev').addEventListener('click', () => { currentDate.setMonth(currentDate.getMonth() - 1); render(currentDate); });
    body.querySelector('.cal-next').addEventListener('click', () => { currentDate.setMonth(currentDate.getMonth() + 1); render(currentDate); });
    body.querySelector('.cal-today-btn').addEventListener('click', () => { currentDate = new Date(); render(currentDate); });

    element.addEventListener('widget-resize', scaleFont);
    render(currentDate);
}
