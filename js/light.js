/**
 * 原创视觉动效引擎：「静水焦散 · 池影浮光」（WebGL2 + Canvas2D 降级）
 * --------------------------------------------------------------------------
 * 特性：
 * - 全程序化青瓷石墙肌理（随页面滚动同步位移）+ 清晰通透的双层光学折射水波焦散
 * - 极克制的玻璃微色散（暖象牙金与浅海玻璃青），左侧保留沉静阅读区、右侧水光潋滟
 * - 对外暴露 window.WaterPond.ripple(nx, ny, strength)，与锦鲤游动及鼠标/点击涟漪实时联动
 * - 完整支持 prefers-reduced-motion 与后台标签页自动暂停省电
 */

(function () {
  'use strict';

  const canvas = document.getElementById('light-canvas');
  if (!canvas) return;

  const reduceMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reduceMotion = reduceMotionQuery.matches;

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

  // 供锦鲤引擎与外部交互触发水面光学涟漪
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
uniform vec4  u_ripples[6]; // (uv.x, uv.y, ageSec, strength)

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

// 细腻哑光青瓷石/池底青石肌理（随页面滚动同步位移）
float stoneHeight(vec2 p) {
  float h = 0.0;
  h += 0.48 * vnoise(p * 0.0040);
  h += 0.30 * vnoise(p * 0.020 + vec2(23.1, 11.7));
  h += 0.22 * vnoise(p * 0.110 + vec2(57.4, 31.2));
  return h;
}

// 清晰通透的谐波干涉水波焦散场：自然交织的明亮光学丝网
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

// 交互水波（鼠标滑动 + 锦鲤摆尾）对折射光线的实时弯折与浅亮波环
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

  // 1) 右侧与中右侧柔和日光水影包络（左侧依然沉静以保证文字超高对比度）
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

  // 2) 交互涟漪扰动场
  vec3 rip = rippleField(uv, aspect);

  // 3) 更精细、清晰的双尺度交织光学焦散网 + 轻微玻璃微色散
  vec2 cUv = vec2(uv.x * aspect, uv.y);
  // 舒展自然的池水投影斜角与合适尺度（一眼可辨的清晰水光焦散丝网）
  cUv = vec2(
    cUv.x * 1.48 - cUv.y * 0.34,
    cUv.y * 1.62 + cUv.x * 0.24
  );
  cUv += vec2(-0.14 * u_progress, 0.22 * u_progress) + rip.xy * 1.85;

  float tSlow = u_time * 0.22;

  vec3 causticRGB = vec3(0.0);
  float cellShade = 0.0;

  if (poolMask > 0.005) {
    vec2 disp = vec2(0.0085, -0.0048);
    float cR = causticWeb(cUv * 1.00 + disp, tSlow);
    float cG = causticWeb(cUv * 1.00,        tSlow);
    float cB = causticWeb(cUv * 1.00 - disp, tSlow);

    // 较细的次级浅水波纹，增加丝网层次与灵动感
    vec2 cUv2 = vec2(cUv.x * 0.62 + 1.47, cUv.y * 0.62 - 0.93);
    float c2 = causticWeb(cUv2, tSlow * 0.68 + 3.7);

    vec3 primary = vec3(cR, cG, cB);
    causticRGB = primary * 0.76 + vec3(c2) * 0.34;
    // 锐利又丝滑的高光曲线，保留细长明亮光丝
    causticRGB = pow(clamp(causticRGB, 0.0, 1.5), vec3(0.86));
    causticRGB = causticRGB / (0.52 + causticRGB);

    float avgC = (causticRGB.r + causticRGB.g + causticRGB.b) * 0.333;
    cellShade = smoothstep(0.42, 0.05, avgC);
  }

  // 4) 哑光青瓷石底与光影合成
  float eps = 1.6;
  float h0 = stoneHeight(wallPx);
  float hx = stoneHeight(wallPx + vec2(eps, 0.0));
  float hy = stoneHeight(wallPx + vec2(0.0, eps));
  float relief = dot(vec2(hx - h0, hy - h0), normalize(vec2(0.58, -0.62)));
  float grain = (hash21(floor(wallPx * 0.85)) - 0.5) * 0.012;

  vec3 wallTop  = vec3(0.844, 0.873, 0.868); // #d7dfdd
  vec3 wallBot  = vec3(0.796, 0.834, 0.832); // #cbd5d4
  vec3 baseWall = mix(wallTop, wallBot, uv.y * 0.70 + (1.0 - uv.x) * 0.30);

  vec3 aquaWash  = vec3(0.878, 0.914, 0.908);
  vec3 cellCool  = vec3(0.728, 0.786, 0.790);
  vec3 sunlitRib = vec3(0.996, 0.990, 0.962);

  vec3 col = mix(baseWall, aquaWash, poolMask * 0.40);
  // 焦散网眼之间的浅青水底微影，让亮丝更有清透立体感
  col = mix(col, cellCool, poolMask * cellShade * 0.34);
  // 清晰温润的象牙白焦散丝网
  float silk = smoothstep(0.14, 0.84, causticRGB.g);
  col = mix(col, sunlitRib, clamp(silk * poolMask * 0.78, 0.0, 0.84));
  // 极克制的光学微色散边缘
  col += (causticRGB - vec3(causticRGB.g)) * poolMask * 0.34;

  // 水面交互涟漪亮环（全屏弱可见，水光区更明显）
  col += vec3(0.96, 0.98, 0.96) * rip.z * mix(0.16, 0.38, poolMask);

  // 石面细腻凹凸感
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
    ripples: gl.getUniformLocation(program, 'u_ripples')
  };

  let dpr = 1;
  let width = 0;
  let height = 0;
  let rafId = null;
  let lastFrame = startTime;
  let currentScroll = window.scrollY || 0;
  let targetScroll = currentScroll;
  let smoothProgress = getScrollProgress();
  let lastScrollRipple = 0;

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
    gl.uniform4fv(uniforms.ripples, rippleBuffer);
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

      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#d7dfdd');
      bg.addColorStop(1, '#cbd5d4');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(w * 0.76, h * 0.45, 20, w * 0.76, h * 0.45, Math.max(w, h) * 0.56);
      glow.addColorStop(0, 'rgba(252, 250, 243, 0.68)');
      glow.addColorStop(0.55, 'rgba(220, 234, 232, 0.32)');
      glow.addColorStop(1, 'rgba(203, 213, 212, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);
    }

    paint();
    window.addEventListener('resize', paint, { passive: true });
  }
})();
