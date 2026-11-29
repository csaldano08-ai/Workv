/**
 * Ambienti 2D per le tavole: divano (concept A e B) e appartamento a livelli con profondità (concept B).
 * Misure in centimetri come il personaggio: seduta a 38 cm da terra.
 */
const rr = (ctx, x, y, w, h, r) => {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
};

/** Divano frontale. `cel` = contorno e tinte piatte; altrimenti sfumature morbide. */
export function sofa(ctx, cx, groundY, S, cel, hw = 70) {
  const col = '#C9A58A';
  const dark = '#B58E73';
  const light = '#DDBDA4';
  const part = (x, y, w, h, r, fill) => {
    rr(ctx, cx + x * S, groundY - (y + h) * S, w * S, h * S, r * S);
    if (cel) {
      ctx.strokeStyle = '#6E5140';
      ctx.lineWidth = 4.2;
      ctx.stroke();
      ctx.fillStyle = fill;
      ctx.fill();
    } else {
      const g = ctx.createLinearGradient(0, groundY - (y + h) * S, 0, groundY - y * S);
      g.addColorStop(0, light);
      g.addColorStop(0.35, fill);
      g.addColorStop(1, dark);
      ctx.fillStyle = g;
      ctx.fill();
    }
  };
  ctx.save();
  if (!cel) {
    ctx.fillStyle = 'rgba(30,34,51,0.2)';
    ctx.filter = 'blur(8px)';
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 2 * S, (hw + 22) * S, 6 * S, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.filter = 'none';
  }
  part(-hw - 5, 30, hw * 2 + 10, 62, 9, col); // schienale
  part(-hw - 17, 6, 20, 58, 8, dark); // braccioli
  part(hw - 3, 6, 20, 58, 8, dark);
  part(-hw, 6, hw * 2, 34, 7, col); // seduta
  part(-hw, 34, hw * 2, 9, 4, light); // piano della seduta
  part(hw - 34, 40, 30, 28, 6, '#E8D9B8'); // cuscino
  ctx.restore();
}

