#version 300 es
// Aqua underwater: looking up through clear water at a bright, wavy surface, with light shafts, caustics on
// the sand, rocks and weed, coral, rising air bubbles and glossy gel orbs in the wax colour W. Linear HDR,
// affine in W channel by channel (see lava.glsl).
precision highp float;
out vec4 o;
uniform vec2 res; uniform int SPP;
uniform vec3 W;
uniform float NIGHT;
uniform float K, YAW, PITCH, CAMY;
#include common
const float SURF = 10.0;
vec3 SUN, SUNC, WATER, DEEP, GELA, GELB, GELC;
float JIT;   // this sample's offset for the light shafts, so the samples share the steps out evenly

float floorH(vec2 xz){
  float h = -0.2 + 0.9*fbm4(xz*0.08) + 0.25*sin(xz.x*0.35 + fbm3(xz*0.2)*3.0)*0.6;
  return h;
}
// rocks and coral heads
const int NR = 6;
const vec4 ROCKS[NR] = vec4[NR](vec4(-6.0, 0.2, -11.0, 2.2), vec4(-2.6, -0.3, -8.0, 1.3), vec4(5.4, 0.0, -12.0, 2.6), vec4(2.6, -0.3, -7.5, 1.0), vec4(-11.0, 0.5, -18.0, 3.5), vec4(10.0, 0.4, -19.0, 3.2));
const int NG = 7;   // gel orbs
const vec4 GEL[NG] = vec4[NG](vec4(-2.2, 4.6, -9.0, 0.75), vec4(1.6, 3.2, -7.5, 0.5), vec4(3.6, 6.2, -11.0, 0.9), vec4(-5.0, 7.6, -13.0, 0.6), vec4(0.4, 8.4, -14.0, 0.45), vec4(-1.0, 2.2, -6.0, 0.32), vec4(6.2, 3.6, -12.0, 0.55));
const int NA = 5;   // air bubble columns (x, z, radius, phase)
const vec4 AIR[NA] = vec4[NA](vec4(-3.6, -9.6, 0.16, 0.0), vec4(4.0, -10.5, 0.2, 2.1), vec4(-8.0, -15.0, 0.22, 4.0), vec4(0.8, -12.0, 0.13, 1.3), vec4(8.5, -17.0, 0.24, 3.3));

