/** Tavola del concept C: stesse viste, espressioni e pose dei concept 2D, rese con three.js. */
import { THREE } from './model.js';
import { buildLuca3D, buildSofa3D } from './luca3d.js';

export async function renderTiles({ tile, T, EXPR, VIEWS, DPR }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(DPR);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const makeScene = (span = 170) => {
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight('#FFF6E8', '#D9CBB8', 1.75));
    const key = new THREE.DirectionalLight('#FFEBD2', 2.5);
    key.position.set(-150, 300, 240);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    Object.assign(key.shadow.camera, { left: -span, right: span, top: span + 60, bottom: -40, near: 10, far: 900 });
    key.shadow.bias = -0.0008;
    key.shadow.normalBias = 0.6;
    scene.add(key);
    const rim = new THREE.DirectionalLight('#CFE0FF', 0.7);
    rim.position.set(200, 180, -200);
    scene.add(rim);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.ShadowMaterial({ opacity: 0.2, color: '#3A2A20' }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    return scene;
  };
  const paint = (canvas, w, h, bg, scene, camera, after) => {
    canvas.width = w * DPR;
    canvas.height = h * DPR;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(DPR, DPR);
    bg(ctx);
    renderer.setSize(w, h, false);
    renderer.render(scene, camera);
    ctx.drawImage(renderer.domElement, 0, 0, w, h);
    after?.(ctx);
  };
  const studio = (w, h, horizon) => (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#F4EEE4');
    g.addColorStop(Math.max(0.05, horizon - 0.02), '#ECE3D4');
    g.addColorStop(Math.min(0.98, horizon + 0.02), '#DDD0BC');
    g.addColorStop(1, '#D0C0A8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  };
  const ortho = (w, h, S, groundPx, x0 = 0) => {
    const cam = new THREE.OrthographicCamera(x0, x0 + w / S, (h - (h - groundPx)) / S, -(h - groundPx) / S, 1, 2000);
    cam.position.set(0, 0, 800);
    return cam;
  };

  // viste
  {
    const t = T.turn;
    const scene = makeScene(220);
    const S = 4.05;
    VIEWS.forEach(([yaw], i) => {
      const g = buildLuca3D({ pose: 'stand', expr: 'neutra', yaw });
      g.position.x = (140 + i * 260) / S;
      scene.add(g);
    });
    scene.children[1].position.x += 98;
    scene.children[1].target.position.set(98, 80, 0);
    scene.add(scene.children[1].target);
    paint(tile(t.x, t.y, t.w, t.h), t.w, t.h, studio(t.w, t.h, (t.h - 150) / t.h), scene, ortho(t.w, t.h, S, t.h - 84), (ctx) => {
      ctx.fillStyle = '#2E3A59';
      ctx.font = '800 15px Nunito';
      ctx.textAlign = 'center';
      VIEWS.forEach(([, name], i) => ctx.fillText(name, 140 + i * 260, t.h - 28));
    });
  }
  // espressioni
  EXPR.forEach(([e, name], i) => {
    const t = T.expr[i];
    const scene = makeScene(60);
    const S = 4.3;
    const g = buildLuca3D({ pose: 'stand', expr: e, yaw: -14, pack: false });
    g.position.x = (t.w / 2 + 2) / S;
    scene.add(g);
    const groundPx = t.h * 0.47 + 163 * S;
    const cam = new THREE.OrthographicCamera(0, t.w / S, groundPx / S, (groundPx - t.h) / S, 1, 2000);
    cam.position.set(0, 0, 800);
    paint(tile(t.x, t.y, t.w, t.h, name), t.w, t.h, (ctx) => {
      const gr = ctx.createRadialGradient(t.w * 0.3, t.h * 0.2, 10, t.w * 0.5, t.h * 0.5, t.h * 0.9);
      gr.addColorStop(0, '#F6EFE3');
      gr.addColorStop(1, '#DCCDB6');
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, t.w, t.h);
    }, scene, cam);
  });
  // pose: camera con prospettiva leggera (teleobiettivo), come nelle inquadrature del corto
  const persp = (t, targetY, height, side) => {
    const cam = new THREE.PerspectiveCamera(17, t.w / t.h, 10, 3000);
    const d = height / 2 / Math.tan((17 * Math.PI) / 360);
    cam.position.set(side, targetY + 46, d);
    cam.lookAt(0, targetY, 0);
    return cam;
  };
  {
    const t = T.seated;
    const scene = makeScene(150);
    scene.add(buildSofa3D(40));
    const g = buildLuca3D({ pose: 'seated', expr: 'stanca', yaw: 6 });
    g.position.set(-4, 0, -18);
    scene.add(g);
    paint(tile(t.x, t.y, t.w, t.h, 'Seduto'), t.w, t.h, studio(t.w, t.h, 0.6), scene, persp(t, 74, 232, -120));
  }
  {
    const t = T.phone;
    const scene = makeScene(150);
    const g = buildLuca3D({ pose: 'phone', expr: 'confusa', yaw: 30 });
    scene.add(g);
    const cam = persp(t, 92, 232, -40);
    paint(tile(t.x, t.y, t.w, t.h, 'Con il telefono'), t.w, t.h, studio(t.w, t.h, 0.7), scene, cam, (ctx) => {
      // effetto 2D contestuale sopra il 3D (come nei concept A e B)
      cam.updateMatrixWorld();
      const v = new THREE.Vector3(22, 182, 0).applyAxisAngle(new THREE.Vector3(0, 1, 0), (30 * Math.PI) / 180).project(cam);
      ctx.fillStyle = '#F2A33A';
      ctx.font = '800 28px Nunito';
      ctx.textAlign = 'center';
      ctx.fillText('?', ((v.x + 1) / 2) * t.w, ((1 - v.y) / 2) * t.h);
    });
  }
  renderer.dispose();
}
