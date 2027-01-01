#version 300 es
// Aero Bubble's sprites: one glossy object per render, lit by a bright studio sky, on a plain background BG
// (0 black, 1 white). tools/aero/build.py renders each over both and works out coverage from the difference,
// so glass, water and soap film keep their see-through look. SPR picks the object (SPRITES in build.py).
precision highp float;
out vec4 o;
uniform vec2 res; uniform int SPP;
uniform float SPR, BG, YAW, TILT;
#include common
int S;
const vec3 KEY = normalize(vec3(-0.55, 0.7, 0.55));

// the studio: a blue sky over a bright horizon, a soft window up and to the left, a teal floor
vec3 studio(vec3 rd){
  float y = rd.y;
  vec3 c = mix(vec3(0.9, 0.97, 1.0), vec3(0.18, 0.5, 0.95), sst(0.05, 0.9, y));
  c = mix(c, mix(vec3(0.75, 0.95, 0.9), vec3(0.05, 0.35, 0.4), sst(-0.05, -0.7, y)), sst(0.02, -0.1, y));
  vec2 w = vec2(rd.x + 0.55, rd.y - 0.62);
  c += vec3(3.2)*sst(0.2, 0.14, max(abs(w.x)*1.1, abs(w.y)*1.6));     // the window
  c += vec3(1.4, 1.5, 1.6)*pow(max(dot(rd, KEY), 0.0), 40.0);
  c += vec3(0.6, 0.9, 1.0)*sst(0.9, 1.0, -rd.x*0.7 + rd.z*0.7)*0.6;   // a rim light from behind right
  return c;
}

// materials: 1 soap film, 2 clear glass, 3 glossy paint, 4 tinted see-through plastic, 5 water, 6 jelly,
// 7 screen, 8 chrome
struct Hit { float d; float m; };
// the newer sprites (11 on) put things inside water: there the nearest surface has to win, or the ray steps past what's in it
Hit U(Hit a, float d, float m){ if (S >= 11 ? abs(d) < abs(a.d) : d < a.d) return Hit(d, m); return a; }

