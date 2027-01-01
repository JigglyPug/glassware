#version 300 es
// Frutiger Lava: a volcano island throwing wax bubbles into the sky, a lava lamp standing in a shallow sea,
// wax floating in soap bubbles. Output is linear HDR, affine in the wax colour W per channel, so
// tools/aero/build.py renders it at W = 0 and W = 1 and the script recolours it from the page's art.
precision highp float;
out vec4 o;
uniform vec2 res; uniform int SPP;
uniform vec3 W;            // the wax colour, linear (0 to 1)
uniform float NIGHT;       // 0 day, 1 night
uniform float K, YAW, PITCH, CAMY;
#include common
const vec3 VC = vec3(-14.0, 0.0, -30.0);
const vec3 LC = vec3(1.5, 0.0, -9.0);
vec3 SUN, SUNC; vec3 WAXO, WAXR, WAXY, SEA, MINT, ROCK, GRASS;

float terrainH(vec2 xz, int oct){
  vec2 q = xz - VC.xz; float r = length(q);
  float base = 11.5;
  float h = 11.8*pow(max(0.0, 1.0 - r/base), 1.4);
  h -= sst(2.4, 0.0, r)*1.9;
  float ang = atan(q.y, q.x);
  float n = oct > 4 ? fbm(vec2(ang*2.5, r*0.35)) : fbm3(vec2(ang*2.5, r*0.35));
  h += (n - 0.5)*1.4*sst(base, 2.5, r);
  float skirt = 1.1*sst(base + 4.0, base - 3.0, r)*(0.55 + 0.45*(oct > 4 ? fbm4(q*0.25) : noise(q*0.25)));
  h = max(h, skirt);
  vec2 li = xz - LC.xz; float rl = length(li);
  h = max(h, 0.42*pow(max(0.0, 1.0 - rl/1.9), 1.3));
  return h - 0.3;
}
float lampR(float y){ float t = clamp((y - 0.85)/3.1, 0.0, 1.0); return mix(0.30, 0.18, t) + 0.12*sin(3.14159*t); }
float sdGlass(vec3 p){ vec3 q = p - LC; float d = max(length(q.xz) - lampR(q.y), abs(q.y - 2.4) - 1.55); return d*0.8; }
float sdChrome(vec3 p){ vec3 q = p - LC; float b = max(length(q.xz) - mix(0.56, 0.31, clamp(q.y/0.85, 0.0, 1.0)), abs(q.y - 0.425) - 0.425); float c = max(length(q.xz) - mix(0.21, 0.12, clamp((q.y - 3.95)/0.5, 0.0, 1.0)), abs(q.y - 4.2) - 0.25); return min(b, c)*0.85; }
const int NB = 9;
const vec4 BUB[NB] = vec4[NB](vec4(-6.5, 5.6, -14.0, 0.75), vec4(-2.8, 1.3, -7.0, 0.42), vec4(0.4, 3.9, -11.0, 0.5), vec4(3.6, 4.6, -12.0, 0.62), vec4(-4.2, 0.9, -9.5, 0.36), vec4(2.4, 0.75, -6.0, 0.3), vec4(-9.5, 3.0, -16.0, 0.55), vec4(5.2, 2.0, -13.0, 0.4), vec4(-1.2, 6.4, -15.0, 0.45));
const int NE = 7;
const vec4 ERU[NE] = vec4[NE](vec4(-14.2, 12.6, -30.0, 0.85), vec4(-13.0, 14.6, -30.5, 0.62), vec4(-15.6, 16.2, -29.5, 0.5), vec4(-12.4, 17.8, -30.0, 0.42), vec4(-14.6, 19.4, -31.0, 0.32), vec4(-17.2, 13.8, -29.0, 0.4), vec4(-10.8, 12.9, -30.5, 0.36));

