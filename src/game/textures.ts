import * as THREE from 'three';

function configureRepeatTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
  isColor: boolean
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createGrassTextures(anisotropy: number) {
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = 256;
  colorCanvas.height = 256;
  const ctx = colorCanvas.getContext('2d')!;

  ctx.fillStyle = '#4f9c38';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle organic turf variation & blades
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const shade = i % 3 === 0 ? '#5bb342' : i % 3 === 1 ? '#42872d' : '#65bf49';
    ctx.fillStyle = shade;
    ctx.fillRect(x, y, 3, 5);
  }

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 256;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 1600; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    bCtx.fillStyle = i % 2 === 0 ? '#a8a8a8' : '#585858';
    bCtx.fillRect(x, y, 3, 5);
  }

  return {
    map: configureRepeatTexture(colorCanvas, 22, 22, anisotropy, true),
    bumpMap: configureRepeatTexture(bumpCanvas, 22, 22, anisotropy, false),
  };
}

export function createAsphaltTextures(anisotropy: number) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#2d333b';
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 1800; i++) {
    const x = (i * 53) % 256;
    const y = (i * 97) % 256;
    ctx.fillStyle = i % 2 === 0 ? '#373e47' : '#23282f';
    ctx.fillRect(x, y, 2, 2);
  }

  // Subtle dashed road line
  ctx.fillStyle = '#d4d4d8';
  ctx.fillRect(124, 16, 8, 56);
  ctx.fillRect(124, 144, 8, 56);

  return {
    map: configureRepeatTexture(canvas, 14, 14, anisotropy, true),
  };
}

export function createBuildingFacadeTexture(anisotropy: number, baseColor: string, windowTint: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal floor bands
  ctx.fillStyle = 'rgba(0,0,0,0.14)';
  for (let y = 0; y < 256; y += 64) {
    ctx.fillRect(0, y, 256, 6);
  }

  // Grid of windows
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const wx = 16 + col * 60;
      const wy = 14 + row * 64;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(wx - 2, wy - 2, 36, 40);
      ctx.fillStyle = (row + col) % 3 === 0 ? '#fde68a' : windowTint;
      ctx.fillRect(wx, wy, 32, 36);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(wx + 2, wy + 2, 10, 32);
    }
  }

  return configureRepeatTexture(canvas, 2, 3, anisotropy, true);
}

export function createWoodPlankTexture(anisotropy: number, tint = '#a16227') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = tint;
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = 'rgba(0,0,0,0.24)';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(0, y + 4, 256, 4);
  }
  return configureRepeatTexture(canvas, 3, 3, anisotropy, true);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
