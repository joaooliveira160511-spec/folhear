// Escolher uma imagem e enquadrar antes de guardar, já pequena.
import { sheet, toast, esc } from './dom.js';

export const pickFile = () => new Promise((resolve) => {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
  input.onchange = () => resolve(input.files[0] || null);
  input.oncancel = () => resolve(null);
  input.click();
});

export async function cropImage(file, { width, height, round = false, title }) {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  try { await img.decode(); } catch {
    URL.revokeObjectURL(url);
    toast('Não consegui abrir essa imagem', 'g-info');
    return null;
  }

  const viewW = round ? 260 : 220, viewH = viewW * (height / width);
  const fit = Math.max(viewW / img.naturalWidth, viewH / img.naturalHeight);
  let zoom = 1, x = 0, y = 0, left = 0, top = 0, scale = fit;

  const choice = await sheet(`
    <h2>${esc(title)}</h2>
    <div class="crop ${round ? 'round-mask' : ''}" style="width:${viewW}px;height:${viewH}px" tabindex="0" aria-label="Arraste para enquadrar"><img alt="" draggable="false" src="${url}"></div>
    <label class="zoom"><span class="sr">Aproximar</span><input type="range" min="1" max="4" step="0.01" value="1"></label>
    <div class="sheet-btns"><button class="btn green" data-close="ok">Usar esta</button><button class="btn flat" data-close="">Cancelar</button></div>`,
  {
    label: title,
    over: true,
    onOpen: (d) => {
      const box = d.querySelector('.crop'), el = box.querySelector('img');
      const draw = () => {
        scale = fit * zoom;
        const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
        x = Math.max(-(w - viewW) / 2, Math.min((w - viewW) / 2, x));
        y = Math.max(-(h - viewH) / 2, Math.min((h - viewH) / 2, y));
        left = (viewW - w) / 2 + x;
        top = (viewH - h) / 2 + y;
        el.style.cssText = `width:${w}px;height:${h}px;transform:translate(${left}px,${top}px)`;
      };
      let from = null;
      box.addEventListener('pointerdown', (e) => { from = [e.clientX - x, e.clientY - y]; box.setPointerCapture(e.pointerId); });
      box.addEventListener('pointermove', (e) => { if (from) { x = e.clientX - from[0]; y = e.clientY - from[1]; draw(); } });
      box.addEventListener('pointerup', () => { from = null; });
      box.addEventListener('keydown', (e) => {
        const move = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[e.key];
        if (move) { x += move[0]; y += move[1]; draw(); e.preventDefault(); }
      });
      d.querySelector('input[type=range]').addEventListener('input', (e) => { zoom = Number(e.target.value); draw(); });
      draw();
    },
  });

  let data = null;
  if (choice === 'ok') {
    const canvas = Object.assign(document.createElement('canvas'), { width, height });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#292C25';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, -left / scale, -top / scale, viewW / scale, viewH / scale, 0, 0, width, height);
    data = canvas.toDataURL('image/jpeg', 0.82);
  }
  URL.revokeObjectURL(url);
  return data;
}