// at night two jellyfish lamps float over the water, glowing (they aren't there by day)
const vec4 JLAMP[2] = vec4[2](vec4(-3.6, 3.4, -11.0, 0.62), vec4(5.4, 4.6, -14.0, 0.5));
float sdJelly(vec3 p, vec4 q){
  vec3 c = p - q.xyz;
  float bell = max(sdE(c, vec3(q.w, q.w*0.75, q.w)), -c.y);
  float tent = 1e9;
  for (int k = 0; k < 5; k++){ float a = float(k)*1.2566 + 0.3; vec3 tq = c - vec3(cos(a), 0.0, sin(a))*q.w*0.55; float tt = clamp(-tq.y/(q.w*2.8), 0.0, 1.0); tq.x -= sin(tt*5.0 + float(k))*0.1; tent = min(tent, max(length(tq.xz) - 0.03, max(tq.y, -tq.y - q.w*2.8))); }
  return min(bell, tent);
}
vec3 LIME;
vec3 jellyLight(vec3 p){
  vec3 l = vec3(0.0);
  for (int i = 0; i < 2; i++){ vec4 q = JLAMP[i]; float d = length(p - q.xyz); l += mix(vec3(0.4, 0.9, 1.0), vec3(0.75, 0.55, 1.0), float(i))*q.w*q.w*3.0/(1.0 + d*d*0.5); }
  return l*NIGHT;
}
vec2 mapO(vec3 p, int oct){
  float dt = (p.y - terrainH(p.xz, oct))*0.42;
  vec2 r2 = vec2(dt, 1.0);
  float dc = sdChrome(p); if (dc < r2.x) r2 = vec2(dc, 2.0);
  vec3 q = p - LC;
  float w = sdE(q - vec3(0.0, 0.97, 0.0), vec3(0.27, 0.12, 0.27));
  w = smin(w, length(q - vec3(-0.04, 1.62, 0.02)) - 0.19, 0.18);
  w = min(w, length(q - vec3(0.06, 2.35, 0.0)) - 0.14);
  w = min(w, length(q - vec3(-0.05, 3.0, 0.03)) - 0.1);
  w = min(w, length(q - vec3(0.03, 3.5, 0.0)) - 0.065);
  if (w < r2.x) r2 = vec2(w, 5.0);
  if (NIGHT > 0.5) for (int i = 0; i < 2; i++){ float d = sdJelly(p, JLAMP[i]); if (d < r2.x) r2 = vec2(d, 9.0); }
  for (int i = 0; i < NB; i++){ vec4 b = BUB[i]; float d = sdE(p - b.xyz - vec3(0.04, -0.3*b.w, 0.0), vec3(0.62, 0.46, 0.62)*b.w); if (d < r2.x) r2 = vec2(d, 5.0 + float(i % 3)); }
  for (int i = 0; i < NE; i++){ vec4 e = ERU[i]; float d = length(p - e.xyz) - e.w; if (d < r2.x) r2 = vec2(d, 5.0 + float((i + 1) % 3)); }
  return r2;
}
float mapG(vec3 p, out float id){
  float d = sdGlass(p); id = 3.0;
  for (int i = 0; i < NB; i++){ vec4 b = BUB[i]; float s = abs(length(p - b.xyz) - b.w) - 0.004; if (s < d){ d = s; id = 4.0; } }
  return d;
}
vec3 nO(vec3 p){ vec2 e = vec2(0.002, 0.0); return normalize(vec3(mapO(p+e.xyy,6).x - mapO(p-e.xyy,6).x, mapO(p+e.yxy,6).x - mapO(p-e.yxy,6).x, mapO(p+e.yyx,6).x - mapO(p-e.yyx,6).x)); }
vec3 nG(vec3 p){ float i; vec2 e = vec2(0.002, 0.0); return normalize(vec3(mapG(p+e.xyy,i) - mapG(p-e.xyy,i), mapG(p+e.yxy,i) - mapG(p-e.yxy,i), mapG(p+e.yyx,i) - mapG(p-e.yyx,i))); }
float waxGlow;
vec2 marchO(vec3 ro, vec3 rd, float tmax, int steps, bool glow){
  float t = 0.05; vec2 h = vec2(-1.0);
  for (int i = 0; i < 260; i++){
    if (i >= steps) break;
    vec3 p = ro + rd*t; vec2 m = mapO(p, 4);
    if (glow && m.y >= 5.0) waxGlow += 0.010/(1.0 + m.x*m.x*40.0);
    if (m.x < 0.0015*t){ h = vec2(t, m.y); break; }
    t += m.x; if (t > tmax) break;
  }
  return h;
}
float shadow(vec3 ro, vec3 rd){ float s = 1.0, t = 0.08; for (int i = 0; i < 48; i++){ float d = mapO(ro + rd*t, 4).x; s = min(s, 10.0*d/t); t += clamp(d, 0.05, 1.2); if (s < 0.01 || t > 40.0) break; } return clamp(s, 0.0, 1.0); }