float sdFish(vec3 p, float len, float ht){
  vec3 q = p; q.y -= 0.12*sin(q.x*2.0);
  float body = sdE(q, vec3(len, ht, ht*0.42));
  vec3 t = q - vec3(-len*1.05, 0.0, 0.0);                      // tail
  float tail = max(sdE(t, vec3(len*0.35, ht*0.95, 0.035)), -(t.x + len*0.02 - abs(t.y)*0.55));
  tail = max(tail, t.x - len*0.18);
  vec3 f = q - vec3(-len*0.1, ht*0.85, 0.0);                   // top fin
  float fin = max(sdE(f, vec3(len*0.45, ht*0.45, 0.03)), -f.y);
  vec3 b = q - vec3(-len*0.05, -ht*0.8, 0.0);                  // bottom fin
  float fin2 = max(sdE(b, vec3(len*0.3, ht*0.3, 0.03)), b.y);
  return smin(smin(body, tail, 0.08), min(fin, fin2), 0.05);
}
float dot2(vec2 v){ return dot(v, v); }
// a heart, point down at the origin, about 1 tall (Inigo Quilez's 2D heart)
float sdHeart2(vec2 p){ p.x = abs(p.x); if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - 0.35355; return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5*max(p.x + p.y, 0.0))))*sign(p.x - p.y); }
// a five-pointed star (Inigo Quilez's 2D star)
float sdStar5(vec2 p, float r, float rf){
  const vec2 k1 = vec2(0.809016994375, -0.587785252292); const vec2 k2 = vec2(-k1.x, k1.y);
  p.x = abs(p.x); p -= 2.0*max(dot(k1, p), 0.0)*k1; p -= 2.0*max(dot(k2, p), 0.0)*k2; p.x = abs(p.x); p.y -= r;
  vec2 ba = rf*vec2(-k1.y, k1.x) - vec2(0, 1); float h = clamp(dot(p, ba)/dot(ba, ba), 0.0, r);
  return length(p - ba*h)*sign(p.y*ba.x - p.x*ba.y);
}
// a flat 2D shape given depth and a soft rounded edge
float puff(float d2, float z, float depth, float round){ vec2 w = vec2(d2 + round, abs(z) - depth); return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - round; }
float teardrop(vec3 q, float r1, float r2, float hh){
  vec2 qq = vec2(length(q.xz), q.y);
  float b = (r1 - r2)/hh, a = sqrt(1.0 - b*b), k = dot(qq, vec2(-b, a));
  return k < 0.0 ? length(qq) - r1 : (k > a*hh ? length(qq - vec2(0.0, hh)) - r2 : dot(qq, vec2(a, b)) - r1);
}
Hit map(vec3 p){
  Hit h = Hit(1e9, 0.0);
  if (S == 0){                                                  // soap bubble
    h = U(h, abs(length(p) - 1.3) - 0.004, 1.0);
  } else if (S == 1){                                           // glass globe with an orbit ring
    h = U(h, abs(length(p) - 1.2) - 0.015, 2.0);
    h = U(h, length(p) - 0.95, 3.0);
    vec3 q = p; q.xy = rot(0.35)*q.xy; q.yz = rot(0.55)*q.yz;   // the ring leans toward the viewer, so it reads as an orbit
    h = U(h, length(vec2(length(q.xz) - 1.45, q.y)) - 0.04, 8.0);
  } else if (S >= 2 && S <= 4){                                 // fish
    float len = S == 3 ? 0.95 : 1.05, ht = S == 4 ? 0.62 : 0.5;
    h = U(h, sdFish(p, len, ht), 3.0);
    h = U(h, length(p - vec3(len*0.62, ht*0.18, ht*0.33)) - 0.11, 3.0);   // eye
  } else if (S == 5){                                           // jellyfish
    vec3 q = p - vec3(0.0, 0.35, 0.0);
    float bell = max(abs(sdE(q, vec3(0.95, 0.75, 0.95))) - 0.03, -q.y - 0.05);
    h = U(h, bell, 6.0);
    h = U(h, sdE(q - vec3(0.0, 0.18, 0.0), vec3(0.45, 0.3, 0.45)), 3.0);   // the pink middle
    for (int i = 0; i < 8; i++){
      float a = float(i)*0.785 + 0.2;
      vec3 t = p - vec3(cos(a)*0.55, 0.3, sin(a)*0.55);
      float k = clamp(-t.y/1.9, 0.0, 1.0);
      t.x -= sin(k*6.0 + float(i))*0.12*k; t.z -= cos(k*5.0 + float(i)*2.0)*0.1*k;
      h = U(h, max(length(t.xz) - mix(0.05, 0.015, k), max(t.y, -t.y - 1.9)), 6.0);
    }
  } else if (S == 6){                                           // leaf with water drops
    vec3 q = p; q.xy = rot(0.5)*q.xy;
    q.y += 0.18*q.x*q.x - 0.1;                                  // a gentle curl
    q.z += 0.12*cos(q.x*1.5);
    float leaf = sdE(q, vec3(1.35, 0.62, 0.05));
    leaf = max(leaf, -(length(q.yz - vec2(0.0, 0.07)) - 0.03)); // the groove down the middle
    h = U(h, leaf, 3.0);
    h = U(h, sdE(p - vec3(0.2, 0.3, 0.12), vec3(0.24, 0.22, 0.14)), 5.0);   // drops sitting on the leaf
    h = U(h, sdE(p - vec3(-0.55, -0.1, 0.1), vec3(0.17, 0.15, 0.1)), 5.0);
  } else if (S == 7){                                           // water drop
    // a teardrop: a round bottom narrowing to a point at the top
    vec3 q = p + vec3(0.0, 0.45, 0.0);
    float r1 = 0.82, r2 = 0.04, hh = 1.75;
    vec2 qq = vec2(length(q.xz), q.y);
    float b = (r1 - r2)/hh, a = sqrt(1.0 - b*b), k = dot(qq, vec2(-b, a));
    float drop = k < 0.0 ? length(qq) - r1 : (k > a*hh ? length(qq - vec2(0.0, hh)) - r2 : dot(qq, vec2(a, b)) - r1);
    h = U(h, drop, 5.0);
  } else if (S == 8){                                           // music player: a see-through plastic pebble, screen and two buttons
    vec3 q = p;
    h = U(h, sdBox(q, vec3(1.3, 0.62, 0.2), 0.34), 4.0);
    h = U(h, sdBox(q - vec3(-0.42, 0.0, 0.2), vec3(0.58, 0.36, 0.03), 0.08), 7.0);
    h = U(h, length(q - vec3(0.72, 0.2, 0.2)) - 0.16, 3.0);
    h = U(h, length(q - vec3(0.72, -0.24, 0.2)) - 0.16, 3.0);
    h = U(h, sdCapsule(q, vec3(1.3, 0.3, 0.0), vec3(1.5, 0.62, -0.05), 0.045), 3.0);   // the earphone cord leaving the top corner
  } else if (S == 9){                                           // flip phone, open
    vec3 q = p;
    vec3 lo = q - vec3(0.0, -0.62, 0.0);
    h = U(h, sdBox(lo, vec3(0.5, 0.62, 0.1), 0.1), 4.0);
    vec3 up = q - vec3(0.0, 0.05, 0.0); up.yz = rot(-0.35)*up.yz; up -= vec3(0.0, 0.62, 0.0);
    h = U(h, sdBox(up, vec3(0.5, 0.62, 0.09), 0.1), 4.0);
    h = U(h, sdBox(up - vec3(0.0, 0.08, 0.1), vec3(0.36, 0.38, 0.02), 0.03), 7.0);
    for (int i = 0; i < 12; i++){
      vec2 k = vec2(float(i % 3) - 1.0, float(i/3));
      h = U(h, sdBox(lo - vec3(k.x*0.26, -0.5 + k.y*0.22, 0.11), vec3(0.09, 0.06, 0.02), 0.03), 3.0);
    }
    h = U(h, sdCapsule(q, vec3(-0.5, 0.02, 0.0), vec3(0.5, 0.02, 0.0), 0.11), 4.0);   // the hinge
  } else if (S == 10){                                          // controller
    vec3 q = p;
    float body = sdE(q - vec3(0.0, 0.1, 0.0), vec3(1.2, 0.5, 0.3));
    body = smin(body, sdE(q - vec3(-0.78, -0.35, 0.0), vec3(0.42, 0.62, 0.3)), 0.25);
    body = smin(body, sdE(q - vec3(0.78, -0.35, 0.0), vec3(0.42, 0.62, 0.3)), 0.25);
    h = U(h, body, 4.0);
    vec3 d = q - vec3(-0.68, 0.08, 0.26);                      // the d-pad
    h = U(h, min(sdBox(d, vec3(0.2, 0.06, 0.05), 0.02), sdBox(d, vec3(0.06, 0.2, 0.05), 0.02)), 3.0);
    for (int i = 0; i < 4; i++){
      float a = float(i)*1.5708;
      h = U(h, length(q - vec3(0.68 + cos(a)*0.17, 0.08 + sin(a)*0.17, 0.27)) - 0.075, 3.0);
    }
  } else if (S >= 11 && S <= 13){                               // goldfish, triggerfish, angelfish
    float len = S == 11 ? 0.72 : (S == 12 ? 1.0 : 0.62), ht = S == 11 ? 0.5 : (S == 12 ? 0.58 : 0.78);
    h = U(h, sdFish(p, len, ht), 3.0);
    h = U(h, length(p - vec3(len*0.62, ht*0.18, ht*0.33)) - 0.1, 3.0);
    if (S == 11){                                               // a flowing fan tail and soft fins, see-through orange
      vec3 t = p - vec3(-len*1.12, 0.0, 0.0); t.xy = rot(0.15*sin(t.y*3.0))*t.xy;
      h = U(h, max(sdE(t, vec3(0.6, 0.85, 0.03)), t.x - 0.2), 4.0);
      h = U(h, sdE(p - vec3(-0.05, 0.62, 0.0), vec3(0.45, 0.28, 0.025)), 4.0);
    }
    if (S == 13){                                               // the angelfish's long sail fins
      h = U(h, max(sdE(p - vec3(-0.35, 0.75, 0.0), vec3(0.55, 0.9, 0.03)), -(p.x - 0.2 + p.y*0.2)), 3.0);
      h = U(h, max(sdE(p - vec3(-0.35, -0.75, 0.0), vec3(0.55, 0.9, 0.03)), -(p.x - 0.2 - p.y*0.2)), 3.0);
    }
  } else if (S == 14){                                          // a CD
    h = U(h, max(max(length(p.xy) - 1.3, abs(p.z) - 0.025), -(length(p.xy) - 0.2)), 10.0);
  } else if (S == 15){                                          // a MiniDisc: see-through blue case, disc and metal shutter
    h = U(h, abs(sdBox(p, vec3(1.0, 1.05, 0.1), 0.09)) - 0.012, 4.0);
    h = U(h, max(max(length(p.xy - vec2(0.0, -0.05)) - 0.85, abs(p.z) - 0.02), -(length(p.xy - vec2(0.0, -0.05)) - 0.15)), 10.0);
    h = U(h, sdBox(p - vec3(0.3, 0.72, 0.0), vec3(0.55, 0.34, 0.115), 0.02), 8.0);
  } else if (S == 16){                                          // a glass butterfly
    vec3 q = p; q.x = abs(q.x);
    float w1 = sdE(q - vec3(0.62, 0.38, 0.0), vec3(0.62, 0.52, 0.03)), w2 = sdE(q - vec3(0.5, -0.42, 0.0), vec3(0.42, 0.38, 0.03));
    h = U(h, min(w1, w2), 6.0);
    h = U(h, sdCapsule(p, vec3(0.0, -0.6, 0.0), vec3(0.0, 0.6, 0.0), 0.07), 3.0);
    h = U(h, min(sdCapsule(q, vec3(0.0, 0.6, 0.0), vec3(0.28, 1.05, 0.0), 0.015), length(q - vec3(0.28, 1.05, 0.0)) - 0.045), 3.0);
  } else if (S == 17){                                          // a water drop holding the globe
    h = U(h, abs(teardrop(p + vec3(0.0, 0.45, 0.0), 0.85, 0.04, 1.75)) - 0.01, 5.0);
    h = U(h, length(p + vec3(0.0, 0.4, 0.0)) - 0.5, 3.0);
  } else if (S == 18){                                          // a glass heart aquarium: water, sand and a small fish
    vec3 q = p + vec3(0.0, 1.0, 0.0); q.xy /= 1.9;
    float heart = puff(sdHeart2(q.xy), q.z*1.9, 0.18, 0.25)*1.2;
    h = U(h, abs(heart) - 0.012, 2.0);
    h = U(h, max(heart + 0.03, p.y - 0.15), 5.0);
    h = U(h, max(heart + 0.05, p.y + 0.55), 3.0);
    h = U(h, sdFish((p - vec3(0.1, -0.2, 0.0))*3.0, 0.9, 0.5)/3.0, 3.0);
  } else if (S == 19){                                          // a glass sphere with a tiny city above the water
    h = U(h, abs(length(p) - 1.2) - 0.012, 2.0);
    h = U(h, max(length(p) - 1.17, p.y + 0.05), 5.0);
    h = U(h, max(length(p.xz) - 0.75, abs(p.y + 0.05) - 0.04), 3.0);
    for (int i = 0; i < 6; i++){
      float fi = float(i), a = fi*1.05, r = 0.15 + 0.35*fract(fi*0.618), hb = 0.3 + 0.45*fract(fi*0.37 + 0.2);
      h = U(h, sdBox(p - vec3(cos(a)*r, -0.01 + hb, sin(a)*r), vec3(0.08, hb, 0.08), 0.01), 3.0);
    }
    h = U(h, sdFish((p - vec3(0.2, -0.55, 0.3))*4.0, 0.9, 0.5)/4.0, 3.0);
  } else if (S == 20){                                          // a glossy star
    h = U(h, puff(sdStar5(p.xy, 1.15, 0.45), p.z, 0.05, 0.2), 3.0);
  } else if (S == 21){                                          // a music note
    vec3 q = p - vec3(-0.35, -0.72, 0.0); q.xy = rot(0.45)*q.xy;
    h = U(h, sdE(q, vec3(0.42, 0.3, 0.18)), 3.0);
    h = U(h, sdCapsule(p, vec3(0.03, -0.7, 0.0), vec3(0.03, 0.95, 0.0), 0.07), 3.0);
    h = U(h, min(sdCapsule(p, vec3(0.03, 0.95, 0.0), vec3(0.42, 0.62, 0.0), 0.08), sdCapsule(p, vec3(0.42, 0.62, 0.0), vec3(0.5, 0.2, 0.0), 0.07)), 3.0);
  } else if (S == 22){                                          // a jellyfish lamp: a glowing core under a glass bell, glowing strands
    vec3 q = p - vec3(0.0, 0.45, 0.0);
    h = U(h, max(abs(sdE(q, vec3(0.85, 0.62, 0.85))) - 0.02, -q.y - 0.02), 6.0);
    h = U(h, sdE(q - vec3(0.0, 0.12, 0.0), vec3(0.45, 0.32, 0.45)), 9.0);
    for (int k = 0; k < 6; k++){
      float a = float(k)*1.047 + 0.3; vec3 t = p - vec3(cos(a)*0.45, 0.4, sin(a)*0.45);
      float tt = clamp(-t.y/1.55, 0.0, 1.0); t.x -= sin(tt*6.0 + float(k))*0.1*tt;
      h = U(h, max(length(t.xz) - 0.025, max(t.y, -t.y - 1.55)), 9.0);
    }
  }
  return h;
}
vec3 nrm(vec3 p){ vec2 e = vec2(0.0015, 0.0); return normalize(vec3(1e-7) + vec3(map(p+e.xyy).d - map(p-e.xyy).d, map(p+e.yxy).d - map(p-e.yxy).d, map(p+e.yyx).d - map(p-e.yyx).d)); }

