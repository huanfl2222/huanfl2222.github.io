/**
 * 原创实时四季系统：「四时池影 · 春夏秋冬」（丰富东方水墨生态版）
 * --------------------------------------------------------------------------
 * - 默认严格跟随访客本地真实月份自动切换（3–5月春、6–8月夏、9–11月秋、12–2月冬）
 * - 支持 URL 参数 ?season=spring|summer|autumn|winter 直接预览
 * - 四季专属多层次元素（严控边角留白，绝不遮挡正文阅读）：
 *   春（落樱飞燕）：右上摇曳樱枝、左上柔垂柳丝、落水樱瓣与偶掠水道的淡墨春燕
 *   夏（荷风微雨）：池边青荷叶与露珠、含苞青莲、点水蜻蜓、微雨双环涟漪与日光微尘
 *   秋（丹枫银杏）：右上斜探红枫枝、银杏/红枫/细碎金桂飘零落水与远空淡墨雁阵
 *   冬（霜雪寒梅）：右上水墨寒梅红蕾、边角微霜冰纹、寒潭薄雾与三层景深轻雪晶星
 * - 细腻互动：鼠标移动轻带气流吹拂附近飘落物；点击空白水面额外轻散少量当季意象微粒
 * - 完整尊重 prefers-reduced-motion 与后台标签页自动暂停省电
 */

