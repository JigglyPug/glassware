// Aero Bubble's offline renderer: draws one fragment shader in headless Chromium (software GL, so it runs
// the same on any machine and never on someone's graphics card) into a float target and writes the raw
// linear HDR pixels, for tools/aero/build.py to encode.
//
//   node tools/aero/render.js <shader.glsl> <width> <height> <samples> <out.f32> [name=value ...]
//
// A value is a number (float uniform) or three numbers joined by commas (vec3). The shader gets
// res, SPP and off (the strip being drawn) on top of those. Output: width*height*3 float32, rows
// top to bottom.
const { chromium } = require('../node_modules/playwright');
const fs = require('fs');
const [SHADER, W, H, SPP, OUT] = [process.argv[2], +process.argv[3], +process.argv[4], +process.argv[5], process.argv[6]];
const uniforms = Object.fromEntries(process.argv.slice(7).map(a => { const [k, v] = a.split('='); return [k, v.split(',').map(Number)]; }));
const common = fs.readFileSync(__dirname + '/common.glsl', 'utf8');
const frag = fs.readFileSync(SHADER, 'utf8').replace('#include common', common);
(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage();
  p.on('console', m => { if (m.type() === 'error') console.error(m.text()); });
  await p.setContent('<canvas id=c></canvas>');
  const t0 = Date.now();
  await p.evaluate(({ W, H, SPP, frag, uniforms }) => {
    const cv = document.getElementById('c'); cv.width = 1; cv.height = 1;
    const gl = cv.getContext('webgl2', { antialias: false });
    if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('no float render targets');
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, '#version 300 es\nin vec2 a; void main(){ gl_Position = vec4(a, 0.0, 1.0); }'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, frag)); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, W, H);
    const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    const bf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    const u = (k) => gl.getUniformLocation(pr, k);
    gl.uniform2f(u('res'), W, H); gl.uniform1i(u('SPP'), SPP);
    for (const [k, v] of Object.entries(uniforms)) {
      if (v.length === 3) gl.uniform3f(u(k), ...v); else gl.uniform1f(u(k), v[0]);
    }
    gl.viewport(0, 0, W, H); gl.enable(gl.SCISSOR_TEST);
    window.__gl = gl;
  }, { W, H, SPP, frag, uniforms });
  const strip = 8, rows = [];
  for (let y = 0; y < H; y += strip) {
    const h = Math.min(strip, H - y);
    // each strip is drawn and read back on its own, so no single draw runs long enough for the GPU watchdog
    const part = await p.evaluate(({ y, h, W }) => {
      const gl = window.__gl; gl.scissor(0, y, W, h); gl.drawArrays(gl.TRIANGLES, 0, 3);
      const px = new Float32Array(W * h * 4); gl.readPixels(0, y, W, h, gl.RGBA, gl.FLOAT, px);
      const rgb = new Float32Array(W * h * 3); for (let i = 0, j = 0; i < px.length; i += 4) { rgb[j++] = px[i]; rgb[j++] = px[i + 1]; rgb[j++] = px[i + 2]; }
      return Array.from(new Uint8Array(rgb.buffer));
    }, { y, h, W });
    rows.push({ y, h, buf: Buffer.from(part) });
    if ((y / strip) % 30 === 0) process.stdout.write(`  ${OUT.split('/').pop()}: row ${y}/${H} ${((Date.now() - t0) / 1000).toFixed(0)}s\n`);
  }
  // GL rows run bottom to top; write them top to bottom
  const out = Buffer.alloc(W * H * 12);
  for (const { y, h, buf } of rows) for (let r = 0; r < h; r++) buf.copy(out, (H - 1 - (y + r)) * W * 12, r * W * 12, (r + 1) * W * 12);
  fs.writeFileSync(OUT, out);
  console.log(`  ${OUT.split('/').pop()}: done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  await b.close();
})().catch(e => { console.error(String(e).slice(0, 3000)); process.exit(1); });
