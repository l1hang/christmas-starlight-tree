import { SITE_CONFIG, type ThemeId } from './config';
import { THEMES } from './themes';
import { ChristmasAudio } from './audio';
import { ChristmasScene, type SceneMode } from './scene';

// ================= 1. 注入配置文案 =================
document.title = SITE_CONFIG.pageTitle;
const setText = (id: string, value: string) => {
  const el = document.getElementById(id);
  if (el) el.textContent = value;
};

setText('intro-title', SITE_CONFIG.intro.title);
setText('intro-subtitle', SITE_CONFIG.intro.subtitle);
setText('start-btn-text', SITE_CONFIG.intro.buttonText);
setText('hud-title', SITE_CONFIG.hud.title);
setText('hud-subtitle', SITE_CONFIG.hud.subtitle);
setText('letter-heading', SITE_CONFIG.letter.heading);
const badgeEl = document.querySelector('.intro-badge');
if (badgeEl) badgeEl.textContent = SITE_CONFIG.intro.badge;

// ================= 2. 音频与场景初始化 =================
const audio = new ChristmasAudio(SITE_CONFIG.music.url, SITE_CONFIG.music.volume);
const sceneRoot = document.getElementById('scene-root')!;

const musicBtn = document.getElementById('music-btn')!;
const toastEl = document.getElementById('toast')!;
const letterModal = document.getElementById('letter-modal')!;
const letterBody = document.getElementById('letter-body')!;
const letterSign = document.getElementById('letter-sign')!;
const photoModal = document.getElementById('photo-modal')!;
const photoImg = document.getElementById('photo-preview-img') as HTMLImageElement;
const photoTitle = document.getElementById('photo-preview-title')!;
const photoDate = document.getElementById('photo-preview-date')!;

let toastTimer: number | null = null;
function showToast(text: string): void {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    toastEl.classList.remove('show');
  }, 2000);
}

// 情书打字机效果
let typingTimer: number | null = null;
function openLetterModal(): void {
  letterModal.classList.add('open');
  letterModal.setAttribute('aria-hidden', 'false');
  letterBody.textContent = '';
  letterSign.textContent = '';

  if (typingTimer !== null) window.clearInterval(typingTimer);
  const fullText = SITE_CONFIG.letter.paragraphs.join('\n\n');
  let cursor = 0;

  typingTimer = window.setInterval(() => {
    cursor += 1;
    letterBody.textContent = fullText.slice(0, cursor);
    if (cursor >= fullText.length) {
      if (typingTimer !== null) {
        window.clearInterval(typingTimer);
        typingTimer = null;
      }
      letterSign.textContent = `${SITE_CONFIG.letter.signature}\n${SITE_CONFIG.letter.date}`;
    }
  }, 42);
}

function closeLetterModal(): void {
  letterModal.classList.remove('open');
  letterModal.setAttribute('aria-hidden', 'true');
  if (typingTimer !== null) {
    window.clearInterval(typingTimer);
    typingTimer = null;
  }
}

const scene = new ChristmasScene(sceneRoot, SITE_CONFIG.defaultTheme, {
  onGiftClick: () => {
    openLetterModal();
  },
  onPhotoClick: (resolved) => {
    photoImg.src = resolved.previewUrl;
    photoTitle.textContent = resolved.item.title;
    photoDate.textContent = resolved.item.date;
    photoModal.classList.add('open');
    photoModal.setAttribute('aria-hidden', 'false');
  }
});

// ================= 3. 主题应用函数 =================
const themePills = document.querySelectorAll<HTMLButtonElement>('.theme-pill');
function applyTheme(themeId: ThemeId, notify = false): void {
  const palette = THEMES[themeId];
  document.body.style.background = palette.bgGradient;
  document.documentElement.style.setProperty('--accent', palette.accentHex);
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', palette.metaColor);

  themePills.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.theme === themeId);
  });

  scene.setTheme(themeId);
  if (notify) {
    showToast(`已切换至「${palette.name}」色调`);
  }
}

applyTheme(SITE_CONFIG.defaultTheme, false);

// 样式与初始文案就绪后，平滑揭幕（彻底消除首屏闪烁）
requestAnimationFrame(() => {
  document.body.classList.remove('app-preparing');
});

// ================= 4. 启幕页交互（同步解锁微信 BGM） =================
const introOverlay = document.getElementById('intro-overlay')!;
const startBtn = document.getElementById('start-btn')!;
const hudTop = document.getElementById('hud-top')!;
const hudBottom = document.getElementById('hud-bottom')!;

startBtn.addEventListener('click', async () => {
  introOverlay.classList.add('fade-out');
  hudTop.classList.remove('hud-hidden');
  hudBottom.classList.remove('hud-hidden');

  scene.startAssemble();
  await audio.start();
  musicBtn.classList.toggle('playing', audio.isPlaying());

  window.setTimeout(() => {
    scene.spawnFireworkAtCenter();
    showToast('点击夜空可以放烟花，点击礼物盒看情书 🎁');
  }, 1350);
});

// ================= 5. 形态、主题、音乐与弹窗事件 =================
const segBtns = document.querySelectorAll<HTMLButtonElement>('.seg-btn');
const modeLabels: Record<SceneMode, string> = {
  tree: '🎄 璀璨圣诞树',
  heart: '💖 3D 星空爱心',
  gallery: '✨ 回忆星河 · 点击照片可放大'
};

segBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.dataset.mode as SceneMode;
    segBtns.forEach((b) => b.classList.toggle('active', b === btn));
    scene.setMode(mode);
    showToast(modeLabels[mode]);
  });
});

themePills.forEach((btn) => {
  btn.addEventListener('click', () => {
    const themeId = btn.dataset.theme as ThemeId;
    applyTheme(themeId, true);
  });
});

musicBtn.addEventListener('click', async () => {
  const playing = await audio.toggle();
  musicBtn.classList.toggle('playing', playing);
  showToast(playing ? '🎵 圣诞音乐已开启' : '🔇 音乐已暂停');
});

document.getElementById('letter-btn')!.addEventListener('click', openLetterModal);
document.getElementById('letter-close')!.addEventListener('click', closeLetterModal);
letterModal.addEventListener('click', (e) => {
  if (e.target === letterModal) closeLetterModal();
});

const closePhotoModal = () => {
  photoModal.classList.remove('open');
  photoModal.setAttribute('aria-hidden', 'true');
};
document.getElementById('photo-close')!.addEventListener('click', closePhotoModal);
photoModal.addEventListener('click', (e) => {
  if (e.target === photoModal) closePhotoModal();
});
