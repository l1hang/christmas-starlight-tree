import * as THREE from 'three';
import type { PhotoItem } from './config';

export interface ResolvedPhoto {
  item: PhotoItem;
  previewUrl: string;
}

/**
 * 3D 拍立得合照星河管理器
 * - 在「回忆星河」形态下优雅浮现并环绕旋转
 * - 支持真实照片加载（自动居中裁剪成拍立得比例，不拉伸变形）
 * - 未放照片时自动生成高级感浪漫占位卡片
 */
export class PhotoWall {
  public readonly group = new THREE.Group();
  private readonly meshes: THREE.Mesh[] = [];
  private readonly resolvedMap = new Map<THREE.Object3D, ResolvedPhoto>();
  private visibility = 0;

  constructor(photos: PhotoItem[]) {
    const count = Math.max(photos.length, 1);
    const radius = 3.55;

    photos.forEach((item, index) => {
      const angle = (index / count) * Math.PI * 2;
      const yOffset = Math.sin(index * 1.65) * 0.85;

      // 先用精美占位卡片生成初始纹理，保证首屏零等待
      const placeholderCanvas = this.createPolaroidCanvas(item, null);
      const placeholderDataUrl = placeholderCanvas.toDataURL('image/png');
      const texture = new THREE.CanvasTexture(placeholderCanvas);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.needsUpdate = true;

      const geo = new THREE.PlaneGeometry(1.42, 1.78);
      const mat = new THREE.MeshBasicMaterial({
        map: texture,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(Math.cos(angle) * radius, yOffset, Math.sin(angle) * radius);
      mesh.lookAt(0, yOffset * 0.3, 0);
      mesh.rotateY(Math.PI); // 朝向外侧方便观赏
      mesh.userData = {
        baseY: yOffset,
        phase: index * 1.15
      };

      const resolved: ResolvedPhoto = {
        item,
        previewUrl: placeholderDataUrl
      };
      this.resolvedMap.set(mesh, resolved);

      // 若配置了真实照片路径，后台静默懒加载并无缝替换纹理
      if (item.url && item.url.trim().length > 0) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const updatedCanvas = this.createPolaroidCanvas(item, img);
          texture.image = updatedCanvas;
          texture.needsUpdate = true;
          resolved.previewUrl = item.url;
        };
        img.src = item.url;
      }

      this.meshes.push(mesh);
      this.group.add(mesh);
    });

    this.group.visible = false;
  }

  public getInteractableMeshes(): THREE.Object3D[] {
    return this.visibility > 0.35 ? this.meshes : [];
  }

  public getResolvedPhoto(obj: THREE.Object3D): ResolvedPhoto | undefined {
    return this.resolvedMap.get(obj);
  }

  public update(time: number, dt: number, targetVisible: boolean): void {
    const target = targetVisible ? 1 : 0;
    this.visibility += (target - this.visibility) * Math.min(1, dt * 3.2);
    this.group.visible = this.visibility > 0.01;
    if (!this.group.visible) return;

    this.group.rotation.y += dt * 0.16;
    const scale = 0.72 + 0.28 * this.visibility;

    for (const mesh of this.meshes) {
      const mat = mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = this.visibility * 0.96;
      mesh.scale.setScalar(scale);
      mesh.position.y = mesh.userData.baseY + Math.sin(time * 1.1 + mesh.userData.phase) * 0.12;
    }
  }

  private createPolaroidCanvas(item: PhotoItem, img: HTMLImageElement | null): HTMLCanvasElement {
    const w = 420;
    const h = 526;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    // 拍立得暖白外框
    ctx.fillStyle = '#fdfbf7';
    this.roundRect(ctx, 0, 0, w, h, 24);
    ctx.fill();

    // 照片内框区域
    const pad = 24;
    const imgW = w - pad * 2;
    const imgH = 382;

    ctx.save();
    this.roundRect(ctx, pad, pad, imgW, imgH, 12);
    ctx.clip();

    if (img) {
      // 自动居中 cover 裁剪，防止变形
      const imgRatio = img.width / img.height;
      const boxRatio = imgW / imgH;
      let sx = 0;
      let sy = 0;
      let sw = img.width;
      let sh = img.height;
      if (imgRatio > boxRatio) {
        sw = img.height * boxRatio;
        sx = (img.width - sw) / 2;
      } else {
        sh = img.width / boxRatio;
        sy = (img.height - sh) / 2;
      }
      ctx.drawImage(img, sx, sy, sw, sh, pad, pad, imgW, imgH);
    } else {
      // 精美占位星空卡片
      const accent = item.placeholderAccent || '#f5b841';
      const bg = ctx.createLinearGradient(pad, pad, pad + imgW, pad + imgH);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.55, '#1e1b4b');
      bg.addColorStop(1, '#090d1f');
      ctx.fillStyle = bg;
      ctx.fillRect(pad, pad, imgW, imgH);

      // 柔和主题光晕
      const glow = ctx.createRadialGradient(
        w * 0.5,
        pad + imgH * 0.45,
        12,
        w * 0.5,
        pad + imgH * 0.45,
        imgW * 0.6
      );
      glow.addColorStop(0, accent + '66');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(pad, pad, imgW, imgH);

      // 点缀星辰
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      for (let i = 0; i < 24; i++) {
        const px = pad + ((i * 73) % imgW);
        const py = pad + ((i * 137) % imgH);
        const r = 1 + (i % 3) * 0.7;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 中央发光星芒图标与提示
      ctx.fillStyle = '#ffffff';
      ctx.font = '46px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('✦', w / 2, pad + imgH * 0.46);

      ctx.fillStyle = 'rgba(255,255,255,0.78)';
      ctx.font = '500 18px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('预留给我们的合照', w / 2, pad + imgH * 0.6);

      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.font = '14px -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('点击可放大查看', w / 2, pad + imgH * 0.68);
    }
    ctx.restore();

    // 拍立得底部文字
    ctx.fillStyle = '#1f2430';
    ctx.font = '600 22px -apple-system, BlinkMacSystemFont, PingFang SC, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(item.title, w / 2, pad + imgH + 48);

    ctx.fillStyle = '#757b8a';
    ctx.font = '15px -apple-system, BlinkMacSystemFont, PingFang SC, sans-serif';
    ctx.fillText(item.date, w / 2, pad + imgH + 78);

    return canvas;
  }

  private roundRect(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    r: number
  ): void {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}
