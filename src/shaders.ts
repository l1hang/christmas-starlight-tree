/**
 * 自定义 GLSL 着色器集合
 * 全部粒子运动、形态插值（Morphing）、心跳脉动、飘雪和烟花均在 GPU 中完成，
 * 确保微信内置浏览器中 15,000+ 粒子依然丝滑 60fps。
 */

export const TREE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uAssemble;
  uniform float uWeightTree;
  uniform float uWeightHeart;
  uniform float uWeightGalaxy;

  uniform vec3 uPrimaryA;
  uniform vec3 uPrimaryB;
  uniform vec3 uOrnament;
  uniform vec3 uRibbon;

  attribute vec3 aPosScatter;
  attribute vec3 aPosHeart;
  attribute vec3 aPosGalaxy;
  attribute float aSize;
  attribute float aPhase;
  attribute float aSpeed;
  attribute float aRole;      // 0: 树身主粒子, 1: 装饰彩球, 2: 流光丝带, 3: 地面光环
  attribute float aColorMix;  // 0..1 用于主色 A/B 混合

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // 1. 三形态平滑插值
    vec3 targetPos =
      position * uWeightTree +
      aPosHeart * uWeightHeart +
      aPosGalaxy * uWeightGalaxy;

    // 2. 启幕星海汇聚动效（带螺旋轨迹）
    float assemble = clamp(uAssemble, 0.0, 1.0);
    float ease = 1.0 - pow(1.0 - assemble, 3.0);
    vec3 pos = mix(aPosScatter, targetPos, ease);

    if (ease < 0.999) {
      float swirlAngle = (1.0 - ease) * 3.8;
      float c = cos(swirlAngle);
      float s = sin(swirlAngle);
      pos.xz = mat2(c, -s, s, c) * pos.xz;
    }

    // 3. 星空爱心形态下的浪漫双心跳脉动
    if (uWeightHeart > 0.01) {
      float beatPhase = mod(uTime * 1.45, 1.0);
      float beat = exp(-beatPhase * 7.0) * 0.09 + exp(-max(0.0, beatPhase - 0.18) * 9.0) * 0.055;
      pos *= 1.0 + beat * uWeightHeart;
    }

    // 4. 柔和悬浮呼吸感
    float wave = sin(uTime * aSpeed + aPhase);
    pos.y += wave * 0.035;

    // 5. 流光丝带脉冲增强
    float ribbonPulse = 0.0;
    if (aRole > 1.5 && aRole < 2.5) {
      ribbonPulse = 0.5 + 0.5 * sin(uTime * 3.2 - aPhase * 2.0);
    }

    // 6. 动态颜色分配（跟随三套主题实时平滑过渡）
    vec3 baseColor = mix(uPrimaryA, uPrimaryB, aColorMix);
    if (aRole > 0.5 && aRole < 1.5) {
      baseColor = uOrnament;
    } else if (aRole > 1.5 && aRole < 2.5) {
      baseColor = mix(uRibbon, vec3(1.0), ribbonPulse * 0.45);
    } else if (aRole > 2.5) {
      baseColor = mix(uRibbon, uPrimaryA, 0.4);
    }
    vColor = baseColor;

    // 7. 闪烁透明度
    float twinkle = 0.58 + 0.42 * sin(uTime * (aSpeed * 1.8) + aPhase * 3.1);
    vAlpha = twinkle * (0.65 + 0.35 * ease) + ribbonPulse * 0.25;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float sizeScale = aSize * (0.85 + 0.35 * twinkle + ribbonPulse * 0.35);
    gl_PointSize = clamp(sizeScale * uPixelRatio * (18.0 / max(1.5, -mvPosition.z)), 1.5, 48.0);
  }
`;

export const TREE_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float dist = length(uv);
    if (dist > 0.5) discard;

    // 中心高光 + 柔和电影级光晕
    float core = exp(-dist * dist * 28.0);
    float glow = pow(max(0.0, 1.0 - dist * 2.0), 2.2);
    vec3 color = mix(vColor, vec3(1.0), core * 0.72);
    float alpha = (glow * 0.85 + core * 0.65) * vAlpha;

    gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
  }
`;

export const SNOW_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uBoundsY;

  attribute float aSize;
  attribute float aSpeed;
  attribute float aDrift;
  attribute float aPhase;

  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float fallSpan = uBoundsY * 2.0;
    pos.y = mod(pos.y - uTime * aSpeed + uBoundsY, fallSpan) - uBoundsY;
    pos.x += sin(uTime * 0.55 + aPhase) * aDrift;
    pos.z += cos(uTime * 0.45 + aPhase * 1.3) * aDrift * 0.8;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float depthFade = smoothstep(26.0, 4.0, -mvPosition.z);
    vAlpha = (0.35 + 0.45 * depthFade);
    gl_PointSize = clamp(aSize * uPixelRatio * (16.0 / max(2.0, -mvPosition.z)), 1.5, 22.0);
  }
`;

export const SNOW_FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uSnowTint;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float soft = pow(1.0 - d * 2.0, 1.8);
    gl_FragColor = vec4(uSnowTint, soft * vAlpha);
  }
`;

export const FIREWORK_VERTEX_SHADER = /* glsl */ `
  uniform float uProgress;
  uniform float uPixelRatio;

  attribute vec3 aVelocity;
  attribute vec3 aColor;
  attribute float aSize;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float t = uProgress;
    // 爆炸减速 + 轻微重力下坠
    float drag = 1.0 - pow(1.0 - t, 2.6);
    vec3 pos = position + aVelocity * drag * 2.35;
    pos.y -= 1.15 * t * t;

    vColor = aColor;
    vAlpha = smoothstep(1.0, 0.25, t) * (1.0 - smoothstep(0.75, 1.0, t));

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    gl_PointSize = clamp(aSize * uPixelRatio * (18.0 / max(1.5, -mvPosition.z)) * (1.0 - t * 0.45), 1.5, 34.0);
  }
`;

export const FIREWORK_FRAGMENT_SHADER = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float core = exp(-d * d * 24.0);
    float halo = pow(1.0 - d * 2.0, 2.0);
    vec3 col = mix(vColor, vec3(1.0), core * 0.65);
    gl_FragColor = vec4(col, (halo * 0.9 + core * 0.5) * vAlpha);
  }
`;
