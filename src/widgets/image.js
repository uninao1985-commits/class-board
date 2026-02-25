/* ============================================
   画像ウィジェット v4 - リサイズ追従
   ============================================ */
function createImageWidget(dataUrl, opts) {
    opts = opts || {};
    const content = document.createElement('div');
    content.style.cssText = 'width:100%;height:100%;';

    if (dataUrl) {
        content.innerHTML = `<div class="image-container"><img src="${dataUrl}" alt="画像"></div>`;
    } else {
        content.innerHTML = `
      <div class="image-placeholder">
        <p style="font-size:24px;margin-bottom:6px;">🖼️</p>
        <p>クリックして選択<br>または <strong>Ctrl+V</strong></p>
        <input type="file" accept="image/*" class="image-file-input" style="display:none;">
      </div>
      <div class="image-container" style="display:none;"></div>
    `;
    }

    const { id, element, body } = WidgetManager.create('image', '画像', '🖼️', content, Object.assign({ width: 300, height: 220 }, opts));
    element.classList.add('transparent-bg');

    if (!dataUrl) {
        const placeholder = body.querySelector('.image-placeholder');
        const fileInput = body.querySelector('.image-file-input');
        const container = body.querySelector('.image-container');

        placeholder.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });

        fileInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = (ev) => {
                container.innerHTML = `<img src="${ev.target.result}" alt="画像">`;
                container.style.display = 'flex';
                placeholder.style.display = 'none';
            };
            reader.readAsDataURL(file);
        });
    }
}
