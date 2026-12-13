import * as THREE from 'three';
import type { ThemeId } from './config';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  /** CSS 背景渐变 */
  bgGradient: string;
  /** 浏览器 theme-color */
  metaColor: string;
  /** UI 强调色 */
  accentHex: string;
  /** 粒子主色 A / B / 装饰色 / 流光丝带色 */
  primaryA: THREE.Color;
  primaryB: THREE.Color;
  ornament: THREE.Color;
  ribbon: THREE.Color;
  /** 顶星与礼物盒颜色 */
  starColor: THREE.Color;
  giftBox: THREE.Color;
  giftRibbon: THREE.Color;
  /** 雪花着色 */
  snowTint: THREE.Color;
}

export const THEMES: Record<ThemeId, ThemePalette> = {
  gold: {
    id: 'gold',
    name: '暗夜流金',
    bgGradient: 'radial-gradient(ellipse at 50% 42%, #131d3d 0%, #070d20 55%, #02040a 100%)',
    metaColor: '#040714',
    accentHex: '#f5c25b',
    primaryA: new THREE.Color('#fff2c6'),
    primaryB: new THREE.Color('#eba634'),
    ornament: new THREE.Color('#ff3b5c'),
    ribbon: new THREE.Color('#ffe599'),
    starColor: new THREE.Color('#fff4cc'),
    giftBox: new THREE.Color('#d62845'),
    giftRibbon: new THREE.Color('#ffd166'),
    snowTint: new THREE.Color('#eef4ff')
  },
  aurora: {
    id: 'aurora',
    name: '梦幻极光',
    bgGradient: 'radial-gradient(ellipse at 50% 38%, #25174a 0%, #110d2b 55%, #060514 100%)',
    metaColor: '#0c0824',
    accentHex: '#f49ae0',
    primaryA: new THREE.Color('#7ee8fa'),
    primaryB: new THREE.Color('#f99bd5'),
    ornament: new THREE.Color('#ffffff'),
    ribbon: new THREE.Color('#d8b4fe'),
    starColor: new THREE.Color('#e0f7ff'),
    giftBox: new THREE.Color('#a855f7'),
    giftRibbon: new THREE.Color('#fbcfe8'),
    snowTint: new THREE.Color('#f5f0ff')
  },
  emerald: {
    id: 'emerald',
    name: '翠绿童话',
    bgGradient: 'radial-gradient(ellipse at 50% 42%, #0e3326 0%, #061c15 55%, #020b08 100%)',
    metaColor: '#03120d',
    accentHex: '#34d399',
    primaryA: new THREE.Color('#4ade80'),
    primaryB: new THREE.Color('#0ea572'),
    ornament: new THREE.Color('#ff4757'),
    ribbon: new THREE.Color('#ffd166'),
    starColor: new THREE.Color('#fff5c0'),
    giftBox: new THREE.Color('#e63946'),
    giftRibbon: new THREE.Color('#ffd166'),
    snowTint: new THREE.Color('#ecfdf5')
  }
};