(function () {
  'use strict';

  const ORDER = ['spring', 'summer', 'autumn', 'winter'];
  const THEME_COLORS = {
    spring: '#dfd9d8',
    summer: '#d6dddb',
    autumn: '#dfd8cd',
    winter: '#d2dbe3'
  };

  function getRealSeason(date) {
    const m = (date || new Date()).getMonth() + 1;
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    if (m >= 9 && m <= 11) return 'autumn';
    return 'winter';
  }

  function getUrlSeason() {
    try {
      const sp = new URLSearchParams(window.location.search);
      const val = (sp.get('season') || '').toLowerCase();
      if (ORDER.indexOf(val) !== -1) return val;
    } catch (_) {
      // 忽略无效 URL 环境
    }
    return null;
  }

  const urlSeason = getUrlSeason();
  let isAuto = !urlSeason;
  let currentSeason = urlSeason || getRealSeason();

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  const toggleBtn = document.getElementById('season-toggle');

  function applySeasonToDOM() {
    document.documentElement.setAttribute('data-season', currentSeason);
    document.documentElement.setAttribute('data-season-auto', isAuto ? 'true' : 'false');
    if (metaTheme && THEME_COLORS[currentSeason]) {
      metaTheme.setAttribute('content', THEME_COLORS[currentSeason]);
    }
    window.dispatchEvent(new CustomEvent('site:seasonchange', {
      detail: { season: currentSeason, auto: isAuto, realSeason: getRealSeason() }
    }));
  }

  function setSeason(season, autoFlag) {
    if (ORDER.indexOf(season) === -1) return;
    currentSeason = season;
    isAuto = Boolean(autoFlag);
    resetScene();
    applySeasonToDOM();
    if (reduceMotion) renderStaticFrame();
  }

  function cycleSeason() {
    const real = getRealSeason();
    const idx = ORDER.indexOf(currentSeason);
    const next = ORDER[(idx + 1) % ORDER.length];
    const backToAuto = !isAuto && next === real;
    setSeason(next, backToAuto);
  }

  window.SeasonSystem = {
    getSeason: () => currentSeason,
    getRealSeason: () => getRealSeason(),
    isAuto: () => isAuto,
    setSeason: setSeason,
    cycleSeason: cycleSeason
  };

  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      cycleSeason();
    });
  }

  setInterval(() => {
    if (!isAuto) return;
    const real = getRealSeason();
    if (real !== currentSeason) {
      setSeason(real, true);
    }
  }, 30 * 60 * 1000);

  // =========================================================================
  // 四季水墨生态与大气意象画布 (#season-canvas)
  // =========================================================================
  const canvas = document.getElementById('season-canvas');
  const ctx = canvas ? canvas.getContext('2d') : null;
  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = reduceMotionQuery.matches;

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = 1;
  let rafId = null;
  let lastNow = performance.now();
  let animTime = 0;

  // 鼠标气流状态（轻拂附近花瓣/落叶/雪花）
  const breezePtr = { x: -999, y: -999, vx: 0, vy: 0, activeUntil: 0 };

  const particles = [];
  const burstParticles = [];
  const rainRings = [];
  let nextRainDropAt = 0;

  // 四季特色动态生灵：春燕、夏蜻蜓、秋雁阵
  let swallow = null;
  let dragonfly = null;
  let geeseFlock = null;
  let nextCreatureAt = 0;

  function triggerPond(x, y, strength) {
    if (window.WaterPond && typeof window.WaterPond.ripple === 'function') {
      window.WaterPond.ripple(
        Math.max(0, Math.min(1, x / Math.max(1, vw))),
        Math.max(0, Math.min(1, y / Math.max(1, vh))),
        strength
      );
    }
  }

  function addRainRing(x, y, maxR, colorRgba, life) {
    if (rainRings.length > 20) rainRings.shift();
    rainRings.push({
      x: x,
      y: y,
      r: 2,
      maxR: maxR || 38,
      colorRgba: colorRgba || 'rgba(255, 253, 247, 0.55)',
      age: 0,
      life: life || 1.35
    });
  }

  // -------------------------------------------------------------------------
  // 粒子生成
  // -------------------------------------------------------------------------
  function createParticle(season, randomY) {
    const startY = randomY ? Math.random() * vh : (-28 - Math.random() * vh * 0.25);

    if (season === 'spring') {
      const palette = [
        { fill: '#f6d5dc', edge: '#dfa5b2' },
        { fill: '#fbecef', edge: '#e6bcc6' },
        { fill: '#eabcc7', edge: '#ce8e9e' }
      ];
      const pick = palette[Math.floor(Math.random() * palette.length)];
      return {
        kind: 'petal',
        x: Math.random() * (vw + 180) - 60,
        y: startY,
        vx: -14 - Math.random() * 18,
        vy: 17 + Math.random() * 20,
        size: 5.0 + Math.random() * 4.5,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.15,
        flip: Math.random() * Math.PI * 2,
        vflip: 1.2 + Math.random() * 1.5,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 12 + Math.random() * 18,
        alpha: 0.56 + Math.random() * 0.30,
        fill: pick.fill,
        edge: pick.edge,
        landY: Math.random() < 0.38 ? vh * (0.46 + Math.random() * 0.46) : vh + 60,
        landed: false,
        landAge: 0
      };
    }

    if (season === 'summer') {
      return {
        kind: 'mote',
        x: Math.random() * vw,
        y: Math.random() * vh,
        vx: (Math.random() - 0.5) * 9,
        vy: -5 - Math.random() * 8,
        size: 1.6 + Math.random() * 2.5,
        phase: Math.random() * Math.PI * 2,
        speed: 0.9 + Math.random() * 1.2,
        alpha: 0.24 + Math.random() * 0.34
      };
    }

    if (season === 'autumn') {
      const r = Math.random();
      if (r < 0.28) {
        // 细碎金桂花粒
        return {
          kind: 'osmanthus',
          x: Math.random() * (vw + 120) - 40,
          y: startY,
          vx: -10 - Math.random() * 14,
          vy: 14 + Math.random() * 16,
          size: 2.3 + Math.random() * 1.7,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 1.6,
          swayPhase: Math.random() * Math.PI * 2,
          swayAmp: 10 + Math.random() * 14,
          alpha: 0.56 + Math.random() * 0.30,
          fill: Math.random() < 0.5 ? '#e4b74f' : '#d69938',
          landY: vh + 30,
          landed: false,
          landAge: 0
        };
      }
      const isGinkgo = r < 0.66;
      const ginkgoColors = ['#d7a64c', '#c88f38', '#e2bc6b'];
      const mapleColors = ['#b8462c', '#9f3b26', '#cb613c'];
      const colors = isGinkgo ? ginkgoColors : mapleColors;
      return {
        kind: isGinkgo ? 'ginkgo' : 'maple',
        x: Math.random() * (vw + 180) - 60,
        y: startY,
        vx: -16 - Math.random() * 20,
        vy: 19 + Math.random() * 22,
        size: isGinkgo ? (8.0 + Math.random() * 4.8) : (8.6 + Math.random() * 5.0),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.95,
        flip: Math.random() * Math.PI * 2,
        vflip: 0.95 + Math.random() * 1.1,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 18 + Math.random() * 26,
        alpha: 0.62 + Math.random() * 0.26,
        fill: colors[Math.floor(Math.random() * colors.length)],
        landY: Math.random() < 0.34 ? vh * (0.50 + Math.random() * 0.44) : vh + 70,
        landed: false,
        landAge: 0
      };
    }

    // winter: 三层景深雪花（远景雾雪、中景柔雪、近景六瓣冰晶）
    const r = Math.random();
    const kind = r < 0.34 ? 'snowFar' : (r < 0.64 ? 'snow' : 'crystal');
    return {
      kind: kind,
      x: Math.random() * (vw + 140) - 40,
      y: startY,
      vx: kind === 'snowFar' ? (-4 - Math.random() * 6) : (-7 - Math.random() * 13),
      vy: kind === 'snowFar' ? (8 + Math.random() * 9) : (kind === 'crystal' ? (17 + Math.random() * 18) : (12 + Math.random() * 14)),
      size: kind === 'snowFar' ? (1.1 + Math.random() * 1.2) : (kind === 'crystal' ? (3.6 + Math.random() * 3.0) : (1.9 + Math.random() * 1.9)),
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.65,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: kind === 'snowFar' ? (5 + Math.random() * 8) : (9 + Math.random() * 16),
      alpha: kind === 'snowFar' ? (0.24 + Math.random() * 0.22) : (kind === 'crystal' ? (0.50 + Math.random() * 0.32) : (0.40 + Math.random() * 0.34)),
      meltY: kind === 'crystal' && Math.random() < 0.28 ? vh * (0.50 + Math.random() * 0.44) : vh + 40
    };
  }

  function spawnClickBurst(x, y) {
    if (reduceMotion) return;
    const count = currentSeason === 'summer' ? 2 : 3;
    for (let i = 0; i < count; i++) {
      const p = createParticle(currentSeason, false);
      const ang = Math.random() * Math.PI * 2;
      const spd = 22 + Math.random() * 36;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(ang) * spd;
      p.vy = Math.sin(ang) * spd - 8;
      p.burstAge = 0;
      p.burstLife = 1.6 + Math.random() * 0.8;
      if (burstParticles.length > 18) burstParticles.shift();
      burstParticles.push(p);
    }
  }

  function resetScene() {
    particles.length = 0;
    burstParticles.length = 0;
    rainRings.length = 0;
    swallow = null;
    dragonfly = null;
    geeseFlock = null;

    const isNarrow = vw < 680;
    const counts = {
      spring: isNarrow ? 14 : 24,
      summer: isNarrow ? 10 : 16,
      autumn: isNarrow ? 14 : 24,
      winter: isNarrow ? 24 : 42
    };
    const n = counts[currentSeason] || 20;
    for (let i = 0; i < n; i++) {
      particles.push(createParticle(currentSeason, true));
    }

    const now = performance.now();
    nextRainDropAt = now + 800;
    nextCreatureAt = now + 2600;
  }

  // -------------------------------------------------------------------------
  // 边角植物与水墨氛围装饰（严控在视口边角留白，不遮挡卡片文字）
  // -------------------------------------------------------------------------

  /** 春：右上摇曳樱枝 + 左上柔垂新柳丝 */
  function drawSpringBotanicals(t) {
    const scale = Math.min(1, vw / 1280);
    const sway = Math.sin(t * 0.95) * 0.032 + Math.sin(t * 1.9 + 1.2) * 0.012;

    // 1) 右上角斜探樱枝
    ctx.save();
    ctx.translate(vw + 6, 56);
    ctx.scale(scale, scale);
    ctx.rotate(sway);

    // 枝干
    ctx.strokeStyle = 'rgba(72, 54, 58, 0.38)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(0, 12);
    ctx.quadraticCurveTo(-78, 34, -158, 92);
    ctx.stroke();

    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-62, 34);
    ctx.quadraticCurveTo(-114, 18, -166, 36);
    ctx.moveTo(-102, 54);
    ctx.quadraticCurveTo(-130, 88, -162, 128);
    ctx.stroke();

    // 五瓣柔和樱花簇
    const blossoms = [
      { x: -46, y: 24, r: 8.5, a: 0.72 },
      { x: -84, y: 40, r: 10.5, a: 0.78 },
      { x: -116, y: 26, r: 8.0, a: 0.68 },
      { x: -152, y: 36, r: 9.2, a: 0.75 },
      { x: -124, y: 74, r: 9.8, a: 0.74 },
      { x: -154, y: 90, r: 11.0, a: 0.80 },
      { x: -146, y: 116, r: 7.5, a: 0.66 },
      { x: -162, y: 128, r: 6.2, a: 0.62 }
    ];
    for (let i = 0; i < blossoms.length; i++) {
      const b = blossoms[i];
      drawFivePetalFlower(b.x, b.y, b.r, 'rgba(248, 224, 230, ' + b.a + ')', 'rgba(208, 126, 144, 0.55)', 'rgba(205, 118, 130, 0.75)', i * 0.6);
    }
    ctx.restore();

    // 2) 左上边缘柔垂柳丝（桌面端呈现，极低透明度避免干扰左侧名帖）
    if (vw >= 960) {
      ctx.save();
      ctx.translate(18, 56);
      const strands = [
        { ox: 0, len: 138, phase: 0.2 },
        { ox: 18, len: 174, phase: 1.1 },
        { ox: 34, len: 112, phase: 2.0 }
      ];
      for (let s = 0; s < strands.length; s++) {
        const st = strands[s];
        const bend = Math.sin(t * 0.85 + st.phase) * 14 + 6;
        ctx.strokeStyle = 'rgba(72, 118, 98, 0.26)';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(st.ox, 0);
        ctx.quadraticCurveTo(st.ox + bend * 0.5, st.len * 0.55, st.ox + bend, st.len);
        ctx.stroke();

        // 纤细嫩柳叶
        for (let k = 1; k <= 5; k++) {
          const u = k / 5.5;
          const lx = st.ox + bend * (u * u * 0.6 + u * 0.4);
          const ly = st.len * u;
          const side = k % 2 === 0 ? 1 : -1;
          ctx.save();
          ctx.translate(lx, ly);
          ctx.rotate(side * 0.52 + bend * 0.01);
          ctx.fillStyle = 'rgba(92, 142, 114, 0.34)';
          ctx.beginPath();
          ctx.ellipse(side * 5, 2, 7.5, 2.0, side * 0.35, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      ctx.restore();
    }
  }

  /** 夏：池畔青荷叶、晶莹露珠与含苞青莲 */
  function drawSummerBotanicals(t) {
    const scale = Math.min(1, vw / 1280);
    const bob1 = Math.sin(t * 1.1) * 2.5;
    const bob2 = Math.sin(t * 0.9 + 1.8) * 2.0;

    // 右下角水畔荷叶群（严控在角落不遮挡正文）
    ctx.save();
    ctx.translate(vw - 24 * scale, vh - 26 * scale);
    ctx.scale(scale, scale);

    drawLotusPad(-42, -16 + bob1, 56, -0.45, 0.42);
    drawLotusPad(-108, 22 + bob2, 38, 0.85, 0.34);
    drawLotusPad(14, -76 + bob2, 34, -1.65, 0.32);

    // 荷叶上微晃的晶莹小水珠
    ctx.fillStyle = 'rgba(255, 255, 250, 0.72)';
    ctx.beginPath();
    ctx.arc(-50 + Math.sin(t * 1.6) * 1.5, -22 + bob1, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(-34 + Math.cos(t * 1.4) * 1.2, -12 + bob1, 1.8, 0, Math.PI * 2);
    ctx.fill();

    // 含苞素粉青莲
    drawLotusBud(-14, -36 + bob1 * 0.8, 15);
    ctx.restore();

    // 左下角一叶小荷平衡构图（桌面端）
    if (vw >= 960) {
      ctx.save();
      ctx.translate(32, vh - 28);
      ctx.scale(scale, scale);
      drawLotusPad(10, 4 + bob2, 42, 0.55, 0.30);
      ctx.restore();
    }
  }

  function drawLotusPad(x, y, r, notchAng, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(notchAng);

    // 水下偏移淡影
    ctx.fillStyle = 'rgba(22, 48, 48, ' + (alpha * 0.24).toFixed(3) + ')';
    ctx.beginPath();
    ctx.arc(-8, 11, r * 0.98, 0.16, Math.PI * 2 - 0.16);
    ctx.lineTo(-8, 11);
    ctx.closePath();
    ctx.fill();

    // 青碧荷叶本体（带自然浅V形缺口）
    const grad = ctx.createRadialGradient(-r * 0.15, -r * 0.15, 2, 0, 0, r);
    grad.addColorStop(0, 'rgba(124, 168, 152, ' + (alpha * 1.15).toFixed(3) + ')');
    grad.addColorStop(0.7, 'rgba(72, 118, 108, ' + alpha.toFixed(3) + ')');
    grad.addColorStop(1, 'rgba(46, 86, 82, ' + (alpha * 0.92).toFixed(3) + ')');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, 0.14, Math.PI * 2 - 0.14);
    ctx.closePath();
    ctx.fill();

    // 放射叶脉
    ctx.strokeStyle = 'rgba(232, 244, 236, ' + (alpha * 0.48).toFixed(3) + ')';
    ctx.lineWidth = 0.85;
    for (let k = 0; k < 9; k++) {
      const a = 0.36 + (k / 8) * (Math.PI * 2 - 0.72);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLotusBud(x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-0.22);
    // 外层花瓣
    const petals = [
      { ang: -0.45, scx: 0.65, scy: 0.92, col: 'rgba(246, 224, 226, 0.72)' },
      { ang:  0.45, scx: 0.65, scy: 0.92, col: 'rgba(246, 224, 226, 0.72)' },
      { ang: -0.22, scx: 0.72, scy: 1.00, col: 'rgba(252, 238, 240, 0.82)' },
      { ang:  0.22, scx: 0.72, scy: 1.00, col: 'rgba(252, 238, 240, 0.82)' },
      { ang:  0.00, scx: 0.62, scy: 1.08, col: 'rgba(255, 248, 247, 0.90)' }
    ];
    for (let i = 0; i < petals.length; i++) {
      const pt = petals[i];
      ctx.save();
      ctx.rotate(pt.ang);
      ctx.fillStyle = pt.col;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.6);
      ctx.quadraticCurveTo(-s * 0.58 * pt.scx, 0, 0, -s * pt.scy);
      ctx.quadraticCurveTo(s * 0.58 * pt.scx, 0, 0, s * 0.6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  }

  /** 秋：右上角斜探红枫枝 */
  function drawAutumnBotanicals(t) {
    const scale = Math.min(1, vw / 1280);
    const sway = Math.sin(t * 0.8) * 0.03 + Math.sin(t * 1.65 + 0.7) * 0.01;

    ctx.save();
    ctx.translate(vw + 6, 54);
    ctx.scale(scale, scale);
    ctx.rotate(sway);

    // 深褐枫枝
    ctx.strokeStyle = 'rgba(78, 54, 40, 0.42)';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.quadraticCurveTo(-76, 38, -152, 86);
    ctx.stroke();

    ctx.lineWidth = 1.7;
    ctx.beginPath();
    ctx.moveTo(-66, 36);
    ctx.quadraticCurveTo(-116, 16, -158, 32);
    ctx.moveTo(-104, 56);
    ctx.quadraticCurveTo(-124, 92, -148, 124);
    ctx.stroke();

    const leaves = [
      { x: -48, y: 24, size: 12, rot: -2.2, col: '#b8462c', a: 0.76 },
      { x: -92, y: 28, size: 14, rot: -2.6, col: '#cb613c', a: 0.72 },
      { x: -146, y: 34, size: 13, rot: -2.1, col: '#d49a3f', a: 0.76 },
      { x: -116, y: 66, size: 15, rot: -2.5, col: '#a43a24', a: 0.78 },
      { x: -150, y: 88, size: 14, rot: -1.9, col: '#c14c2e', a: 0.78 },
      { x: -142, y: 120, size: 11, rot: -1.5, col: '#d49a3f', a: 0.68 }
    ];
    for (let i = 0; i < leaves.length; i++) {
      const lf = leaves[i];
      drawMapleLeaf({
        x: lf.x,
        y: lf.y,
        size: lf.size,
        rot: lf.rot + Math.sin(t * 1.4 + i) * 0.08,
        flip: 0,
        alpha: lf.a,
        fill: lf.col
      });
    }
    ctx.restore();
  }

  /** 冬：右上水墨寒梅红蕾 + 边角微霜冰纹 + 池面寒雾 */
  function drawWinterBotanicals(t) {
    const scale = Math.min(1, vw / 1280);
    const sway = Math.sin(t * 0.65) * 0.02 + Math.sin(t * 1.4) * 0.008;

    // 1) 池底极轻寒潭薄雾（缓缓飘移）
    ctx.save();
    const mistX1 = vw * 0.62 + Math.sin(t * 0.16) * 70;
    const mistY1 = vh * 0.88;
    const g1 = ctx.createRadialGradient(mistX1, mistY1, 10, mistX1, mistY1, vw * 0.38);
    g1.addColorStop(0, 'rgba(246, 251, 255, 0.24)');
    g1.addColorStop(0.55, 'rgba(232, 242, 250, 0.10)');
    g1.addColorStop(1, 'rgba(232, 242, 250, 0)');
    ctx.fillStyle = g1;
    ctx.fillRect(0, vh * 0.45, vw, vh * 0.55);
    ctx.restore();

    // 2) 左下角极淡窗角微霜冰晶纹（仅桌面/平板）
    if (vw >= 720) {
      drawCornerFrost(16, vh - 16, 1, -1, 78 * scale);
      drawCornerFrost(vw - 16, vh - 16, -1, -1, 64 * scale);
    }

    // 3) 右上角水墨寒梅斜枝（枯枝虬劲 + 朱砂红梅 + 含苞红蕾，与朱砂印和红鲤遥相呼应）
    ctx.save();
    ctx.translate(vw + 6, 56);
    ctx.scale(scale, scale);
    ctx.rotate(sway);

    // 苍劲焦墨梅枝（带微折角感）
    ctx.strokeStyle = 'rgba(34, 46, 58, 0.48)';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 3.6;
    ctx.beginPath();
    ctx.moveTo(0, 14);
    ctx.lineTo(-48, 30);
    ctx.lineTo(-96, 62);
    ctx.lineTo(-154, 86);
    ctx.stroke();

    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(-48, 30);
    ctx.lineTo(-98, 22);
    ctx.lineTo(-142, 34);
    ctx.moveTo(-96, 62);
    ctx.lineTo(-116, 106);
    ctx.lineTo(-144, 134);
    ctx.stroke();

    // 枝上薄雪覆白
    ctx.strokeStyle = 'rgba(252, 254, 255, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-8, 13);
    ctx.lineTo(-47, 27);
    ctx.lineTo(-93, 58);
    ctx.stroke();

    // 红梅五瓣花朵与小花苞
    const plums = [
      { x: -64, y: 24, r: 8.4, bud: false },
      { x: -108, y: 24, r: 7.4, bud: false },
      { x: -138, y: 34, r: 4.0, bud: true },
      { x: -94, y: 60, r: 10.2, bud: false },
      { x: -132, y: 77, r: 8.6, bud: false },
      { x: -156, y: 86, r: 4.2, bud: true },
      { x: -118, y: 106, r: 8.0, bud: false },
      { x: -144, y: 132, r: 3.8, bud: true }
    ];
    for (let i = 0; i < plums.length; i++) {
      const pm = plums[i];
      if (pm.bud) {
        ctx.fillStyle = 'rgba(176, 56, 56, 0.80)';
        ctx.beginPath();
        ctx.arc(pm.x, pm.y, pm.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        drawFivePetalFlower(pm.x, pm.y, pm.r, 'rgba(182, 62, 62, 0.78)', 'rgba(144, 42, 46, 0.42)', 'rgba(248, 226, 164, 0.90)', i * 0.7);
      }
    }
    ctx.restore();
  }

  function drawCornerFrost(x, y, sx, sy, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    ctx.strokeStyle = 'rgba(250, 253, 255, 0.34)';
    ctx.lineCap = 'round';
    const rays = [0.18, 0.52, 0.92, 1.32];
    for (let i = 0; i < rays.length; i++) {
      const a = rays[i];
      const len = size * (i === 1 || i === 2 ? 1.0 : 0.72);
      const ex = Math.cos(a) * len;
      const ey = Math.sin(a) * len;
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // 冰晶分枝
      ctx.lineWidth = 0.75;
      for (let k = 1; k <= 2; k++) {
        const u = k * 0.36;
        const bx = ex * u;
        const by = ey * u;
        const bLen = len * (0.28 - k * 0.06);
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a + 0.55) * bLen, by + Math.sin(a + 0.55) * bLen);
        ctx.moveTo(bx, by);
        ctx.lineTo(bx + Math.cos(a - 0.55) * bLen, by + Math.sin(a - 0.55) * bLen);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  function drawFivePetalFlower(x, y, r, fill, stroke, stamen, rotOffset) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotOffset || 0);
    for (let k = 0; k < 5; k++) {
      const a = (Math.PI * 2 * k) / 5;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.arc(0, -r * 0.52, r * 0.48, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 0.5;
      ctx.stroke();
      ctx.restore();
    }
    // 花蕊
    ctx.fillStyle = stamen;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 偶发动态生灵：春燕、夏蜻蜓、秋雁阵
  // -------------------------------------------------------------------------
  function updateAndDrawCreatures(dt, now) {
    if (now >= nextCreatureAt) {
      if (currentSeason === 'spring' && !swallow) {
        swallow = {
          x: -40,
          y: vh * (0.18 + Math.random() * 0.28),
          vx: 118 + Math.random() * 35,
          vy: -14 + Math.random() * 28,
          phase: 0
        };
        nextCreatureAt = now + 14000 + Math.random() * 8000;
      } else if (currentSeason === 'summer' && !dragonfly) {
        const startRight = Math.random() < 0.5;
        dragonfly = {
          x: startRight ? vw + 26 : -26,
          y: vh * (0.34 + Math.random() * 0.34),
          tx: vw * (0.42 + Math.random() * 0.24),
          ty: vh * (0.36 + Math.random() * 0.32),
          angle: startRight ? Math.PI : 0,
          phase: 0,
          state: 'approach', // approach -> hover -> leave
          stateAge: 0,
          tapped: false
        };
        nextCreatureAt = now + 11000 + Math.random() * 7000;
      } else if (currentSeason === 'autumn' && !geeseFlock) {
        geeseFlock = {
          x: vw + 60,
          y: vh * (0.14 + Math.random() * 0.16),
          vx: -48 - Math.random() * 14,
          vy: 7 + Math.random() * 6,
          phase: 0
        };
        nextCreatureAt = now + 15000 + Math.random() * 8000;
      }
    }

    // 1) 春燕掠影
    if (swallow && currentSeason === 'spring') {
      swallow.phase += dt * 7.8;
      swallow.x += swallow.vx * dt;
      swallow.y += (swallow.vy + Math.sin(swallow.phase * 0.38) * 26) * dt;
      drawInkSwallow(swallow.x, swallow.y, swallow.phase);
      if (swallow.x > vw + 70 || swallow.y < -50 || swallow.y > vh + 50) {
        swallow = null;
      }
    }

    // 2) 夏蜻蜓点水
    if (dragonfly && currentSeason === 'summer') {
      dragonfly.phase += dt * 28;
      dragonfly.stateAge += dt;

      if (dragonfly.state === 'approach') {
        const dx = dragonfly.tx - dragonfly.x;
        const dy = dragonfly.ty - dragonfly.y;
        const dist = Math.hypot(dx, dy);
        dragonfly.angle = Math.atan2(dy, dx);
        const spd = Math.min(180, 60 + dist * 1.1);
        dragonfly.x += Math.cos(dragonfly.angle) * spd * dt;
        dragonfly.y += Math.sin(dragonfly.angle) * spd * dt;
        if (dist < 16) {
          dragonfly.state = 'hover';
          dragonfly.stateAge = 0;
        }
      } else if (dragonfly.state === 'hover') {
        dragonfly.y += Math.sin(dragonfly.stateAge * 5.2) * 8 * dt;
        if (!dragonfly.tapped && dragonfly.stateAge > 0.65) {
          dragonfly.tapped = true;
          addRainRing(dragonfly.x, dragonfly.y + 8, 46, 'rgba(255, 253, 246, 0.62)', 1.4);
          triggerPond(dragonfly.x, dragonfly.y + 8, 0.42);
        }
        if (dragonfly.stateAge > 1.75) {
          dragonfly.state = 'leave';
          dragonfly.stateAge = 0;
          dragonfly.leaveAng = -0.35 - Math.random() * 0.55;
        }
      } else {
        dragonfly.angle = dragonfly.leaveAng;
        dragonfly.x += Math.cos(dragonfly.angle) * 210 * dt;
        dragonfly.y += Math.sin(dragonfly.angle) * 210 * dt;
        if (dragonfly.x < -60 || dragonfly.x > vw + 60 || dragonfly.y < -60) {
          dragonfly = null;
        }
      }
      if (dragonfly) drawDragonfly(dragonfly);
    }

    // 3) 秋雁阵
    if (geeseFlock && currentSeason === 'autumn') {
      geeseFlock.phase += dt * 4.4;
      geeseFlock.x += geeseFlock.vx * dt;
      geeseFlock.y += geeseFlock.vy * dt;
      const offsets = [
        { dx: 0, dy: 0, s: 1.0, p: 0 },
        { dx: 22, dy: -11, s: 0.86, p: 1.1 },
        { dx: 26, dy: 12, s: 0.84, p: 2.2 },
        { dx: 46, dy: -20, s: 0.72, p: 0.6 }
      ];
      for (let i = 0; i < offsets.length; i++) {
        const o = offsets[i];
        drawInkGoose(geeseFlock.x + o.dx, geeseFlock.y + o.dy, o.s, geeseFlock.phase + o.p);
      }
      if (geeseFlock.x < -120) {
        geeseFlock = null;
      }
    }
  }

  function drawInkSwallow(x, y, phase) {
    const flap = Math.sin(phase) * 7.5;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(34, 44, 54, 0.44)';
    ctx.fillStyle = 'rgba(34, 44, 54, 0.44)';
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    // 简笔水墨燕翼与剪尾
    ctx.beginPath();
    ctx.moveTo(-11, -2 - flap * 0.5);
    ctx.quadraticCurveTo(-3, -6 - flap, 4, 0);
    ctx.quadraticCurveTo(10, -5 - flap * 0.8, 14, -2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, 0);
    ctx.lineTo(-10, 4);
    ctx.moveTo(-2, 0);
    ctx.lineTo(-8, 6);
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();
  }

  function drawDragonfly(df) {
    const wingBeat = Math.sin(df.phase) * 0.28;
    ctx.save();
    ctx.translate(df.x, df.y);
    ctx.rotate(df.angle);

    // 淡投影
    ctx.fillStyle = 'rgba(22, 46, 48, 0.10)';
    ctx.beginPath();
    ctx.ellipse(-6, 12, 11, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // 轻纱四翼
    ctx.fillStyle = 'rgba(248, 252, 250, 0.56)';
    ctx.strokeStyle = 'rgba(42, 91, 95, 0.25)';
    ctx.lineWidth = 0.6;
    for (let side = -1; side <= 1; side += 2) {
      ctx.save();
      ctx.rotate(side * (1.28 + wingBeat));
      ctx.beginPath();
      ctx.ellipse(2, side * 9, 2.6, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.rotate(side * (1.62 - wingBeat * 0.8));
      ctx.beginPath();
      ctx.ellipse(-2, side * 7.5, 2.2, 8.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 纤细青碧身尾
    ctx.strokeStyle = 'rgba(42, 102, 104, 0.78)';
    ctx.lineWidth = 1.7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(-15, 0);
    ctx.stroke();

    ctx.fillStyle = 'rgba(32, 74, 78, 0.85)';
    ctx.beginPath();
    ctx.arc(5.5, 0, 2.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawInkGoose(x, y, s, phase) {
    const flap = Math.sin(phase) * 4.5 * s;
    ctx.save();
    ctx.translate(x, y);
    ctx.strokeStyle = 'rgba(54, 44, 36, 0.36)';
    ctx.lineWidth = 1.35 * s;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-9 * s, flap);
    ctx.quadraticCurveTo(-3 * s, -4 * s - flap * 0.5, 0, 0);
    ctx.quadraticCurveTo(3 * s, -4 * s - flap * 0.5, 9 * s, flap);
    ctx.stroke();
    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 单体飘落物绘制
  // -------------------------------------------------------------------------
  function drawSakuraPetal(p) {
    const s = p.size;
    const squash = 0.36 + 0.64 * Math.abs(Math.cos(p.flip));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, squash);
    ctx.globalAlpha = p.alpha;

    ctx.fillStyle = 'rgba(28, 38, 44, 0.07)';
    ctx.beginPath();
    ctx.ellipse(-2, 4, s * 0.72, s * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, s * 0.95);
    ctx.bezierCurveTo(-s * 0.95, s * 0.35, -s * 0.85, -s * 0.75, -s * 0.16, -s * 0.92);
    ctx.lineTo(0, -s * 0.62);
    ctx.lineTo(s * 0.16, -s * 0.92);
    ctx.bezierCurveTo(s * 0.85, -s * 0.75, s * 0.95, s * 0.35, 0, s * 0.95);
    ctx.closePath();

    ctx.fillStyle = p.fill;
    ctx.fill();
    ctx.strokeStyle = p.edge;
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.restore();
  }

  function drawOsmanthus(p) {
    const s = p.size;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.fill;
    for (let k = 0; k < 4; k++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.beginPath();
      ctx.ellipse(0, -s * 0.55, s * 0.36, s * 0.52, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawGinkgoLeaf(p) {
    const s = p.size;
    const squash = 0.42 + 0.58 * Math.abs(Math.cos(p.flip));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, squash);
    ctx.globalAlpha = p.alpha;

    ctx.fillStyle = 'rgba(37, 32, 27, 0.08)';
    ctx.beginPath();
    ctx.arc(-3, 5, s * 0.68, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, s * 0.55);
    ctx.quadraticCurveTo(-s * 1.05, -s * 0.05, -s * 0.82, -s * 0.65);
    ctx.quadraticCurveTo(-s * 0.38, -s * 0.96, -s * 0.06, -s * 0.76);
    ctx.lineTo(0, -s * 0.48);
    ctx.lineTo(s * 0.06, -s * 0.76);
    ctx.quadraticCurveTo(s * 0.38, -s * 0.96, s * 0.82, -s * 0.65);
    ctx.quadraticCurveTo(s * 1.05, -s * 0.05, 0, s * 0.55);
    ctx.closePath();
    ctx.fillStyle = p.fill;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, s * 0.52);
    ctx.quadraticCurveTo(s * 0.08, s * 0.92, s * 0.16, s * 1.15);
    ctx.strokeStyle = 'rgba(110, 74, 34, 0.65)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    ctx.restore();
  }

  function drawMapleLeaf(p) {
    const s = p.size;
    const squash = 0.42 + 0.58 * Math.abs(Math.cos(p.flip));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, squash);
    ctx.globalAlpha = p.alpha;

    ctx.fillStyle = 'rgba(37, 32, 27, 0.075)';
    ctx.beginPath();
    ctx.arc(-3, 5, s * 0.64, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, s * 0.48);
    ctx.lineTo(-s * 0.72, s * 0.38);
    ctx.lineTo(-s * 0.34, s * 0.12);
    ctx.lineTo(-s * 0.92, -s * 0.18);
    ctx.lineTo(-s * 0.36, -s * 0.26);
    ctx.lineTo(0, -s * 0.96);
    ctx.lineTo(s * 0.36, -s * 0.26);
    ctx.lineTo(s * 0.92, -s * 0.18);
    ctx.lineTo(s * 0.34, s * 0.12);
    ctx.lineTo(s * 0.72, s * 0.38);
    ctx.closePath();
    ctx.fillStyle = p.fill;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, s * 0.45);
    ctx.lineTo(0, s * 1.05);
    ctx.strokeStyle = 'rgba(122, 46, 28, 0.62)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();
  }

  function drawSnowflake(p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.globalAlpha = p.alpha;

    if (p.kind !== 'crystal') {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 1.65);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(0.55, 'rgba(244, 249, 255, 0.44)');
      g.addColorStop(1, 'rgba(244, 249, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 1.65, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.rotate(p.rot);
    ctx.strokeStyle = 'rgba(252, 254, 255, 0.92)';
    ctx.lineWidth = 0.95;
    ctx.lineCap = 'round';
    const r = p.size;
    for (let k = 0; k < 6; k++) {
      const a = (Math.PI / 3) * k;
      const cx = Math.cos(a);
      const sy = Math.sin(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(cx * r, sy * r);
      const bx = cx * r * 0.58;
      const by = sy * r * 0.58;
      const bLen = r * 0.32;
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a + 0.65) * bLen, by + Math.sin(a + 0.65) * bLen);
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a - 0.65) * bLen, by + Math.sin(a - 0.65) * bLen);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSummerMote(p) {
    const twinkle = 0.55 + 0.45 * Math.sin(p.phase);
    ctx.save();
    ctx.globalAlpha = p.alpha * twinkle;
    const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size * 2.8);
    g.addColorStop(0, 'rgba(255, 251, 232, 0.95)');
    g.addColorStop(0.5, 'rgba(246, 244, 224, 0.35)');
    g.addColorStop(1, 'rgba(246, 244, 224, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawOneParticle(p) {
    if (p.kind === 'petal') drawSakuraPetal(p);
    else if (p.kind === 'ginkgo') drawGinkgoLeaf(p);
    else if (p.kind === 'maple') drawMapleLeaf(p);
    else if (p.kind === 'osmanthus') drawOsmanthus(p);
    else if (p.kind === 'mote') drawSummerMote(p);
    else drawSnowflake(p);
  }

  // -------------------------------------------------------------------------
  // 物理更新（含柔和鼠标气流扰动）
  // -------------------------------------------------------------------------
  function applyBreeze(p, dt, now) {
    if (now > breezePtr.activeUntil) return;
    const dx = p.x - breezePtr.x;
    const dy = p.y - breezePtr.y;
    const d2 = dx * dx + dy * dy;
    if (d2 < 120 * 120) {
      const f = (1 - Math.sqrt(d2) / 120) * 0.42;
      p.x += breezePtr.vx * f * dt;
      p.y += breezePtr.vy * f * dt;
    }
  }

  function updateParticles(dt, now) {
    animTime += dt;

    if (currentSeason === 'summer' && now >= nextRainDropAt) {
      nextRainDropAt = now + 1200 + Math.random() * 1400;
      const rx = vw * (0.36 + Math.random() * 0.58);
      const ry = vh * (0.14 + Math.random() * 0.74);
      addRainRing(rx, ry, 44 + Math.random() * 20, 'rgba(255, 253, 246, 0.52)', 1.55);
      addRainRing(rx, ry, 24 + Math.random() * 12, 'rgba(42, 91, 95, 0.22)', 1.15);
      triggerPond(rx, ry, 0.34);
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      applyBreeze(p, dt, now);

      if (p.kind === 'mote') {
        p.phase += dt * p.speed;
        p.x += (p.vx + Math.sin(p.phase * 0.7) * 6) * dt;
        p.y += p.vy * dt;
        if (p.y < -16) { p.y = vh + 16; p.x = Math.random() * vw; }
        if (p.x < -16) p.x = vw + 16;
        if (p.x > vw + 16) p.x = -16;
        continue;
      }

      if (p.kind === 'petal' || p.kind === 'ginkgo' || p.kind === 'maple' || p.kind === 'osmanthus') {
        if (!p.landed) {
          p.swayPhase += dt * (p.kind === 'petal' || p.kind === 'osmanthus' ? 1.55 : 1.15);
          p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          if (p.flip != null) p.flip += p.vflip * dt;

          if (p.y >= p.landY && p.x > vw * 0.26 && p.x < vw * 0.96) {
            p.landed = true;
            p.landAge = 0;
            const ringCol = p.kind === 'petal'
              ? 'rgba(250, 232, 236, 0.58)'
              : 'rgba(248, 236, 210, 0.52)';
            addRainRing(p.x, p.y, 32, ringCol, 1.4);
            triggerPond(p.x, p.y, 0.22);
          } else if (p.y > vh + 36 || p.x < -80) {
            particles[i] = createParticle(currentSeason, false);
          }
        } else {
          p.landAge += dt;
          p.x += Math.sin(p.landAge * 2.2 + i) * 5 * dt;
          p.rot += 0.12 * dt;
          p.alpha *= Math.exp(-dt * 1.15);
          if (p.landAge > 2.2 || p.alpha < 0.03) {
            particles[i] = createParticle(currentSeason, false);
          }
        }
        continue;
      }

      // winter snow & crystals
      p.swayPhase += dt * 1.05;
      p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      if (p.kind === 'crystal' && p.y >= p.meltY && p.x > vw * 0.28) {
        addRainRing(p.x, p.y, 26, 'rgba(248, 252, 255, 0.50)', 1.25);
        triggerPond(p.x, p.y, 0.16);
        particles[i] = createParticle(currentSeason, false);
      } else if (p.y > vh + 24 || p.x < -60) {
        particles[i] = createParticle(currentSeason, false);
      }
    }

    // 点击水面激起的少量当季微粒
    for (let i = burstParticles.length - 1; i >= 0; i--) {
      const b = burstParticles[i];
      b.burstAge += dt;
      if (b.burstAge >= b.burstLife) {
        burstParticles.splice(i, 1);
      } else {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vx *= Math.exp(-dt * 1.9);
        b.vy += 12 * dt;
        b.rot += (b.vrot || 0.8) * dt;
        if (b.flip != null) b.flip += (b.vflip || 1.2) * dt;
        b.alpha = (1 - b.burstAge / b.burstLife) * 0.72;
      }
    }

    for (let i = rainRings.length - 1; i >= 0; i--) {
      const rg = rainRings[i];
      rg.age += dt;
      if (rg.age >= rg.life) {
        rainRings.splice(i, 1);
      } else {
        const t = rg.age / rg.life;
        rg.r = 2 + (rg.maxR - 2) * (1 - Math.pow(1 - t, 2.2));
      }
    }
  }

  function renderFrame(dt, now) {
    if (!ctx) return;
    ctx.clearRect(0, 0, vw, vh);

    // 1) 四季水墨边角枝叶/荷叶/微霜寒雾
    if (currentSeason === 'spring') drawSpringBotanicals(animTime);
    else if (currentSeason === 'summer') drawSummerBotanicals(animTime);
    else if (currentSeason === 'autumn') drawAutumnBotanicals(animTime);
    else drawWinterBotanicals(animTime);

    // 2) 水面微雨/落花波圈
    for (let i = 0; i < rainRings.length; i++) {
      const rg = rainRings[i];
      const t = rg.age / rg.life;
      const a = (1 - t) * (1 - t);
      if (a <= 0.01) continue;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.strokeStyle = rg.colorRgba;
      ctx.lineWidth = 1.15 * (1 - t * 0.4);
      ctx.stroke();
      ctx.restore();
    }

    // 3) 季节飘落主粒子与点击散落微粒
    for (let i = 0; i < particles.length; i++) {
      drawOneParticle(particles[i]);
    }
    for (let i = 0; i < burstParticles.length; i++) {
      drawOneParticle(burstParticles[i]);
    }

    // 4) 偶发季节生灵（春燕 / 夏蜻蜓 / 秋雁阵）
    if (!reduceMotion && dt > 0) {
      updateAndDrawCreatures(dt, now);
    }
  }

  function renderStaticFrame() {
    if (!ctx) return;
    resetScene();
    animTime = 1.6;
    renderFrame(0, performance.now());
  }

  function loop(now) {
    rafId = null;
    if (document.hidden || reduceMotion) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
    lastNow = now;
    updateParticles(dt, now);
    renderFrame(dt, now);
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (!ctx || reduceMotion || document.hidden || rafId !== null) return;
    lastNow = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function resize() {
    if (!canvas || !ctx) return;
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.max(1, Math.floor(vw * dpr));
    canvas.height = Math.max(1, Math.floor(vh * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduceMotion) renderStaticFrame();
  }

  // 鼠标滑动产生极轻气流
  let prevPtrX = null;
  let prevPtrY = null;
  window.addEventListener('pointermove', (e) => {
    if (reduceMotion || e.pointerType === 'touch') return;
    if (prevPtrX !== null) {
      breezePtr.vx = Math.max(-180, Math.min(180, (e.clientX - prevPtrX) * 6));
      breezePtr.vy = Math.max(-180, Math.min(180, (e.clientY - prevPtrY) * 6));
      breezePtr.x = e.clientX;
      breezePtr.y = e.clientY;
      breezePtr.activeUntil = performance.now() + 260;
    }
    prevPtrX = e.clientX;
    prevPtrY = e.clientY;
  }, { passive: true });

  // 点击空白水面时散出少量当季意象微粒
  window.addEventListener('click', (e) => {
    if (reduceMotion || e.button !== 0) return;
    const t = e.target;
    if (t && t.closest && t.closest('a, button, summary, .paper-surface, .rail, .masthead, .koi-hud')) {
      return;
    }
    spawnClickBurst(e.clientX, e.clientY);
  });

  window.addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else if (!reduceMotion) start();
  });

  if (reduceMotionQuery.addEventListener) {
    reduceMotionQuery.addEventListener('change', (e) => {
      reduceMotion = e.matches;
      if (reduceMotion) {
        stop();
        renderStaticFrame();
      } else {
        resetScene();
        start();
      }
    });
  }

  resize();
  resetScene();
  applySeasonToDOM();
  if (reduceMotion) {
    renderFrame(0, performance.now());
  } else {
    start();
  }
})();