vec3 sky(vec3 rd){
  float y = max(rd.y, 0.0);
  float sd = max(dot(rd, SUN), 0.0);
  // day: Frutiger blue with a mint horizon; night: deep navy over a glowing teal horizon
  vec3 zenD = mix(SEA, vec3(0.0, 0.1, 0.62), 0.68), horD = mix(MINT, vec3(0.55, 0.85, 1.0), 0.55)*0.95;
  vec3 zenN = vec3(0.004, 0.012, 0.055), horN = vec3(0.03, 0.12, 0.22);
  vec3 zen = mix(zenD, zenN, NIGHT), hor = mix(horD, horN, NIGHT);
  vec3 c = mix(hor, zen, pow(y, mix(0.3, 0.45, NIGHT)));
  c += SUNC*(pow(sd, 10.0)*0.22 + pow(sd, 90.0)*0.9) + mix(WAXY, vec3(1.0), 0.5)*pow(sd, 5.0)*mix(0.08, 0.02, NIGHT);
  c += mix(vec3(1.0), vec3(0.85, 0.92, 1.0), NIGHT)*sst(0.9993, 0.9997, sd)*mix(6.0, 3.0, NIGHT);
  if (NIGHT > 0.5 && rd.y > 0.0){
    vec3 sp = floor(rd*420.0); float st = hash3(sp);
    c += vec3(0.8, 0.9, 1.0)*step(0.9965, st)*sst(0.0, 0.25, rd.y)*(0.6 + 2.0*hash3(sp + 3.1));
    // a soft aurora ribbon, the Aero night swoosh
    float band = exp(-pow((rd.y - 0.32 - 0.08*sin(rd.x*5.0 + fbm3(rd.xz*3.0)*2.0))*9.0, 2.0));
    c += mix(vec3(0.05, 0.6, 0.55), vec3(0.2, 0.35, 0.9), sst(-0.4, 0.6, rd.x))*band*0.18*(0.6 + 0.4*fbm3(rd.xz*6.0));
  }
  if (rd.y > 0.0){
    vec2 uv = rd.xz/(rd.y + 0.1)*0.75 + vec2(3.0, 1.0);
    vec2 w = vec2(fbm(uv*0.6), fbm(uv*0.6 + 7.1));
    float cl = fbm(uv*0.55 + w*0.9);
    float dens = sst(0.52, 0.68, cl)*sst(0.0, 0.12, rd.y);
    float lit = clamp(0.62 + (cl - fbm(uv*0.55 + w*0.9 + SUN.xz*0.1))*5.0, 0.0, 1.0);
    vec3 ccolD = mix(mix(zen, vec3(0.62, 0.74, 0.9), 0.55), vec3(1.15), lit) + vec3(1.0, 0.9, 0.7)*pow(sd, 8.0)*0.6;
    vec3 ccolN = mix(zen*1.6, vec3(0.14, 0.2, 0.34), lit) + vec3(0.5, 0.6, 0.9)*pow(sd, 8.0)*0.5;
    c = mix(c, mix(ccolD, ccolN, NIGHT), dens*mix(0.92, 0.75, NIGHT));
  }
  return c;
}
vec3 env(vec3 rd){ if (rd.y >= 0.0) return sky(rd); vec3 r = rd; r.y = -r.y; return mix(mix(SEA, vec3(0.0, 0.3, 0.5), 0.4)*mix(0.3, 0.05, NIGHT), sky(r), 0.3); }
vec3 waxCol(float m){ return m < 5.5 ? WAXO : (m < 6.5 ? WAXR : WAXY); }
float waxEmit(){ return mix(0.0, 1.0, NIGHT); }   // at night the wax glows from inside
vec3 shadeO(vec3 p, vec3 rd, float m, bool cheap){
  vec3 n = nO(p);
  float dif = max(dot(n, SUN), 0.0);
  float sh = cheap ? 1.0 : shadow(p + n*0.02, SUN);
  vec3 h = normalize(SUN - rd);
  float fr = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
  vec3 amb = mix(SEA*0.45, mix(MINT, vec3(1.0), 0.4)*0.9, n.y*0.5 + 0.5)*mix(1.0, 0.12, NIGHT);
  vec3 lavaL = (WAXO*2.2*exp(-length(p - (VC + vec3(0.0, 10.0, 0.0)))*0.22) + WAXO*1.4*exp(-length(p - (LC + vec3(0.0, 2.0, 0.0)))*1.2))*(1.0 + 1.5*NIGHT);
  if (m > 8.5){
    vec3 jc = mix(vec3(0.6, 0.95, 1.0), vec3(0.85, 0.65, 1.0), sst(0.0, 4.0, p.x));
    return jc*jc*(0.9 + 1.4*pow(1.0 - max(dot(n, -rd), 0.0), 2.0)) + fr*0.15;
  }
  if (m < 1.5){
    float r = length(p.xz - VC.xz);
    float ang = atan(p.z - VC.z, p.x - VC.x);
    float grassAmt = sst(2.6, 1.4, p.y + (fbm4(p.xz*0.6) - 0.5)*1.4) * sst(0.35, 0.75, n.y);
    vec3 rock = ROCK*(0.75 + 0.5*fbm4(p.xz*1.3 + p.y));
    vec3 grass = GRASS*(0.8 + 0.4*fbm4(p.xz*2.0));
    vec3 alb = mix(rock, grass, grassAmt);
    float spec = mix(0.35, 0.9, grassAmt);
    float shine = mix(32.0, 90.0, grassAmt);
    vec3 c = alb*(dif*sh*SUNC*1.2 + amb*0.55 + jellyLight(p)) + lavaL*alb*0.9 + LIME*NIGHT*0.035*grassAmt*(0.5 + 0.5*fbm4(p.xz*3.0));
    c += spec*pow(max(dot(n, h), 0.0), shine)*sh*SUNC*1.4 + fr*env(reflect(rd, n))*mix(0.15, 0.45, grassAmt);
    float streams = 0.0;
    if (r < 10.5 && p.y > 1.2){
      float a = ang*5.0 + fbm4(vec2(r*0.35, ang*2.0))*3.5;
      float ch = 1.0 - abs(sin(a));
      streams = sst(0.92, 0.985, ch)*sst(1.2, 4.0, p.y)*step(0.35, fbm4(vec2(floor(a/3.14159)*3.1, 2.0)));
      streams = max(streams, sst(2.6, 1.2, r)*sst(8.0, 9.6, p.y));
    }
    vec3 hotc = mix(WAXY, vec3(1.0, 0.95, 0.8), 0.4);
    c = mix(c, mix(WAXR, hotc, sst(5.0, 10.0, p.y))*(3.2 + 2.0*NIGHT), streams);
    return c;
  }
  if (m < 2.5){
    vec3 rr = reflect(rd, n);
    return env(rr)*vec3(0.92, 0.95, 1.0)*(0.55 + 0.45*fr) + pow(max(dot(n, h), 0.0), 200.0)*SUNC*2.0*sh + lavaL*0.25;
  }
  vec3 wc = waxCol(m);
  float wrap = max(dot(n, SUN)*0.5 + 0.5, 0.0);
  vec3 c = wc*(1.15*mix(1.0, 0.25, NIGHT) + wrap*0.6*mix(1.0, 0.3, NIGHT)) + mix(wc, vec3(1.0, 0.95, 0.85), 0.5)*0.25*sh*mix(1.0, 0.2, NIGHT);
  c += wc*waxEmit()*1.6*(0.6 + 0.4*(1.0 - fr));
  c += mix(wc, vec3(1.0), 0.6)*fr*1.1;
  c += pow(max(dot(n, h), 0.0), 140.0)*SUNC*3.0 + pow(max(dot(n, h), 0.0), 20.0)*SUNC*0.35;
  return c;
}
vec3 trace(vec3 ro, vec3 rd){
  waxGlow = 0.0;
  vec2 ho = marchO(ro, rd, 120.0, 240, true);
  float tO = ho.x < 0.0 ? 1e9 : ho.x;
  float tW = rd.y < 0.0 ? -ro.y/rd.y : 1e9;
  vec3 base;
  if (tW < tO){
    vec3 p = ro + rd*tW;
    float fade = exp(-tW*0.02);
    vec2 q = p.xz;
    float e = 0.04;
    float h0 = fbm4(q*vec2(0.7, 1.6)) + 0.5*fbm4(q*3.0);
    float hx = fbm4((q + vec2(e, 0.0))*vec2(0.7, 1.6)) + 0.5*fbm4((q + vec2(e, 0.0))*3.0);
    float hz = fbm4((q + vec2(0.0, e))*vec2(0.7, 1.6)) + 0.5*fbm4((q + vec2(0.0, e))*3.0);
    vec3 n = normalize(vec3(-(hx - h0)/e*0.16*fade, 1.0, -(hz - h0)/e*0.16*fade));
    vec3 rr = reflect(rd, n);
    float fr = (0.03 + 0.97*pow(1.0 - max(dot(n, -rd), 0.0), 5.0))*0.78;
    vec3 refl;
    vec2 hr = marchO(p + n*0.03, rr, 60.0, 110, false);
    if (hr.x > 0.0) refl = shadeO(p + rr*hr.x, rr, hr.y, true); else refl = sky(rr);
    float depthT = terrainH(q, 4);
    vec3 deep = mix(mix(SEA, vec3(0.0, 0.3, 0.55), 0.45)*0.32, mix(vec3(0.05, 0.7, 0.75), SEA, 0.25), sst(-2.5, 0.0, depthT))*mix(1.0, 0.08, NIGHT);
    base = mix(deep, refl, fr);
    base += SUNC*pow(max(dot(rr, SUN), 0.0), 900.0)*14.0;
    float foam = sst(-0.45, -0.05, depthT)*(0.55 + 0.45*noise(q*6.0));
    base = mix(base, vec3(1.0)*mix(1.05, 0.12, NIGHT), foam*0.85);
    base += (WAXO*0.5*exp(-length(p - VC - vec3(0.0, 2.0, 0.0))*0.15) + WAXO*0.6*exp(-length(p - LC)*1.1))*(1.0 + 2.0*NIGHT) + jellyLight(p)*0.35;
  } else if (ho.x > 0.0){
    base = shadeO(ro + rd*tO, rd, ho.y, false);
  } else base = sky(rd);
  vec3 gsum = vec3(0.0); vec3 thr = vec3(1.0);
  float t = 0.05, tEnd = min(tO, tW);
  int hits = 0;
  for (int i = 0; i < 140; i++){
    float id; vec3 p = ro + rd*t; float d = mapG(p, id);
    if (d < 0.002){
      vec3 n = nG(p);
      float fr = 0.04 + 0.96*pow(1.0 - abs(dot(n, rd)), 5.0);
      vec3 h = normalize(SUN - rd);
      vec3 rc = env(reflect(rd, n))*(id > 3.5 ? mix(vec3(1.0), film(dot(n, rd)), 0.45) : vec3(1.0));
      gsum += thr*(fr*rc + pow(max(dot(n, h), 0.0), 300.0)*SUNC*4.0);
      thr *= (1.0 - fr);
      float t0 = t; t += 0.01;
      for (int j = 0; j < 80; j++){ float id2; float d2 = mapG(ro + rd*t, id2); if (d2 > 0.002) break; t += max(-d2, 0.006); }
      vec3 p2 = ro + rd*t; vec3 n2 = -nG(p2);
      float fr2 = 0.04 + 0.96*pow(1.0 - abs(dot(n2, rd)), 5.0);
      gsum += thr*fr2*0.35*env(reflect(rd, -n2));
      thr *= (1.0 - fr2*0.5);
      if (id < 3.5){ float dist = min(t, tEnd) - t0; vec3 liq = mix(SEA, vec3(0.1, 0.75, 0.9), 0.5)*mix(1.0, 0.15, NIGHT); thr *= exp(-dist*(1.0 - mix(SEA, vec3(0.1, 0.75, 0.9), 0.5))*2.6); gsum += thr*liq*0.35*dist + WAXO*(0.18 + 0.4*NIGHT)*dist; }
      hits++; if (hits > 3) break;
      t += 0.01;
    } else t += max(d, 0.004);
    if (t > tEnd || t > 60.0) break;
  }
  vec3 col = base*thr + gsum;
  col += mix(WAXO, WAXY, 0.3)*waxGlow*(2.2 + 3.0*NIGHT);
  return col;
}
void main(){
  // the wax shades are fixed mixes of W, so the picture stays affine in W channel by channel
  WAXO = W; WAXR = W*0.62; WAXY = mix(W, vec3(1.0), 0.22);
  LIME = vec3(0.35, 1.0, 0.12);
  SEA = pow(vec3(89, 141, 214)/255.0, vec3(2.2)); MINT = pow(vec3(174, 188, 240)/255.0, vec3(2.2));
  ROCK = pow(vec3(114, 93, 127)/255.0, vec3(2.2))*0.55;
  GRASS = mix(vec3(0.16, 0.62, 0.06), MINT, 0.18);
  SUN = normalize(mix(vec3(0.1, 0.45, -0.89), vec3(0.32, 0.36, -0.88), NIGHT));
  SUNC = mix(vec3(1.0, 0.95, 0.85), vec3(0.32, 0.42, 0.7)*0.55, NIGHT);
  vec3 ro = vec3(0.0, CAMY, 0.0);
  vec3 col = vec3(0.0);
  for (int s = 0; s < 4; s++){
    if (s >= SPP) break;
    vec2 j = SPP == 1 ? vec2(0.5) : vec2(fract(float(s)*0.5 + 0.25), fract(float(s)*0.75 + 0.125));
    col += trace(ro, camRay(gl_FragCoord.xy + j, res, K, YAW, PITCH));
  }
  o = vec4(col/float(SPP), 1.0);
}
