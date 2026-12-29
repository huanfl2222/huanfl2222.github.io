/**
 * 原创实时四季系统：「四时池影 · 春夏秋冬」
 * --------------------------------------------------------------------------
 * - 默认严格跟随访客本地真实月份自动切换（3–5月春、6–8月夏、9–11月秋、12–2月冬）
 * - 支持 URL 参数 ?season=spring|summer|autumn|winter 直接预览指定季节
 * - 顶部书眉胶囊可一键循环体验「春 → 夏 → 秋 → 冬 → 自动(当季)」
 * - 专属轻盈 Canvas2D 季节意象：
 *   春：樱花瓣飘落触水泛澜 | 夏：微雨轻落池面涟漪与日光浮尘
 *   秋：银杏扇叶与红枫摇曳飘零 | 冬：多景深静雪与微霜晶星缓缓融水
 * - 严格尊重 prefers-reduced-motion 与后台标签页休眠省电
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
    resetParticles();
    applySeasonToDOM();
    if (reduceMotion) renderStaticFrame();
  }

  function cycleSeason() {
    const real = getRealSeason();
    const idx = ORDER.indexOf(currentSeason);
    const next = ORDER[(idx + 1) % ORDER.length];
    // 当从手动预览循环回到真实当季时，自动恢复为「跟随真实时间」状态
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

  // 每 30 分钟检查一次真实日期（跨季长开页面也能自动流转）
  setInterval(() => {
    if (!isAuto) return;
    const real = getRealSeason();
    if (real !== currentSeason) {
      setSeason(real, true);
    }
  }, 30 * 60 * 1000);

  // =========================================================================
  // 季节飘落意象画布 (#season-canvas)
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

  const particles = [];
  const rainRings = [];
  let nextRainDropAt = 0;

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
    if (rainRings.length > 16) rainRings.shift();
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

  function createParticle(season, randomY) {
    const startY = randomY ? Math.random() * vh : (-24 - Math.random() * vh * 0.25);

    if (season === 'spring') {
      const palette = [
        { fill: '#f6d6dc', edge: '#dfa8b4' },
        { fill: '#fae9ec', edge: '#e6bcc6' },
        { fill: '#ecc0c9', edge: '#d293a2' }
      ];
      const pick = palette[Math.floor(Math.random() * palette.length)];
      return {
        kind: 'petal',
        x: Math.random() * (vw + 160) - 60,
        y: startY,
        vx: -14 - Math.random() * 18,
        vy: 18 + Math.random() * 20,
        size: 5.2 + Math.random() * 4.4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 1.1,
        flip: Math.random() * Math.PI * 2,
        vflip: 1.2 + Math.random() * 1.4,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 12 + Math.random() * 18,
        alpha: 0.58 + Math.random() * 0.28,
        fill: pick.fill,
        edge: pick.edge,
        landY: Math.random() < 0.35 ? vh * (0.48 + Math.random() * 0.44) : vh + 60,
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
        size: 1.6 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        speed: 0.9 + Math.random() * 1.1,
        alpha: 0.22 + Math.random() * 0.32
      };
    }

    if (season === 'autumn') {
      const isGinkgo = Math.random() < 0.56;
      const ginkgoColors = ['#d7a64c', '#c88f38', '#e2bc6b'];
      const mapleColors = ['#b8462c', '#9f3b26', '#cb613c'];
      const colors = isGinkgo ? ginkgoColors : mapleColors;
      return {
        kind: isGinkgo ? 'ginkgo' : 'maple',
        x: Math.random() * (vw + 180) - 60,
        y: startY,
        vx: -16 - Math.random() * 20,
        vy: 20 + Math.random() * 22,
        size: isGinkgo ? (8.2 + Math.random() * 4.8) : (8.8 + Math.random() * 5.2),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 0.95,
        flip: Math.random() * Math.PI * 2,
        vflip: 0.95 + Math.random() * 1.1,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 18 + Math.random() * 26,
        alpha: 0.62 + Math.random() * 0.26,
        fill: colors[Math.floor(Math.random() * colors.length)],
        landY: Math.random() < 0.30 ? vh * (0.52 + Math.random() * 0.42) : vh + 70,
        landed: false,
        landAge: 0
      };
    }

    // winter: 远景柔雪点 + 近景细腻六瓣冰晶
    const crystal = Math.random() < 0.48;
    return {
      kind: crystal ? 'crystal' : 'snow',
      x: Math.random() * (vw + 120) - 40,
      y: startY,
      vx: -6 - Math.random() * 12,
      vy: crystal ? (16 + Math.random() * 18) : (10 + Math.random() * 14),
      size: crystal ? (3.4 + Math.random() * 2.8) : (1.5 + Math.random() * 1.9),
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.6,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 8 + Math.random() * 16,
      alpha: crystal ? (0.48 + Math.random() * 0.30) : (0.36 + Math.random() * 0.34),
      meltY: crystal && Math.random() < 0.25 ? vh * (0.50 + Math.random() * 0.45) : vh + 40
    };
  }

  function resetParticles() {
    particles.length = 0;
    rainRings.length = 0;
    const isNarrow = vw < 680;
    const counts = {
      spring: isNarrow ? 12 : 19,
      summer: isNarrow ? 9 : 14,
      autumn: isNarrow ? 10 : 16,
      winter: isNarrow ? 20 : 32
    };
    const n = counts[currentSeason] || 18;
    for (let i = 0; i < n; i++) {
      particles.push(createParticle(currentSeason, true));
    }
    nextRainDropAt = performance.now() + 900;
  }

  function drawSakuraPetal(p) {
    const s = p.size;
    const squash = 0.36 + 0.64 * Math.abs(Math.cos(p.flip));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, squash);
    ctx.globalAlpha = p.alpha;

    // 淡投影
    ctx.fillStyle = 'rgba(28, 38, 44, 0.08)';
    ctx.beginPath();
    ctx.ellipse(-2, 4, s * 0.72, s * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();

    // 带微缺口的精致樱花瓣轮廓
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

  function drawGinkgoLeaf(p) {
    const s = p.size;
    const squash = 0.42 + 0.58 * Math.abs(Math.cos(p.flip));
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.scale(1, squash);
    ctx.globalAlpha = p.alpha;

    // 柔和落叶影
    ctx.fillStyle = 'rgba(37, 32, 27, 0.08)';
    ctx.beginPath();
    ctx.arc(-3, 5, s * 0.68, 0, Math.PI * 2);
    ctx.fill();

    // 银杏扇叶（带中央小浅裂与纤细叶柄）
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

    // 纤秀五裂红枫意象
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

    if (p.kind === 'snow') {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, p.size * 1.6);
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(0.55, 'rgba(244, 249, 255, 0.45)');
      g.addColorStop(1, 'rgba(244, 249, 255, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, p.size * 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    // 细腻六瓣微雪晶星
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
      // 极细分支
      const bx = cx * r * 0.58;
      const by = sy * r * 0.58;
      const bLen = r * 0.30;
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

  function updateParticles(dt, now) {
    // 夏季不定时落下清脆微雨滴，激起双环与 WebGL2 水波焦散涟漪
    if (currentSeason === 'summer' && now >= nextRainDropAt) {
      nextRainDropAt = now + 1250 + Math.random() * 1400;
      const rx = vw * (0.38 + Math.random() * 0.56);
      const ry = vh * (0.14 + Math.random() * 0.74);
      addRainRing(rx, ry, 44 + Math.random() * 20, 'rgba(255, 253, 246, 0.52)', 1.55);
      addRainRing(rx, ry, 24 + Math.random() * 12, 'rgba(42, 91, 95, 0.20)', 1.15);
      triggerPond(rx, ry, 0.34);
    }

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];

      if (p.kind === 'mote') {
        p.phase += dt * p.speed;
        p.x += (p.vx + Math.sin(p.phase * 0.7) * 6) * dt;
        p.y += p.vy * dt;
        if (p.y < -16) { p.y = vh + 16; p.x = Math.random() * vw; }
        if (p.x < -16) p.x = vw + 16;
        if (p.x > vw + 16) p.x = -16;
        continue;
      }

      if (p.kind === 'petal' || p.kind === 'ginkgo' || p.kind === 'maple') {
        if (!p.landed) {
          p.swayPhase += dt * (p.kind === 'petal' ? 1.55 : 1.15);
          p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
          p.y += p.vy * dt;
          p.rot += p.vrot * dt;
          p.flip += p.vflip * dt;

          if (p.y >= p.landY && p.x > vw * 0.28 && p.x < vw * 0.96) {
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
          // 落水后随波轻漂并缓缓化去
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

      // winter snow & crystal
      p.swayPhase += dt * 1.05;
      p.x += (p.vx + Math.sin(p.swayPhase) * p.swayAmp) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      if (p.kind === 'crystal' && p.y >= p.meltY && p.x > vw * 0.30) {
        addRainRing(p.x, p.y, 26, 'rgba(248, 252, 255, 0.50)', 1.25);
        triggerPond(p.x, p.y, 0.16);
        particles[i] = createParticle(currentSeason, false);
      } else if (p.y > vh + 24 || p.x < -60) {
        particles[i] = createParticle(currentSeason, false);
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

  function renderFrame() {
    if (!ctx) return;
    ctx.clearRect(0, 0, vw, vh);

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

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (p.kind === 'petal') drawSakuraPetal(p);
      else if (p.kind === 'ginkgo') drawGinkgoLeaf(p);
      else if (p.kind === 'maple') drawMapleLeaf(p);
      else if (p.kind === 'mote') drawSummerMote(p);
      else drawSnowflake(p);
    }
  }

  function renderStaticFrame() {
    if (!ctx) return;
    resetParticles();
    renderFrame();
  }

  function loop(now) {
    rafId = null;
    if (document.hidden || reduceMotion) return;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
    lastNow = now;
    updateParticles(dt, now);
    renderFrame();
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
        resetParticles();
        start();
      }
    });
  }

  resize();
  resetParticles();
  applySeasonToDOM();
  if (reduceMotion) {
    renderFrame();
  } else {
    start();
  }
})();