/** Appartamento a tre livelli (fondo sfocato, piano del personaggio, primo piano sfocato). */
export function apartmentBack(ctx, w, h, floorY, kind) {
  const off = document.createElement('canvas');
  off.width = ctx.canvas.width;
  off.height = ctx.canvas.height;
  const c = off.getContext('2d');
  c.setTransform(ctx.getTransform());
  // parete e pavimento
  const wall = c.createLinearGradient(0, 0, 0, floorY);
  wall.addColorStop(0, '#E9DDC8');
  wall.addColorStop(1, '#DCCDB3');
  c.fillStyle = wall;
  c.fillRect(0, 0, w, floorY);
  const fl = c.createLinearGradient(0, floorY, 0, h);
  fl.addColorStop(0, '#B88E66');
  fl.addColorStop(1, '#A47A55');
  c.fillStyle = fl;
  c.fillRect(0, floorY, w, h - floorY);
  c.strokeStyle = 'rgba(90,60,35,0.25)';
  c.lineWidth = 1.2;
  for (let i = -6; i <= 12; i++) {
    c.beginPath();
    c.moveTo(w / 2 + (i - 3) * 60, floorY);
    c.lineTo(w / 2 + (i - 3) * 150, h);
    c.stroke();
  }
  c.fillStyle = '#F4EBDB';
  c.fillRect(0, floorY - 9, w, 9);
  // finestra con luce calda
  const wx = kind === 'kitchen' ? w * 0.08 : w * 0.6;
  const wy = floorY * 0.16;
  const ww = w * 0.3;
  const wh = floorY * 0.5;
  c.fillStyle = '#F7EFE0';
  rr(c, wx - 8, wy - 8, ww + 16, wh + 16, 6);
  c.fill();
  const sky = c.createLinearGradient(0, wy, 0, wy + wh);
  sky.addColorStop(0, '#FFE9C2');
  sky.addColorStop(1, '#FBD3A3');
  c.fillStyle = sky;
  c.fillRect(wx, wy, ww, wh);
  c.fillStyle = '#F7EFE0';
  c.fillRect(wx + ww / 2 - 3, wy, 6, wh);
  c.fillRect(wx, wy + wh * 0.45, ww, 5);
  if (kind === 'kitchen') {
    // frigorifero e piano di lavoro
    const fx = w * 0.62;
    c.fillStyle = '#E4E6E8';
    rr(c, fx, floorY - 300, 130, 300, 10);
    c.fill();
    c.fillStyle = '#CDD1D5';
    c.fillRect(fx, floorY - 112, 130, 4);
    c.fillStyle = '#9BA1A8';
    rr(c, fx + 12, floorY - 250, 6, 70, 3);
    c.fill();
    rr(c, fx + 12, floorY - 96, 6, 44, 3);
    c.fill();
    c.fillStyle = '#C89F7A';
    c.fillRect(fx + 130, floorY - 150, w, 12);
    c.fillStyle = '#D9C6AA';
    c.fillRect(fx + 130, floorY - 138, w, 138);
    c.fillStyle = '#7FA36B';
    c.beginPath();
    c.ellipse(fx + 190, floorY - 172, 20, 24, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#C9785A';
    rr(c, fx + 176, floorY - 162, 28, 14, 3);
    c.fill();
  } else {
    // mensola, quadro, lampada
    c.fillStyle = '#B88E66';
    c.fillRect(w * 0.08, floorY * 0.34, w * 0.36, 8);
    const books = ['#C9785A', '#5B6E9C', '#E2B45C', '#7FA36B', '#8C6A8E'];
    books.forEach((b, i) => {
      c.fillStyle = b;
      c.fillRect(w * 0.1 + i * 17, floorY * 0.34 - 46 - (i % 2) * 8, 13, 46 + (i % 2) * 8);
    });
    c.fillStyle = '#7FA36B';
    c.beginPath();
    c.ellipse(w * 0.36, floorY * 0.34 - 26, 22, 26, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#C9785A';
    rr(c, w * 0.36 - 14, floorY * 0.34 - 16, 28, 16, 3);
    c.fill();
  }
  // fascio di luce dalla finestra
  c.save();
  c.globalCompositeOperation = 'screen';
  const beam = c.createLinearGradient(wx, wy, wx + ww * 1.6, h);
  beam.addColorStop(0, 'rgba(255,224,170,0.55)');
  beam.addColorStop(1, 'rgba(255,224,170,0)');
  c.fillStyle = beam;
  c.beginPath();
  c.moveTo(wx, wy);
  c.lineTo(wx + ww, wy);
  c.lineTo(wx + ww * 2.1, h);
  c.lineTo(wx + ww * 0.3, h);
  c.closePath();
  c.fill();
  c.restore();
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.filter = 'blur(3px)';
  ctx.drawImage(off, 0, 0);
  ctx.restore();
}

/** Primo piano sfocato e velatura finale (vignettatura calda): dà profondità all'inquadratura. */
export function apartmentFront(ctx, w, h, kind) {
  ctx.save();
  ctx.filter = 'blur(7px)';
  if (kind === 'kitchen') {
    ctx.fillStyle = '#6E4F38';
    rr(ctx, -30, h - 70, w * 0.42, 110, 12);
    ctx.fill();
    ctx.fillStyle = '#C9483C';
    ctx.beginPath();
    ctx.arc(w * 0.16, h - 86, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#E2B45C';
    ctx.beginPath();
    ctx.arc(w * 0.27, h - 78, 22, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#4E7A4A';
    for (const [x, y, rx, ry, rot] of [
      [w - 30, h - 120, 26, 70, -0.5],
      [w - 70, h - 80, 24, 64, -0.9],
      [w - 6, h - 60, 26, 70, 0.1],
    ]) {
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#8A5A3C';
    rr(ctx, w - 80, h - 34, 110, 60, 10);
    ctx.fill();
  }
  ctx.restore();
  const v = ctx.createRadialGradient(w / 2, h * 0.45, h * 0.35, w / 2, h * 0.5, h * 0.95);
  v.addColorStop(0, 'rgba(60,35,20,0)');
  v.addColorStop(1, 'rgba(60,35,20,0.32)');
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.globalCompositeOperation = 'soft-light';
  ctx.fillStyle = 'rgba(255,196,120,0.28)';
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}
