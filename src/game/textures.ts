import * as THREE from 'three';
import { WorldId } from './types';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.5)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.22)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createTrackTexture(world: WorldId, anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512, 512);

  if (world === 'foodStreet') {
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 512);
    // Warm sidewalk curbs
    ctx.fillStyle = '#fde68a';
    ctx.fillRect(0, 0, 26, 512);
    ctx.fillRect(486, 0, 26, 512);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(167, 0, 6, 512);
    ctx.fillRect(339, 0, 6, 512);
  } else if (world === 'cityMarket') {
    ctx.fillStyle = '#475569';
    ctx.fillRect(0, 0, 512, 512);
    // Cobblestone tile hints
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.08)';
      ctx.fillRect(26, y, 460, 28);
    }
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(0, 0, 24, 512);
    ctx.fillRect(488, 0, 24, 512);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(167, 0, 6, 512);
    ctx.fillRect(339, 0, 6, 512);
  } else if (world === 'beachside') {
    // Sunny wooden boardwalk planks
    ctx.fillStyle = '#d97706';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 24) {
      ctx.fillStyle = y % 48 === 0 ? '#b45309' : '#f59e0b';
      ctx.fillRect(20, y, 472, 20);
    }
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(0, 0, 22, 512);
    ctx.fillRect(490, 0, 22, 512);
    ctx.fillStyle = '#22d3ee';
    ctx.fillRect(167, 0, 6, 512);
    ctx.fillRect(339, 0, 6, 512);
  } else if (world === 'candyTown') {
    // Pastel strawberry & cream candy road
    ctx.fillStyle = '#fbcfe8';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      ctx.fillStyle = y % 128 === 0 ? '#f9a8d4' : '#fce7f3';
      ctx.fillRect(24, y, 464, 64);
    }
    // Candy cane curbs
    for (let y = 0; y < 512; y += 32) {
      ctx.fillStyle = y % 64 === 0 ? '#ec4899' : '#ffffff';
      ctx.fillRect(0, y, 22, 32);
      ctx.fillRect(490, y, 22, 32);
    }
    ctx.fillStyle = '#a855f7';
    ctx.fillRect(167, 0, 6, 512);
    ctx.fillRect(339, 0, 6, 512);
  } else {
    // Night Food Festival
    ctx.fillStyle = '#1e1b4b';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 18, 512);
    ctx.fillRect(494, 0, 18, 512);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(167, 0, 6, 512);
    ctx.fillRect(339, 0, 6, 512);
  }

  // Crisp dashed lane center stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (const cx of [84, 256, 428]) {
    for (let y = 20; y < 512; y += 128) {
      ctx.fillRect(cx - 4, y, 8, 56);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 3);
  tex.anisotropy = anisotropy;
  return tex;
}

export function createCrateTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  ctx.fillStyle = '#d99b52';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#925e26';
  ctx.lineWidth = 16;
  ctx.strokeRect(8, 8, 240, 240);
  // Tape & food sticker
  ctx.fillStyle = '#fde68a';
  ctx.fillRect(108, 0, 40, 256);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(44, 48, 72, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createCheckeredTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128, 128);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#ef4444' : '#ffffff';
      ctx.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createHazardStripeTexture(anisotropy: number): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 128);
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#1e293b';
  for (let x = -128; x < 384; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + 24, 0);
    ctx.lineTo(x + 88, 128);
    ctx.lineTo(x + 64, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = anisotropy;
  return tex;
}

export function createFestiveArchTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256, 256);
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.7)');
  grad.addColorStop(0.5, 'rgba(251, 191, 36, 0.38)');
  grad.addColorStop(1, 'rgba(244, 114, 182, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
