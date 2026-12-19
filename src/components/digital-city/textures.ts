import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(canvas: HTMLCanvasElement, anisotropy = 4): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(anisotropy, 4);
  tex.needsUpdate = true;
  return tex;
}

export interface CityTextures {
  road: THREE.CanvasTexture;
  posterQr: THREE.CanvasTexture;
  teaSign: THREE.CanvasTexture;
  shopSignKirana: THREE.CanvasTexture;
  shopSignChai: THREE.CanvasTexture;
  windowFacade: THREE.CanvasTexture;
  dispose: () => void;
}

export function createCityTextures(maxAnisotropy: number): CityTextures {
  // 1. Stylized paved Indian street with subtle lane markings & warm stone grain
  const [rc, rctx] = makeCanvas(512, 512);
  rctx.fillStyle = '#182235';
  rctx.fillRect(0, 0, 512, 512);
  // Subtle paving slabs
  rctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
  rctx.lineWidth = 2;
  for (let y = 0; y < 512; y += 64) {
    rctx.beginPath();
    rctx.moveTo(0, y);
    rctx.lineTo(512, y);
    rctx.stroke();
    const offset = ((y / 64) % 2) * 32;
    for (let x = offset; x < 512; x += 64) {
      rctx.beginPath();
      rctx.moveTo(x, y);
      rctx.lineTo(x, y + 64);
      rctx.stroke();
    }
  }
  // Center dashed guide line (cyan glow hint)
  rctx.fillStyle = '#38bdf8';
  for (let y = 16; y < 512; y += 96) {
    rctx.fillRect(250, y, 12, 46);
  }
  // Warm side curb edges
  rctx.fillStyle = '#334155';
  rctx.fillRect(0, 0, 26, 512);
  rctx.fillRect(486, 0, 26, 512);
  const road = finalizeTexture(rc, maxAnisotropy);
  road.wrapS = THREE.RepeatWrapping;
  road.wrapT = THREE.RepeatWrapping;
  road.repeat.set(1, 5);

  // 2. Crisp QR Safety Standee Poster
  const [qc, qctx] = makeCanvas(256, 320);
  qctx.fillStyle = '#f8fafc';
  qctx.fillRect(0, 0, 256, 320);
  qctx.fillStyle = '#002D62';
  qctx.fillRect(0, 0, 256, 58);
  qctx.fillStyle = '#62CFFF';
  qctx.font = 'bold 20px sans-serif';
  qctx.textAlign = 'center';
  qctx.fillText('RAKSHAK VERIFIED', 128, 36);
  // Stylized geometric QR grid (safe educational visual, not a live payment URI)
  qctx.fillStyle = '#0f172a';
  const cell = 12;
  const startX = 44;
  const startY = 82;
  for (let row = 0; row < 14; row++) {
    for (let col = 0; col < 14; col++) {
      const corner =
        (row < 4 && col < 4) ||
        (row < 4 && col > 9) ||
        (row > 9 && col < 4);
      const pattern = corner
        ? row === 0 || row === 3 || col === 0 || col === 3 || row === 10 || row === 13 || col === 10 || col === 13 || ((row === 1 || row === 2 || row === 11 || row === 12) && (col === 1 || col === 2 || col === 11 || col === 12))
        : ((row * 7 + col * 11 + row * col) % 3 === 0);
      if (pattern) {
        qctx.fillRect(startX + col * cell, startY + row * cell, cell - 1, cell - 1);
      }
    }
  }
  qctx.fillStyle = '#0066CC';
  qctx.font = 'bold 16px sans-serif';
  qctx.fillText('PAUSE · VERIFY · PAY', 128, 286);
  const posterQr = finalizeTexture(qc, maxAnisotropy);

  // 3. Tea Stall Signboard
  const [tc, tctx] = makeCanvas(512, 128);
  tctx.fillStyle = '#7c2d12';
  tctx.fillRect(0, 0, 512, 128);
  tctx.strokeStyle = '#fbbf24';
  tctx.lineWidth = 8;
  tctx.strokeRect(8, 8, 496, 112);
  tctx.fillStyle = '#fef3c7';
  tctx.font = 'bold 48px sans-serif';
  tctx.textAlign = 'center';
  tctx.fillText('CHAI & STORIES', 256, 78);
  const teaSign = finalizeTexture(tc, maxAnisotropy);

  // 4. Kirana Store Signboard
  const [kc, kctx] = makeCanvas(512, 128);
  kctx.fillStyle = '#002D62';
  kctx.fillRect(0, 0, 512, 128);
  kctx.fillStyle = '#00B9F5';
  kctx.fillRect(0, 108, 512, 20);
  kctx.fillStyle = '#ffffff';
  kctx.font = 'bold 44px sans-serif';
  kctx.textAlign = 'center';
  kctx.fillText('VERIFIED KIRANA', 256, 74);
  const shopSignKirana = finalizeTexture(kc, maxAnisotropy);

  // 5. Digital Payments Banner Sign
  const [sc, sctx] = makeCanvas(512, 128);
  sctx.fillStyle = '#0f172a';
  sctx.fillRect(0, 0, 512, 128);
  sctx.strokeStyle = '#62CFFF';
  sctx.lineWidth = 6;
  sctx.strokeRect(8, 8, 496, 112);
  sctx.fillStyle = '#62CFFF';
  sctx.font = 'bold 38px sans-serif';
  sctx.textAlign = 'center';
  sctx.fillText('THINK BEFORE YOU PAY', 256, 76);
  const shopSignChai = finalizeTexture(sc, maxAnisotropy);

  // 6. Warm Illuminated Building Window Grid
  const [wc, wctx] = makeCanvas(256, 512);
  wctx.fillStyle = '#1e293b';
  wctx.fillRect(0, 0, 256, 512);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 3; c++) {
      const lit = (r * 3 + c * 5) % 3 !== 0;
      wctx.fillStyle = lit ? (r % 2 === 0 ? '#fde68a' : '#7dd3fc') : '#0f172a';
      wctx.fillRect(26 + c * 74, 34 + r * 78, 52, 46);
      wctx.strokeStyle = '#334155';
      wctx.lineWidth = 3;
      wctx.strokeRect(26 + c * 74, 34 + r * 78, 52, 46);
    }
  }
  const windowFacade = finalizeTexture(wc, maxAnisotropy);

  return {
    road,
    posterQr,
    teaSign,
    shopSignKirana,
    shopSignChai,
    windowFacade,
    dispose: () => {
      road.dispose();
      posterQr.dispose();
      teaSign.dispose();
      shopSignKirana.dispose();
      shopSignChai.dispose();
      windowFacade.dispose();
    },
  };
}
