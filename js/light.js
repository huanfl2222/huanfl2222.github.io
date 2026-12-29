/**
 * 原创视觉动效引擎：「四时静水 · 光学焦散」（WebGL2 + Canvas2D 降级）
 * --------------------------------------------------------------------------
 * 特性：
 * - 全程序化哑光石墙肌理（随页面滚动同步位移）+ 双层光学折射水波焦散
 * - 实时响应四季流转（春樱柔雾 / 夏池青瓷 / 秋枫暖砂 / 冬雪寒潭），色彩与流速丝滑插值过渡
 * - 对外暴露 window.WaterPond.ripple(nx, ny, strength)，与锦鲤摆尾、食字、微雨及落花涟漪实时联动
 * - 完整支持 prefers-reduced-motion 与后台标签页自动暂停省电
 */

(function () {
  'use strict';

  const canvas = document.getElementById('light-canvas');
  if (!canvas) return;

  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = reduceMotionQuery.matches;

  // 四季池底石色、焦散水光与折射色散参数
  const SEASON_PALETTES = {
    spring: {
      wallTop:   [0.884, 0.858, 0.856], // 淡樱云石
      wallBot:   [0.834, 0.828, 0.832],
      aquaWash:  [0.922, 0.902, 0.900],
      cellCool:  [0.778, 0.808, 0.804],
      sunRib:    [0.998, 0.980, 0.972],
      dispScale: 0.30,
      speed:     0.20,
      fallback:  ['#e1dbda', '#d4d3d4', 'rgba(255, 246, 244, 0.70)']
    },
    summer: {
      wallTop:   [0.844, 0.873, 0.868], // 清润青瓷
      wallBot:   [0.796, 0.834, 0.832],
      aquaWash:  [0.878, 0.914, 0.908],
      cellCool:  [0.728, 0.786, 0.790],
      sunRib:    [0.996, 0.990, 0.962],
      dispScale: 0.36,
      speed:     0.23,
      fallback:  ['#d7dfdd', '#cbd5d4', 'rgba(252, 250, 243, 0.68)']
    },
    autumn: {
      wallTop:   [0.880, 0.854, 0.812], // 暖砂宣纸石
      wallBot:   [0.832, 0.802, 0.758],
      aquaWash:  [0.916, 0.888, 0.838],
      cellCool:  [0.768, 0.742, 0.692],
      sunRib:    [0.998, 0.972, 0.906],
      dispScale: 0.32,
      speed:     0.19,
      fallback:  ['#e0d9cf', '#d4ccc1', 'rgba(255, 245, 224, 0.70)']
    },
    winter: {
      wallTop:   [0.832, 0.864, 0.896], // 霜雪冰灰石
      wallBot:   [0.774, 0.814, 0.856],
      aquaWash:  [0.876, 0.908, 0.938],
      cellCool:  [0.698, 0.756, 0.814],
      sunRib:    [0.980, 0.992, 1.000],
      dispScale: 0.28,
      speed:     0.15,
      fallback:  ['#d4dce4', '#c5d0db', 'rgba(246, 251, 255, 0.72)']
    }
  };

  function getActiveSeasonKey() {
    if (window.SeasonSystem && typeof window.SeasonSystem.getSeason === 'function') {
      const s = window.SeasonSystem.getSeason();
      if (SEASON_PALETTES[s]) return s;
    }
    const attr = document.documentElement.getAttribute('data-season');
    if (attr && SEASON_PALETTES[attr]) return attr;
    const m = new Date().getMonth() + 1;
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    if (m >= 9 && m <= 11) return 'autumn';
    return 'winter';
  }

  function clonePalette(p) {
    return {
      wallTop: p.wallTop.slice(),
      wallBot: p.wallBot.slice(),
      aquaWash: p.aquaWash.slice(),
      cellCool: p.cellCool.slice(),
      sunRib: p.sunRib.slice(),
      dispScale: p.dispScale,
      speed: p.speed
    };
  }

  let targetKey = getActiveSeasonKey();
  let curPal = clonePalette(SEASON_PALETTES[targetKey]);
  let targetPal = SEASON_PALETTES[targetKey];

  const MAX_RIPPLES = 6;
  const ripples = Array.from({ length: MAX_RIPPLES }, () => ({
    x: 0.72,
    y: 0.48,
    born: -100,
    strength: 0
  }));
  const rippleBuffer = new Float32Array(MAX_RIPPLES * 4);
  let rippleCursor = 0;
  let startTime = performance.now();

  function spawnRipple(nx, ny, strength) {
    if (reduceMotion) return;
    const nowSec = (performance.now() - startTime) * 0.001;
    ripples[rippleCursor] = {
      x: nx,
      y: ny,
      born: nowSec,
      strength: Math.max(0.05, Math.min(1.0, strength || 0.45))
    };
    rippleCursor = (rippleCursor + 1) % MAX_RIPPLES;
  }

  window.WaterPond = {
    ripple: spawnRipple
  };

  const gl = canvas.getContext('webgl2', {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: 'low-power',
    preserveDrawingBuffer: false
  });

  if (!gl) {
    initCanvas2DFallback(canvas);
    return;
  }

  const VERT_SRC = `#version 300 es
precision highp float;
void main() {
  vec2 pos = vec2((gl_VertexID == 1) ? 3.0 : -1.0, (gl_VertexID == 2) ? 3.0 : -1.0);
  gl_Position = vec4(pos, 0.0, 1.0);
}`;

  const FRAG_SRC = `#version 300 es
precision highp float;

uniform vec2  u_res;
uniform float u_dpr;
uniform float u_scroll;
uniform float u_progress;
uniform float u_time;
uniform float u_causticPhase;
uniform vec4  u_ripples[6];

uniform vec3  u_wallTop;
uniform vec3  u_wallBot;
uniform vec3  u_aquaWash;
uniform vec3  u_cellCool;
uniform vec3  u_sunRib;
uniform float u_dispScale;

out vec4 fragColor;

const float TAU = 6.28318530718;

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float stoneHeight(vec2 p) {
  float h = 0.0;
  h += 0.48 * vnoise(p * 0.0040);
  h += 0.30 * vnoise(p * 0.020 + vec2(23.1, 11.7));
  h += 0.22 * vnoise(p * 0.110 + vec2(57.4, 31.2));
  return h;
}

float causticWeb(vec2 uv, float t) {
  vec2 p = mod(uv * TAU, TAU) - 250.0;
  vec2 i = p;
  float c = 1.0;
  float inten = 0.0048;
  for (int n = 0; n < 4; n++) {
    float tt = t * (1.0 - (3.3 / float(n + 1)));
    i = p + vec2(
      cos(tt - i.x) + sin(tt + i.y),
      sin(tt - i.y) + cos(tt + i.x)
    );
    c += 1.0 / length(vec2(
      p.x / (sin(i.x + tt) / inten),
      p.y / (cos(i.y + tt) / inten)
    ));
  }
  c *= 0.25;
  c = 1.155 - pow(c, 1.36);
  return clamp(pow(abs(c), 9.2), 0.0, 1.4);
}

vec3 rippleField(vec2 uv, float aspect) {
  vec2 offset = vec2(0.0);
  float glow = 0.0;
  for (int k = 0; k < 6; k++) {
    vec4 rp = u_ripples[k];
    if (rp.w <= 0.001 || rp.z < 0.0 || rp.z > 4.8) continue;
    vec2 diff = uv - rp.xy;
    diff.x *= aspect;
    float dist = length(diff);
    float age = rp.z;
    float radius = age * 0.28;
    float band = dist - radius;
    float env = exp(-band * band * 34.0) * exp(-age * 0.92) * rp.w;
    float wave = sin(band * 28.0);
    vec2 dir = diff / max(dist, 0.001);
    offset += dir * (wave * env * 0.042);
    glow += max(0.0, cos(band * 28.0)) * env * 0.42;
  }
  return vec3(offset, glow);
}

void main() {
  vec2 uv = vec2(gl_FragCoord.x / u_res.x, 1.0 - gl_FragCoord.y / u_res.y);
  float aspect = u_res.x / max(u_res.y, 1.0);

  vec2 cssPx = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y) / max(u_dpr, 1.0);
  vec2 wallPx = cssPx + vec2(0.0, u_scroll);

  float narrow = 1.0 - smoothstep(0.68, 1.12, aspect);
  vec2 lightCenter = mix(
    vec2(mix(0.77, 0.71, u_progress), mix(0.47, 0.40, u_progress)),
    vec2(mix(0.72, 0.64, u_progress), mix(0.36, 0.32, u_progress)),
    narrow
  );

  vec2 dLight = uv - lightCenter;
  dLight.x *= mix(aspect * 0.72, 0.88, narrow);
  float ang = mix(-0.30, -0.42, u_progress);
  float ca = cos(ang), sa = sin(ang);
  vec2 rotL = vec2(dLight.x * ca - dLight.y * sa, dLight.x * sa + dLight.y * ca);
  float ellipseDist = length(rotL * vec2(0.95, 0.62));

  float washMask = smoothstep(1.06, 0.10, ellipseDist);
  float rightBias = smoothstep(mix(0.14, 0.02, narrow), mix(0.62, 0.48, narrow), uv.x + (1.0 - uv.y) * 0.14);
  float poolMask = washMask * mix(0.24, 1.0, rightBias);

  vec3 rip = rippleField(uv, aspect);

  vec2 cUv = vec2(uv.x * aspect, uv.y);
  cUv = vec2(
    cUv.x * 1.48 - cUv.y * 0.34,
    cUv.y * 1.62 + cUv.x * 0.24
  );
  cUv += vec2(-0.14 * u_progress, 0.22 * u_progress) + rip.xy * 1.85;

  float tSlow = u_causticPhase;

  vec3 causticRGB = vec3(0.0);
  float cellShade = 0.0;

  if (poolMask > 0.005) {
    vec2 disp = vec2(0.0085, -0.0048);
    float cR = causticWeb(cUv * 1.00 + disp, tSlow);
    float cG = causticWeb(cUv * 1.00,        tSlow);
    float cB = causticWeb(cUv * 1.00 - disp, tSlow);

    vec2 cUv2 = vec2(cUv.x * 0.62 + 1.47, cUv.y * 0.62 - 0.93);
    float c2 = causticWeb(cUv2, tSlow * 0.68 + 3.7);

    vec3 primary = vec3(cR, cG, cB);
    causticRGB = primary * 0.76 + vec3(c2) * 0.34;
    causticRGB = pow(clamp(causticRGB, 0.0, 1.5), vec3(0.86));
    causticRGB = causticRGB / (0.52 + causticRGB);

    float avgC = (causticRGB.r + causticRGB.g + causticRGB.b) * 0.333;
    cellShade = smoothstep(0.42, 0.05, avgC);
  }

  float eps = 1.6;
  float h0 = stoneHeight(wallPx);
  float hx = stoneHeight(wallPx + vec2(eps, 0.0));
  float hy = stoneHeight(wallPx + vec2(0.0, eps));
  float relief = dot(vec2(hx - h0, hy - h0), normalize(vec2(0.58, -0.62)));
  float grain = (hash21(floor(wallPx * 0.85)) - 0.5) * 0.012;

  vec3 baseWall = mix(u_wallTop, u_wallBot, uv.y * 0.70 + (1.0 - uv.x) * 0.30);

  vec3 col = mix(baseWall, u_aquaWash, poolMask * 0.40);
  col = mix(col, u_cellCool, poolMask * cellShade * 0.34);

  float silk = smoothstep(0.14, 0.84, causticRGB.g);
  col = mix(col, u_sunRib, clamp(silk * poolMask * 0.78, 0.0, 0.84));
  col += (causticRGB - vec3(causticRGB.g)) * poolMask * u_dispScale;

  col += u_sunRib * rip.z * mix(0.16, 0.38, poolMask);

  float bumpAmp = mix(0.08, 0.14, poolMask * (0.35 + silk * 0.65));
  col += vec3(relief * bumpAmp + grain);

  col += (hash21(gl_FragCoord.xy + fract(u_time)) - 0.5) / 255.0;

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

  function compileShader(type, src) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vs = compileShader(gl.VERTEX_SHADER, VERT_SRC);
  const fs = compileShader(gl.FRAGMENT_SHADER, FRAG_SRC);
  if (!vs || !fs) {
    initCanvas2DFallback(canvas);
    return;
  }

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    initCanvas2DFallback(canvas);
    return;
  }

  gl.useProgram(program);

  const uniforms = {
    res: gl.getUniformLocation(program, 'u_res'),
    dpr: gl.getUniformLocation(program, 'u_dpr'),
    scroll: gl.getUniformLocation(program, 'u_scroll'),
    progress: gl.getUniformLocation(program, 'u_progress'),
    time: gl.getUniformLocation(program, 'u_time'),
    causticPhase: gl.getUniformLocation(program, 'u_causticPhase'),
    ripples: gl.getUniformLocation(program, 'u_ripples'),
    wallTop: gl.getUniformLocation(program, 'u_wallTop'),
    wallBot: gl.getUniformLocation(program, 'u_wallBot'),
    aquaWash: gl.getUniformLocation(program, 'u_aquaWash'),
    cellCool: gl.getUniformLocation(program, 'u_cellCool'),
    sunRib: gl.getUniformLocation(program, 'u_sunRib'),
    dispScale: gl.getUniformLocation(program, 'u_dispScale')
  };

  let dpr = 1;
  let width = 0;
  let height = 0;
  let rafId = null;
  let lastFrame = startTime;
  let currentScroll = window.scrollY || 0;
  let targetScroll = currentScroll;
  let smoothProgress = getScrollProgress();
  let causticPhase = 1.2;
  let lastScrollRipple = 0;

  function lerpVec3(cur, tgt, factor) {
    cur[0] += (tgt[0] - cur[0]) * factor;
    cur[1] += (tgt[1] - cur[1]) * factor;
    cur[2] += (tgt[2] - cur[2]) * factor;
  }

  function getScrollProgress() {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    return Math.min(1, Math.max(0, (window.scrollY || 0) / maxScroll));
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = Math.max(1, Math.floor(window.innerWidth * dpr));
    height = Math.max(1, Math.floor(window.innerHeight * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    if (reduceMotion) {
      drawFrame(4.2);
    }
  }

  function drawFrame(elapsedSec) {
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const r = ripples[i];
      const base = i * 4;
      rippleBuffer[base] = r.x;
      rippleBuffer[base + 1] = r.y;
      rippleBuffer[base + 2] = reduceMotion ? 99.0 : (elapsedSec - r.born);
      rippleBuffer[base + 3] = reduceMotion ? 0.0 : r.strength;
    }

    gl.uniform2f(uniforms.res, width, height);
    gl.uniform1f(uniforms.dpr, dpr);
    gl.uniform1f(uniforms.scroll, currentScroll);
    gl.uniform1f(uniforms.progress, smoothProgress);
    gl.uniform1f(uniforms.time, elapsedSec);
    gl.uniform1f(uniforms.causticPhase, reduceMotion ? 1.4 : causticPhase);
    gl.uniform4fv(uniforms.ripples, rippleBuffer);
    gl.uniform3fv(uniforms.wallTop, curPal.wallTop);
    gl.uniform3fv(uniforms.wallBot, curPal.wallBot);
    gl.uniform3fv(uniforms.aquaWash, curPal.aquaWash);
    gl.uniform3fv(uniforms.cellCool, curPal.cellCool);
    gl.uniform3fv(uniforms.sunRib, curPal.sunRib);
    gl.uniform1f(uniforms.dispScale, curPal.dispScale);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function tick(now) {
    rafId = null;
    if (document.hidden || reduceMotion) return;

    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) * 0.001));
    lastFrame = now;

    currentScroll = targetScroll;
    const targetProg = getScrollProgress();
    smoothProgress += (targetProg - smoothProgress) * Math.min(1, dt * 5.5);

    // 丝滑过渡四季色彩与水波流速
    const mixF = Math.min(1, dt * 2.6);
    lerpVec3(curPal.wallTop, targetPal.wallTop, mixF);
    lerpVec3(curPal.wallBot, targetPal.wallBot, mixF);
    lerpVec3(curPal.aquaWash, targetPal.aquaWash, mixF);
    lerpVec3(curPal.cellCool, targetPal.cellCool, mixF);
    lerpVec3(curPal.sunRib, targetPal.sunRib, mixF);
    curPal.dispScale += (targetPal.dispScale - curPal.dispScale) * mixF;
    curPal.speed += (targetPal.speed - curPal.speed) * mixF;
    causticPhase += dt * curPal.speed;

    drawFrame((now - startTime) * 0.001);
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (reduceMotion || document.hidden || rafId !== null) return;
    lastFrame = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  window.addEventListener('site:seasonchange', (e) => {
    const next = e.detail && e.detail.season;
    if (next && SEASON_PALETTES[next]) {
      targetKey = next;
      targetPal = SEASON_PALETTES[next];
      if (reduceMotion) {
        curPal = clonePalette(targetPal);
        drawFrame(4.2);
      }
    }
  });

  window.addEventListener('scroll', () => {
    const raw = window.scrollY || 0;
    targetScroll = raw;

    if (reduceMotion) {
      currentScroll = raw;
      smoothProgress = getScrollProgress();
      drawFrame(4.2);
      return;
    }

    const now = performance.now();
    if (now - lastScrollRipple > 780) {
      lastScrollRipple = now;
      spawnRipple(0.74, 0.46, 0.36);
    }
  }, { passive: true });

  window.addEventListener('resize', resize, { passive: true });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      stopLoop();
    } else if (!reduceMotion) {
      startLoop();
    }
  });

  if (reduceMotionQuery.addEventListener) {
    reduceMotionQuery.addEventListener('change', (e) => {
      reduceMotion = e.matches;
      if (reduceMotion) {
        stopLoop();
        curPal = clonePalette(targetPal);
        drawFrame(4.2);
      } else {
        startLoop();
      }
    });
  }

  resize();
  if (reduceMotion) {
    drawFrame(4.2);
  } else {
    spawnRipple(0.75, 0.44, 0.45);
    drawFrame(0);
    startLoop();
  }

  function initCanvas2DFallback(cv) {
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    function paint() {
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = window.innerWidth;
      const h = window.innerHeight;
      cv.width = Math.max(1, Math.floor(w * ratio));
      cv.height = Math.max(1, Math.floor(h * ratio));
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

      const pal = SEASON_PALETTES[getActiveSeasonKey()] || SEASON_PALETTES.summer;
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, pal.fallback[0]);
      bg.addColorStop(1, pal.fallback[1]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(w * 0.76, h * 0.45, 20, w * 0.76, h * 0.45, Math.max(w, h) * 0.56);
      glow.addColorStop(0, pal.fallback[2]);
      glow.addColorStop(1, 'rgba(203, 213, 212, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    paint();
    window.addEventListener('resize', paint, { passive: true });
    window.addEventListener('site:seasonchange', paint);
  }
})();
