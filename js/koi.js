/**
 * 原创交互动效：「水墨丹青锦鲤 · 寻踪食字」（Canvas2D 柔体运动学 + 墨韵食字物理）
 * --------------------------------------------------------------------------
 * 核心特性：
 * 1. 11 节柔体脊柱链 + 水下石底投影 + 丝纱胸鳍/尾鳍 + 丹顶朱砂斑纹
 * 2. 锦鲤食字（两种自然触发方式）：
 *    - 随时点击任意非链接文字（段落、标题、标签、荣誉等）：光标下的那个汉字/英文词
 *      脱离纸面漂浮入水，锦鲤随即浮至水面加速游来、张口吸入吞食，并激起水墨飞溅与焦散涟漪；
 *    - 点击顶栏「食字 / Feed」按钮开启连续食字模式：鼠标在文字上轻轻划过，锦鲤便顺着光标
 *      沿路啃食经过的文字，吃饱后鱼身还会短暂变得微微圆润饱满！
 * 3. 不破坏阅读与布局：被吃掉的字以 inline 透明占位（零重排抖动），约 14 秒后如宣纸渗墨般自动复原，
 *    也可通过右下角状态胶囊一键立即复原全部文字。
 */

(function () {
  'use strict';

  const koiCanvas = document.getElementById('koi-canvas');
  const fxCanvas = document.getElementById('ink-fx-canvas');
  if (!koiCanvas) return;
  const ctx = koiCanvas.getContext('2d');
  const fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
  if (!ctx) return;

  const feedToggleBtn = document.getElementById('feed-toggle');
  const hudEl = document.getElementById('koi-hud');
  const hudTextEl = document.getElementById('koi-hud-text');
  const restoreBtn = document.getElementById('koi-restore-btn');

  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = reduceMotionQuery.matches;

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = 1;
  let rafId = null;
  let lastNow = performance.now();
  let lastScrollY = window.scrollY || 0;

  // 锦鲤 11 节脊柱参数
  const SEG_COUNT = 11;
  const SEG_LEN = 8.4;
  const BODY_PROFILE = [0.46, 0.88, 1.00, 0.96, 0.84, 0.67, 0.49, 0.34, 0.21, 0.12, 0.06];
  const MAX_HALF_W = 12.2;

  const koi = {
    x: vw * 0.46,
    y: vh * 0.46,
    angle: -0.65,
    speed: 68,
    swimPhase: 0,
    turnRate: 0,
    biteFlash: 0,     // 吞食瞬间的嘴部张合与金光脉动 (0..1)
    fullness: 0,      // 吃饱后的轻微圆润度 (0..1)
    surfaceUntil: 0,  // 浮出水面的时间戳（确保吃字时清晰游在卡片之上）
    nodes: []
  };

  // 水面淡波圈（在鱼层绘制）
  const rings = [];

  // 食字系统状态
  let feedMode = false;
  let eatenTotal = 0;
  let lastSweepBiteAt = 0;
  let restoreCooldownUntil = 0;
  const floatingFoods = [];   // 脱离纸面等待被吃或正在被吸入嘴里的文字
  const eatenRecords = [];    // 已吃掉的 DOM 单元记录（支持自动渗墨复原与一键复原）
  const inkSplashes = [];     // 吞食瞬间的松墨/朱砂飞溅微粒
  const surfaceRings = [];    // 上层画布的清亮水花波圈

  const pointer = {
    active: false,
    x: vw * 0.48,
    y: vh * 0.46,
    lastMoveAt: 0
  };
  let idleOrbitAngle = 0.6;
  let lastWakeAt = 0;
  let lastCausticRippleAt = 0;

  // 哪些元素内的正文可以被锦鲤吃掉（严格排除按钮、链接、折叠头与代码块）
  const EDIBLE_BLOCK_SELECTOR = [
    '.stream p',
    '.stream h2',
    '.stream h3',
    '.rail .name',
    '.rail .name-sub',
    '.rail .role',
    '.interest-tags li'
  ].join(', ');

  const FORBIDDEN_ANCESTOR_SELECTOR = 'a, button, summary, pre, code, .masthead, .koi-hud, .seal, .copy-toast, .mono-badge, .venue-pill, .mono-time';

  function getLangDict() {
    const data = window.SITE_CONTENT;
    const isEn = document.documentElement.lang && document.documentElement.lang.toLowerCase().startsWith('en');
    if (data) return isEn ? data.en : data.zh;
    return isEn
      ? { feedModeHint: 'Feed mode on · Sweep or click text', eatenCount: 'Koi ate {n} words', restoreText: 'Restore' }
      : { feedModeHint: '食字模式已开 · 划过或点击文字投喂锦鲤', eatenCount: '锦鲤已食 {n} 字', restoreText: '复原文字' };
  }

  function updateHud() {
    if (!hudEl || !hudTextEl || !restoreBtn) return;
    const dict = getLangDict();
    const activeEaten = eatenRecords.length;

    if (activeEaten > 0) {
      const tpl = (activeEaten === 1 && dict.eatenCountOne)
        ? dict.eatenCountOne
        : (dict.eatenCount || '锦鲤已食 {n} 字');
      hudTextEl.textContent = tpl.replace('{n}', String(activeEaten));
      restoreBtn.textContent = dict.restoreText || '复原文字';
      restoreBtn.hidden = false;
      hudEl.classList.add('is-visible');
    } else if (feedMode) {
      hudTextEl.textContent = dict.feedModeHint || '食字模式已开 · 划过或点击文字投喂锦鲤';
      restoreBtn.hidden = true;
      hudEl.classList.add('is-visible');
    } else {
      hudEl.classList.remove('is-visible');
      hudTextEl.textContent = '';
      restoreBtn.hidden = true;
    }
  }

  function setSurfacing(isUp) {
    document.body.classList.toggle('koi-surfacing', isUp);
  }

  /**
   * 惰性将某个段落/标题中的纯文本节点切分为 inline 的 <span class="edible-unit">
   * 中文按单字切分，英文按整词切分，标点与空白原样保留，绝不引起排版重排
   */
  function ensureBlockTokenized(block) {
    if (!block || block.dataset.edibleReady === '1') return;
    block.dataset.edibleReady = '1';

    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parent = node.parentElement;
        if (!parent) return NodeFilter.FILTER_REJECT;
        if (parent.closest(FORBIDDEN_ANCESTOR_SELECTOR)) return NodeFilter.FILTER_REJECT;
        if (parent.classList.contains('edible-unit')) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const textNodes = [];
    let current;
    while ((current = walker.nextNode())) {
      textNodes.push(current);
    }

    // 匹配单个汉字 或 连续英文数字词
    const tokenRegex = /([\u4e00-\u9fff\u3400-\u4dbf]|[A-Za-z0-9]+(?:[-'’][A-Za-z0-9]+)*)/g;

    textNodes.forEach((tNode) => {
      const text = tNode.nodeValue;
      let lastIdx = 0;
      let match;
      const frag = document.createDocumentFragment();
      let matched = false;

      while ((match = tokenRegex.exec(text)) !== null) {
        matched = true;
        if (match.index > lastIdx) {
          frag.appendChild(document.createTextNode(text.slice(lastIdx, match.index)));
        }
        const span = document.createElement('span');
        span.className = 'edible-unit';
        span.textContent = match[0];
        frag.appendChild(span);
        lastIdx = tokenRegex.lastIndex;
      }

      if (matched) {
        if (lastIdx < text.length) {
          frag.appendChild(document.createTextNode(text.slice(lastIdx)));
        }
        tNode.parentNode.replaceChild(frag, tNode);
      }
    });
  }

  /**
   * 查找坐标 (clientX, clientY) 处或最近距离内尚未被吃掉的文字单元
   */
  function findEdibleUnitAt(clientX, clientY, maxRadius) {
    const rawEl = document.elementFromPoint(clientX, clientY);
    if (!rawEl || rawEl.closest(FORBIDDEN_ANCESTOR_SELECTOR)) return null;

    const block = rawEl.closest(EDIBLE_BLOCK_SELECTOR);
    if (!block) return null;

    ensureBlockTokenized(block);

    // 优先命中指针正下方的字
    const directEl = document.elementFromPoint(clientX, clientY);
    if (directEl && directEl.classList && directEl.classList.contains('edible-unit') && !directEl.classList.contains('is-eaten')) {
      return directEl;
    }

    // 否则在当前块内找距离最近的未吃文字
    const units = block.querySelectorAll('.edible-unit:not(.is-eaten)');
    let best = null;
    let bestDist = maxRadius || 32;

    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      const r = u.getBoundingClientRect();
      const cx = r.left + r.width * 0.5;
      const cy = r.top + r.height * 0.5;
      const d = Math.hypot(clientX - cx, clientY - cy);
      if (d < bestDist) {
        bestDist = d;
        best = u;
      }
    }
    return best;
  }

  /**
   * 脱离文字并投入水面，召唤锦鲤游来吞食
   */
  function detachAndFeedUnit(unit, immediateBite) {
    if (!unit || unit.classList.contains('is-eaten') || reduceMotion) return false;
    if (floatingFoods.length >= 16) return false;

    const rect = unit.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return false;

    const style = window.getComputedStyle(unit);
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;

    unit.classList.add('is-eaten');
    const now = performance.now();

    const record = {
      el: unit,
      restoreAt: now + 14500
    };
    eatenRecords.push(record);
    eatenTotal += 1;

    // 浮出水面准备吃字
    koi.surfaceUntil = Math.max(koi.surfaceUntil, now + 4500);
    setSurfacing(true);

    const food = {
      text: unit.textContent,
      font: (style.fontStyle !== 'normal' ? style.fontStyle + ' ' : '') +
            style.fontWeight + ' ' + style.fontSize + ' ' + style.fontFamily,
      color: style.color || '#162628',
      x: cx,
      y: cy,
      vx: (Math.random() - 0.5) * 14,
      vy: 4 + Math.random() * 8,
      rot: (Math.random() - 0.5) * 0.16,
      vrot: (Math.random() - 0.5) * 0.65,
      scale: 1,
      alpha: 1,
      age: 0,
      swallowing: false,
      swallowProgress: 0
    };

    if (immediateBite) {
      // 若锦鲤嘴部已在文字旁，直接进入吸入动画
      food.swallowing = true;
      triggerBiteFX(cx, cy, food.color);
    } else {
      // 文字落水微澜
      addSurfaceRing(cx, cy, 24, 0.34, 'rgba(22, 38, 40, 0.24)');
      triggerPondRipple(cx, cy, 0.32);
    }

    floatingFoods.push(food);
    updateHud();
    return true;
  }

  function triggerBiteFX(x, y, inkColor) {
    koi.biteFlash = 1.0;
    koi.fullness = Math.min(1.0, koi.fullness + 0.16);
    koi.surfaceUntil = Math.max(koi.surfaceUntil, performance.now() + 2600);

    // 清亮双水环 + WebGL2 光学焦散冲击涟漪
    addSurfaceRing(x, y, 42, 0.52, 'rgba(255, 253, 247, 0.65)');
    addSurfaceRing(x, y, 26, 0.36, 'rgba(184, 67, 50, 0.36)');
    triggerPondRipple(x, y, 0.72);

    // 散开 8 滴水墨与朱砂微粒
    const count = 8;
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const spd = 28 + Math.random() * 52;
      const isCinnabar = i % 3 === 0;
      inkSplashes.push({
        x: x,
        y: y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 1.6 + Math.random() * 2.2,
        color: isCinnabar ? '184, 67, 50' : (inkColor === 'rgb(22, 38, 40)' ? '22, 38, 40' : '32, 62, 66'),
        age: 0,
        life: 0.52 + Math.random() * 0.28
      });
    }
  }

  function restoreAllText() {
    for (let i = 0; i < eatenRecords.length; i++) {
      const el = eatenRecords[i].el;
      if (el && el.isConnected) {
        el.classList.remove('is-eaten');
      }
    }
    eatenRecords.length = 0;
    floatingFoods.length = 0;
    inkSplashes.length = 0;
    koi.fullness = 0;
    restoreCooldownUntil = performance.now() + 950;
    if (!feedMode) {
      koi.surfaceUntil = 0;
      setSurfacing(false);
    }
    updateHud();
  }

  function initSpine(cx, cy, ang) {
    koi.x = cx;
    koi.y = cy;
    koi.angle = ang;
    koi.nodes = [];
    for (let i = 0; i < SEG_COUNT; i++) {
      const wave = Math.sin(i * 0.52) * i * 0.7;
      const nx = -Math.sin(ang);
      const ny = Math.cos(ang);
      koi.nodes.push({
        x: cx - Math.cos(ang) * i * SEG_LEN + nx * wave,
        y: cy - Math.sin(ang) * i * SEG_LEN + ny * wave,
        angle: ang
      });
    }
  }

  function addRing(x, y, maxR, alpha) {
    if (reduceMotion) return;
    if (rings.length > 14) rings.shift();
    rings.push({
      x: x,
      y: y,
      r: 4,
      maxR: maxR || 46,
      alpha: alpha || 0.26,
      age: 0,
      life: 1.8
    });
  }

  function addSurfaceRing(x, y, maxR, alpha, strokeRgba) {
    if (reduceMotion) return;
    if (surfaceRings.length > 18) surfaceRings.shift();
    surfaceRings.push({
      x: x,
      y: y,
      r: 3,
      maxR: maxR || 36,
      alpha: alpha || 0.4,
      strokeRgba: strokeRgba || 'rgba(255, 253, 247, 0.55)',
      age: 0,
      life: 0.95
    });
  }

  function triggerPondRipple(x, y, strength) {
    if (window.WaterPond && typeof window.WaterPond.ripple === 'function') {
      window.WaterPond.ripple(
        Math.max(0, Math.min(1, x / Math.max(1, vw))),
        Math.max(0, Math.min(1, y / Math.max(1, vh))),
        strength
      );
    }
  }

  function wrapAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  function resize() {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    koiCanvas.width = Math.max(1, Math.floor(vw * dpr));
    koiCanvas.height = Math.max(1, Math.floor(vh * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (fxCanvas && fxCtx) {
      fxCanvas.width = Math.max(1, Math.floor(vw * dpr));
      fxCanvas.height = Math.max(1, Math.floor(vh * dpr));
      fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    if (reduceMotion) {
      initSpine(vw * (vw < 960 ? 0.70 : 0.46), vh * 0.46, -0.65);
      render();
    }
  }

  function update(dt, now) {
    // 1) 自动渗墨复原超时的已食文字
    let hudDirty = false;
    for (let i = eatenRecords.length - 1; i >= 0; i--) {
      const rec = eatenRecords[i];
      if (!rec.el || !rec.el.isConnected) {
        eatenRecords.splice(i, 1);
        hudDirty = true;
      } else if (now >= rec.restoreAt) {
        rec.el.classList.remove('is-eaten');
        eatenRecords.splice(i, 1);
        hudDirty = true;
      }
    }
    if (hudDirty) updateHud();

    // 2) 判断锦鲤是否应该保持在水面（有待吃文字、食字模式开启或刚吃完 2.5s 内）
    const shouldSurface = feedMode || floatingFoods.length > 0 || now < koi.surfaceUntil;
    setSurfacing(shouldSurface);

    // 3) 寻找最近的漂浮待食文字作为最高优先目标
    let targetFood = null;
    let bestFoodDist = Infinity;
    for (let i = 0; i < floatingFoods.length; i++) {
      const f = floatingFoods[i];
      if (f.swallowing) continue;
      const d = Math.hypot(f.x - koi.x, f.y - koi.y);
      if (d < bestFoodDist) {
        bestFoodDist = d;
        targetFood = f;
      }
    }

    // 4) 确定追踪目标点
    let tx, ty;
    const sinceMove = (now - pointer.lastMoveAt) * 0.001;

    if (targetFood) {
      tx = targetFood.x;
      ty = targetFood.y;
    } else if (feedMode && pointer.active) {
      // 食字模式下直接贴近鼠标游动，方便精准带鱼啃食经过的文字
      tx = pointer.x;
      ty = pointer.y;
    } else if (pointer.active && sinceMove < 2.6) {
      const dist0 = Math.hypot(pointer.x - koi.x, pointer.y - koi.y);
      if (dist0 > 96) {
        tx = pointer.x;
        ty = pointer.y;
      } else {
        idleOrbitAngle += dt * 0.72;
        tx = pointer.x + Math.cos(idleOrbitAngle) * 86;
        ty = pointer.y + Math.sin(idleOrbitAngle) * 66;
      }
    } else if (pointer.active) {
      idleOrbitAngle += dt * 0.44;
      tx = pointer.x + Math.cos(idleOrbitAngle) * 116;
      ty = pointer.y + Math.sin(idleOrbitAngle * 0.85) * 76;
    } else {
      const t = now * 0.00032;
      const cx = vw * (vw < 960 ? 0.68 : 0.48);
      const cy = vh * 0.48;
      const rx = Math.min(vw * 0.22, 260);
      const ry = Math.min(vh * 0.22, 165);
      tx = cx + Math.sin(t) * rx;
      ty = cy + Math.sin(t * 2.0) * ry * 0.55;
    }

    const margin = targetFood ? 14 : 44;
    tx = Math.max(margin, Math.min(vw - margin, tx));
    ty = Math.max(margin, Math.min(vh - margin, ty));

    // 5) 转向与游速动力学（追食文字时更机敏欢快）
    const dx = tx - koi.x;
    const dy = ty - koi.y;
    const dist = Math.hypot(dx, dy);
    const desiredAngle = Math.atan2(dy, dx);
    const angleDiff = wrapAngle(desiredAngle - koi.angle);

    let targetSpeed;
    if (targetFood) {
      targetSpeed = Math.max(125, Math.min(310, 120 + dist * 0.85));
    } else if (feedMode && pointer.active) {
      targetSpeed = Math.max(58, Math.min(245, 50 + dist * 0.72));
    } else {
      targetSpeed = Math.max(46, Math.min(205, 42 + dist * 0.52));
    }

    koi.speed += (targetSpeed - koi.speed) * Math.min(1, dt * (targetFood ? 5.6 : 3.2));

    const maxTurn = ((targetFood ? 3.2 : 1.85) + (koi.speed / 200) * 1.55) * dt;
    const turnStep = Math.max(-maxTurn, Math.min(maxTurn, angleDiff * Math.min(1, dt * (targetFood ? 7.2 : 4.4))));
    koi.angle = wrapAngle(koi.angle + turnStep);
    koi.turnRate += ((turnStep / Math.max(dt, 0.001)) - koi.turnRate) * Math.min(1, dt * 8.0);

    koi.x += Math.cos(koi.angle) * koi.speed * dt;
    koi.y += Math.sin(koi.angle) * koi.speed * dt;
    koi.swimPhase += dt * (4.1 + koi.speed * 0.038);

    // 吞食闪光衰减与饱腹消化
    koi.biteFlash = Math.max(0, koi.biteFlash - dt * 4.2);
    koi.fullness = Math.max(0, koi.fullness - dt * 0.035);

    // 6) 更新 11 节柔体脊柱链
    const head = koi.nodes[0];
    head.x = koi.x;
    head.y = koi.y;
    head.angle = koi.angle;

    const swingAmp = 0.075 + Math.min(0.125, koi.speed * 0.00054) + koi.biteFlash * 0.04;
    for (let i = 1; i < SEG_COUNT; i++) {
      const prev = koi.nodes[i - 1];
      const cur = koi.nodes[i];
      const segAngle = Math.atan2(prev.y - cur.y, prev.x - cur.x);
      const flex = i / (SEG_COUNT - 1);
      const waveOffset = Math.sin(koi.swimPhase - i * 0.58) * swingAmp * flex * flex;
      const finalAngle = segAngle + waveOffset;
      cur.x = prev.x - Math.cos(finalAngle) * SEG_LEN;
      cur.y = prev.y - Math.sin(finalAngle) * SEG_LEN;
      cur.angle = finalAngle;
    }

    // 吻端实时坐标
    const snoutX = head.x + Math.cos(head.angle) * 7.5;
    const snoutY = head.y + Math.sin(head.angle) * 7.5;

    // 7) 连续食字模式：鱼嘴游经正文文字时直接自动啃食（复原后有短暂冷却防立刻复啃）
    if (feedMode && !targetFood && now >= restoreCooldownUntil && (now - lastSweepBiteAt > 240)) {
      const unitUnderSnout = findEdibleUnitAt(snoutX, snoutY, 22);
      if (unitUnderSnout) {
        lastSweepBiteAt = now;
        detachAndFeedUnit(unitUnderSnout, true);
      }
    }

    // 8) 更新漂浮文字物理与吸入吞食判定
    for (let i = floatingFoods.length - 1; i >= 0; i--) {
      const f = floatingFoods[i];
      f.age += dt;

      if (!f.swallowing) {
        // 轻柔水面漂浮阻尼
        f.x += f.vx * dt;
        f.y += f.vy * dt + Math.sin(f.age * 4.5 + i) * 6 * dt;
        f.vx *= Math.exp(-dt * 2.4);
        f.vy *= Math.exp(-dt * 2.4);
        f.rot += f.vrot * dt;
        f.vrot *= Math.exp(-dt * 2.0);

        const distToSnout = Math.hypot(f.x - snoutX, f.y - snoutY);
        if (distToSnout < 26) {
          f.swallowing = true;
          triggerBiteFX(f.x, f.y, f.color);
        } else if (distToSnout < 62) {
          // 临近鱼嘴时被轻微水流吸扯靠近
          const pull = (1 - distToSnout / 62) * 260 * dt;
          f.x += ((snoutX - f.x) / Math.max(distToSnout, 1)) * pull;
          f.y += ((snoutY - f.y) / Math.max(distToSnout, 1)) * pull;
        }
      } else {
        // 快速吸入鱼口消融
        f.swallowProgress += dt * 7.2;
        const p = Math.min(1, f.swallowProgress);
        f.x += (snoutX - f.x) * Math.min(1, dt * 22);
        f.y += (snoutY - f.y) * Math.min(1, dt * 22);
        f.scale = Math.max(0.08, 1 - p * 0.9);
        f.alpha = Math.max(0, 1 - p);
        f.rot += dt * 4.5;
        if (p >= 1) {
          floatingFoods.splice(i, 1);
        }
      }
    }

    // 9) 更新水墨飞溅粒子与水环
    for (let i = inkSplashes.length - 1; i >= 0; i--) {
      const sp = inkSplashes[i];
      sp.age += dt;
      if (sp.age >= sp.life) {
        inkSplashes.splice(i, 1);
      } else {
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.vx *= Math.exp(-dt * 3.8);
        sp.vy *= Math.exp(-dt * 3.8);
      }
    }

    for (let i = surfaceRings.length - 1; i >= 0; i--) {
      const sr = surfaceRings[i];
      sr.age += dt;
      if (sr.age >= sr.life) {
        surfaceRings.splice(i, 1);
      } else {
        const p = sr.age / sr.life;
        sr.r = 3 + (sr.maxR - 3) * (1 - Math.pow(1 - p, 2.4));
      }
    }

    // 10) 鱼尾划水尾迹与焦散联动
    const tail = koi.nodes[SEG_COUNT - 1];
    const wakeInterval = koi.speed > 115 ? 280 : 540;
    if (now - lastWakeAt > wakeInterval) {
      lastWakeAt = now;
      addRing(tail.x, tail.y, 28 + koi.speed * 0.16, 0.14 + Math.min(0.12, koi.speed * 0.0006));
    }
    if (now - lastCausticRippleAt > 600 && (koi.speed > 85 || Math.abs(koi.turnRate) > 1.1)) {
      lastCausticRippleAt = now;
      triggerPondRipple(tail.x, tail.y, Math.min(0.55, 0.24 + koi.speed * 0.0018));
    }

    for (let i = rings.length - 1; i >= 0; i--) {
      const rg = rings[i];
      rg.age += dt;
      if (rg.age >= rg.life) {
        rings.splice(i, 1);
      } else {
        const p = rg.age / rg.life;
        rg.r = 4 + (rg.maxR - 4) * (1 - Math.pow(1 - p, 2.2));
      }
    }
  }

  function buildBodyContours(ox, oy, scaleW) {
    const left = [];
    const right = [];
    // 吃饱后前中段微微圆润饱满（最多 +18%）
    const plump = 1 + koi.fullness * 0.18;
    for (let i = 0; i < SEG_COUNT; i++) {
      const n = koi.nodes[i];
      const bell = (i >= 1 && i <= 5) ? plump : 1;
      const w = BODY_PROFILE[i] * MAX_HALF_W * bell * (scaleW || 1);
      const nx = -Math.sin(n.angle);
      const ny = Math.cos(n.angle);
      left.push({ x: n.x + ox + nx * w, y: n.y + oy + ny * w });
      right.push({ x: n.x + ox - nx * w, y: n.y + oy - ny * w });
    }
    return { left, right };
  }

  function traceBodyPath(left, right, ox, oy) {
    const head = koi.nodes[0];
    const lunge = 6.5 + koi.biteFlash * 2.2;
    const tipX = head.x + ox + Math.cos(head.angle) * lunge;
    const tipY = head.y + oy + Math.sin(head.angle) * lunge;

    ctx.beginPath();
    ctx.moveTo(tipX, tipY);

    for (let i = 0; i < left.length - 1; i++) {
      const mx = (left[i].x + left[i + 1].x) * 0.5;
      const my = (left[i].y + left[i + 1].y) * 0.5;
      ctx.quadraticCurveTo(left[i].x, left[i].y, mx, my);
    }
    const lastL = left[left.length - 1];
    ctx.lineTo(lastL.x, lastL.y);

    const tail = koi.nodes[SEG_COUNT - 1];
    ctx.lineTo(tail.x + ox - Math.cos(tail.angle) * 2.5, tail.y + oy - Math.sin(tail.angle) * 2.5);

    const lastR = right[right.length - 1];
    ctx.lineTo(lastR.x, lastR.y);
    for (let i = right.length - 1; i > 0; i--) {
      const mx = (right[i].x + right[i - 1].x) * 0.5;
      const my = (right[i].y + right[i - 1].y) * 0.5;
      ctx.quadraticCurveTo(right[i].x, right[i].y, mx, my);
    }
    ctx.quadraticCurveTo(right[0].x, right[0].y, tipX, tipY);
    ctx.closePath();
  }

  function drawPairedFins(nodeIdx, len, spread, sweepBack, sideScale, fillStyle, ox, oy) {
    const n = koi.nodes[nodeIdx];
    const baseW = BODY_PROFILE[nodeIdx] * MAX_HALF_W * 0.72;
    const rowOsc = Math.sin(koi.swimPhase * 0.75 + nodeIdx) * 0.14;

    for (let side = -1; side <= 1; side += 2) {
      const nx = -Math.sin(n.angle) * side;
      const ny = Math.cos(n.angle) * side;
      const bx = n.x + ox + nx * baseW;
      const by = n.y + oy + ny * baseW;

      const finAngle = n.angle + side * (spread + rowOsc * side) - side * koi.turnRate * 0.08;
      const tipX = bx + Math.cos(finAngle) * len * sideScale;
      const tipY = by + Math.sin(finAngle) * len * sideScale;

      const ctrl1Ang = n.angle + side * (spread * 0.62);
      const c1x = bx + Math.cos(ctrl1Ang) * len * 0.78 * sideScale;
      const c1y = by + Math.sin(ctrl1Ang) * len * 0.78 * sideScale;

      const rearX = bx - Math.cos(n.angle) * sweepBack;
      const rearY = by - Math.sin(n.angle) * sweepBack;

      const c2x = (tipX + rearX) * 0.5 + nx * (len * 0.28);
      const c2y = (tipY + rearY) * 0.5 + ny * (len * 0.28);

      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(c1x, c1y, tipX, tipY);
      ctx.quadraticCurveTo(c2x, c2y, rearX, rearY);
      ctx.closePath();
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
  }

  function drawCaudalFin(ox, oy, isShadow) {
    const t0 = koi.nodes[SEG_COUNT - 3];
    const t1 = koi.nodes[SEG_COUNT - 2];
    const t2 = koi.nodes[SEG_COUNT - 1];

    const backAng = t2.angle + Math.PI;
    const sway = Math.sin(koi.swimPhase - SEG_COUNT * 0.62) * 0.34;
    const tailLen = 28;

    const baseX = t2.x + ox;
    const baseY = t2.y + oy;

    const midX = baseX + Math.cos(backAng + sway * 0.55) * (tailLen * 0.58);
    const midY = baseY + Math.sin(backAng + sway * 0.55) * (tailLen * 0.58);

    const lobe1Ang = backAng + sway + 0.38;
    const lobe2Ang = backAng + sway - 0.38;
    const l1x = baseX + Math.cos(lobe1Ang) * tailLen;
    const l1y = baseY + Math.sin(lobe1Ang) * tailLen;
    const l2x = baseX + Math.cos(lobe2Ang) * tailLen;
    const l2y = baseY + Math.sin(lobe2Ang) * tailLen;

    const c1x = baseX + Math.cos(backAng + sway * 0.6 + 0.58) * (tailLen * 0.64);
    const c1y = baseY + Math.sin(backAng + sway * 0.6 + 0.58) * (tailLen * 0.64);
    const c2x = baseX + Math.cos(backAng + sway * 0.6 - 0.58) * (tailLen * 0.64);
    const c2y = baseY + Math.sin(backAng + sway * 0.6 - 0.58) * (tailLen * 0.64);

    ctx.beginPath();
    ctx.moveTo(t1.x + ox, t1.y + oy);
    ctx.quadraticCurveTo(c1x, c1y, l1x, l1y);
    ctx.quadraticCurveTo(
      (l1x + midX) * 0.5 + (t0.x - t2.x) * 0.08,
      (l1y + midY) * 0.5 + (t0.y - t2.y) * 0.08,
      midX,
      midY
    );
    ctx.quadraticCurveTo(
      (l2x + midX) * 0.5 + (t0.x - t2.x) * 0.08,
      (l2y + midY) * 0.5 + (t0.y - t2.y) * 0.08,
      l2x,
      l2y
    );
    ctx.quadraticCurveTo(c2x, c2y, t1.x + ox, t1.y + oy);
    ctx.closePath();

    if (isShadow) {
      ctx.fillStyle = 'rgba(22, 46, 50, 0.08)';
      ctx.fill();
      return;
    }

    const grad = ctx.createLinearGradient(baseX, baseY, (l1x + l2x) * 0.5, (l1y + l2y) * 0.5);
    grad.addColorStop(0, 'rgba(246, 243, 235, 0.76)');
    grad.addColorStop(0.52, 'rgba(242, 237, 226, 0.44)');
    grad.addColorStop(1, 'rgba(230, 234, 229, 0.08)');
    ctx.fillStyle = grad;
    ctx.fill();
  }

  function drawKoi() {
    // 1) 石底柔和悬浮投影
    const shX = -15;
    const shY = 20;
    const shSoft = buildBodyContours(shX, shY, 1.18);
    traceBodyPath(shSoft.left, shSoft.right, shX, shY);
    ctx.fillStyle = 'rgba(20, 44, 48, 0.065)';
    ctx.fill();

    const shCore = buildBodyContours(shX * 0.92, shY * 0.92, 0.96);
    traceBodyPath(shCore.left, shCore.right, shX * 0.92, shY * 0.92);
    ctx.fillStyle = 'rgba(20, 44, 48, 0.095)';
    ctx.fill();

    drawPairedFins(2, 25, 2.02, 11, 1.0, 'rgba(20, 44, 48, 0.065)', shX, shY);
    drawCaudalFin(shX, shY, true);

    // 2) 半透明丝纱胸鳍、腹鳍与尾鳍
    drawPairedFins(2, 26, 2.00, 12, 1.0, 'rgba(248, 245, 238, 0.56)', 0, 0);
    drawPairedFins(5, 13, 2.18, 7, 1.0, 'rgba(245, 242, 235, 0.42)', 0, 0);
    drawCaudalFin(0, 0, false);

    // 3) 温润半透明象牙白鱼身
    const body = buildBodyContours(0, 0, 1.0);
    ctx.save();
    traceBodyPath(body.left, body.right, 0, 0);

    const nHead = koi.nodes[0];
    const nTail = koi.nodes[SEG_COUNT - 1];
    const bodyGrad = ctx.createLinearGradient(nHead.x, nHead.y, nTail.x, nTail.y);
    bodyGrad.addColorStop(0, 'rgba(250, 247, 239, 0.94)');
    bodyGrad.addColorStop(0.55, 'rgba(243, 240, 232, 0.90)');
    bodyGrad.addColorStop(1, 'rgba(229, 233, 228, 0.80)');
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.clip();

    // 冠顶朱砂印
    const p1 = koi.nodes[1];
    const rCrown = ctx.createRadialGradient(p1.x, p1.y, 1, p1.x, p1.y, 10.5);
    rCrown.addColorStop(0, 'rgba(196, 70, 50, 0.90)');
    rCrown.addColorStop(0.72, 'rgba(182, 62, 44, 0.78)');
    rCrown.addColorStop(1, 'rgba(182, 62, 44, 0.0)');
    ctx.fillStyle = rCrown;
    ctx.beginPath();
    ctx.arc(p1.x, p1.y, 10.5, 0, Math.PI * 2);
    ctx.fill();

    // 肩背朱砂彩斑
    const p3 = koi.nodes[3];
    const p4 = koi.nodes[4];
    const nx3 = -Math.sin(p3.angle);
    const ny3 = Math.cos(p3.angle);
    const sx = (p3.x + p4.x) * 0.5 + nx3 * 2.4;
    const sy = (p3.y + p4.y) * 0.5 + ny3 * 2.4;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(p3.angle);
    const rBack = ctx.createRadialGradient(0, 0, 2, 0, 0, 17);
    rBack.addColorStop(0, 'rgba(198, 72, 52, 0.88)');
    rBack.addColorStop(0.68, 'rgba(178, 58, 42, 0.76)');
    rBack.addColorStop(1, 'rgba(178, 58, 42, 0.0)');
    ctx.fillStyle = rBack;
    ctx.scale(1.35, 0.85);
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 尾背淡墨点睛
    const p6 = koi.nodes[6];
    const nx6 = -Math.sin(p6.angle);
    const ny6 = Math.cos(p6.angle);
    const mx = p6.x - nx6 * 2.6;
    const my = p6.y - ny6 * 2.6;
    const rInk = ctx.createRadialGradient(mx, my, 1, mx, my, 9.5);
    rInk.addColorStop(0, 'rgba(28, 46, 50, 0.56)');
    rInk.addColorStop(0.7, 'rgba(28, 46, 50, 0.25)');
    rInk.addColorStop(1, 'rgba(28, 46, 50, 0.0)');
    ctx.fillStyle = rInk;
    ctx.beginPath();
    ctx.arc(mx, my, 9.5, 0, Math.PI * 2);
    ctx.fill();

    // 背脊润泽高光（吞食后微微泛暖金光泽）
    ctx.beginPath();
    ctx.moveTo(koi.nodes[1].x, koi.nodes[1].y);
    for (let i = 2; i <= 7; i++) {
      ctx.lineTo(koi.nodes[i].x, koi.nodes[i].y);
    }
    const shineAlpha = 0.34 + koi.biteFlash * 0.36;
    ctx.strokeStyle = 'rgba(255, 251, 238, ' + shineAlpha.toFixed(2) + ')';
    ctx.lineWidth = 3.2 + koi.biteFlash * 1.4;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.restore();

    // 极微弱鱼体轮廓
    traceBodyPath(body.left, body.right, 0, 0);
    ctx.strokeStyle = 'rgba(22, 38, 40, 0.12)';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // 4) 纤细背鳍
    ctx.beginPath();
    const dStart = koi.nodes[3];
    ctx.moveTo(dStart.x, dStart.y);
    for (let i = 4; i <= 7; i++) {
      const n = koi.nodes[i];
      const sway = Math.sin(koi.swimPhase - i * 0.55) * 2.6;
      const nx = -Math.sin(n.angle);
      const ny = Math.cos(n.angle);
      ctx.lineTo(n.x + nx * sway, n.y + ny * sway);
    }
    ctx.strokeStyle = 'rgba(248, 245, 238, 0.74)';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.strokeStyle = 'rgba(182, 62, 44, 0.28)';
    ctx.lineWidth = 1.0;
    ctx.stroke();

    // 5) 双目微点、短须与吞食瞬间的微张鱼口
    const eyeNode = koi.nodes[0];
    const ex = eyeNode.x - Math.cos(eyeNode.angle) * 1.4;
    const ey = eyeNode.y - Math.sin(eyeNode.angle) * 1.4;
    const enx = -Math.sin(eyeNode.angle);
    const eny = Math.cos(eyeNode.angle);

    ctx.fillStyle = 'rgba(22, 38, 40, 0.78)';
    ctx.beginPath();
    ctx.arc(ex + enx * 5.2, ey + eny * 5.2, 1.35, 0, Math.PI * 2);
    ctx.arc(ex - enx * 5.2, ey - eny * 5.2, 1.35, 0, Math.PI * 2);
    ctx.fill();

    const mouthX = eyeNode.x + Math.cos(eyeNode.angle) * (5.2 + koi.biteFlash * 2.4);
    const mouthY = eyeNode.y + Math.sin(eyeNode.angle) * (5.2 + koi.biteFlash * 2.4);

    if (koi.biteFlash > 0.05) {
      ctx.beginPath();
      ctx.arc(mouthX, mouthY, 2.2 + koi.biteFlash * 3.0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(184, 67, 50, ' + (koi.biteFlash * 0.42).toFixed(2) + ')';
      ctx.fill();
    }

    ctx.strokeStyle = 'rgba(188, 72, 52, 0.44)';
    ctx.lineWidth = 0.85;
    for (let side = -1; side <= 1; side += 2) {
      const bAng = eyeNode.angle + side * 0.85;
      ctx.beginPath();
      ctx.moveTo(mouthX + enx * side * 2.2, mouthY + eny * side * 2.2);
      ctx.quadraticCurveTo(
        mouthX + Math.cos(bAng) * 4.5,
        mouthY + Math.sin(bAng) * 4.5,
        mouthX + Math.cos(bAng + side * 0.4) * 7.8,
        mouthY + Math.sin(bAng + side * 0.4) * 7.8
      );
      ctx.stroke();
    }
  }

  function drawRings() {
    for (let i = 0; i < rings.length; i++) {
      const rg = rings[i];
      const p = rg.age / rg.life;
      const a = rg.alpha * (1 - p) * (1 - p);
      if (a <= 0.004) continue;
      ctx.beginPath();
      ctx.arc(rg.x, rg.y, rg.r, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(252, 251, 245, ' + a.toFixed(3) + ')';
      ctx.lineWidth = 1.1 * (1 - p * 0.5);
      ctx.stroke();
    }
  }

  /**
   * 在上层特效画布绘制脱离纸面的漂浮文字、吞食水花环与墨滴飞溅
   */
  function drawInkFx() {
    if (!fxCtx) return;
    fxCtx.clearRect(0, 0, vw, vh);

    // 清亮水面吞食波圈
    for (let i = 0; i < surfaceRings.length; i++) {
      const sr = surfaceRings[i];
      const p = sr.age / sr.life;
      const a = (1 - p) * (1 - p);
      if (a <= 0.01) continue;
      fxCtx.save();
      fxCtx.globalAlpha = a * sr.alpha;
      fxCtx.beginPath();
      fxCtx.arc(sr.x, sr.y, sr.r, 0, Math.PI * 2);
      fxCtx.strokeStyle = sr.strokeRgba;
      fxCtx.lineWidth = 1.4 * (1 - p * 0.4);
      fxCtx.stroke();
      fxCtx.restore();
    }

    // 漂浮待食 / 正在吸入鱼口的墨字
    for (let i = 0; i < floatingFoods.length; i++) {
      const f = floatingFoods[i];
      fxCtx.save();
      fxCtx.translate(f.x, f.y);
      fxCtx.rotate(f.rot);
      fxCtx.scale(f.scale, f.scale);
      fxCtx.globalAlpha = f.alpha;

      // 轻微墨晕底影，呈现字浮水面的灵动立体感
      fxCtx.font = f.font;
      fxCtx.textAlign = 'center';
      fxCtx.textBaseline = 'middle';
      fxCtx.fillStyle = 'rgba(22, 38, 40, 0.14)';
      fxCtx.fillText(f.text, -2, 3);
      fxCtx.fillStyle = f.color;
      fxCtx.fillText(f.text, 0, 0);
      fxCtx.restore();
    }

    // 吞食瞬间的松墨 & 朱砂飞溅微粒
    for (let i = 0; i < inkSplashes.length; i++) {
      const sp = inkSplashes[i];
      const p = sp.age / sp.life;
      const a = (1 - p) * (1 - p) * 0.72;
      if (a <= 0.01) continue;
      fxCtx.beginPath();
      fxCtx.arc(sp.x, sp.y, sp.r * (1 - p * 0.45), 0, Math.PI * 2);
      fxCtx.fillStyle = 'rgba(' + sp.color + ', ' + a.toFixed(3) + ')';
      fxCtx.fill();
    }
  }

  function render() {
    ctx.clearRect(0, 0, vw, vh);
    drawRings();
    drawKoi();
    drawInkFx();
  }

  function loop(now) {
    rafId = null;
    if (document.hidden || reduceMotion) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) * 0.001));
    lastNow = now;

    update(dt, now);
    render();
    rafId = requestAnimationFrame(loop);
  }

  function start() {
    if (reduceMotion || document.hidden || rafId !== null) return;
    lastNow = performance.now();
    rafId = requestAnimationFrame(loop);
  }

  function stop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  // 鼠标追踪
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return;
    pointer.active = true;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.lastMoveAt = performance.now();
  }, { passive: true });

  document.addEventListener('mouseleave', () => {
    pointer.active = false;
  });

  // 滚动时同步漂浮文字与水花坐标，使其自然贴随页面位置
  window.addEventListener('scroll', () => {
    const curY = window.scrollY || 0;
    const dy = curY - lastScrollY;
    lastScrollY = curY;
    if (dy === 0) return;

    for (let i = 0; i < floatingFoods.length; i++) {
      floatingFoods[i].y -= dy;
    }
    for (let i = 0; i < surfaceRings.length; i++) {
      surfaceRings[i].y -= dy;
    }
    for (let i = 0; i < inkSplashes.length; i++) {
      inkSplashes[i].y -= dy;
    }
  }, { passive: true });

  // 点击交互：轻点正文文字 -> 撒字喂鱼（划选复制文字时绝不误触）；轻点空白水面 -> 激起水波唤鱼
  window.addEventListener('click', (e) => {
    if (reduceMotion) return;
    if (e.button !== 0) return;

    // 若用户正在划选复制文本，不触发食字
    const sel = window.getSelection && window.getSelection();
    if (sel && sel.toString().trim().length > 0) return;

    const target = e.target;
    if (target && target.closest && target.closest(FORBIDDEN_ANCESTOR_SELECTOR)) {
      return;
    }

    pointer.active = true;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.lastMoveAt = performance.now();

    const unit = findEdibleUnitAt(e.clientX, e.clientY, 26);
    if (unit) {
      detachAndFeedUnit(unit, false);
      return;
    }

    // 空白水面激起波纹并唤鱼游近
    addRing(e.clientX, e.clientY, 64, 0.34);
    triggerPondRipple(e.clientX, e.clientY, 0.62);
  });

  // 顶栏「食字」连续模式开关
  if (feedToggleBtn) {
    feedToggleBtn.addEventListener('click', () => {
      feedMode = !feedMode;
      feedToggleBtn.classList.toggle('is-active', feedMode);
      feedToggleBtn.setAttribute('aria-pressed', feedMode ? 'true' : 'false');
      document.body.classList.toggle('feed-mode-on', feedMode);
      if (feedMode) {
        koi.surfaceUntil = performance.now() + 4000;
        setSurfacing(true);
      } else if (floatingFoods.length === 0) {
        koi.surfaceUntil = 0;
        setSurfacing(false);
      }
      updateHud();
    });
  }

  if (restoreBtn) {
    restoreBtn.addEventListener('click', () => {
      restoreAllText();
    });
  }

  // 语言切换时重置食字状态并同步胶囊文案
  window.addEventListener('site:langchange', () => {
    restoreAllText();
  });

  window.addEventListener('resize', resize, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stop();
    } else if (!reduceMotion) {
      start();
    }
  });

  if (reduceMotionQuery.addEventListener) {
    reduceMotionQuery.addEventListener('change', (e) => {
      reduceMotion = e.matches;
      if (reduceMotion) {
        stop();
        restoreAllText();
        rings.length = 0;
        initSpine(vw * (vw < 960 ? 0.70 : 0.46), vh * 0.46, -0.65);
        render();
      } else {
        start();
      }
    });
  }

  resize();
  initSpine(vw * (vw < 960 ? 0.70 : 0.46), vh * 0.46, -0.65);
  render();
  if (!reduceMotion) {
    start();
  }
})();
