  // Enhanced lava: wax drawn on the GPU (WebGL2), ported from Glass Arcade's lamp. One source, tools/lava/lava.js,
  // stamped into every lava script by tools/lava.py; edit it there. The wax replaces a script's CSS blobs and sits
  // over its media, which stays the liquid: the canvas is see-through except where there's wax.
  //   gwLava(o) -> { ok, el, start(), stop(), destroy() }   or { ok: false } when it can't run (no WebGL2, a shader
  //   that won't compile): the script keeps its own blobs. Nothing is ever logged.
  //   o.z         the canvas's z-index (the blobs' place)
  //   o.scene(t, W, H)  the wax this frame: [{ x, y, r, layer }] in css px (layer 0 back, 4 far, 1 middle, 2 front)
  //   o.colors()  { body: [r, g, b] } 0..255: the colour the wax takes (the rest is derived from it)
  //   o.look()    { clear: 0..1, day: 0..1, rim: true|false }: clear liquid like glue or solid wax; daylight for light
  //               themes; a glowing rim and wet shine on every shape (eased in and out over a few frames)
  //   o.light     true on phones: half resolution, 30 fps, one sharp layer, no blur chain
  //   o.lost()    the GPU dropped the context: show your own blobs until o.back() is called
  function gwLava(o) {
    const VS = `#version 300 es
in vec2 aPos; out vec2 vUv;
void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;
    // The lava pass: the wax as metaball fields in depth layers, shaded as a glossy translucent material in a
    // studio of softboxes. Written premultiplied over a clear background, so the page's media shows through.
    const LAVA = `#version 300 es
precision highp float; precision highp int;
uniform vec2 uRes; uniform float uTime; uniform float uScale; uniform highp sampler2D uData;
uniform vec3 uHot, uBody, uDeep, uRimA, uRimB, uBg0;
uniform vec2 uTilt; uniform float uDay; uniform float uClear; uniform float uLayers;
uniform float uRim;   // 1 = a glowing rim just inside each shape's edge, and wet white highlights (so shapes read apart)
layout(location = 0) out vec4 outColor;
float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p)));
  uint h = q.x * 1597334677u ^ q.y * 3812015801u;
  h ^= h >> 16; h *= 0x7feb352du; h ^= h >> 15; h *= 0x846ca68bu; h ^= h >> 16;
  return float(h & 0xffffffu) / 16777215.0;
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
const float REACH = 1.9;
const float KS = 2.6462;
vec4 F; vec4 RL; vec2 G0; vec2 G1; vec2 G2; vec2 G4; vec4 C0; vec4 C1; vec4 C2; vec4 C4;
// data texture (512 x 8): row 0 x, y, r, layer; row 1 x2, y2, kind, 0; row 2 colour, amount;
// row 3 the 16 x 32 cells (list start, count); rows 4-7 the lists, four blob indices a texel
void fields(vec2 p) {
  F = vec4(0.0); RL = vec4(0.0); G0 = vec2(0.0); G1 = vec2(0.0); G2 = vec2(0.0); G4 = vec2(0.0);
  C0 = vec4(0.0); C1 = vec4(0.0); C2 = vec4(0.0); C4 = vec4(0.0);
  int cx = clamp(int(p.x / uRes.x * 16.0), 0, 15), cy = clamp(int(p.y / uRes.y * 32.0), 0, 31);
  vec4 cell = texelFetch(uData, ivec2(cy * 16 + cx, 3), 0);
  int start = int(cell.x + 0.5), count = int(cell.y + 0.5);
  for (int j = 0; j < 8192; j++) {
    if (j >= count) break;
    int kk = start + j;
    vec4 iv = texelFetch(uData, ivec2((kk >> 2) & 511, 4 + (kk >> 11)), 0);
    int i = int(iv[kk & 3] + 0.5);
    vec4 b = texelFetch(uData, ivec2(i, 0), 0);
    vec4 e = texelFetch(uData, ivec2(i, 1), 0);
    vec2 d = p - b.xy;
    if (e.z > 1.5) { float l = length(d); d = d / max(l, 1e-4) * (l - e.x); }
    else if (e.z > 0.5) { vec2 ab = e.xy - b.xy; float hh = clamp(dot(d, ab) / max(dot(ab, ab), 1e-4), 0.0, 1.0); d -= ab * hh; }
    float R2 = b.z * b.z * (REACH * REACH);
    float q = dot(d, d) / R2;
    if (q >= 1.0) continue;
    float k = 1.0 - q, w = k * k * k * KS;
    vec2 gr = (-6.0 * k * k * KS / R2) * d;
    vec4 bc = texelFetch(uData, ivec2(i, 2), 0);
    vec4 col = vec4(mix(uBody, bc.rgb, bc.a), bc.a) * w;
    int L = int(b.w + 0.01);
    if (L == 0) { F.x += w; RL.x += w * b.z; G0 += gr; C0 += col; }
    else if (L == 1) { F.y += w; RL.y += w * b.z; G1 += gr; C1 += col; }
    else if (L == 2) { F.z += w; RL.z += w * b.z; G2 += gr; C2 += col; }
    else { F.w += w; RL.w += w * b.z; G4 += gr; C4 += col; }
  }
  RL /= max(F, vec4(1e-5));
}
float softbox(vec3 R, vec3 Ld, vec3 T, vec2 hsz, float soft) {
  float c = dot(R, Ld);
  if (c <= 0.0) return 0.0;
  vec3 pr = R / c - Ld; vec3 B = cross(Ld, T);
  vec2 q = abs(vec2(dot(pr, T), dot(pr, B))) - hsz;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
  return 1.0 - smoothstep(-soft, soft, d);
}
vec3 environment(vec3 R, float soft) {
  vec2 tl = uTilt * 0.25;
  vec3 key = normalize(vec3(-0.55 - tl.x, -0.62 - tl.y, 0.56));
  vec3 fill = normalize(vec3(0.62 - tl.x, -0.42 - tl.y, 0.66));
  vec3 strip = normalize(vec3(0.9 - tl.x, 0.05, 0.42));
  vec3 below = normalize(vec3(0.0, 1.0, 0.06));
  vec3 above = normalize(vec3(-0.1, -1.0, 0.08));
  vec3 c = vec3(0.0);
  c += vec3(1.0, 0.96, 0.9) * 26.0 * softbox(R, key, normalize(vec3(1.0, -0.6, 0.0)), vec2(0.2, 0.11), 0.025 + soft);
  c += vec3(1.0, 0.97, 0.93) * 9.0 * softbox(R, key, normalize(vec3(1.0, -0.6, 0.0)), vec2(0.55, 0.4), 0.2 + soft);
  c += vec3(1.0, 0.98, 0.95) * 18.0 * softbox(R, fill, normalize(vec3(1.0, 0.9, 0.0)), vec2(0.07, 0.045), 0.015 + soft);
  c += vec3(1.0) * 9.0 * softbox(R, strip, vec3(0.0, 1.0, 0.0), vec2(0.5, 0.03), 0.015 + soft);
  c += uRimB * 4.0 * softbox(R, below, vec3(1.0, 0.0, 0.0), vec2(1.4, 0.16), 0.12 + soft);
  c += uRimA * 1.6 * softbox(R, above, vec3(1.0, 0.0, 0.0), vec2(1.2, 0.12), 0.1 + soft);
  float up = R.y;
  c += mix(vec3(0.008, 0.007, 0.01), uBg0 * 0.8 + 0.012, smoothstep(-0.3, 0.9, up));
  c += uDay * vec3(0.62, 0.63, 0.66) * (0.55 + 0.45 * smoothstep(-0.6, 0.8, up));
  return c;
}
vec3 aces(vec3 x) { return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec3 grade(vec3 c) {
  float l = max(max(c.r, c.g), c.b);
  float m = aces(vec3(l)).r;
  vec3 o = c * (m / max(l, 1e-4));
  return mix(o, vec3(m), smoothstep(0.75, 2.5, l) * 0.3);
}
// one layer, premultiplied (blur in design units: how far out of focus it is)
vec4 shadeLayer(int layer, vec2 p, float blur, float dim) {
  float f = layer == 0 ? F.x : layer == 1 ? F.y : layer == 2 ? F.z : F.w;
  if (f < 0.02) return vec4(0.0);
  vec2 g = layer == 0 ? G0 : layer == 1 ? G1 : layer == 2 ? G2 : G4;
  float rl = layer == 0 ? RL.x : layer == 1 ? RL.y : layer == 2 ? RL.z : RL.w;
  vec4 cc = (layer == 0 ? C0 : layer == 1 ? C1 : layer == 2 ? C2 : C4) / max(f, 1e-5);
  vec3 base = cc.rgb;
  float gl = length(g);
  float edgeW = clamp((0.8 + blur * uScale) * gl, 0.002, 0.85);
  float cover = smoothstep(1.0 - edgeW, 1.0 + edgeW, f);
  float halo = smoothstep(0.02, 1.0, f);
  vec3 glow = base * halo * halo * 0.1 * dim;
  float c3 = pow(max(f, 1e-4) / KS, 1.0 / 3.0);
  float hn = sqrt(max(REACH * REACH * c3 - (REACH * REACH - 1.0), 0.0));
  float dh = (REACH * REACH / 3.0) * pow(max(f, 1e-4) / KS, -2.0 / 3.0) / KS / (2.0 * max(hn, 0.05));
  vec2 slope = rl * dh * g;
  vec2 q = p / uScale;
  float h = clamp(hn, 0.0, 1.0);
  slope += (vec2(vnoise(q * 0.09 + uTime * 0.05), vnoise(q * 0.09 + 17.0 - uTime * 0.04)) - 0.5) * 0.35 * h;
  vec3 n = normalize(vec3(-slope, 1.0));
  vec3 deep = pow(base, vec3(1.8)) * 0.7;
  vec3 hot = mix(base, mix(uHot, vec3(1.0, 0.9, 0.6), 0.3), 0.45);
  float thick = smoothstep(0.0, 0.9, h);
  vec3 albedo = mix(mix(base, deep, 0.5), mix(base, hot, 0.35), thick);
  vec3 key = normalize(vec3(-0.55 - uTilt.x * 0.25, -0.62 - uTilt.y * 0.25, 0.56));
  float wrap = clamp((dot(n, key) + 0.45) / 1.45, 0.0, 1.0);
  vec3 diffuse = albedo * (0.14 + 0.95 * wrap);
  float rimThin = pow(1.0 - h, 2.2);
  float fromBelow = clamp(n.y * 0.8 + 0.4, 0.0, 1.0);
  vec3 sss = base * base * 1.4 * rimThin * (0.2 + 0.6 * fromBelow);
  vec3 V = vec3(0.0, 0.0, 1.0);
  float fres = 0.045 + 0.955 * pow(1.0 - clamp(n.z, 0.0, 1.0), 5.0);
  float soft = 0.015 + blur * 0.03;
  vec3 spec = environment(reflect(-V, n), soft) * fres;
  vec2 gp = q / 1.5; vec2 cell = floor(gp);
  float gh = hash(cell + float(layer) * 17.0);
  vec2 gc = cell + vec2(hash(cell + 5.3), hash(cell + 9.1));
  float sparkle = step(0.991, gh) * smoothstep(0.25, 0.0, length(gp - gc)) * (0.5 + 0.5 * sin(uTime * 2.3 + gh * 50.0)) * h / (1.0 + blur);
  vec3 c = diffuse * (1.0 - fres) + sss + spec + sparkle * 1.2;
  float a = 1.0;
  if (uClear > 0.001) {
    // clear but milky like glue, lightly tinted, lumpy; what's behind shows through where it's thin
    vec3 glue = mix(vec3(0.83, 0.85, 0.9), base, min(1.0, 0.66 + 0.12 * uDay));
    vec2 lump = ((vec2(vnoise(q * 0.055 + uTime * 0.03), vnoise(q * 0.055 + 9.0 - uTime * 0.025)) - 0.5) * 0.7
               + (vec2(vnoise(q * 0.12 + 3.0), vnoise(q * 0.12 + 21.0)) - 0.5) * 0.18) * h;
    vec3 ng = normalize(vec3(-slope - lump, 1.0));
    float path = h * (2.0 + 2.6 * uDay);
    vec3 absorb = exp(-(1.0 - clamp(glue, 0.02, 0.98)) * path * 0.7);
    float wrapG = clamp((dot(ng, key) + 0.6) / 1.6, 0.0, 1.0);
    vec3 milk = glue * (0.2 + 0.34 * thick) * (0.45 + 0.75 * wrapG) * (1.0 - 0.45 * uDay);
    float fresG = 0.04 + 0.96 * pow(1.0 - clamp(ng.z, 0.0, 1.0), 4.0);
    vec3 sheen = environment(reflect(-V, ng), soft + 0.09) * fresG;
    float rimG = smoothstep(0.55, 0.05, ng.z);
    float band = smoothstep(0.75, 0.4, ng.z) * (1.0 - rimG);
    float caustic = pow(clamp(dot(normalize(ng.xy + 1e-4), -normalize(key.xy)), 0.0, 1.0), 3.0) * smoothstep(0.2, 0.9, h);
    vec3 light = milk + glue * caustic * 0.35 + vec3(0.9, 0.93, 1.0) * rimG * 0.22 + sheen + sparkle * 0.5;
    vec3 transmit = absorb * (1.0 - band * (0.45 + 0.25 * uDay)) * (1.0 - fresG * (1.0 - 0.5 * uDay)) * mix(0.78, 0.7, uDay);
    float through = dot(transmit, vec3(0.3333));
    // the media behind shows through at the transmission; the tint it would take is put back as light
    vec3 clearC = (light + glue * 0.18 * (1.0 - through)) / max(1.0 - through, 0.05);
    c = mix(c, clearC, uClear);
    a = mix(1.0, 1.0 - through, uClear);
  }
  c *= mix(1.0, 1.35, uDay);
  // the rim (a setting, on by default): a bright band just inside every shape's edge, half the wax's own colour and
  // half the light from below (a cooler step, like a jelly sweet lit from behind), and crisp wet highlights on top.
  // It's laid on premultiplied, so on clear wax the band is as solid as on solid wax.
  if (uRim > 0.001) {
    float dpx = (f - 1.0) / max(gl, 1e-5), wr = uScale;
    vec3 sb = base / max(max(base.r, max(base.g, base.b)), 1e-3);
    vec3 tr = uRimB / max(max(uRimB.r, max(uRimB.g, uRimB.b)), 1e-3);
    vec3 rimC = mix(sb, tr, 0.5) * mix(1.4, 1.2, uDay);   // brighter in the dark, so shapes still read at night
    float band = (1.0 - smoothstep(wr * 2.0, wr * 7.0, dpx)) * step(-wr, dpx);
    float rimA = clamp(band * 0.85 + pow(rimThin, 1.6) * 0.12, 0.0, 1.0) * (1.0 - smoothstep(0.5, 4.0, blur));
    float k = rimA * 0.9 * uRim;
    vec3 P = c * a * (1.0 - k) + rimC * k;
    a = a * (1.0 - k) + k;
    vec3 Rw = reflect(-V, n);
    float wet = smoothstep(0.86, 0.91, dot(Rw, key)) + 0.8 * smoothstep(0.93, 0.96, dot(Rw, normalize(vec3(0.6, -0.35, 0.72))));
    P += vec3(1.0) * wet * smoothstep(0.15, 0.6, h) * 1.1 / (1.0 + blur) * uRim;
    c = P / max(a, 1e-4);
    glow += sb * halo * halo * 0.1 * dim * uRim;
  }
  c = grade(c);
  // out of focus: in the dark it sinks into shadow, in daylight it fades
  c *= mix(dim, 1.0, uDay); a *= mix(1.0, dim, uDay);
  glow = grade(glow) * (1.0 - 0.85 * uClear) * (1.0 - 0.8 * uDay);
  float A = a * cover;
  return vec4(c * A + glow * (1.0 - cover), A);
}
vec4 over(vec4 top, vec4 under) { return top + under * (1.0 - top.a); }
void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 wob = vec2(vnoise(p / uScale * 0.03 + vec2(uTime * 0.11, 0.0)), vnoise(p / uScale * 0.03 + vec2(5.0, uTime * 0.09))) - 0.5;
  fields(p + wob * 5.0 * uScale);
  vec4 col = vec4(0.0);
  if (uLayers > 0.5) {
    col = shadeLayer(0, p, 11.0, 0.55);
    col = over(shadeLayer(4, p, 1.6, 0.9), col);
    col = over(shadeLayer(1, p, 0.0, 1.0), col);
    col = over(shadeLayer(2, p, 5.0, 1.0), col);
  } else col = shadeLayer(1, p, 0.0, 1.0);
  outColor = col;
}`;
    // One step of the blur chain, each half the size of the last (by hand: mipmaps come out blocky on some GPUs).
    const DOWN = `#version 300 es
