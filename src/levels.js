// 3 Levels + 5 Escalating Secret Office Romance Combo Moves

export const COMBO_TIERS = [
  {
    level: 1,
    minHold: 0,
    name: '傳情紙飛機',
    icon: '✈️',
    multiplier: 1.0,
    color: '#ff6b9d',
    bossLines: ['嘿嘿～接住我的愛心！', '今天你好可愛♥', '偷偷看你一眼～'],
    girlLines: ['討厭啦～老闆！', '收到愛心了♥', '嘻嘻，別被看到喔！'],
  },
  {
    level: 2,
    minHold: 2.2,
    name: '滑椅靠肩抱',
    icon: '💞',
    multiplier: 1.5,
    color: '#ff4d88',
    bossLines: ['滑過來靠一下～', '這張椅子滑得真順！', '上班有你真幸福♥'],
    girlLines: ['老闆靠太近啦♥', '好甜喔～', '心跳好快！'],
  },
  {
    level: 3,
    minHold: 4.8,
    name: '單膝獻玫瑰',
    icon: '🌹',
    multiplier: 2.2,
    color: '#ff2e63',
    bossLines: ['這朵玫瑰送給你！', '做我永遠的女主角吧♥', '全公司最美就是你！'],
    girlLines: ['哇！哪裡變出來的玫瑰！', '我願意啦♥♥', '太浪漫了吧！'],
  },
  {
    level: 4,
    minHold: 7.5,
    name: '辦公室華爾滋',
    icon: '💃',
    multiplier: 3.0,
    color: '#f59e0b',
    bossLines: ['趁沒人跳支舞吧！', '一二三、轉圈圈～', '這裡是我們的舞池！'],
    girlLines: ['哈哈轉頭暈了♥', '老闆舞技滿分！', '好夢幻喔✨'],
  },
  {
    level: 5,
    minHold: 10.5,
    name: '臉頰啾咪 FEVER!',
    icon: '💋',
    multiplier: 4.5,
    color: '#ec4899',
    bossLines: ['啾咪一口💋！！', '滿分甜蜜暴擊♥♥', '愛死你啦！！'],
    girlLines: ['呀～臉好燙♥♥', '啾咪💋超級甜！', '幸福破表啦✨'],
  },
];

export const WORK_LINES_BOSS = [
  '嗯…這個報表很重要！',
  'KPI 必須達成！',
  '專心打字中…噠噠噠',
  '我在核對年度預算！',
];

export const WORK_LINES_GIRL = [
  '收到，馬上整理！',
  '認真辦公中…💻',
  '這份簡報快完成囉！',
  '嗯嗯，沒問題！',
];

export const SAFE_COWORKER_LINES = [
  '老闆真勤奮呀！',
  '大家都在認真加班呢～',
  '不打擾你們工作囉！',
  '好專業的氣氛！',
];

export const CAUGHT_COWORKER_LINES = [
  '咦？！老闆你們在做什麼！？',
  '哇！！被我撞見大八卦了！',
  '咖啡都嚇掉了！！',
  '原來辦公室有秘密戀情！？',
];

export const LEVELS = [
  {
    id: 1,
    name: '第 1 關：甜蜜午休前',
    shortName: '第1關',
    subtitle: '呆萌同事偶爾來倒水，輕鬆練習放閃！',
    targetScore: 950,
    maxLives: 3,
    baseScoreRate: 62,
    dodgeBonus: 80,
    minSafeInterval: 3.4,
    maxSafeInterval: 5.5,
    warningDuration: 1.75,
    stayDuration: [1.6, 2.5],
    fakeOutChance: 0.0,
    windowPeekChance: 0.0,
    coworkers: ['coffee'],
    theme: {
      sky: 0xdcf4ff,
      ambient: 0xfff8f0,
      sunColor: 0xfff3d6,
      sunIntensity: 1.25,
      wallColor: 0xfff3de,
      floorColor: 0xe9c496,
      windowSky: '#b7e8ff',
      nightLamp: 0.0,
    },
  },
  {
    id: 2,
    name: '第 2 關：茶水間大作戰',
    shortName: '第2關',
    subtitle: '八卦同事愛回頭偷看！小心假動作！',
    targetScore: 1850,
    maxLives: 3,
    baseScoreRate: 76,
    dodgeBonus: 120,
    minSafeInterval: 2.6,
    maxSafeInterval: 4.4,
    warningDuration: 1.38,
    stayDuration: [1.5, 2.4],
    fakeOutChance: 0.35,
    windowPeekChance: 0.0,
    coworkers: ['coffee', 'gossip'],
    theme: {
      sky: 0xffe8c7,
      ambient: 0xffeedd,
      sunColor: 0xffd28a,
      sunIntensity: 1.3,
      wallColor: 0xfff0d4,
      floorColor: 0xe3b883,
      windowSky: '#ffd39b',
      nightLamp: 0.25,
    },
  },
  {
    id: 3,
    name: '第 3 關：加班心動之夜',
    shortName: '第3關',
    subtitle: '大門＋走廊窗戶雙重突襲！浪漫最終回！',
    targetScore: 3000,
    maxLives: 3,
    baseScoreRate: 92,
    dodgeBonus: 160,
    minSafeInterval: 2.1,
    maxSafeInterval: 3.7,
    warningDuration: 1.12,
    stayDuration: [1.4, 2.3],
    fakeOutChance: 0.42,
    windowPeekChance: 0.4,
    coworkers: ['coffee', 'gossip'],
    theme: {
      sky: 0x262d54,
      ambient: 0x9aa8e0,
      sunColor: 0xffb36b,
      sunIntensity: 1.05,
      wallColor: 0xf7e3c6,
      floorColor: 0xd6a674,
      windowSky: '#232b59',
      nightLamp: 1.0,
    },
  },
];

export function getComboTier(holdSeconds) {
  let active = COMBO_TIERS[0];
  for (const tier of COMBO_TIERS) {
    if (holdSeconds >= tier.minHold) {
      active = tier;
    }
  }
  return active;
}
