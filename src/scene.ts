import * as THREE from 'three';
import { SITE_CONFIG, type ThemeId } from './config';
import { THEMES, type ThemePalette } from './themes';
import {
  FIREWORK_FRAGMENT_SHADER,
  FIREWORK_VERTEX_SHADER,
  SNOW_FRAGMENT_SHADER,
  SNOW_VERTEX_SHADER,
  TREE_FRAGMENT_SHADER,
  TREE_VERTEX_SHADER
} from './shaders';
import { PhotoWall, type ResolvedPhoto } from './photoWall';

export type SceneMode = 'tree' | 'heart' | 'gallery';

interface FireworkBurst {
  points: THREE.Points;
  material: THREE.ShaderMaterial;
  age: number;
  duration: number;
}

export interface SceneCallbacks {
  onGiftClick: () => void;
  onPhotoClick: (photo: ResolvedPhoto) => void;
}

export class ChristmasScene {
  private readonly container: HTMLElement;
  private readonly callbacks: SceneCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.PerspectiveCamera;
  private readonly mainGroup = new THREE.Group();
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNDC = new THREE.Vector2();

  private readonly treeMaterial: THREE.ShaderMaterial;
  private readonly snowMaterial: THREE.ShaderMaterial;
  private readonly starGroup: THREE.Group;
  private readonly starMaterial: THREE.MeshBasicMaterial;
  private readonly starHaloMaterial: THREE.SpriteMaterial;
  private readonly giftGroup: THREE.Group;
  private readonly giftBoxMat: THREE.MeshStandardMaterial;
  private readonly giftRibbonMat: THREE.MeshStandardMaterial;
  private readonly photoWall: PhotoWall;
  private readonly fireworks: FireworkBurst[] = [];

  private currentTheme: ThemePalette;
  private targetTheme: ThemePalette;
  private mode: SceneMode = 'tree';
  private assembled = false;
  private assembleProgress = 0;

  // 触控与视角控制状态
  private rotY = 0;
  private rotX = 0.06;
  private velY = 0;
  private targetCameraZ = 9.4;
  private cameraZ = 10.6;
  private isDragging = false;
  private pointerDownPos = { x: 0, y: 0 };
  private lastPointerPos = { x: 0, y: 0 };
  private pinchStartDist = 0;
  private pinchStartZ = 9.4;
  private activePointers = new Map<number, { x: number; y: number }>();

  private clock = new THREE.Clock();
  private rafId = 0;

  constructor(container: HTMLElement, initialTheme: ThemeId, callbacks: SceneCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.currentTheme = this.clonePalette(THEMES[initialTheme]);
    this.targetTheme = THEMES[initialTheme];

    // 1. 渲染器（移动端像素比上限 2，兼顾高清与省电）
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(this.renderer.domElement);

    // 2. 场景与相机
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      46,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );
    this.camera.position.set(0, 0.35, this.cameraZ);

    // 柔和环境光与点光源（照亮 3D 礼物盒）
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const keyLight = new THREE.PointLight(0xffe6b3, 2.2, 20);
    keyLight.position.set(3, 5, 6);
    this.scene.add(keyLight);

    this.scene.add(this.mainGroup);

    // 3. 构建主粒子圣诞树 / 爱心 / 星河系统
    const isMobile = window.innerWidth < 768;
    const { points, material } = this.createMainParticles(isMobile ? 12500 : 16500);
    this.treeMaterial = material;
    this.mainGroup.add(points);

    // 4. 构建树顶发光八芒星
    const starBundle = this.createTopStar();
    this.starGroup = starBundle.group;
    this.starMaterial = starBundle.coreMat;
    this.starHaloMaterial = starBundle.haloMat;
    this.mainGroup.add(this.starGroup);

    // 5. 构建树下可点击发光礼物盒
    const giftBundle = this.createGiftBox();
    this.giftGroup = giftBundle.group;
    this.giftBoxMat = giftBundle.boxMat;
    this.giftRibbonMat = giftBundle.ribbonMat;
    this.mainGroup.add(this.giftGroup);

    // 6. 构建 3D 拍立得合照星河
    this.photoWall = new PhotoWall(SITE_CONFIG.photos);
    this.mainGroup.add(this.photoWall.group);

    // 7. 构建 3D 景深飘雪
    const snowBundle = this.createSnow(isMobile ? 850 : 1200);
    this.snowMaterial = snowBundle.material;
    this.scene.add(snowBundle.points);