precision highp float;
in vec2 vUv; uniform sampler2D uA; uniform vec2 uTexel;
out vec4 oA;
void main() {
  vec2 d = uTexel * 0.75;
  oA = 0.25 * (textureLod(uA, vUv + vec2(d.x, d.y), 0.0) + textureLod(uA, vUv + vec2(-d.x, d.y), 0.0)
             + textureLod(uA, vUv + vec2(d.x, -d.y), 0.0) + textureLod(uA, vUv + vec2(-d.x, -d.y), 0.0));
}`;
    // The composite: the lava up to full size with a little lens fringing, and bloom from the blur chain.
    // (Panels frost themselves with CSS backdrop-filter over this canvas.)
    const COMP = `#version 300 es
precision highp float;
in vec2 vUv;
uniform sampler2D uLava, uL1, uL2, uL3, uL4, uL5;
uniform float uDay; uniform float uBloom;
out vec4 outColor;
vec4 stepL(int i, vec2 uv) {
  if (i <= 0) return textureLod(uLava, uv, 0.0);
  if (i == 1) return textureLod(uL1, uv, 0.0);
  if (i == 2) return textureLod(uL2, uv, 0.0);
  if (i == 3) return textureLod(uL3, uv, 0.0);
  if (i == 4) return textureLod(uL4, uv, 0.0);
  return textureLod(uL5, uv, 0.0);
}
vec4 lavaLod(vec2 uv, float lod) {
  lod = clamp(lod, 0.0, 5.0); float fl = floor(lod); int i = int(fl);
  vec4 a = stepL(i, uv);
  return lod - fl < 0.01 ? a : mix(a, stepL(i + 1, uv), lod - fl);
}
void main() {
  vec2 cd = vUv - 0.5; float ca = dot(cd, cd) * 0.006;
  vec4 m = textureLod(uLava, vUv, 0.0);
  vec4 col = vec4(textureLod(uLava, vUv + cd * ca, 0.0).r, m.g, textureLod(uLava, vUv - cd * ca, 0.0).b, m.a);
  if (uBloom > 0.5) {
    vec3 bl = max(lavaLod(vUv, 2.5).rgb - 0.6, 0.0) * 0.6 + max(lavaLod(vUv, 4.0).rgb - 0.5, 0.0) * 0.5
            + max(lavaLod(vUv, 5.5).rgb - 0.42, 0.0) * 0.4;
    col.rgb += bl * (1.0 - 0.8 * uDay);
  }
  outColor = col;
}`;
    const TW = 512, TH = 8, NB = 512, CX = 16, CY = 32, CELLS = CX * CY, IDX = TW * 4 * 4, STEPS = 5;
    const cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    // the tiny turn keeps the browser from culling the canvas under an opaque bar fixed or sticky across the top of
    // the page (Reddit's, YouTube's): it works out the hidden part from the top but takes it off the bottom of a WebGL
    // canvas, so the wax stopped that bar's height above the bottom. A turned layer is never culled; the corners
    // move less than a thousandth of a pixel
    cv.style.cssText = 'position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;pointer-events:none!important;' +
      'transform:rotate(0.0001deg)!important;' +
      'z-index:' + o.z + '!important;display:block!important;margin:0!important;padding:0!important;border:0!important;background:transparent!important';
    let gl = null;
    try { gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false }); } catch (e) { gl = null; }
    if (!gl) return { ok: false };
    let progs, vbo, dataTex, lava = 0, fbo = 0, lw = 0, lh = 0;
    const stepT = [], stepF = [], stepW = [], stepH = [];
    const data = new Float32Array(TW * TH * 4);
    const cellCount = new Int32Array(CELLS), cellStart = new Int32Array(CELLS), cellFill = new Int32Array(CELLS);
    const bx0 = new Int32Array(NB), bx1 = new Int32Array(NB), by0 = new Int32Array(NB), by1 = new Int32Array(NB);
    function shader(type, src) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    }
    function program(fs) {
      const v = shader(gl.VERTEX_SHADER, VS), f = shader(gl.FRAGMENT_SHADER, fs);
      if (!v || !f) return null;
      const p = gl.createProgram(); gl.attachShader(p, v); gl.attachShader(p, f); gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name.replace(/\[0\]$/, '')] = gl.getUniformLocation(p, a.name); }
      return { p, u };
    }
    function texture(w, h, internal, format, type, filter) {
      const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texStorage2D(gl.TEXTURE_2D, 1, internal, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      return t;
    }
    let half = false;   // RGBA16F targets when the GPU can render to them: smoother wax, no banding in the glow
    function setup() {
      const pl = program(LAVA), pd = program(DOWN), pc = program(COMP);
      if (!pl || !pd || !pc) return false;
      progs = { lava: pl, down: pd, comp: pc };
      half = !!gl.getExtension('EXT_color_buffer_float');
      vbo = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      dataTex = texture(TW, TH, gl.RGBA32F, gl.RGBA, gl.FLOAT, gl.NEAREST);
      lava = 0; lw = lh = 0;
      return true;
    }
    if (!setup()) return { ok: false };
    function rt(w, h) {
      return half ? texture(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, gl.LINEAR) : texture(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    }
    function fb(t) {
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
      gl.drawBuffers([gl.COLOR_ATTACHMENT0]);
      return f;
    }
    // the canvas: the window's size at up to 1.5 device pixels per css pixel
    let W = 0, H = 0, cssW = 1, cssH = 1;
    function size() {
      cssW = Math.max(1, innerWidth); cssH = Math.max(1, innerHeight);
      const k = Math.min(1.5, devicePixelRatio || 1);
      const w = Math.max(1, Math.round(cssW * k)), h = Math.max(1, Math.round(cssH * k));
      if (w !== cv.width || h !== cv.height) { cv.width = w; cv.height = h; }
      W = w; H = h;
    }
    const quality = o.light ? 0.5 : 0.7;
    let autoScale = 1, slowAvg = 0, settle = 0, lastFrame = 0, targetMs = 16.7, deltas = [];
    function targets() {
      const q = quality * autoScale;
      const w = Math.max(64, Math.round(W * q / 8) * 8), h = Math.max(64, Math.round(H * q / 8) * 8);
      if (w === lw && h === lh && lava) return;
      if (lava) { gl.deleteTexture(lava); gl.deleteFramebuffer(fbo); for (let i = 0; i < STEPS; i++) { gl.deleteTexture(stepT[i]); gl.deleteFramebuffer(stepF[i]); } }
      lw = w; lh = h; lava = rt(w, h); fbo = fb(lava);
      let sw = w, sh = h;
      for (let i = 0; i < STEPS; i++) {
        sw = Math.max(1, (sw + 1) >> 1); sh = Math.max(1, (sh + 1) >> 1);
        stepW[i] = sw; stepH[i] = sh; stepT[i] = rt(sw, sh); stepF[i] = fb(stepT[i]);
      }
    }
    // the frame-time adapter: when frames run long the lava pass shrinks a step (down to 0.5x of the window on
    // a computer), and grows back once they recover
    const floor = o.light ? 1 : 0.5 / quality;
    function pace(now) {
      if (lastFrame) {
        const ms = now - lastFrame;
        if (deltas.length < 30) { deltas.push(ms); if (deltas.length === 30) targetMs = Math.max(6, deltas.slice().sort((a, b) => a - b)[15]); }
        if (ms < 100) slowAvg += ((slowAvg || ms) - slowAvg) * 0 + (ms - slowAvg) * 0.05;
        if (++settle > 240) {
          if (slowAvg > targetMs * 1.25 && autoScale > floor + 1e-6) { autoScale = Math.max(floor, autoScale - 0.1); settle = 0; }
          else if (slowAvg < targetMs * 1.03 && autoScale < 1 && settle > 900) { autoScale = Math.min(1, autoScale + 0.1); settle = 0; }
        }
      }
      lastFrame = now;
    }
    // the blobs, packed with the screen cut into 16 x 32 cells, each listing only the blobs that reach it
    function pack(blobs, k) {
      const n = Math.min(blobs.length, NB), cw = lw / CX, ch = lh / CY, margin = 6 * k;
      cellCount.fill(0);
      for (let i = 0; i < n; i++) {
        const b = blobs[i], x = b.x * k, y = b.y * k, r = b.r * k;
        let d = i * 4;
        data[d] = x; data[d + 1] = y; data[d + 2] = r; data[d + 3] = b.layer;
        d = (TW + i) * 4; data[d] = 0; data[d + 1] = 0; data[d + 2] = 0; data[d + 3] = 0;
        d = (2 * TW + i) * 4;
        if (b.rgb) { data[d] = b.rgb[0] / 255; data[d + 1] = b.rgb[1] / 255; data[d + 2] = b.rgb[2] / 255; data[d + 3] = 1; }
        else { data[d] = data[d + 1] = data[d + 2] = data[d + 3] = 0; }
        const reach = r * 1.9 + margin;
        bx0[i] = Math.max(0, Math.floor((x - reach) / cw)); bx1[i] = Math.min(CX - 1, Math.floor((x + reach) / cw));
        by0[i] = Math.max(0, Math.floor((y - reach) / ch)); by1[i] = Math.min(CY - 1, Math.floor((y + reach) / ch));
        for (let cy = by0[i]; cy <= by1[i]; cy++) for (let cx = bx0[i]; cx <= bx1[i]; cx++) cellCount[cy * CX + cx]++;
      }
      let total = 0;
      for (let c = 0; c < CELLS; c++) { cellStart[c] = total; total += cellCount[c]; cellFill[c] = 0; }
      for (let i = 0; i < n; i++)
        for (let cy = by0[i]; cy <= by1[i]; cy++) for (let cx = bx0[i]; cx <= bx1[i]; cx++) {
          const c = cy * CX + cx, kk = cellStart[c] + cellFill[c];
          if (kk >= IDX) continue;
          cellFill[c]++;
          data[((4 + (kk >> 11)) * TW + ((kk >> 2) & 511)) * 4 + (kk & 3)] = i;
        }
      for (let c = 0; c < CELLS; c++) { const d = (3 * TW + c) * 4; data[d] = cellStart[c]; data[d + 1] = cellFill[c]; }
    }
    const lin = c => c / 255;
    const mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    function palette() {
      const c = (o.colors && o.colors()) || {};
      const body = (c.body || [255, 140, 90]).map(lin);
      return {
        hot: mixc(body, [1, 1, 1], 0.45), body, deep: body.map(v => v * 0.45),
        rimA: mixc(body, [1, 1, 1], 0.6), rimB: mixc(body, [1, 0.8, 0.5], 0.35), bg0: body.map(v => v * 0.35),
      };
    }
    function quad() { gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    const t0 = performance.now();
    let rimK = null;   // starts where the setting is; eases after that
    function draw(now) {
      size(); targets();
      const t = (now - t0) / 1000, k = lw / cssW, L = o.look ? o.look() : { clear: 1, day: 0 }, P = palette();
      const rimTo = L.rim === false ? 0 : 1; rimK = rimK === null ? rimTo : rimK + (rimTo - rimK) * 0.1;
      let blobs = o.scene(t, cssW, cssH) || [];
      // one sharp layer: the out-of-focus back and far wax is left out, the rest drawn sharp
      if (o.light) blobs = blobs.filter(b => b.layer === 1 || b.layer === 2).map(b => Object.assign({}, b, { layer: 1 }));
      // lava pass
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, lw, lh);
      gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const pl = progs.lava, u = pl.u; gl.useProgram(pl.p);
      gl.uniform2f(u.uRes, lw, lh); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uScale, lw / 400);
      gl.uniform2f(u.uTilt, 0, -1); gl.uniform1f(u.uDay, L.day); gl.uniform1f(u.uClear, L.clear); gl.uniform1f(u.uLayers, o.light ? 0 : 1); gl.uniform1f(u.uRim, rimK);
      for (const [n, v] of [['uHot', P.hot], ['uBody', P.body], ['uDeep', P.deep], ['uRimA', P.rimA], ['uRimB', P.rimB], ['uBg0', P.bg0]]) if (u[n]) gl.uniform3fv(u[n], v);
      pack(blobs, k);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dataTex);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, TW, TH, gl.RGBA, gl.FLOAT, data);
      gl.uniform1i(u.uData, 0);
      quad();
      // the blur chain (not on the light tier)
      if (!o.light) {
        const pd = progs.down; gl.useProgram(pd.p); gl.uniform1i(pd.u.uA, 0);
        for (let i = 0; i < STEPS; i++) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, stepF[i]); gl.viewport(0, 0, stepW[i], stepH[i]);
          gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, i ? stepT[i - 1] : lava);
          gl.uniform2f(pd.u.uTexel, 1 / (i ? stepW[i - 1] : lw), 1 / (i ? stepH[i - 1] : lh));
          quad();
        }
      }
      // composite onto the canvas
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      const pc = progs.comp; gl.useProgram(pc.p);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, lava); gl.uniform1i(pc.u.uLava, 0);
      for (let i = 0; i < STEPS; i++) { gl.activeTexture(gl.TEXTURE1 + i); gl.bindTexture(gl.TEXTURE_2D, o.light ? lava : stepT[i]); gl.uniform1i(pc.u['uL' + (i + 1)], 1 + i); }
      gl.uniform1f(pc.u.uDay, L.day); gl.uniform1f(pc.u.uBloom, o.light ? 0 : 1);
      quad();
      gl.activeTexture(gl.TEXTURE0);
    }
    // the loop: only while started, visible and not lost; 30 fps on the light tier
    let raf = 0, running = false, lost = false, last = 0;
    function frame(now) {
      raf = 0;
      if (!running || lost || document.hidden) return;
      raf = requestAnimationFrame(frame);
      if (o.light && now - last < 1000 / 30 - 2) return;
      last = now;
      pace(now);
      draw(now);
    }
    function kick() { if (running && !lost && !document.hidden && !raf) { lastFrame = 0; raf = requestAnimationFrame(frame); } }
    const onVis = () => { if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = 0; } else kick(); };
    document.addEventListener('visibilitychange', onVis);
    cv.addEventListener('webglcontextlost', e => {
      e.preventDefault(); lost = true; if (raf) cancelAnimationFrame(raf); raf = 0; lava = 0;
      if (o.lost) o.lost();
    });
    cv.addEventListener('webglcontextrestored', () => {
      if (!setup()) return;
      lost = false; if (o.back) o.back(); kick();
    });
    return {
      ok: true, el: cv,
      start() { running = true; kick(); },
      stop() { running = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      still() { if (!lost) { size(); targets(); draw(performance.now()); } },
      destroy() {
        running = false; if (raf) cancelAnimationFrame(raf); raf = 0;
        document.removeEventListener('visibilitychange', onVis);
        const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();
        cv.remove();
      },
    };
  }