vec3 paint(vec3 p, vec3 n){
  if (S == 1){                                                  // the globe's made-up land and sea
    vec3 q = normalize(p);
    float land = fbm(q.xz*2.2 + q.y*1.7 + vec2(3.0, 1.0));
    vec3 sea = mix(vec3(0.02, 0.25, 0.75), vec3(0.1, 0.6, 0.95), fbm4(q.xy*4.0));
    vec3 ground = mix(vec3(0.15, 0.6, 0.12), vec3(0.75, 0.7, 0.4), sst(0.62, 0.75, land));
    vec3 c = mix(sea, ground, sst(0.52, 0.55, land));
    return mix(c, vec3(0.95), sst(0.8, 0.9, abs(q.y)));
  }
  if (S >= 2 && S <= 4){
    float len = S == 3 ? 0.95 : 1.05, ht = S == 4 ? 0.62 : 0.5;
    vec3 e = p - vec3(len*0.62, ht*0.18, ht*0.33);
    if (length(e) < 0.115) return length(e.xy - vec2(0.03, 0.0)) < 0.06 ? vec3(0.02) : vec3(0.95);
    if (S == 2) return mix(vec3(1.0, 0.82, 0.05), vec3(0.05, 0.35, 0.95), sst(0.02, -0.02, sin(p.x*5.0 + p.y*2.0)) * sst(-0.5, 0.2, p.x));
    if (S == 3){ float band = abs(fract((p.x + 0.15)*1.35) - 0.5); return mix(vec3(1.0, 0.42, 0.04), vec3(0.98), sst(0.12, 0.08, band)); }
    return p.x < -len*0.95 ? vec3(1.0, 0.85, 0.1) : mix(vec3(0.05, 0.25, 0.9), vec3(0.1, 0.55, 1.0), sst(-0.3, 0.4, p.y));
  }
  if (S >= 11 && S <= 13){
    float len = S == 11 ? 0.72 : (S == 12 ? 1.0 : 0.62), ht = S == 11 ? 0.5 : (S == 12 ? 0.58 : 0.78);
    vec3 e = p - vec3(len*0.62, ht*0.18, ht*0.33);
    if (length(e) < 0.105) return length(e.xy - vec2(0.03, 0.0)) < 0.055 ? vec3(0.02) : vec3(0.95);
    if (S == 11) return mix(mix(vec3(0.95, 0.22, 0.01), vec3(1.0, 0.5, 0.08), sst(0.25, -0.3, p.y)), vec3(1.0, 0.88, 0.7), sst(-0.22, -0.42, p.y));
    if (S == 12){
      if (p.x > len*0.75) return vec3(1.0, 0.8, 0.1);                       // yellow lips
      vec2 cell = floor(p.xy*5.0), g = fract(p.xy*5.0) - 0.5 - (vec2(fract(sin(dot(cell, vec2(12.9, 78.2)))*43758.5), fract(sin(dot(cell, vec2(39.3, 11.1)))*24634.6)) - 0.5)*0.4;
      float spot = sst(0.2, 0.15, length(g))*sst(0.05, -0.15, p.y);
      return mix(mix(vec3(0.04), vec3(0.95, 0.75, 0.1), sst(0.25, 0.35, p.y)*sst(0.3, -0.2, p.x)), vec3(0.96), spot);
    }
    return mix(vec3(0.05, 0.3, 0.95), vec3(1.0, 0.85, 0.15), sst(0.05, 0.0, abs(fract(p.x*2.2) - 0.5) - 0.18));
  }
  if (S == 14 || S == 15){ vec2 q = p.xy - (S == 15 ? vec2(0.0, -0.05) : vec2(0.0)); float r = length(q); return mix(vec3(0.86, 0.88, 0.92), film(r*1.2 + atan(q.y, q.x)*0.15 + n.x), 0.6); }
  if (S == 16) return vec3(0.1, 0.35, 0.8);
  if (S == 17){ vec3 q = normalize(p + vec3(0.0, 0.4, 0.0)); float land = fbm(q.xz*2.2 + q.y*1.7 + vec2(3.0, 1.0)); return mix(mix(vec3(0.02, 0.25, 0.75), vec3(0.1, 0.6, 0.95), fbm4(q.xy*4.0)), vec3(0.2, 0.65, 0.15), sst(0.52, 0.55, land)); }
  if (S == 18) return p.y < -0.5 ? vec3(0.95, 0.85, 0.55) : vec3(0.95, 0.28, 0.02);
  if (S == 19) return p.y < -0.02 ? (p.y < -0.2 ? vec3(0.95, 0.28, 0.02) : vec3(0.3, 0.75, 0.2)) : mix(vec3(0.8, 0.9, 1.0), vec3(0.35, 0.6, 0.9), sst(0.02, -0.02, sin(p.y*40.0)));
  if (S == 20 || S == 21) return mix(vec3(0.05, 0.3, 0.9), vec3(0.35, 0.75, 1.0), sst(-0.8, 0.9, p.y + p.x*0.2));
  if (S == 5) return vec3(1.0, 0.45, 0.75);
  if (S == 6) return mix(vec3(0.15, 0.62, 0.08), vec3(0.55, 0.9, 0.2), sst(-0.4, 0.6, p.y + p.x*0.3));
  if (S == 8) return p.x > 1.2 ? vec3(0.95) : (p.y > 0.0 ? vec3(1.0, 0.55, 0.15) : vec3(0.95, 0.25, 0.45));
  if (S == 9) return vec3(0.75, 0.88, 1.0);
  if (S == 10) return p.x < 0.0 ? vec3(0.25) : vec3[4](vec3(0.95, 0.2, 0.2), vec3(0.2, 0.8, 0.3), vec3(0.2, 0.5, 1.0), vec3(1.0, 0.85, 0.1))[int(mod(floor((atan(p.y - 0.08, p.x - 0.68) + 3.9)/1.5708), 4.0))];
  return vec3(0.8);
}
vec3 tint(float m){
  if (m < 4.5){   // the phone's blue, the player's aqua, the goldfish's orange, the MiniDisc's and butterfly's blue, the controller's purple
    if (S == 9) return vec3(0.35, 0.65, 1.0); if (S == 8) return vec3(0.2, 0.9, 0.75); if (S == 11) return vec3(1.0, 0.4, 0.08);
    if (S == 15 || S == 16) return vec3(0.3, 0.6, 1.0); return vec3(0.7, 0.35, 1.0);
  }
  if (m < 5.5) return vec3(0.88, 0.97, 1.0);
  return S == 22 ? vec3(0.6, 0.9, 1.0) : (S == 16 ? vec3(0.25, 0.55, 1.0) : vec3(1.0, 0.7, 0.9));
}
vec3 screen(vec3 p){
  vec2 q = S == 8 ? (p.xy - vec2(-0.42, 0.0))/vec2(0.62, 0.4) : p.xy*vec2(2.2, 1.9);
  vec3 c = mix(vec3(0.15, 0.55, 1.0), vec3(0.6, 0.95, 1.0), sst(-1.0, 1.0, q.y));
  c += vec3(0.5)*sst(0.02, 0.0, abs(q.y - 0.35*sin(q.x*3.0) + 0.1) - 0.02);   // a wave on the screen
  return c*1.2;
}
vec3 trace(vec3 ro, vec3 rd){
  vec3 col = vec3(0.0), thr = vec3(1.0);
  float t = 0.0; int hits = 0;
  for (int i = 0; i < 300; i++){
    vec3 p = ro + rd*t;
    Hit h = map(p);
    float d = abs(h.d);
    if (d < 0.0008){
      vec3 n = nrm(p); if (dot(n, rd) > 0.0) n = -n;
      float cosi = max(dot(n, -rd), 0.0);
      vec3 rr = reflect(rd, n);
      vec3 spec = vec3(2.5)*pow(max(dot(rr, KEY), 0.0), 220.0);
      float m = h.m;
      if (m < 1.5){                                             // soap film: reflection coloured by thickness
        float fr = 0.05 + 0.95*pow(1.0 - cosi, 4.0);
        col += thr*(studio(rr)*mix(vec3(1.0), film(cosi*1.3 + fbm3(p.xy*2.0)*0.4), 0.7)*fr + spec);
        thr *= 1.0 - fr;
      } else if (m < 2.5 || (m > 4.5 && m < 6.5) || (m > 3.5 && m < 4.5)){   // glass, water, jelly, tinted plastic
        float fr = 0.04 + 0.96*pow(1.0 - cosi, 5.0);
        col += thr*(studio(rr)*fr + spec);
        vec3 tc = m < 2.5 ? vec3(0.95, 0.98, 1.0) : tint(m);
        float dens = m > 5.5 ? 0.55 : (m > 4.5 ? 0.25 : 0.7);
        thr *= (1.0 - fr)*mix(vec3(1.0), tc, dens);
        if (m > 3.5 && m < 4.5) col += thr*tc*0.18*max(dot(n, KEY), 0.0);   // a little light caught inside the plastic
        if (m > 5.5) col += thr*(S == 16 ? film(cosi*1.4 + length(p.xy)*0.8)*0.35 : tc*0.12);
      } else if (m > 8.5 && m < 9.5){                           // glow: light of its own (the jellyfish lamp)
        col += thr*mix(vec3(0.45, 0.95, 1.0), vec3(0.8, 0.6, 1.0), sst(-0.6, 0.6, p.x))*1.6;
        return col;
      } else if (m > 9.5){                                      // a disc's rainbow surface: mirror-bright, coloured by the angle
        float fr = 0.2 + 0.8*pow(1.0 - cosi, 3.0);
        float sheen = sst(0.35, 0.95, abs(sin(atan(p.y, p.x)*2.0 + rr.x*3.0)));
        col += thr*(studio(rr)*mix(vec3(0.92, 0.94, 0.97), film(cosi*0.9 + 0.3), 0.55*sheen) + spec);
        return col;
      } else if (m < 3.5){                                      // glossy paint, clear coat on top
        vec3 alb = paint(p, n);
        float fr = 0.04 + 0.96*pow(1.0 - cosi, 5.0);
        vec3 dif = alb*(max(dot(n, KEY), 0.0)*1.1 + studio(n)*0.35 + 0.05);
        col += thr*(dif*(1.0 - fr) + studio(rr)*fr*0.9 + spec);
        return col;
      } else if (m < 7.5){                                      // screen: lit from inside, under glass
        float fr = 0.04 + 0.96*pow(1.0 - cosi, 5.0);
        col += thr*(screen(p)*(1.0 - fr) + studio(rr)*fr + spec);
        return col;
      } else {                                                  // chrome
        col += thr*(studio(rr)*vec3(0.9, 0.93, 1.0) + spec);
        return col;
      }
      hits++; if (hits > 12) break;
      t += 0.004;
    } else t += d*0.8;
    if (t > 20.0) break;
  }
  return col + thr*vec3(BG);
}
void main(){
  S = int(SPR + 0.5);
  vec3 col = vec3(0.0);
  for (int s = 0; s < 4; s++){
    if (s >= SPP) break;
    vec2 j = SPP == 1 ? vec2(0.5) : vec2(fract(float(s)*0.5 + 0.25), fract(float(s)*0.75 + 0.125));
    vec2 uv = (gl_FragCoord.xy + j - 0.5*res)/(0.5*res.y);
    vec3 ro = vec3(uv*1.62, 8.0), rd = vec3(0.0, 0.0, -1.0);   // straight on, no perspective: sprites get scaled freely
    ro.yz = rot(TILT)*ro.yz; rd.yz = rot(TILT)*rd.yz;
    ro.xz = rot(YAW)*ro.xz; rd.xz = rot(YAW)*rd.xz;
    col += trace(ro, rd);
  }
  o = vec4(col/float(SPP), 1.0);
}