// the reef's colours, one per coral head (pink, orange, violet, yellow, blue, red), like an aquarium lamp
const vec3 CORAL[6] = vec3[6](vec3(1.0, 0.22, 0.55), vec3(1.0, 0.42, 0.06), vec3(0.55, 0.28, 0.95), vec3(0.88, 0.9, 0.18), vec3(0.15, 0.55, 1.0), vec3(0.95, 0.16, 0.1));
float sdRock(vec3 p, vec4 r){
  vec3 q = p - r.xyz; q.y *= 1.35;
  float d = length(q) - r.w;
  d += (fbm4(p.xz*1.4 + p.y*0.9) - 0.5)*0.55*r.w*0.35;
  d -= 0.05*sin(p.x*13.0)*sin(p.y*13.0)*sin(p.z*13.0);   // polyp bumps
  return d*0.65;
}
// staghorn coral: branching arms from three anchors on the reef
const vec3 STAG[3] = vec3[3](vec3(-6.0, 1.7, -11.0), vec3(5.4, 1.9, -12.0), vec3(-0.4, -0.3, -6.6));
float sdStag(vec3 p, vec3 c){
  float d = 1e9;
  for (int k = 0; k < 7; k++){
    float a = float(k)*0.9 + c.x, lean = 0.5 + 0.3*sin(float(k)*2.3);
    vec3 tip = c + vec3(cos(a)*lean, 1.0 + 0.5*sin(float(k)*1.7), sin(a)*lean)*1.3;
    d = min(d, sdCapsule(p, c, tip, 0.09 - 0.01*float(k % 3)));
    vec3 tip2 = tip + vec3(cos(a + 0.8), 0.7, sin(a + 0.8))*0.5;
    d = min(d, sdCapsule(p, tip, tip2, 0.06));
  }
  return d;
}
// anemones: a crown of soft tentacles on two of the heads
const vec3 ANEM[2] = vec3[2](vec3(-2.6, 0.55, -8.0), vec3(2.6, 0.38, -7.5));
float sdAnem(vec3 p, vec3 c){
  float d = length(p - c) - 0.35;
  for (int k = 0; k < 16; k++){
    float a = float(k)*0.3927, r = 0.25 + 0.15*fract(float(k)*0.618);
    vec3 b = c + vec3(cos(a)*r, 0.15, sin(a)*r);
    vec3 t = b + vec3(cos(a)*0.35 + 0.15*sin(float(k)), 0.7 + 0.2*sin(float(k)*1.3), sin(a)*0.35);
    d = smin(d, sdCapsule(p, b, t, 0.05), 0.06);
  }
  return d;
}
const int NJ = 2;   // jellyfish: see-through by day, glowing lamps at night
const vec4 JEL[NJ] = vec4[NJ](vec4(-4.2, 6.0, -12.0, 0.7), vec4(4.6, 7.2, -15.0, 0.6));
float sdJelly(vec3 p, vec4 q){
  vec3 c = p - q.xyz;
  float bell = max(sdE(c, vec3(q.w, q.w*0.75, q.w)), -c.y);
  float tent = 1e9;
  for (int k = 0; k < 5; k++){ float a = float(k)*1.2566 + 0.3; vec3 tq = c - vec3(cos(a), 0.0, sin(a))*q.w*0.55; float tt = clamp(-tq.y/(q.w*2.8), 0.0, 1.0); tq.x -= sin(tt*5.0 + float(k))*0.1; tent = min(tent, max(length(tq.xz) - 0.03, max(tq.y, -tq.y - q.w*2.8))); }
  return min(bell, tent);
}
float sdWeed(vec3 p){
  // ribbons of weed rising from the rocks, swaying in one frozen current
  float d = 1e9;
  for (int i = 0; i < 14; i++){
    float fi = float(i);
    vec2 base = vec2(-9.0 + fi*1.45 + sin(fi*7.3)*0.9, -11.0 - mod(fi*3.7, 7.0));
    float hgt = 3.0 + 3.5*fract(sin(fi*12.9)*43758.5);
    vec3 q = p - vec3(base.x, floorH(base) - 0.2, base.y);
    float t = clamp(q.y/hgt, 0.0, 1.0);
    q.x -= sin(t*2.2 + fi)*0.3*t + t*t*0.45;
    q.z -= cos(t*1.8 + fi*1.7)*0.18*t;
    float w = mix(0.22, 0.06, t);
    d = min(d, max(length(q.xz*vec2(1.0, 2.6)) - w, abs(q.y - hgt*0.5) - hgt*0.5));
  }
  return d*0.4;   // the bend stretches the field; smaller steps keep the blades whole
}
vec2 mapO(vec3 p){
  vec2 r2 = vec2((p.y - floorH(p.xz))*0.6, 1.0);
  for (int i = 0; i < NR; i++){ float d = sdRock(p, ROCKS[i]); if (d < r2.x) r2 = vec2(d, 10.0 + float(i)); }
  for (int i = 0; i < 3; i++){ float d = sdStag(p, STAG[i]); if (d < r2.x) r2 = vec2(d, 17.0 + float(i)); }
  for (int i = 0; i < 2; i++){ float d = sdAnem(p, ANEM[i]); if (d < r2.x) r2 = vec2(d, 20.0); }
  for (int i = 0; i < NJ; i++){ float d = sdJelly(p, JEL[i]); if (d < r2.x) r2 = vec2(d, 9.0); }
  float w = sdWeed(p); if (w < r2.x) r2 = vec2(w, 4.0);
  for (int i = 0; i < NG; i++){ vec4 g = GEL[i]; float d = length(p - g.xyz) - g.w; if (d < r2.x) r2 = vec2(d, 5.0 + float(i % 3)); }
  return r2;
}
vec3 nO(vec3 p){ vec2 e = vec2(0.002, 0.0); return normalize(vec3(1e-6, 1e-6, 0.0) + vec3(mapO(p+e.xyy).x - mapO(p-e.xyy).x, mapO(p+e.yxy).x - mapO(p-e.yxy).x, mapO(p+e.yyx).x - mapO(p-e.yyx).x)); }
vec2 march(vec3 ro, vec3 rd, float tmax){
  float t = 0.05; vec2 h = vec2(-1.0);
  for (int i = 0; i < 200; i++){ vec2 m = mapO(ro + rd*t); if (isnan(m.x) || isinf(m.x)) break; if (m.x < 0.0015*t){ h = vec2(t, m.y); break; } t += m.x; if (t > tmax) break; }
  return h;
}
// air bubbles: a column of small spheres above each vent
float airHit(vec3 ro, vec3 rd, out vec3 n, out float tb){
  tb = 1e9; float hit = 0.0;
  for (int c = 0; c < NA; c++){
    vec4 a = AIR[c];
    for (int k = 0; k < 13; k++){
      float fk = float(k);
      float y = floorH(a.xy) + 0.6 + fk*(0.62 + 0.05*fk) + fract(sin(fk*3.1 + a.w)*91.7)*0.5;
      vec3 cpos = vec3(a.x + sin(fk*0.9 + a.w)*0.25*fk*0.12, y, a.y + cos(fk*1.3 + a.w)*0.2);
      float r = a.z*(0.6 + 0.7*fract(sin(fk*17.0 + a.w)*13.7))*(1.0 + fk*0.03);
      vec3 oc = ro - cpos; float b = dot(oc, rd); float cc = dot(oc, oc) - r*r; float hh = b*b - cc;
      if (hh > 0.0){ float t = -b - sqrt(hh); if (t > 0.0 && t < tb){ tb = t; n = normalize(ro + rd*t - cpos); hit = 1.0; } }
    }
  }
  return hit;
}
float caustic(vec2 p){
  // crossing sine bands warped by noise: the bright web sunlight makes on the sand
  vec2 q = p*0.9 + vec2(fbm3(p*0.3), fbm3(p*0.3 + 5.0))*2.0;
  float c = 0.0;
  for (int i = 0; i < 3; i++){ float fi = float(i); q = rot(1.1)*q*1.35 + fi; c += pow(abs(sin(q.x) + sin(q.y))*0.5, 6.0); }
  return c;
}
vec3 surface(vec3 rd){
  // the underside of the surface: the sky through Snell's window, the deep water reflected outside it
  vec2 w = rd.xz/max(rd.y, 0.05)*3.0;
  vec3 n = normalize(vec3((fbm3(w*0.7) - 0.5)*0.6, 1.0, (fbm3(w*0.7 + 9.0) - 0.5)*0.6));
  float c = dot(rd, n);
  float window = sst(0.62, 0.72, c);   // cos of the critical angle is about 0.66
  float sd = max(dot(rd, SUN), 0.0);
  float cw = pow(max(c, 0.0), 6.0);
  vec3 skyD = mix(vec3(0.55, 0.85, 1.0), vec3(1.4, 1.5, 1.45), cw) + SUNC*(pow(sd, 30.0)*3.0 + pow(sd, 300.0)*30.0);
  vec3 skyN = mix(vec3(0.02, 0.06, 0.14), vec3(0.08, 0.14, 0.26), cw) + SUNC*(pow(sd, 40.0)*1.6 + pow(sd, 400.0)*16.0);
  vec3 sky = mix(skyD, skyN, NIGHT);
  vec3 refl = WATER*mix(0.55, 0.08, NIGHT) + GELA*0.02*(1.0 + NIGHT);
  return mix(refl, sky, window);
}
vec3 fogCol(vec3 rd){ return mix(DEEP, WATER, sst(-0.35, 0.75, rd.y)) + mix(WATER*1.6, vec3(0.6, 0.95, 1.0), 0.35)*pow(max(rd.y, 0.0), 2.5)*mix(0.55, 0.1, NIGHT) + SUNC*pow(max(dot(rd, SUN), 0.0), 6.0)*mix(0.35, 0.15, NIGHT); }
vec3 gelCol(float m){ return m < 5.5 ? GELA : (m < 6.5 ? GELB : GELC); }
vec3 LIME;
// at night: the jellyfish lamps light what's around them
vec3 glowAt(vec3 p){
  vec3 l = vec3(0.0);
  for (int i = 0; i < NJ; i++){ vec4 q = JEL[i]; float d = length(p - q.xyz); l += mix(vec3(0.4, 0.9, 1.0), vec3(0.75, 0.55, 1.0), float(i))*q.w*q.w*2.5/(1.0 + d*d*0.8); }
  return l*NIGHT;
}
vec3 gelLight(vec3 p){
  vec3 l = vec3(0.0);
  for (int i = 0; i < NG; i++){ vec4 g = GEL[i]; float d = max(length(p - g.xyz) - g.w, 0.0); l += gelCol(5.0 + float(i % 3))*g.w*g.w/(1.0 + d*d*3.0); }
  return l*mix(0.35, 1.2, NIGHT);
}
vec3 shade(vec3 p, vec3 rd, float m){
  vec3 n = nO(p);
  float dif = max(dot(n, SUN), 0.0);
  float fr = pow(1.0 - max(dot(n, -rd), 0.0), 4.0);
  vec3 h = normalize(SUN - rd);
  vec3 amb = mix(DEEP, WATER, n.y*0.5 + 0.5)*0.9;
  vec3 light = SUNC*dif*mix(1.0, 0.6, NIGHT) + amb;
  if (m < 1.5){
    vec3 sand = vec3(0.72, 0.66, 0.52)*(0.85 + 0.3*fbm4(p.xz*3.0));
    float ca = caustic(p.xz);
    return sand*(light*0.55 + SUNC*ca*1.2*mix(1.0, 0.35, NIGHT)) + sand*gelLight(p)*0.5;
  }
  vec3 cz = SUNC*caustic(p.xz + p.y)*0.6*max(n.y, 0.0)*mix(1.0, 0.3, NIGHT);
  if (m > 9.5){
    // coral: vivid and a little glossy, brighter at the tips where the light reaches
    vec3 alb = m < 16.5 ? CORAL[int(m - 10.0)] : (m < 19.5 ? vec3[3](vec3(1.0, 0.6, 0.1), vec3(0.95, 0.85, 0.3), vec3(1.0, 0.35, 0.5))[int(m - 17.0)] : vec3(1.0, 0.38, 0.62));
    float tipl = sst(-0.2, 0.9, n.y + (fbm4(p.xz*3.0) - 0.5)*0.6);
    alb *= 0.7 + 0.45*tipl;
    // lit like an aquarium lamp: a mostly white fill, so the reef keeps its own colours under the blue water
    vec3 fill = mix(amb, vec3(0.75, 0.78, 0.8)*mix(1.0, 0.12, NIGHT), 0.7);
    vec3 c = alb*(SUNC*dif*mix(1.1, 0.5, NIGHT) + fill + cz + gelLight(p)*0.7 + glowAt(p)) + fr*fogCol(reflect(rd, n))*0.25 + pow(max(dot(n, h), 0.0), 40.0)*SUNC*0.35;
    return c + LIME*NIGHT*0.25*pow(tipl, 3.0);
  }
  if (m > 8.5){
    vec3 jc = mix(vec3(0.6, 0.95, 1.0), vec3(0.85, 0.65, 1.0), sst(-2.0, 2.0, p.x));
    return jc*(0.22 + 0.45*dif)*mix(1.0, 0.2, NIGHT) + jc*NIGHT*(1.8 + 1.2*pow(1.0 - max(dot(n, -rd), 0.0), 2.0)) + fr*0.3*mix(1.0, 0.2, NIGHT);
  }
  if (m < 4.5){
    vec3 alb = vec3(0.12, 0.6, 0.22);
    float back = pow(max(dot(rd, SUN), 0.0), 3.0);   // light through the blades
    return alb*(light*0.9 + SUNC*back*1.4 + gelLight(p)*0.6 + glowAt(p)) + vec3(0.6, 1.0, 0.5)*back*0.2*mix(1.0, 0.2, NIGHT) + LIME*NIGHT*0.2*sst(0.0, 4.0, p.y - floorH(p.xz));
  }
  // gel orbs: glossy, a little see-through, glowing from inside at night
  vec3 gc = gelCol(m);
  vec3 rr = reflect(rd, n);
  float thick = max(dot(n, -rd), 0.0);
  vec3 c = gc*(0.25 + 0.65*dif*mix(1.0, 0.2, NIGHT) + 0.3*thick) + gc*(1.0 - thick)*0.7;
  c += gc*NIGHT*(0.45*thick + 1.6*pow(1.0 - thick, 1.5));   // at night they glow, brightest at the rim
  c += (fr*0.9 + 0.04)*surface(normalize(vec3(rr.x, abs(rr.y) + 0.2, rr.z)))*0.32;
  c += pow(max(dot(n, h), 0.0), 120.0)*SUNC*4.0 + pow(max(dot(n, normalize(vec3(-0.4, 0.8, 0.4))), 0.0), 60.0)*vec3(1.6)*mix(1.0, 0.3, NIGHT);
  return c;
}
vec3 trace(vec3 ro, vec3 rd){
  // the surface distance is worked out before the march: computed after it, the software GL the renders use
  // returned 0 for a few rays (the march loop seems to clobber it), which drew black specks
  float tS = rd.y > 1e-4 ? max((SURF - ro.y)/rd.y, 0.0) : 1e9;
  vec2 h = march(ro, rd, 90.0);
  float tO = (h.x > 0.0 && h.x < 1e8) ? h.x : 1e9;
  float tEnd = clamp(min(tO, tS), 0.0, 90.0);
  vec3 col;
  if (tO < tS) col = shade(ro + rd*tO, rd, h.y);
  else if (tS < 1e8) col = surface(rd);
  else col = fogCol(rd);
  // water between here and there: fades to the water colour, faster looking down into the deep
  vec3 ext = vec3(0.032, 0.016, 0.012)*mix(1.0, 1.4, NIGHT);
  vec3 tr = exp(-ext*tEnd);
  col = col*tr + fogCol(rd)*(1.0 - tr);
  // light shafts: the surface pattern projected down along the sun, summed along the ray
  vec3 shafts = vec3(0.0); float dt = min(tEnd, 40.0)/48.0;
  float j0 = fract(hash(gl_FragCoord.xy) + JIT);
  for (int i = 0; i < 48; i++){
    vec3 p = ro + rd*(dt*(float(i) + j0));
    vec2 sp = p.xz - SUN.xz/SUN.y*(SURF - p.y);
    float beam = pow(clamp(fbm3(sp*vec2(0.55, 0.55) + 3.0) - 0.42, 0.0, 1.0)*3.2, 3.0);
    shafts += beam*exp(-ext*(SURF - p.y + length(p - ro)))*dt*sst(SURF, SURF - 3.0, p.y);
  }
  col += shafts*mix(vec3(0.75, 1.0, 1.0), SUNC, 0.4)*mix(0.32, 0.14, NIGHT);
  col += gelLight(ro + rd*min(tEnd, 12.0))*0.012 + glowAt(ro + rd*min(tEnd, 12.0))*0.03;   // a glow in the water around the orbs
  // air bubbles in front of everything they're in front of
  vec3 bn; float tb;
  if (airHit(ro, rd, bn, tb) > 0.5 && tb < tEnd){
    float fr = 0.1 + 0.9*pow(1.0 - abs(dot(bn, rd)), 3.0);
    vec3 rim = surface(normalize(vec3(bn.x, abs(bn.y) + 0.3, bn.z)))*fr*1.3 + film(dot(bn, rd))*fr*0.25;
    vec3 sp = pow(max(dot(reflect(rd, bn), SUN), 0.0), 80.0)*SUNC*6.0;
    float btr = exp(-0.06*tb);
    col = mix(col, col*0.82 + (rim + sp)*btr, 0.85);
  }
  return col;
}
void main(){
  GELA = W; GELB = W*0.62; GELC = mix(W, vec3(1.0), 0.22);
  LIME = vec3(0.35, 1.0, 0.12);
  WATER = mix(vec3(0.02, 0.36, 0.62), vec3(0.002, 0.016, 0.075), NIGHT);
  DEEP = mix(vec3(0.001, 0.03, 0.16), vec3(0.0003, 0.003, 0.02), NIGHT);
  SUN = normalize(vec3(0.25, 0.9, -0.35));
  SUNC = mix(vec3(1.0, 0.97, 0.88), vec3(0.35, 0.48, 0.8)*0.5, NIGHT);
  vec3 ro = vec3(0.0, CAMY, 0.0);
  vec3 col = vec3(0.0);
  for (int s = 0; s < 4; s++){
    if (s >= SPP) break;
    vec2 j = SPP == 1 ? vec2(0.5) : vec2(fract(float(s)*0.5 + 0.25), fract(float(s)*0.75 + 0.125));
    JIT = float(s)/float(SPP);
    col += trace(ro, camRay(gl_FragCoord.xy + j, res, K, YAW, PITCH));
  }
  o = vec4(col/float(SPP), 1.0);
}