    this.bindEvents();
    this.animate();
  }

  public startAssemble(): void {
    this.assembled = true;
    this.targetCameraZ = 9.0;
  }

  public setMode(mode: SceneMode): void {
    this.mode = mode;
    this.targetCameraZ = mode === 'gallery' ? 10.2 : 9.0;
  }

  public setTheme(themeId: ThemeId): void {
    this.targetTheme = THEMES[themeId];
  }

  public spawnFireworkAtCenter(): void {
    const x = (Math.random() - 0.5) * 3.4;
    const y = 1.2 + Math.random() * 1.8;
    const z = (Math.random() - 0.5) * 2.0;
    this.spawnFirework(new THREE.Vector3(x, y, z));
  }

  private clonePalette(p: ThemePalette): ThemePalette {
    return {
      ...p,
      primaryA: p.primaryA.clone(),
      primaryB: p.primaryB.clone(),
      ornament: p.ornament.clone(),
      ribbon: p.ribbon.clone(),
      starColor: p.starColor.clone(),
      giftBox: p.giftBox.clone(),
      giftRibbon: p.giftRibbon.clone(),
      snowTint: p.snowTint.clone()
    };
  }

  private createMainParticles(totalCount: number): {
    points: THREE.Points;
    material: THREE.ShaderMaterial;
  } {
    const treePos = new Float32Array(totalCount * 3);
    const scatterPos = new Float32Array(totalCount * 3);
    const heartPos = new Float32Array(totalCount * 3);
    const galaxyPos = new Float32Array(totalCount * 3);
    const sizes = new Float32Array(totalCount);
    const phases = new Float32Array(totalCount);
    const speeds = new Float32Array(totalCount);
    const roles = new Float32Array(totalCount);
    const colorMix = new Float32Array(totalCount);

    const ribbonCount = Math.floor(totalCount * 0.14);
    const ringCount = Math.floor(totalCount * 0.08);
    const bodyCount = totalCount - ribbonCount - ringCount;

    for (let i = 0; i < totalCount; i++) {
      const i3 = i * 3;
      let tx = 0;
      let ty = 0;
      let tz = 0;
      let role = 0;
      let size = 2.6;

      if (i < bodyCount) {
        // 多层黄金螺旋圣诞树树身
        const t = Math.pow(Math.random(), 0.78); // 底部粒子更饱满，顶部渐收
        const height = 5.6;
        ty = -2.65 + t * height;
        const layerWave = 1.0 + 0.12 * Math.sin(t * Math.PI * 12.0);
        const maxR = (1.0 - t) * 2.28 * layerWave;
        const spiralAngle = t * Math.PI * 22.0 + Math.random() * Math.PI * 2.0;
        const r = maxR * (0.28 + 0.72 * Math.sqrt(Math.random()));

        tx = Math.cos(spiralAngle) * r;
        tz = Math.sin(spiralAngle) * r;

        const isOrnament = Math.random() < 0.11 && r > maxR * 0.65;
        role = isOrnament ? 1 : 0;
        size = isOrnament ? 4.8 + Math.random() * 2.6 : 1.9 + Math.random() * 2.4;
      } else if (i < bodyCount + ribbonCount) {
        // 环绕树身的流光丝带
        const k = (i - bodyCount) / ribbonCount;
        ty = -2.55 + k * 5.35;
        const r = (1.0 - k) * 2.42 + 0.12;
        const angle = k * Math.PI * 9.5 + (Math.random() - 0.5) * 0.16;
        tx = Math.cos(angle) * r;
        tz = Math.sin(angle) * r;
        ty += (Math.random() - 0.5) * 0.12;
        role = 2;
        size = 3.2 + Math.random() * 1.8;
      } else {
        // 树底星光环
        const k = (i - bodyCount - ribbonCount) / ringCount;
        const angle = k * Math.PI * 2.0 + Math.random() * 0.2;
        const r = 1.6 + Math.random() * 2.1;
        tx = Math.cos(angle) * r;
        tz = Math.sin(angle) * r;
        ty = -2.85 + (Math.random() - 0.5) * 0.16;
        role = 3;
        size = 1.8 + Math.random() * 1.8;
      }

      treePos[i3] = tx;
      treePos[i3 + 1] = ty;
      treePos[i3 + 2] = tz;

      // 启幕前漫天星海位置
      const sr = 5.0 + Math.random() * 9.0;
      const stheta = Math.random() * Math.PI * 2;
      const sphi = Math.acos(2 * Math.random() - 1);
      scatterPos[i3] = sr * Math.sin(sphi) * Math.cos(stheta);
      scatterPos[i3 + 1] = sr * Math.cos(sphi);
      scatterPos[i3 + 2] = sr * Math.sin(sphi) * Math.sin(stheta);

      // 形态 2：立体 3D 星空爱心
      const u = Math.random() * Math.PI * 2;
      const fill = Math.pow(Math.random(), 0.42);
      const heartScale = 0.145 * fill;
      const hx = 16 * Math.pow(Math.sin(u), 3) * heartScale;
      const hy =
        (13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u)) *
          heartScale +
        0.35;
      const maxThickness = 1.05 * Math.sqrt(Math.max(0.05, 1.0 - fill * fill * 0.65));
      const hz = (Math.random() - 0.5) * 2.0 * maxThickness;

      heartPos[i3] = hx;
      heartPos[i3 + 1] = hy;
      heartPos[i3 + 2] = hz;

      // 形态 3：环绕回忆星河（留出中央与轨道给拍立得照片）
      const arm = i % 3;
      const gr = 1.4 + Math.pow(Math.random(), 0.7) * 5.6;
      const gAngle = gr * 1.15 + (arm * Math.PI * 2) / 3 + (Math.random() - 0.5) * 0.65;
      galaxyPos[i3] = Math.cos(gAngle) * gr;
      galaxyPos[i3 + 1] = (Math.random() - 0.5) * (1.8 / (0.6 + gr * 0.25));
      galaxyPos[i3 + 2] = Math.sin(gAngle) * gr;

      sizes[i] = size;
      phases[i] = Math.random() * Math.PI * 2;
      speeds[i] = 1.1 + Math.random() * 1.9;
      roles[i] = role;
      colorMix[i] = Math.random();
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(treePos, 3));
    geometry.setAttribute('aPosScatter', new THREE.BufferAttribute(scatterPos, 3));
    geometry.setAttribute('aPosHeart', new THREE.BufferAttribute(heartPos, 3));
    geometry.setAttribute('aPosGalaxy', new THREE.BufferAttribute(galaxyPos, 3));
    geometry.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geometry.setAttribute('aRole', new THREE.BufferAttribute(roles, 1));
    geometry.setAttribute('aColorMix', new THREE.BufferAttribute(colorMix, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: TREE_VERTEX_SHADER,
      fragmentShader: TREE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uAssemble: { value: 0 },
        uWeightTree: { value: 1 },
        uWeightHeart: { value: 0 },
        uWeightGalaxy: { value: 0 },
        uPrimaryA: { value: this.currentTheme.primaryA.clone() },
        uPrimaryB: { value: this.currentTheme.primaryB.clone() },
        uOrnament: { value: this.currentTheme.ornament.clone() },
        uRibbon: { value: this.currentTheme.ribbon.clone() }
      }
    });

    return { points: new THREE.Points(geometry, material), material };
  }

  private createTopStar(): {
    group: THREE.Group;
    coreMat: THREE.MeshBasicMaterial;
    haloMat: THREE.SpriteMaterial;
  } {
    const group = new THREE.Group();
    group.position.set(0, 3.16, 0);

    // 立体八面体星核
    const coreGeo = new THREE.OctahedronGeometry(0.24, 0);
    const coreMat = new THREE.MeshBasicMaterial({
      color: this.currentTheme.starColor.clone(),
      transparent: true,
      opacity: 0
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    // 发光八芒星 Halo Sprite
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 256;
    haloCanvas.height = 256;
    const ctx = haloCanvas.getContext('2d')!;
    const cx = 128;
    const cy = 128;

    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 120);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.22, 'rgba(255,244,200,0.85)');
    grad.addColorStop(0.55, 'rgba(255,210,120,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    // 绘制十字长星芒
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    for (let k = 0; k < 2; k++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((k * Math.PI) / 4);
      const len = k === 0 ? 115 : 68;
      const wid = k === 0 ? 10 : 7;
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(wid, -wid);
      ctx.lineTo(len, 0);
      ctx.lineTo(wid, wid);
      ctx.lineTo(0, len);
      ctx.lineTo(-wid, wid);
      ctx.lineTo(-len, 0);
      ctx.lineTo(-wid, -wid);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    const haloTex = new THREE.CanvasTexture(haloCanvas);
    const haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      color: this.currentTheme.starColor.clone(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const halo = new THREE.Sprite(haloMat);
    halo.scale.set(1.9, 1.9, 1);
    group.add(halo);

    return { group, coreMat, haloMat };
  }

  private createGiftBox(): {
    group: THREE.Group;
    boxMat: THREE.MeshStandardMaterial;
    ribbonMat: THREE.MeshStandardMaterial;
  } {
    const group = new THREE.Group();
    group.position.set(1.42, -2.5, 1.15);

    const boxMat = new THREE.MeshStandardMaterial({
      color: this.currentTheme.giftBox.clone(),
      roughness: 0.35,
      metalness: 0.25,
      emissive: this.currentTheme.giftBox.clone(),
      emissiveIntensity: 0.28,
      transparent: true,
      opacity: 0
    });

    const ribbonMat = new THREE.MeshStandardMaterial({
      color: this.currentTheme.giftRibbon.clone(),
      roughness: 0.25,
      metalness: 0.5,
      emissive: this.currentTheme.giftRibbon.clone(),
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0
    });

    const box = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.52, 0.62), boxMat);
    const ribbon1 = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.54, 0.12), ribbonMat);
    const ribbon2 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.54, 0.66), ribbonMat);
    const bow1 = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 10, 20), ribbonMat);
    bow1.position.set(-0.09, 0.31, 0);
    bow1.rotation.y = 0.4;
    const bow2 = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 10, 20), ribbonMat);
    bow2.position.set(0.09, 0.31, 0);
    bow2.rotation.y = -0.4;

    group.add(box, ribbon1, ribbon2, bow1, bow2);
    return { group, boxMat, ribbonMat };
  }

  private createSnow(count: number): {
    points: THREE.Points;
    material: THREE.ShaderMaterial;
  } {
    const positions = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const speeds = new Float32Array(count);
    const drifts = new Float32Array(count);
    const phases = new Float32Array(count);

    const boundsY = 8.5;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 18;
      positions[i3 + 1] = (Math.random() - 0.5) * boundsY * 2;
      positions[i3 + 2] = (Math.random() - 0.5) * 16;
      sizes[i] = 1.8 + Math.random() * 3.6;
      speeds[i] = 0.45 + Math.random() * 0.95;
      drifts[i] = 0.25 + Math.random() * 0.65;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const material = new THREE.ShaderMaterial({
      vertexShader: SNOW_VERTEX_SHADER,
      fragmentShader: SNOW_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
        uBoundsY: { value: boundsY },
        uSnowTint: { value: this.currentTheme.snowTint.clone() }
      }
    });

    return { points: new THREE.Points(geo, material), material };
  }

  private spawnFirework(origin: THREE.Vector3): void {
    const count = 95;
    const positions = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    const palette = [
      this.currentTheme.primaryA,
      this.currentTheme.primaryB,
      this.currentTheme.ornament,
      this.currentTheme.ribbon
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = origin.x;
      positions[i3 + 1] = origin.y;
      positions[i3 + 2] = origin.z;

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const speed = 0.55 + Math.random() * 1.15;
      velocities[i3] = Math.sin(phi) * Math.cos(theta) * speed;
      velocities[i3 + 1] = Math.cos(phi) * speed;
      velocities[i3 + 2] = Math.sin(phi) * Math.sin(theta) * speed;

      const c = palette[i % palette.length];
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
      sizes[i] = 2.6 + Math.random() * 2.8;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aVelocity', new THREE.BufferAttribute(velocities, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: FIREWORK_VERTEX_SHADER,
      fragmentShader: FIREWORK_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uProgress: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) }
      }
    });

    const points = new THREE.Points(geo, mat);
    this.scene.add(points);
    this.fireworks.push({ points, material: mat, age: 0, duration: 1.45 });
  }

  private bindEvents(): void {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activePointers.size === 1) {
        this.isDragging = true;
        this.pointerDownPos = { x: e.clientX, y: e.clientY };
        this.lastPointerPos = { x: e.clientX, y: e.clientY };
      } else if (this.activePointers.size === 2) {
        this.isDragging = false;
        const pts = Array.from(this.activePointers.values());
        this.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.pinchStartZ = this.targetCameraZ;
      }
    });

    dom.addEventListener('pointermove', (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this.pinchStartDist > 10) {
          const ratio = this.pinchStartDist / Math.max(10, dist);
          this.targetCameraZ = THREE.MathUtils.clamp(this.pinchStartZ * ratio, 5.4, 14.5);
        }
        return;
      }

      if (!this.isDragging) return;
      const dx = e.clientX - this.lastPointerPos.x;
      const dy = e.clientY - this.lastPointerPos.y;
      this.lastPointerPos = { x: e.clientX, y: e.clientY };

      this.rotY += dx * 0.0085;
      this.velY = dx * 0.005;
      this.rotX = THREE.MathUtils.clamp(this.rotX + dy * 0.004, -0.35, 0.45);
    });

    const handlePointerEnd = (e: PointerEvent) => {
      const wasSingle = this.activePointers.size === 1;
      this.activePointers.delete(e.pointerId);

      if (wasSingle && this.isDragging) {
        this.isDragging = false;
        const moveDist = Math.hypot(
          e.clientX - this.pointerDownPos.x,
          e.clientY - this.pointerDownPos.y
        );
        if (moveDist < 9 && this.assembled) {
          this.handleTap(e.clientX, e.clientY);
        }
      }
    };

    dom.addEventListener('pointerup', handlePointerEnd);
    dom.addEventListener('pointercancel', handlePointerEnd);

    // 桌面端滚轮缩放
    dom.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.targetCameraZ = THREE.MathUtils.clamp(this.targetCameraZ + e.deltaY * 0.005, 5.4, 14.5);
      },
      { passive: false }
    );

    window.addEventListener('resize', () => {
      const w = this.container.clientWidth;
      const h = Math.max(1, this.container.clientHeight);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(w, h);
      this.treeMaterial.uniforms.uPixelRatio.value = dpr;
      this.snowMaterial.uniforms.uPixelRatio.value = dpr;
    });
  }

  private handleTap(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);

    // 1. 检测是否点击了回忆星河中的拍立得照片
    const photoMeshes = this.photoWall.getInteractableMeshes();
    if (photoMeshes.length > 0) {
      const photoHits = this.raycaster.intersectObjects(photoMeshes, false);
      if (photoHits.length > 0) {
        const resolved = this.photoWall.getResolvedPhoto(photoHits[0].object);
        if (resolved) {
          this.callbacks.onPhotoClick(resolved);
          return;
        }
      }
    }

    // 2. 检测是否点击了树下发光礼物盒
    if (this.mode === 'tree' && this.giftGroup.visible) {
      const giftHits = this.raycaster.intersectObject(this.giftGroup, true);
      if (giftHits.length > 0) {
        this.callbacks.onGiftClick();
        return;
      }
    }

    // 3. 点击夜空任意点：在指尖对应的 3D 位置绽放烟花
    const dir = new THREE.Vector3();
    this.raycaster.ray.direction.clone();
    dir.copy(this.raycaster.ray.direction).multiplyScalar(8.5);
    const burstPos = this.camera.position.clone().add(dir);
    this.spawnFirework(burstPos);
  }

  private animate = (): void => {
    this.rafId = requestAnimationFrame(this.animate);
    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.getElapsedTime();

    // 1. 启幕粒子汇聚进度
    if (this.assembled && this.assembleProgress < 1) {
      this.assembleProgress = Math.min(1, this.assembleProgress + dt * 0.52);
    }
    this.treeMaterial.uniforms.uAssemble.value = this.assembleProgress;
    this.treeMaterial.uniforms.uTime.value = elapsed;
    this.snowMaterial.uniforms.uTime.value = elapsed;

    // 2. 三形态权重平滑插值
    const lerpSpeed = Math.min(1, dt * 3.4);
    const wTree = this.mode === 'tree' ? 1 : 0;
    const wHeart = this.mode === 'heart' ? 1 : 0;
    const wGallery = this.mode === 'gallery' ? 1 : 0;

    this.treeMaterial.uniforms.uWeightTree.value +=
      (wTree - this.treeMaterial.uniforms.uWeightTree.value) * lerpSpeed;
    this.treeMaterial.uniforms.uWeightHeart.value +=
      (wHeart - this.treeMaterial.uniforms.uWeightHeart.value) * lerpSpeed;
    this.treeMaterial.uniforms.uWeightGalaxy.value +=
      (wGallery - this.treeMaterial.uniforms.uWeightGalaxy.value) * lerpSpeed;

    // 3. 三套主题色平滑过渡
    const colorLerp = Math.min(1, dt * 4.0);
    this.currentTheme.primaryA.lerp(this.targetTheme.primaryA, colorLerp);
    this.currentTheme.primaryB.lerp(this.targetTheme.primaryB, colorLerp);
    this.currentTheme.ornament.lerp(this.targetTheme.ornament, colorLerp);
    this.currentTheme.ribbon.lerp(this.targetTheme.ribbon, colorLerp);
    this.currentTheme.starColor.lerp(this.targetTheme.starColor, colorLerp);
    this.currentTheme.giftBox.lerp(this.targetTheme.giftBox, colorLerp);
    this.currentTheme.giftRibbon.lerp(this.targetTheme.giftRibbon, colorLerp);
    this.currentTheme.snowTint.lerp(this.targetTheme.snowTint, colorLerp);

    this.treeMaterial.uniforms.uPrimaryA.value.copy(this.currentTheme.primaryA);
    this.treeMaterial.uniforms.uPrimaryB.value.copy(this.currentTheme.primaryB);
    this.treeMaterial.uniforms.uOrnament.value.copy(this.currentTheme.ornament);
    this.treeMaterial.uniforms.uRibbon.value.copy(this.currentTheme.ribbon);
    this.snowMaterial.uniforms.uSnowTint.value.copy(this.currentTheme.snowTint);

    // 4. 树顶八芒星与礼物盒状态更新
    const treeVis = this.treeMaterial.uniforms.uWeightTree.value * this.assembleProgress;
    this.starGroup.visible = treeVis > 0.05;
    this.starGroup.rotation.y = elapsed * 0.7;
    const starPulse = 1 + 0.1 * Math.sin(elapsed * 3.0);
    this.starGroup.scale.setScalar(starPulse * (0.6 + 0.4 * treeVis));
    this.starMaterial.color.copy(this.currentTheme.starColor);
    this.starMaterial.opacity = treeVis;
    this.starHaloMaterial.color.copy(this.currentTheme.starColor);
    this.starHaloMaterial.opacity = treeVis * 0.95;

    this.giftGroup.visible = treeVis > 0.08;
    this.giftGroup.position.y = -2.48 + Math.sin(elapsed * 2.2) * 0.08;
    this.giftGroup.rotation.y = elapsed * 0.55;
    this.giftBoxMat.color.copy(this.currentTheme.giftBox);
    this.giftBoxMat.emissive.copy(this.currentTheme.giftBox);
    this.giftBoxMat.opacity = treeVis;
    this.giftRibbonMat.color.copy(this.currentTheme.giftRibbon);
    this.giftRibbonMat.emissive.copy(this.currentTheme.giftRibbon);
    this.giftRibbonMat.opacity = treeVis;

    // 5. 更新回忆星河照片墙
    this.photoWall.update(elapsed, dt, this.mode === 'gallery' && this.assembled);

    // 6. 视角旋转惯性与相机缩放
    if (!this.isDragging) {
      this.rotY += 0.22 * dt + this.velY;
      this.velY *= 0.93;
    }
    this.mainGroup.rotation.y = this.rotY;
    this.mainGroup.rotation.x += (this.rotX - this.mainGroup.rotation.x) * Math.min(1, dt * 6);

    this.cameraZ += (this.targetCameraZ - this.cameraZ) * Math.min(1, dt * 4.5);
    this.camera.position.z = this.cameraZ;
    this.camera.lookAt(0, 0.15, 0);

    // 7. 更新并清理指尖烟花
    for (let i = this.fireworks.length - 1; i >= 0; i--) {
      const fw = this.fireworks[i];
      fw.age += dt;
      const p = Math.min(1, fw.age / fw.duration);
      fw.material.uniforms.uProgress.value = p;
      if (fw.age >= fw.duration) {
        this.scene.remove(fw.points);
        fw.points.geometry.dispose();
        fw.material.dispose();
        this.fireworks.splice(i, 1);
      }
    }

    this.renderer.render(this.scene, this.camera);
  };

  public dispose(): void {
    cancelAnimationFrame(this.rafId);
    this.renderer.dispose();
  }
}
