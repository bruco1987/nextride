// Little drawings for the lens (PNG, 16 greys): the vehicle and the big
// "leave in" number. Keys: "<icon>|<value>|<label>", e.g. "bus|4|LEAVE IN".

import { PICTURE } from './screen';

export interface Palette { bg: string; fg: string; dim: string }
export const GLASSES: Palette = { bg: '#000', fg: '#fff', dim: '#777' };
export const LENS: Palette = { bg: '#000', fg: '#5dff8f', dim: '#1f7a3e' };

export const PIC_W = PICTURE.width;
export const PIC_H = PICTURE.height;

export type Icon = 'bus' | 'tram' | 'metro' | 'train' | 'ferry' | 'other' | 'pin' | 'off';

export function pictureKey(icon: Icon, value: string, label: string): string {
  return `${icon}|${value}|${label}`;
}

type G = CanvasRenderingContext2D;

function rr(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

function drawIcon(g: G, icon: Icon, x: number, y: number, p: Palette) {
  // Icons live in a 60×60 box at (x, y).
  g.strokeStyle = p.fg;
  g.fillStyle = p.fg;
  g.lineWidth = 4;
  switch (icon) {
    case 'bus':
      rr(g, x + 6, y + 6, 48, 42, 8); g.stroke();
      g.fillRect(x + 12, y + 14, 36, 14);
      g.beginPath(); g.arc(x + 17, y + 52, 5, 0, Math.PI * 2); g.arc(x + 43, y + 52, 5, 0, Math.PI * 2); g.fill();
      break;
    case 'tram':
      g.beginPath(); g.moveTo(x + 22, y + 2); g.lineTo(x + 30, y + 10); g.lineTo(x + 38, y + 2); g.stroke();
      rr(g, x + 10, y + 12, 40, 38, 8); g.stroke();
      g.fillRect(x + 16, y + 19, 28, 12);
      g.beginPath(); g.moveTo(x + 8, y + 58); g.lineTo(x + 52, y + 58); g.stroke();
      g.beginPath(); g.arc(x + 20, y + 50, 3, 0, Math.PI * 2); g.arc(x + 40, y + 50, 3, 0, Math.PI * 2); g.fill();
      break;
    case 'metro':
      g.beginPath(); g.arc(x + 30, y + 30, 27, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 6;
      g.beginPath(); g.moveTo(x + 16, y + 44); g.lineTo(x + 16, y + 17); g.lineTo(x + 30, y + 34); g.lineTo(x + 44, y + 17); g.lineTo(x + 44, y + 44); g.stroke();
      break;
    case 'train':
      rr(g, x + 10, y + 4, 40, 44, 14); g.stroke();
      g.fillRect(x + 16, y + 12, 28, 12);
      g.beginPath(); g.arc(x + 20, y + 36, 3, 0, Math.PI * 2); g.arc(x + 40, y + 36, 3, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.moveTo(x + 18, y + 48); g.lineTo(x + 10, y + 59); g.moveTo(x + 42, y + 48); g.lineTo(x + 50, y + 59); g.stroke();
      break;
    case 'ferry':
      g.beginPath(); g.moveTo(x + 4, y + 30); g.lineTo(x + 56, y + 30); g.lineTo(x + 48, y + 44); g.lineTo(x + 12, y + 44); g.closePath(); g.fill();
      g.fillRect(x + 18, y + 16, 22, 12);
      g.beginPath(); g.moveTo(x + 2, y + 54);
      for (let i = 0; i < 4; i++) g.quadraticCurveTo(x + 9 + i * 14, y + 48, x + 16 + i * 14, y + 54);
      g.stroke();
      break;
    case 'pin':
      g.beginPath(); g.arc(x + 30, y + 22, 17, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(x + 30, y + 56); g.closePath(); g.stroke();
      g.beginPath(); g.arc(x + 30, y + 22, 6, 0, Math.PI * 2); g.fill();
      break;
    case 'off':
      for (const r of [10, 22, 34]) { g.beginPath(); g.arc(x + 30, y + 50, r, Math.PI * 1.2, Math.PI * 1.8); g.stroke(); }
      g.lineWidth = 5; g.beginPath(); g.moveTo(x + 8, y + 6); g.lineTo(x + 52, y + 56); g.stroke();
      break;
    default:
      g.beginPath(); g.arc(x + 30, y + 30, 25, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.arc(x + 30, y + 30, 8, 0, Math.PI * 2); g.fill();
  }
}

export function drawPicture(key: string, p: Palette, canvas: HTMLCanvasElement = document.createElement('canvas')): HTMLCanvasElement {
  canvas.width = PIC_W;
  canvas.height = PIC_H;
  const g = canvas.getContext('2d')!;
  g.fillStyle = p.bg;
  g.fillRect(0, 0, PIC_W, PIC_H);
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const [icon, value = '', label = ''] = key.split('|') as [Icon, string, string];
  g.fillStyle = p.fg;
  g.textBaseline = 'middle';
  if (label) {
    g.textAlign = 'center';
    g.font = 'bold 20px sans-serif';
    g.fillText(label, PIC_W / 2, 14);
  }
  const big = /^\d+$/.test(value);
  if (!value || value === '-') {
    // Icon alone, centred.
    drawIcon(g, icon, PIC_W / 2 - 30, 44, p);
    if (value === '-') { g.textAlign = 'center'; g.font = 'bold 30px sans-serif'; g.fillText('–', PIC_W / 2, 122); }
    return canvas;
  }
  drawIcon(g, icon, 4, 46, p);
  g.textAlign = 'center';
  const cx = 70 + (PIC_W - 70) / 2;
  if (big) {
    g.font = `bold ${value.length > 2 ? 52 : 70}px sans-serif`;
    g.fillText(value, cx, 74);
    g.font = 'bold 22px sans-serif';
    g.fillText('min', cx, 120);
  } else {
    // A word (GO!, …) or a clock time.
    g.font = `bold ${value.length > 4 ? 30 : 44}px sans-serif`;
    g.fillText(value, cx, 80);
  }
  return canvas;
}

export async function picturePng(key: string): Promise<Uint8Array> {
  const canvas = drawPicture(key, GLASSES);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Cannot draw');
  return new Uint8Array(await blob.arrayBuffer());
}
