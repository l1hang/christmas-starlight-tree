/**
 * ============================================================================
 *  专属圣诞星光树 · 一站式定制配置文件
 *  以后替换称呼、文案、合照、背景音乐或默认色调，只需要修改本文件即可！
 * ============================================================================
 */

export type ThemeId = 'gold' | 'aurora' | 'emerald';

export interface PhotoItem {
  /** 图片路径（放在 public/photos/ 目录下，例如 './photos/01.jpg'；留空则显示精美占位拍立得） */
  url: string;
  /** 照片下方手写感标题 */
  title: string;
  /** 拍摄日期或地点 */
  date: string;
  /** 占位卡片主色调（未放真实照片时生效） */
  placeholderAccent?: string;
}

export interface SiteConfig {
  /** 网页标题（微信内打开时显示在顶部栏） */
  pageTitle: string;
  /** 默认进入的色调：'gold' 暗夜流金 | 'aurora' 梦幻极光 | 'emerald' 翠绿童话 */
  defaultTheme: ThemeId;
  /** 启幕欢迎页文案 */
  intro: {
    badge: string;
    title: string;
    subtitle: string;
    buttonText: string;
  };
  /** 主界面顶部文案 */
  hud: {
    title: string;
    subtitle: string;
  };
  /** 点击树下礼物盒 /「情书」按钮弹出的专属情书 */
  letter: {
    heading: string;
    paragraphs: string[];
    signature: string;
    date: string;
  };
  /** 背景音乐配置 */
  music: {
    /**
     * 自定义音乐路径，把 mp3 放到 public/music/bgm.mp3 后填写 './music/bgm.mp3'。
     * 如果留空或文件不存在，会自动播放内置的柔和圣诞八音盒旋律。
     */
    url: string;
    volume: number;
  };
  /**
   * 专属回忆星河照片列表（建议 6 ~ 10 张，单张压缩到 500KB 以内微信加载最丝滑）
   * 替换方法：把照片放到 public/photos/ 下，修改下面的 url、title 和 date 即可。
   */
  photos: PhotoItem[];
}

export const SITE_CONFIG: SiteConfig = {
  pageTitle: '致我最爱的你 · 专属圣诞星光树',
  defaultTheme: 'gold',

  intro: {
    badge: 'MERRY CHRISTMAS · 2026',
    title: 'To 我最爱的女孩',
    subtitle: '在这个下雪的冬夜，为你藏了一整片星空',
    buttonText: '点亮专属圣诞树'
  },

  hud: {
    title: 'Merry Christmas',
    subtitle: '愿这棵星光树，照亮你往后每一个冬夜'
  },

  letter: {
    heading: '致我最爱的你',
    paragraphs: [
      '圣诞快乐，我最喜欢的女孩。',
      '外面很冷，但一想到有你在身边，整个冬天都变得暖洋洋的。谢谢你一直以来的陪伴、包容和每一次让我心动的笑容。',
      '这棵由一万多颗星光织成的圣诞树送给你——不管以后有多少个春夏秋冬，我都想牵着你的手，一起看每一年的初雪和烟花。',
      '愿你永远被温柔偏爱，平安喜乐，万事顺遂，而我永远在你身后。'
    ],
    signature: '永远爱你的我',
    date: '2026.12.25'
  },

  music: {
    url: '',
    volume: 0.55
  },

  photos: [
    {
      url: '',
      title: '第一次一起过的冬天',
      date: '记忆片段 · 01',
      placeholderAccent: '#f5b841'
    },
    {
      url: '',
      title: '你笑起来比星光还亮',
      date: '记忆片段 · 02',
      placeholderAccent: '#f472b6'
    },
    {
      url: '',
      title: '手牵手走过的晚风',
      date: '记忆片段 · 03',
      placeholderAccent: '#67e8f9'
    },
    {
      url: '',
      title: '每一次奔赴都有意义',
      date: '记忆片段 · 04',
      placeholderAccent: '#34d399'
    },
    {
      url: '',
      title: '平凡日子里的浪漫瞬间',
      date: '记忆片段 · 05',
      placeholderAccent: '#c084fc'
    },
    {
      url: '',
      title: '下一个圣诞还要在一起',
      date: '记忆片段 · 06',
      placeholderAccent: '#fb7185'
    }
  ]
};
