// Shared by every Aero Bubble scene and sprite shader (render.js pastes it over "#include common").
// sst() is smoothstep with the clamp written out. GLSL leaves smoothstep undefined when the first edge is the larger
// one, and these shaders often fade the other way (sst(2.6, 1.4, y)), so use sst(), never smoothstep().
float sst(float a, float b, float x){ float t = clamp((x - a)/(b - a), 0.0, 1.0); return t*t*(3.0 - 2.0*t); }
float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float hash3(vec3 p){ return hash(p.xy + p.z*17.13); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 6; i++){ s += a*noise(p); p = p*2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
float fbm4(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++){ s += a*noise(p); p = p*2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
float fbm3(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 3; i++){ s += a*noise(p); p = p*2.03 + vec2(1.7, 9.2); a *= 0.5; } return s; }
float smin(float a, float b, float k){ float h = clamp(0.5 + 0.5*(b-a)/k, 0.0, 1.0); return mix(b, a, h) - k*h*(1.0-h); }
float sdE(vec3 p, vec3 r){ float k0 = length(p/r); float k1 = length(p/(r*r)); return k0*(k0-1.0)/k1; }
float sdBox(vec3 p, vec3 b, float r){ vec3 q = abs(p) - b + r; return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r; }
float sdCapsule(vec3 p, vec3 a, vec3 b, float r){ vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba)/dot(ba, ba), 0.0, 1.0); return length(pa - ba*h) - r; }
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
// Camera: yaw turns left and right, pitch tilts up, K is the half-height of the view at distance 1.
vec3 camRay(vec2 frag, vec2 res, float K, float yaw, float pitch){
  vec2 uv = (frag - 0.5*res)/(0.5*res.y);
  vec3 rd = normalize(vec3(uv.x*K, uv.y*K, -1.0));
  rd.yz = rot(-pitch)*rd.yz; rd.xz = rot(yaw)*rd.xz;
  return rd;
}
// Thin-film colour of a soap bubble at a given view angle.
vec3 film(float c){ return 0.5 + 0.5*cos(6.2831*(vec3(0.0, 0.33, 0.67) + c*2.2)); }
