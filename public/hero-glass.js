/**
 * OutbreakSafe liquid-glass hero. No third-party JS or textures.
 * Complements (and safely falls back to) the existing Canvas2D airflow.
 */
(() => {
  "use strict";
  const hero = document.querySelector(".premium-hero");
  const canvas = document.getElementById("liquidGlass");
  if (!hero || !canvas) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const gl = canvas.getContext("webgl2", {
    alpha: true, premultipliedAlpha: false, antialias: false, depth: false,
    stencil: false, preserveDrawingBuffer: false, powerPreference: "high-performance"
  });
  if (!gl) { canvas.hidden = true; return; }

  const vertexSource = "#version 300 es\nprecision highp float;\nvoid main() {\n  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);\n  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);\n}";
  const fragmentSource = "#version 300 es\nprecision highp float;\nuniform vec2 uResolution;\nuniform vec2 uPointer;\nuniform float uTime;\nuniform float uAspect;\nout vec4 fragColor;\n\nmat2 rot(float a) {\n  float s = sin(a), c = cos(a);\n  return mat2(c, -s, s, c);\n}\nfloat smin(float a, float b, float k) {\n  float h = max(k - abs(a - b), 0.0) / k;\n  return min(a, b) - h * h * k * 0.25;\n}\nfloat scaleOfScene() {\n  return mix(0.57, 1.0, smoothstep(0.58, 1.28, uAspect));\n}\nfloat centreX() {\n  return mix(0.03, 0.94, smoothstep(0.64, 1.45, uAspect));\n}\nfloat scene(vec3 p) {\n  float sc = scaleOfScene();\n  vec3 q = (p - vec3(centreX(), 0.035, 0.0)) / sc;\n  q.xy = rot(0.085 * sin(uTime * 0.31) + uPointer.x * 0.085) * q.xy;\n  q.yz = rot(0.19 * sin(uTime * 0.22 + 0.7) - uPointer.y * 0.09) * q.yz;\n  q.xz = rot(0.16 * sin(uTime * 0.16 + 1.2)) * q.xz;\n\n  // Organic twisted liquid loop rather than a rigid torus.\n  float a = atan(q.y, q.x);\n  float r = length(q.xy);\n  float bend = 0.75 + 0.073 * sin(a * 3.0 - uTime * 0.32)\n                     + 0.029 * cos(a * 7.0 + uTime * 0.27);\n  float z = 0.22 * sin(a * 2.0 + uTime * 0.25)\n          + 0.065 * cos(a * 5.0 - uTime * 0.31);\n  float thickness = 0.12 + 0.039 * sin(a * 4.0 + uTime * 0.39)\n                         + 0.018 * cos(a * 9.0 - uTime * 0.35);\n  float d = length(vec2(r - bend, q.z - z)) - thickness;\n\n  // Metaball pearls fuse seamlessly into the glass ribbon.\n  for (int i = 0; i < 4; ++i) {\n    float j = float(i);\n    float angle = j * 1.57 + 0.42 + uTime * (0.10 + j * 0.012);\n    vec3 centre = vec3(\n      cos(angle) * (0.75 + 0.04 * sin(uTime * 0.6 + j)),\n      sin(angle) * (0.75 + 0.05 * cos(uTime * 0.5 + j)),\n      0.2 * sin(2.0 * angle + uTime * 0.25)\n    );\n    float bead = length(q - centre) - (0.17 + 0.045 * sin(j * 2.3 + uTime * 0.25));\n    d = smin(d, bead, 0.17);\n  }\n\n  // Three independent droplets give the scene airy, three-dimensional scale.\n  vec3 a1 = vec3(-1.06 + 0.035 * sin(uTime * 0.38),\n                 0.51 + 0.035 * cos(uTime * 0.32), -0.25);\n  vec3 a2 = vec3(0.92 + 0.04 * sin(uTime * 0.3 + 2.0),\n                -0.86 + 0.035 * cos(uTime * 0.35), 0.34);\n  vec3 a3 = vec3(-0.73 + 0.03 * cos(uTime * 0.25),\n                -0.99 + 0.025 * sin(uTime * 0.28), -0.14);\n  d = min(d, length(q - a1) - 0.105);\n  d = min(d, length(q - a2) - 0.085);\n  d = min(d, length(q - a3) - 0.052);\n  return d * sc;\n}\nvec3 normalAt(vec3 p) {\n  const float e = 0.003;\n  return normalize(vec3(\n    scene(p + vec3(e, 0.0, 0.0)) - scene(p - vec3(e, 0.0, 0.0)),\n    scene(p + vec3(0.0, e, 0.0)) - scene(p - vec3(0.0, e, 0.0)),\n    scene(p + vec3(0.0, 0.0, e)) - scene(p - vec3(0.0, 0.0, e))\n  ));\n}\nvec3 shadeGlass(vec3 n, vec3 rd) {\n  vec3 reflection = reflect(rd, n);\n  float facing = clamp(dot(n, -rd), 0.0, 1.0);\n  float edge = pow(1.0 - facing, 2.65);\n  float horizon = smoothstep(-0.85, 0.70, reflection.y);\n  vec3 colour = mix(vec3(0.016, 0.044, 0.073),\n                    vec3(0.17, 0.32, 0.39), horizon);\n\n  // Fictional studio environment: crisp white bars, cyan and purple washes.\n  float cyan = pow(max(dot(reflection,\n    normalize(vec3(-0.77, 0.45, 0.48))), 0.0), 9.0);\n  float white = pow(max(dot(reflection,\n    normalize(vec3(0.08, 0.91, 0.40))), 0.0), 80.0);\n  float violet = pow(max(dot(reflection,\n    normalize(vec3(0.81, -0.10, 0.58))), 0.0), 17.0);\n  float lineA = pow(max(0.0,\n    cos(reflection.x * 8.5 + reflection.y * 2.7 + 0.3)), 32.0);\n  float lineB = pow(max(0.0,\n    cos(reflection.x * 5.1 - reflection.y * 4.0 - 1.4)), 26.0);\n\n  colour += vec3(0.16, 0.74, 0.84) * cyan * 0.83;\n  colour += vec3(0.92, 0.98, 1.0) * white * 1.30;\n  colour += vec3(0.58, 0.28, 0.89) * violet * 0.88;\n  colour += vec3(0.73, 0.97, 1.0) * lineA * 0.62;\n  colour += vec3(0.34, 0.76, 0.91) * lineB * 0.32;\n  colour += mix(vec3(0.12, 0.48, 0.73), vec3(0.36, 0.12, 0.55),\n                smoothstep(-0.45, 0.73, n.x)) * edge * 0.39;\n  colour += vec3(0.42, 0.89, 0.98) * edge * 0.48;\n  return pow(1.0 - exp(-colour * 1.26), vec3(0.91));\n}\nvoid main() {\n  vec2 uv = (gl_FragCoord.xy * 2.0 - uResolution) / uResolution.y;\n  vec3 ro = vec3(0.0, 0.0, 4.4);\n  vec3 rd = normalize(vec3(uv, -2.55));\n  float sc = scaleOfScene();\n  vec3 c = vec3(centreX(), 0.035, 0.0);\n\n  // Bounding-sphere rejection avoids expensive marching over most pixels.\n  float proj = max(dot(c - ro, rd), 0.0);\n  if (length(ro + proj * rd - c) > 1.32 * sc) {\n    fragColor = vec4(0.0);\n    return;\n  }\n  float travel = 0.0;\n  bool hit = false;\n  for (int i = 0; i < 68; ++i) {\n    float sd = scene(ro + travel * rd);\n    if (sd < 0.0024) { hit = true; break; }\n    travel += max(sd * 0.86, 0.007);\n    if (travel > 8.5) break;\n  }\n  if (hit) {\n    vec3 n = normalAt(ro + travel * rd);\n    float edge = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 2.4);\n    // Semi-transparent centre shows the pre-existing fine particle fibres.\n    fragColor = vec4(shadeGlass(n, rd), clamp(0.71 + edge * 0.25, 0.71, 0.96));\n    return;\n  }\n  // Minimal halo around the reflective form.\n  float dist = length((uv - vec2(c.x * 2.55 / 4.4, 0.0)) * vec2(0.85, 1.15));\n  float glow = 0.085 * exp(-2.9 * dist * dist / (sc * sc));\n  fragColor = vec4(vec3(0.07, 0.39, 0.48), glow);\n}";

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn("OutbreakSafe liquid glass shader:", gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vs = compile(gl.VERTEX_SHADER, vertexSource);
  const fs = compile(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vs || !fs) { canvas.hidden = true; return; }
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn("OutbreakSafe glass program:", gl.getProgramInfoLog(program));
    canvas.hidden = true;
    return;
  }
  const uniforms = {
    resolution: gl.getUniformLocation(program, "uResolution"),
    pointer: gl.getUniformLocation(program, "uPointer"),
    time: gl.getUniformLocation(program, "uTime"),
    aspect: gl.getUniformLocation(program, "uAspect")
  };
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);

  let width = 1, height = 1, visible = true, contextLost = false;
  let lastFrame = -1000;
  const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };

  function draw(time) {
    if (contextLost) return;
    gl.viewport(0, 0, width, height);
    gl.useProgram(program);
    gl.uniform2f(uniforms.resolution, width, height);
    gl.uniform2f(uniforms.pointer, pointer.x, pointer.y);
    gl.uniform1f(uniforms.time, time);
    gl.uniform1f(uniforms.aspect, width / height);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  function resize() {
    const box = hero.getBoundingClientRect();
    const mobile = box.width < 700;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 1.5);
    const factor = (mobile ? 0.62 : 0.70) * pixelRatio;
    const maxPixels = mobile ? 330000 : 780000;
    const cap = Math.min(1, Math.sqrt(maxPixels /
      Math.max(1, box.width * box.height * factor * factor)));
    width = Math.max(1, Math.round(box.width * factor * cap));
    height = Math.max(1, Math.round(box.height * factor * cap));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    draw(reduceMotion.matches ? 1.5 : performance.now() * 0.001);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    if (contextLost || document.hidden || !visible || reduceMotion.matches) return;
    const interval = window.innerWidth < 700 ? 1000 / 30 : 1000 / 40;
    if (now - lastFrame < interval) return;
    lastFrame = now;
    pointer.x += (pointer.targetX - pointer.x) * 0.065;
    pointer.y += (pointer.targetY - pointer.y) * 0.065;
    draw(now * 0.001);
  }

  hero.addEventListener("pointermove", event => {
    const bounds = hero.getBoundingClientRect();
    pointer.targetX = ((event.clientX - bounds.left) / bounds.width - 0.5) * 2;
    pointer.targetY = (0.5 - (event.clientY - bounds.top) / bounds.height) * 2;
  }, { passive: true });
  hero.addEventListener("pointerleave", () => {
    pointer.targetX = 0;
    pointer.targetY = 0;
  });
  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    contextLost = true;
    canvas.style.opacity = "0";
  });
  // After context loss, preserve the Canvas2D fallback; don't draw stale resources.
  canvas.addEventListener("webglcontextrestored", () => { contextLost = true; });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(entries => {
      visible = entries.some(entry => entry.isIntersecting);
    }, { threshold: 0.01 }).observe(hero);
  }
  if ("ResizeObserver" in window) {
    new ResizeObserver(resize).observe(hero);
  } else {
    window.addEventListener("resize", resize, { passive: true });
  }
  if (reduceMotion.addEventListener) reduceMotion.addEventListener("change", resize);
  resize();
  requestAnimationFrame(frame);
})();
