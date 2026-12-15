/* Under the Tree — the live 3D Santa tracker.
   A real Earth (NASA day and night pictures, shaded by where the sun really is), with Santa flying
   a smooth route through every stop. He is wherever it is 11 pm local time (the same math as tracker.js:
   tracker.js owns the time zones and the words, this file only draws them and moves the camera).
   Loaded on demand by tracker.js, after three.js. Nothing here talks to the network except for
   fetching the two Earth pictures from this app's own files, and nothing about the person is sent anywhere.
   Parts: 1 route and sun math, 2 shaders, 3 the world, 4 the screen (buttons and words), 5 mount().
   Santa himself is a real 3D model (assets/globe/santa.glb, loaded with GLTFLoader); until it has loaded (or if it cannot) a glowing beacon stands in. */
(function () {
  'use strict';
  const A = window.App, T = window.THREE, esc = A.esc;
  if (!T) return;
  const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), DEBUG = LOCAL && A.qs.has('debug');
  const D2R = Math.PI / 180, TAU = Math.PI * 2;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const mix = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap180 = d => ((d % 360) + 540) % 360 - 180;
  /* Every way the globe can fail carries a short code, so the note on the simple view can say why:
     version (this file and tracker.js do not match), webgl (no 3D drawing), texture (an Earth picture), timeout (too slow),
     shader (a drawing program was refused), render (the first frame failed), context (the phone took the 3D drawing away), setup (anything else here). */
  const bad = (code, msg) => { const e = new Error(msg || code); e.code = code; return e; };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const addQ = (u, k) => u + (u.indexOf('?') < 0 ? '?' : '&') + 'r=' + k;           /* a different address, so a retry is not answered from a bad cached copy */

  /* ============================== 1. route and sun math ============================== */

  /* The real city for each stop, in the same order as STOPS in tracker.js: [latitude, longitude].
     (Kept here, not in tracker.js, because the watch app copies the STOPS list from that file.) */
  const COORDS = [
    [1.99, -157.47], [-36.85, 174.76], [-18.14, 178.44], [-33.87, 151.21], [13.44, 144.79], [35.68, 139.69], [39.90, 116.41], [13.76, 100.50],
    [23.81, 90.41], [28.61, 77.21], [24.86, 67.01], [25.20, 55.27], [24.71, 46.68], [30.04, 31.24], [41.90, 12.50], [51.51, -0.13],
    [37.74, -25.67], [-3.85, -32.42], [-22.91, -43.17], [10.48, -66.90], [40.71, -74.01], [41.88, -87.63], [39.74, -104.99], [34.05, -118.24],
    [61.22, -149.90], [21.31, -157.86], [-14.28, -170.70], [0.19, -176.48]
  ];
  /* Kiritimati, Auckland, Fiji (Suva), Sydney, Guam, Tokyo, Beijing, Bangkok, Dhaka, Delhi, Karachi, Dubai, Riyadh, Cairo, Rome, London,
     the Azores (Ponta Delgada), Fernando de Noronha, Rio, Caracas, New York, Chicago, Denver, Los Angeles, Anchorage, Honolulu, Pago Pago, Baker Island.
     Each city really is on that clock offset on December 24. They were picked so that each hour he flies about the same distance. */
  let LAUNCH = 150 * 6e4;                        /* he lifts off from the pole this long before the first stop (tracker.js sets both, in mount) */
  let HOME = 150 * 6e4;                          /* and takes this long to fly home after the last one (tracker.js calls it "after" when it is over) */
  const STEP = 120e3;                            /* the route is also stored as a table, one point every 2 minutes */

  /* latitude and longitude (degrees) to a point on a ball of radius 1. The north pole is +y, longitude 0 is +x, and
     east goes toward -z, which is exactly how three.js wraps a flat Earth picture around a sphere. */
  function ll(lat, lon, o) {
    const c = Math.cos(lat * D2R); o = o || [0, 0, 0];
    o[0] = c * Math.cos(lon * D2R); o[1] = Math.sin(lat * D2R); o[2] = -c * Math.sin(lon * D2R); return o;
  }
  const latOf = v => Math.asin(clamp(v.y / (v.length() || 1), -1, 1)) / D2R;
  const lonOf = v => Math.atan2(-v.z, v.x) / D2R;
  /* turn a unit vector a toward b by a share k of the angle between them (stays on the ball) */
  function slerpTo(a, b, k) {
    const ang = Math.acos(clamp(a.dot(b), -1, 1));
    if (ang < 1e-5) return a.copy(b);
    if (Math.PI - ang < 1e-3) { a.x += 1e-3; a.normalize(); return slerpTo(a, b, k); }
    const s = Math.sin(ang);
    return a.multiplyScalar(Math.sin((1 - k) * ang) / s).addScaledVector(b, Math.sin(k * ang) / s).normalize();
  }

  /* Where the sun is straight overhead (NOAA's sun formulas), as a direction. This is the real thing: on December 24
     the sun sits near the Tropic of Capricorn, and the line between day and night on the globe is the real one. */
  function sunVec(ms, out) {
    const y0 = Date.UTC(new Date(ms).getUTCFullYear(), 0, 1), doy = (ms - y0) / 864e5, g = TAU / 365 * (doy - 0.5);
    const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
    const dec = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
    const mins = (ms % 864e5) / 6e4, lon = 180 - (mins + eq) / 4;
    const o = ll(dec / D2R, lon); return out.set(o[0], o[1], o[2]);
  }

  /* The route. Santa passes every stop at exactly the moment tracker.js says (arrival), and in between he glides along a smooth
     curve (a Hermite spline through the city points, pushed back onto the ball), so he never hops and never stops dead.
     He starts at the North Pole a little before the first stop and flies home after the last. */
  function buildRoute(stops, arrival) {
    const n = stops.length, tm = [arrival(stops[0][1]).getTime() - LAUNCH], pts = [[0, 1, 0]];
    for (let i = 0; i < n; i++) { tm.push(arrival(stops[i][1]).getTime()); pts.push(ll(COORDS[i][0], COORDS[i][1])); }
    tm.push(tm[n] + HOME); pts.push([0, 1, 0]);
    const K = pts.length, mt = [];
    for (let k = 0; k < K; k++) {
      if (k === 0 || k === K - 1) { mt.push([0, 0, 0]); continue; }
      const dt = tm[k + 1] - tm[k - 1];
      mt.push([0, 1, 2].map(a => 0.85 * (pts[k + 1][a] - pts[k - 1][a]) / dt));
    }
    let ci = 0;
    const R = { tm, K, n, tFirst: tm[1], tLast: tm[n], tEnd: tm[K - 1], tStart: tm[0], stopT: tm.slice(1, n + 1) };
    /* position at time t, as a unit vector written into o */
    R.at = (t, o) => {
      t = clamp(t, tm[0], tm[K - 1]);
      let k = ci; if (t < tm[k] || t >= tm[k + 1]) { k = 0; while (k < K - 2 && t >= tm[k + 1]) k++; ci = k; }
      const h = tm[k + 1] - tm[k], s = (t - tm[k]) / h, s2 = s * s, s3 = s2 * s;
      const a = 2 * s3 - 3 * s2 + 1, b = s3 - 2 * s2 + s, c = -2 * s3 + 3 * s2, d = s3 - s2;
      for (let i = 0; i < 3; i++) o[i] = a * pts[k][i] + b * h * mt[k][i] + c * pts[k + 1][i] + d * h * mt[k + 1][i];
      const l = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return o;
    };
    /* the direction he is heading at time t (a unit vector lying flat against the ball) */
    const pa = [0, 0, 0], pb = [0, 0, 0], pc = [0, 0, 0], k0 = ll(COORDS[0][0], COORDS[0][1]);
    R.head = (t, v) => {
      R.at(t, pc); R.at(t + 30e3, pa); R.at(t - 30e3, pb);
      let x = pa[0] - pb[0], y = pa[1] - pb[1], z = pa[2] - pb[2]; const dp = x * pc[0] + y * pc[1] + z * pc[2];
      x -= dp * pc[0]; y -= dp * pc[1]; z -= dp * pc[2]; let l = Math.hypot(x, y, z);
      if (l < 1e-9) { x = k0[0]; y = 0; z = k0[2]; l = Math.hypot(x, z) || 1; }
      return v.set(x / l, y / l, z / l);
    };
    /* a table of the whole route: position, how far he has flown (arc length), and how far west he has swept */
    const N = Math.round((tm[K - 1] - tm[0]) / STEP) + 1, tp = new Float32Array(N * 3), cum = new Float32Array(N), w = new Float32Array(N), p = [0, 0, 0], v = new T.Vector3(), pv = new T.Vector3();
    const i0 = Math.round(LAUNCH / STEP), i1 = Math.round((tm[n] - tm[0]) / STEP);
    let prevLon = 0, acc = 0;
    for (let i = 0; i < N; i++) {
      R.at(tm[0] + i * STEP, p); tp[i * 3] = p[0]; tp[i * 3 + 1] = p[1]; tp[i * 3 + 2] = p[2];
      v.set(p[0], p[1], p[2]);
      cum[i] = i ? cum[i - 1] + Math.acos(clamp(v.dot(pv), -1, 1)) : 0; pv.copy(v);
      if (i >= i0 && i <= i1) { const lon = lonOf(v); if (i > i0) acc += wrap180(prevLon - lon); prevLon = lon; w[i] = acc; } else w[i] = i < i0 ? 0 : acc;
    }
    R.lon0 = COORDS[0][1];
    /* the sweep line never goes back east (Fiji is a little east of Auckland), and it is smoothed a little */
    for (let i = 1; i < N; i++) w[i] = Math.max(w[i], w[i - 1]);
    const sm = new Float32Array(N); for (let i = 0; i < N; i++) { let s = 0, c = 0; for (let j = -6; j <= 6; j++) { const q = clamp(i + j, i0, i1); s += w[q]; c++; } sm[i] = s / c; }
    for (let i = 1; i < N; i++) sm[i] = Math.max(sm[i], sm[i - 1]);
    for (let i = 0; i <= i0; i++) sm[i] = 0;
    R.N = N; R.tp = tp; R.cum = cum; R.total = cum[N - 1]; R.wTab = sm;
    const f = t => clamp((t - tm[0]) / STEP, 0, N - 1);
    const lerpTab = (tab, t) => { const u = f(t), i = Math.min(N - 2, Math.floor(u)), a = u - i; return tab[i] * (1 - a) + tab[i + 1] * a; };
    R.west = t => lerpTab(sm, t);                    /* degrees west of the first stop that his sweep line has reached */
    R.arc = t => lerpTab(cum, t);                    /* how far along the route he is (radians of arc) */
    R.tAtArc = s => { let lo = 0, hi = N - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < s) lo = m; else hi = m; } const a = cum[lo], b = cum[hi]; return tm[0] + (lo + (b > a ? (s - a) / (b - a) : 0)) * STEP; };
    R.tabPos = (t, o) => { const u = f(t), i = Math.min(N - 2, Math.floor(u)), a = u - i; for (let j = 0; j < 3; j++) o[j] = tp[i * 3 + j] * (1 - a) + tp[(i + 1) * 3 + j] * a; const l = Math.hypot(o[0], o[1], o[2]) || 1; o[0] /= l; o[1] /= l; o[2] /= l; return o; };
    return R;
  }

  /* ============================== 2. shaders ============================== */

  const GL_COMMON = `
    float hash1(float n){ return fract(sin(n) * 43758.5453); }
    float vnoise(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hash1(i), hash1(i + 1.0), f); }
  `;

  /* the Earth: day picture, night lights, the real terminator, the gold "delivered" sweep and the home time-zone band */
  const EARTH_VS = `
    varying vec2 vUv; varying vec3 vP;
    void main(){ vUv = uv; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const EARTH_FS = `
    uniform sampler2D tDay, tNight;
    uniform vec3 uSun;
    uniform float uW, uLon0, uHomeLon, uHome, uTime, uFront;
    varying vec2 vUv; varying vec3 vP;
    float angd(float a, float b){ return abs(mod(a - b + 540.0, 360.0) - 180.0); }
    void main(){
      vec3 n = normalize(vP), V = normalize(cameraPosition - vP);
      float ndl = dot(n, uSun), lam = clamp(ndl, 0.0, 1.0);
      vec3 day = texture2D(tDay, vUv).rgb;
      float mx = max(day.r, day.g);
      float water = smoothstep(0.0, 0.05, day.b - mx) * (1.0 - smoothstep(0.30, 0.55, mx));
      float dayAmt = smoothstep(-0.10, 0.20, ndl);
      /* daylight: a little richer than the flat picture, with a warm band right at sunset */
      vec3 lit = day * (0.20 + 1.0 * pow(lam, 0.62));
      float lum = dot(lit, vec3(0.30, 0.59, 0.11));
      lit = mix(vec3(lum), lit, 1.18);
      float tw = smoothstep(-0.16, 0.0, ndl) * (1.0 - smoothstep(0.0, 0.28, ndl));
      lit += vec3(0.95, 0.40, 0.10) * tw * 0.20 * (0.4 + day.r);
      vec3 R = reflect(-uSun, n);
      lit += vec3(1.0, 0.93, 0.80) * pow(max(dot(R, V), 0.0), 48.0) * water * dayAmt * 0.55;
      /* night: the land and sea are barely there, the city lights are what you see */
      vec3 night = day * vec3(0.10, 0.155, 0.27) + vec3(0.014, 0.030, 0.072);
      vec3 nl = texture2D(tNight, vUv).rgb;
      vec3 nb = texture2D(tNight, vUv, 2.4).rgb;
      vec3 lights = nl * 1.15 + nb * 2.6;
      float lon = (vUv.x - 0.5) * 360.0;
      float w = mod(uLon0 - lon + 720.0, 360.0);
      float deliv = smoothstep(0.0, 4.0, uW - w);
      float fr = exp(-pow((uW - w) / 5.5, 2.0)) * uFront;
      vec3 warm = vec3(1.0, 0.84, 0.58), gold = vec3(1.0, 0.64, 0.14);
      vec3 L = lights * mix(warm * 0.70, gold * 1.45, deliv) * (1.0 + 1.1 * deliv + 2.4 * fr);
      float land = 1.0 - water;
      night += vec3(1.0, 0.60, 0.13) * (deliv * 0.085 + fr * 0.12) * land;
      vec3 col = mix(night + L, lit, dayAmt);
      /* the thin blue edge of the air */
      float rim = pow(1.0 - max(dot(n, V), 0.0), 3.0);
      col += mix(vec3(0.08, 0.16, 0.36), vec3(0.30, 0.56, 1.0), smoothstep(-0.25, 0.35, ndl)) * rim * 0.95;
      /* the user's own time zone, as a soft red band */
      float hb = 1.0 - smoothstep(6.5, 9.0, angd(lon, uHomeLon));
      float edge = smoothstep(5.0, 7.0, angd(lon, uHomeLon)) * (1.0 - smoothstep(7.0, 9.5, angd(lon, uHomeLon)));
      col += vec3(1.0, 0.30, 0.30) * (hb * 0.10 + edge * 0.10) * uHome * (0.8 + 0.2 * sin(uTime * 2.4));
      gl_FragColor = vec4(col, 1.0);
    }`;

  /* the glow of air around the planet, seen from outside (worked out from how close each view ray passes to the center) */
  const ATM_VS = `varying vec3 vW; void main(){ vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const ATM_FS = `
    uniform vec3 uSun; varying vec3 vW;
    void main(){
      vec3 rd = normalize(vW - cameraPosition);
      float tc = -dot(cameraPosition, rd);
      vec3 pc = cameraPosition + rd * tc;
      float b = length(pc);
      float t = clamp((b - 0.985) / 0.105, 0.0, 1.0);
      float a = pow(1.0 - t, 2.6);
      float sunSide = smoothstep(-0.35, 0.45, dot(normalize(pc + 1e-5), uSun));
      vec3 c = mix(vec3(0.10, 0.20, 0.50), vec3(0.34, 0.60, 1.0), sunSide);
      c = mix(c, vec3(1.0, 0.55, 0.25), (1.0 - abs(sunSide * 2.0 - 1.0)) * 0.18);
      gl_FragColor = vec4(c * a * (0.35 + 0.85 * sunSide), a);
    }`;

  /* the standing curtain of light on the 11 pm meridian, pole to pole (position.x is latitude, position.y is height) */
  const CUR_VS = `
    uniform float uLon, uHeight; varying float vH; varying float vLat; varying vec3 vWp; varying vec3 vE;
    void main(){
      float c = cos(position.x);
      vec3 d = vec3(c * cos(uLon), sin(position.x), -c * sin(uLon));
      vH = position.y; vLat = position.x; vE = vec3(-sin(uLon), 0.0, -cos(uLon));
      vWp = d * (1.003 + position.y * uHeight);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(vWp, 1.0);
    }`;
  const CUR_FS = GL_COMMON + `
    uniform float uTime, uSantaLat, uAmt; varying float vH; varying float vLat; varying vec3 vWp; varying vec3 vE;
    void main(){
      float rays = mix(0.35, 1.0, vnoise(vLat * 64.0 + uTime * 0.8));
      float slow = 0.80 + 0.20 * sin(uTime * 1.7 + vLat * 7.0);
      float hot = exp(-pow((vLat - uSantaLat) / 0.30, 2.0));
      /* a sheet seen exactly edge-on would pile up into a hard white bar, so it fades out as you line up with it */
      float facing = abs(dot(vE, normalize(cameraPosition - vWp)));
      float a = pow(1.0 - vH, 1.7) * rays * slow * (0.10 + 0.95 * hot) * uAmt * mix(0.06, 1.0, smoothstep(0.04, 0.5, facing));
      vec3 c = mix(vec3(1.0, 0.92, 0.62), vec3(1.0, 0.66, 0.2), smoothstep(0.0, 0.8, vH));
      c = mix(c, vec3(1.0, 0.36, 0.22), smoothstep(0.7, 1.0, vH) * 0.45);
      gl_FragColor = vec4(c * a, a);
    }`;

  /* the aurora rings round the poles (position.x is the angle round, position.y the height) */
  const AUR_VS = `
    uniform float uTime, uSign; varying float vH; varying float vA;
    void main(){
      float ang = position.x;
      float lat = 72.0 + 3.2 * sin(ang * 3.0 + uTime * 0.25) + 1.8 * sin(ang * 7.0 - uTime * 0.4) + 1.0 * sin(ang * 13.0 + uTime * 0.7);
      lat *= uSign * 0.017453293;
      float c = cos(lat);
      vec3 d = vec3(c * cos(ang), sin(lat), -c * sin(ang));
      vH = position.y; vA = ang;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(d * (1.004 + position.y * 0.085), 1.0);
    }`;
  const AUR_FS = GL_COMMON + `
    uniform float uTime, uAmt; varying float vH; varying float vA;
    void main(){
      float band = 0.30 + 0.70 * pow(vnoise(vA * 5.0 + uTime * 0.35), 1.4);
      float rays = 0.55 + 0.45 * vnoise(vA * 90.0 + uTime * 1.3);
      float a = pow(1.0 - vH, 1.5) * smoothstep(0.0, 0.08, vH + 0.05) * band * rays * uAmt;
      vec3 c = mix(vec3(0.25, 1.0, 0.50), vec3(0.95, 0.28, 0.30), smoothstep(0.55, 1.0, vH));
      gl_FragColor = vec4(c * a, a);
    }`;

  /* a fading column of light (the North Pole workshop) */
  const PIL_VS = `varying float vY; varying vec3 vN; void main(){ vY = uv.y; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const PIL_FS = `
    uniform float uAmt, uTime; varying float vY; varying vec3 vN;
    void main(){
      float f = pow(abs(vN.z), 1.4);
      float a = pow(1.0 - vY, 1.8) * f * uAmt * (0.85 + 0.15 * sin(uTime * 2.0 + vY * 9.0));
      gl_FragColor = vec4(vec3(1.0, 0.82, 0.40) * a, a);
    }`;

  /* the route as a glowing ribbon that keeps the same width on screen */
  const RIB_VS = `
    attribute vec3 aPrev, aNext; attribute float aSide, aS;
    uniform vec2 uRes; uniform float uWidth, uS, uTail;
    varying float vS, vSide, vBehind;
    void main(){
      mat4 mvp = projectionMatrix * modelViewMatrix;
      vec4 c = mvp * vec4(position, 1.0), p = mvp * vec4(aPrev, 1.0), n = mvp * vec4(aNext, 1.0);
      vec2 sc = c.xy / c.w * uRes * 0.5, sp = p.xy / p.w * uRes * 0.5, sn = n.xy / n.w * uRes * 0.5;
      vec2 d = sn - sp; d = length(d) < 1e-4 ? vec2(1.0, 0.0) : normalize(d);
      float behind = uS - aS;
      float wide = behind >= 0.0 ? 1.0 + 3.4 * exp(-behind / uTail * 2.4) : 0.75;
      vec2 off = vec2(-d.y, d.x) * aSide * uWidth * wide * 0.5;
      vec4 pos = c; pos.xy += off / (uRes * 0.5) * c.w;
      vS = aS; vSide = aSide; vBehind = behind;
      gl_Position = pos;
    }`;
  const RIB_FS = `
    uniform float uTail, uDash;
    varying float vS, vSide, vBehind;
    void main(){
      float edge = smoothstep(1.0, 0.45, abs(vSide));
      vec3 col; float a;
      if (vBehind < 0.0) {
        float dash = step(0.5, fract(vS * uDash));
        col = vec3(0.86, 0.93, 1.0); a = 0.34 * dash * smoothstep(0.0, 0.05, -vBehind);
      } else {
        float tail = exp(-vBehind / uTail);
        col = mix(vec3(1.0, 0.74, 0.26), vec3(1.0, 0.96, 0.78), tail);
        a = 0.50 + 0.50 * tail;
      }
      gl_FragColor = vec4(col * a * edge, a * edge);
    }`;

  /* dots: the stops, your city and the pole. kind 0 coming up, 1 done, 2 now, 3 next, 4 your city, 5 the pole */
  const DOT_VS = `
    attribute float aKind, aT, aId; uniform float uPx, uNow, uCur, uSel, uTime;
    varying float vK, vSel;
    void main(){
      float k = aKind;
      if (k < 3.5) { k = aT <= uNow ? 1.0 : 0.0; if (abs(aId - uCur) < 0.5) k = 2.0; else if (abs(aId - uCur - 1.0) < 0.5) k = 3.0; }
      vK = k; vSel = abs(aId - uSel) < 0.5 ? 1.0 : 0.0;
      float s = k < 0.5 ? 6.5 : k < 1.5 ? 8.0 : k < 2.5 ? 13.0 : k < 3.5 ? 10.0 : k < 4.5 ? 12.0 : 15.0;
      if (k > 1.5 && k < 4.5) s *= 1.0 + 0.12 * sin(uTime * 4.0);
      s *= 1.0 + vSel * 0.6;
      gl_PointSize = s * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }`;
  const DOT_FS = `
    varying float vK, vSel;
    void main(){
      vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0; if (d > 1.0) discard;
      vec3 col; float core = smoothstep(0.55, 0.38, d), glow = pow(1.0 - d, 2.0);
      if (vK < 0.5) { col = vec3(0.78, 0.86, 1.0); glow *= 0.35; core *= 0.75; }
      else if (vK < 1.5) { col = vec3(1.0, 0.76, 0.28); glow *= 0.75; }
      else if (vK < 2.5) { col = vec3(1.0, 0.95, 0.72); glow *= 1.0; }
      else if (vK < 3.5) { col = vec3(1.0, 0.36, 0.38); glow *= 0.9; }
      else if (vK < 4.5) { col = vec3(1.0, 0.45, 0.45); glow *= 1.0; }
      else { col = vec3(1.0, 0.86, 0.5); glow *= 1.0; }
      float ring = vSel * smoothstep(0.12, 0.0, abs(d - 0.86));
      float a = clamp(core + glow * 0.8 + ring, 0.0, 1.0);
      vec3 c = col * (core * 1.1 + glow * 0.7) + vec3(1.0) * ring;
      gl_FragColor = vec4(c, a);
    }`;

  /* pulse rings that lie flat on the ground */
  const RING_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const RING_FS = `
    uniform float uTime, uSpeed, uAlpha; uniform vec3 uColor; varying vec2 vUv;
    void main(){
      float r = length(vUv - 0.5) * 2.0; if (r > 1.0) discard;
      float a = 0.0;
      for (int k = 0; k < 3; k++) { float ph = fract(uTime * uSpeed + float(k) / 3.0); a += smoothstep(0.11, 0.0, abs(r - ph)) * (1.0 - ph) * (1.0 - ph); }
      a += smoothstep(0.22, 0.0, r) * 0.6;
      a *= uAlpha; gl_FragColor = vec4(uColor * a, a);
    }`;

  /* small round sparks (the comet tail, the present bursts, the snow near the pole, the stars) */
  const SPARK_VS = `
    attribute float aSize, aAlpha; attribute vec3 aColor; uniform float uPx; varying float vA; varying vec3 vC;
    void main(){ vA = aAlpha; vC = aColor; gl_PointSize = aSize * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
  const SPARK_FS = `
    varying float vA; varying vec3 vC;
    void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float a = pow(1.0 - d, 1.6) * vA; gl_FragColor = vec4(vC * a * 1.4, a); }`;
  const STAR_VS = `
    attribute float aSize, aTw; attribute vec3 aColor; uniform float uPx, uTime; varying float vA; varying vec3 vC;
    void main(){ vC = aColor; vA = 0.65 + 0.35 * sin(uTime * (0.6 + aTw * 0.5) + aTw * 40.0); gl_PointSize = aSize * uPx; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;

  /* a shooting star: a thin streak, bright at the head (x = 1) and fading to nothing at the tail */
  const SHOOT_FS = `
    uniform float uA; varying vec2 vUv;
    void main(){ float y = abs(vUv.y - 0.5) * 2.0; float a = pow(vUv.x, 2.4) * pow(1.0 - y, 1.8) * uA; gl_FragColor = vec4(vec3(1.0, 0.95, 0.82) * a, a); }`;

  /* ============================== 3. the 3D world ============================== */

  const mat = (vs, fs, uniforms, extra) => new T.ShaderMaterial(Object.assign({ vertexShader: vs, fragmentShader: fs, uniforms, transparent: true, depthWrite: false, blending: T.AdditiveBlending }, extra || {}));

  /* a soft round glow picture, drawn once, for the beacon and the North Pole */
  function haloTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, 'rgba(255,250,225,1)'); r.addColorStop(0.18, 'rgba(255,226,140,.85)'); r.addColorStop(0.45, 'rgba(255,170,60,.28)'); r.addColorStop(1, 'rgba(255,150,40,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c);
  }
  /* one Earth picture, with a time limit. A picture that fails is asked for once more after a moment; one that is only slow is not
     (the caller moves on to the smaller picture instead). A picture that arrives after the time limit is thrown away. */
  const loadTexOnce = (url, ms) => new Promise((res, rej) => {
    let over = false;
    const t = setTimeout(() => { over = true; rej(bad('timeout', 'texture timed out: ' + url)); }, ms);
    new T.TextureLoader().load(url, tex => { clearTimeout(t); if (over) tex.dispose(); else res(tex); }, undefined, () => { clearTimeout(t); if (!over) rej(bad('texture', 'texture failed: ' + url)); });
  });
  const loadTex = (url, ms) => loadTexOnce(url, ms).catch(e => e.code === 'timeout' ? Promise.reject(e) : wait(600).then(() => loadTexOnce(addQ(url, 1), ms)));

  /* ============================== 5. mount: build everything, run it, take it all down ============================== */

  /* ctx: { stops, launch (ms), home (ms), arrival(off) -> Date, state(date), span(ms), eve, close(), grownup(), model (file name of the 3D sleigh), base (folder for the pictures), v ('?v=..'), progress(0..1), fail(note) } */
  function mount(host, ctx) {
    return new Promise((resolve, reject) => {
      const stops = ctx.stops, n = stops.length;
      if (COORDS.length !== n) return reject(bad('version', 'stops changed'));
      if (ctx.launch > 0) LAUNCH = ctx.launch;
      if (ctx.home > 0) HOME = ctx.home;
      const route = buildRoute(stops, ctx.arrival), names = stops.map(s => s[0]);
      const homeOff = -new Date(route.tFirst).getTimezoneOffset() / 60, homeT = ctx.arrival(homeOff).getTime();
      const homePos = route.at(homeT, [0, 0, 0]), homeIdx = stops.findIndex(s => s[1] === homeOff);
      let dead = false, raf = 0, renderer = null, canvas = null, scene, camera, world = {}, tex = [], onVis = null, lostT = 0;

      /* ---------- the screen on top (see part 4 below) ---------- */
      const ui = buildUI(host, ctx, route, names, homeOff);
      canvas = ui.canvas;

      let pr = Math.min(window.devicePixelRatio || 1, 2);
      /* the 3D drawing context: the usual settings first, then plainer ones (some phones refuse "high performance" or smoothing) */
      let lastErr = null;
      [{ antialias: true, powerPreference: 'high-performance' }, { antialias: false }, { antialias: false, powerPreference: 'low-power' }].some(o => {
        try { renderer = new T.WebGLRenderer(Object.assign({ canvas, alpha: false }, o)); return true; } catch (e) { lastErr = e; return false; }
      });
      if (!renderer) { ui.destroy(); return reject(bad('webgl', lastErr && lastErr.message)); }
      renderer.setClearColor(0x02050f, 1);
      renderer.setPixelRatio(pr);
      const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

      /* The Earth pictures. The big (4k) pair only on a roomy screen, with enough memory, a graphics chip that can hold it, and a
         connection that is not slow or in data-saver mode; everything else gets the 2k pair. If the big pair fails or is too slow, the
         2k pair is used instead. A pair counts only when both pictures arrive. */
      const net = navigator.connection || {}, slowNet = !!(net.saveData || /^(slow-2g|2g|3g)$/.test(net.effectiveType || ''));
      const big = Math.min(innerWidth, innerHeight) >= 700 && !((navigator.deviceMemory || 8) < 4) && !slowNet && renderer.capabilities.maxTextureSize >= 4096;
      const tiers = (big ? [[['earth-day-4k.jpg', 'earth-night-4k.jpg'], 18000]] : []).concat([[['earth-day.jpg', 'earth-night.jpg'], big ? 25000 : 30000]]);
      const loadPair = tier => {
        const files = tiers[tier][0], got = []; let over = false;
        return new Promise((res, rej) => {
          const bail = e => { if (over) return; over = true; got.forEach(t => t && t.dispose()); rej(e); };
          files.forEach((f, k) => loadTex(ctx.base + f + ctx.v, tiers[tier][1]).then(t => {
            if (over) { t.dispose(); return; }
            got[k] = t; ctx.progress(k ? 0.9 : 0.55); if (got[0] && got[1]) { over = true; res(got); }
          }, bail));
        });
      };
      const loadPictures = (tier) => loadPair(tier).catch(e => {
        if (dead || tier + 1 >= tiers.length) throw e;
        console.warn('globe: the big Earth pictures did not load (' + e.code + '), trying the smaller ones'); ctx.progress(0.3);
        return loadPictures(tier + 1);
      });

      loadPictures(0).then(r => {
        if (dead) { r.forEach(t => t && t.dispose()); return; }
        ctx.progress(1);
        try { go(r[0], r[1]); } catch (e) { console.error(e); if (!dead) { teardown(); reject(e.code ? e : bad('setup', e && e.message)); } }
      }, e => { if (!dead) { teardown(); reject(e); } });

      /* ---------- build the world ---------- */
      function go(dayTex, nightTex) {
        [dayTex, nightTex].forEach(t => { t.anisotropy = maxAniso; t.wrapS = T.RepeatWrapping; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; });
        tex.push(dayTex, nightTex);
        scene = new T.Scene();
        camera = new T.PerspectiveCamera(36, 1, 0.03, 400);
        const U = { time: { value: 0 }, px: { value: pr } };           /* shared uniforms */
        const sun = new T.Vector3(0, 0, 1);
        const sunU = { value: sun };

        /* stars */
        {
          const m = 1500, pos = new Float32Array(m * 3), col = new Float32Array(m * 3), siz = new Float32Array(m), tw = new Float32Array(m);
          for (let i = 0; i < m; i++) {
            const z = Math.random() * 2 - 1, a = Math.random() * TAU, rr = Math.sqrt(1 - z * z), R = 90 + Math.random() * 20;
            pos[i * 3] = rr * Math.cos(a) * R; pos[i * 3 + 1] = z * R; pos[i * 3 + 2] = rr * Math.sin(a) * R;
            const k = Math.random(), c = k < 0.18 ? [1, 0.88, 0.66] : k < 0.34 ? [0.82, 0.90, 1] : [1, 1, 1], b = 0.45 + Math.random() * 0.55;
            col[i * 3] = c[0] * b; col[i * 3 + 1] = c[1] * b; col[i * 3 + 2] = c[2] * b;
            siz[i] = 0.8 + Math.pow(Math.random(), 5) * 3.2; tw[i] = Math.random();
          }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aColor', new T.BufferAttribute(col, 3)); g.setAttribute('aSize', new T.BufferAttribute(siz, 1)); g.setAttribute('aTw', new T.BufferAttribute(tw, 1));
          const p = new T.Points(g, mat(STAR_VS, SPARK_FS.replace('float a = pow(1.0 - d, 1.6) * vA;', 'float a = pow(1.0 - d, 1.2) * vA;'), { uPx: U.px, uTime: U.time }));
          p.frustumCulled = false; p.renderOrder = -10; scene.add(p);
        }

        /* a shooting star now and then, far behind the globe */
        const shoot = { m: new T.Mesh(new T.PlaneGeometry(1, 1), mat(RING_VS, SHOOT_FS, { uA: { value: 0 } }, { side: T.DoubleSide })), t: 9, dur: 0.8, next: 3, p0: new T.Vector3(), v: new T.Vector3(), ang: 0 };
        shoot.m.frustumCulled = false; shoot.m.renderOrder = -9; shoot.m.visible = false; scene.add(shoot.m);

        /* the Earth */
        const eu = { tDay: { value: dayTex }, tNight: { value: nightTex }, uSun: sunU, uW: { value: 0 }, uLon0: { value: route.lon0 }, uHomeLon: { value: lonOf(new T.Vector3(homePos[0], homePos[1], homePos[2])) }, uHome: { value: 1 }, uTime: U.time, uFront: { value: 1 } };
        const earth = new T.Mesh(new T.SphereGeometry(1, 128, 96), new T.ShaderMaterial({ vertexShader: EARTH_VS, fragmentShader: EARTH_FS, uniforms: eu }));
        earth.frustumCulled = false; scene.add(earth);
        world.eu = eu;
        /* the glow of air */
        const atm = new T.Mesh(new T.SphereGeometry(1.11, 64, 48), mat(ATM_VS, ATM_FS, { uSun: sunU }, { side: T.BackSide }));
        atm.renderOrder = 1; atm.frustumCulled = false; scene.add(atm);

        /* the 11 pm curtain, pole to pole */
        const cu = { uLon: { value: 0 }, uHeight: { value: 0.13 }, uTime: U.time, uSantaLat: { value: 0 }, uAmt: { value: 1 } };
        {
          const M = 120, pos = new Float32Array((M + 1) * 6), idx = [];
          for (let i = 0; i <= M; i++) { const lat = (-90 + 180 * i / M) * D2R; pos.set([lat, 0, 0, lat, 1, 0], i * 6); if (i < M) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx);
          const m = new T.Mesh(g, mat(CUR_VS, CUR_FS, cu, { side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); world.curtain = m;
        }

        /* auroras at both poles */
        const au = { uTime: U.time, uSign: { value: 1 }, uAmt: { value: 0.7 } }, au2 = { uTime: U.time, uSign: { value: -1 }, uAmt: { value: 0.4 } };
        {
          const M = 180, mk = () => { const pos = new Float32Array((M + 1) * 6), idx = []; for (let i = 0; i <= M; i++) { const a = TAU * i / M; pos.set([a, 0, 0, a, 1, 0], i * 6); if (i < M) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setIndex(idx); return g; };
          [au, au2].forEach(u => { const m = new T.Mesh(mk(), mat(AUR_VS, AUR_FS, u, { side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; scene.add(m); });
        }

        /* the North Pole workshop: a column of warm light and a glow */
        const halo = haloTexture(); tex.push(halo);
        const pu = { uAmt: { value: 1 }, uTime: U.time };
        {
          const g = new T.CylinderGeometry(0.014, 0.05, 0.42, 28, 1, true); g.translate(0, 1 + 0.21, 0);
          const m = new T.Mesh(g, mat(PIL_VS, PIL_FS, pu, { side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
          const s = new T.Sprite(new T.SpriteMaterial({ map: halo, color: 0xffd488, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9 })); s.position.set(0, 1.01, 0); s.renderOrder = 7; scene.add(s); world.poleGlow = s;
        }

        /* the route ribbon */
        const ru = { uRes: { value: new T.Vector2(1, 1) }, uWidth: { value: 3.0 }, uS: { value: 0 }, uTail: { value: 0.2 }, uDash: { value: 60 } };
        {
          const N = route.N, pos = new Float32Array(N * 6), pv = new Float32Array(N * 6), nx = new Float32Array(N * 6), sd = new Float32Array(N * 2), ss = new Float32Array(N * 2), idx = [];
          for (let i = 0; i < N; i++) {
            const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1);
            for (let s = 0; s < 2; s++) {
              const o = (i * 2 + s) * 3;
              for (let j = 0; j < 3; j++) { pos[o + j] = route.tp[i * 3 + j] * 1.004; pv[o + j] = route.tp[a * 3 + j] * 1.004; nx[o + j] = route.tp[b * 3 + j] * 1.004; }
              sd[i * 2 + s] = s ? 1 : -1; ss[i * 2 + s] = route.cum[i];
            }
            if (i < N - 1) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
          }
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aPrev', new T.BufferAttribute(pv, 3)); g.setAttribute('aNext', new T.BufferAttribute(nx, 3)); g.setAttribute('aSide', new T.BufferAttribute(sd, 1)); g.setAttribute('aS', new T.BufferAttribute(ss, 1)); g.setIndex(idx);
          const m = new T.Mesh(g, mat(RIB_VS, RIB_FS, ru, { side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 3; scene.add(m);
        }

        /* the dots: every stop, your city, the pole */
        const du = { uPx: U.px, uNow: { value: -1 }, uCur: { value: -1 }, uSel: { value: -1 }, uTime: U.time };
        {
          const m = n + 2, pos = new Float32Array(m * 3), kind = new Float32Array(m), at = new Float32Array(m), id = new Float32Array(m);
          for (let i = 0; i < n; i++) { pos.set(ll(COORDS[i][0], COORDS[i][1]).map(x => x * 1.005), i * 3); kind[i] = 0; at[i] = (route.stopT[i] - route.tStart) / 36e5; id[i] = i; }
          pos.set(homePos.map(x => x * 1.005), n * 3); kind[n] = 4; id[n] = -5; pos.set([0, 1.005, 0], (n + 1) * 3); kind[n + 1] = 5; id[n + 1] = -6;
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aKind', new T.BufferAttribute(kind, 1)); g.setAttribute('aT', new T.BufferAttribute(at, 1)); g.setAttribute('aId', new T.BufferAttribute(id, 1));
          const p = new T.Points(g, mat(DOT_VS, DOT_FS, du)); p.frustumCulled = false; p.renderOrder = 4; scene.add(p);
        }

        /* pulse rings: one under Santa, one on your city, a few for the present bursts */
        const mkRing = (color, speed, alpha) => {
          const u = { uTime: U.time, uSpeed: { value: speed }, uAlpha: { value: alpha }, uColor: { value: new T.Color(color) } };
          const m = new T.Mesh(new T.PlaneGeometry(2, 2), mat(RING_VS, RING_FS, u, { side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 5; scene.add(m); m.userData.u = u; return m;
        };
        const ringSanta = mkRing(0xffd983, 0.42, 1), ringHome = mkRing(0xff5a5f, 0.5, 0), burstRings = [mkRing(0xffe9a8, 0.9, 0), mkRing(0xffe9a8, 0.9, 0), mkRing(0xffe9a8, 0.9, 0)];
        burstRings.forEach(r => { r.userData.age = 9; r.visible = false; });

        /* Santa: a soft glow and a bright spark (the stand-in), and the real 3D sleigh once its file has loaded */
        const sHalo = new T.Sprite(new T.SpriteMaterial({ map: halo, color: 0xffcf70, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false })); sHalo.renderOrder = 7; scene.add(sHalo);
        const sCore = new T.Sprite(new T.SpriteMaterial({ map: halo, color: 0xffffff, blending: T.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true, fog: false })); sCore.renderOrder = 8; scene.add(sCore);
        const santa = { g: new T.Group(), model: null, deer: [], fade: 0, bank: 0 };
        santa.g.visible = false; scene.add(santa.g);
        const keyL = new T.DirectionalLight(0xfff0d8, 1.05), fillL = new T.HemisphereLight(0xb4c8ff, 0x4a3822, 0.7), rimL = new T.DirectionalLight(0xffb868, 0.45);
        scene.add(keyL, keyL.target, fillL, rimL, rimL.target);
        const sQ = new T.Quaternion(), sQ2 = new T.Quaternion(), sM = new T.Matrix4(), sR = new T.Vector3(), AX = new T.Vector3(1, 0, 0), AZ = new T.Vector3(0, 0, 1);
        /* a plain sleigh and team made from simple shapes (about one unit long, nose along +z, like the real model once it is scaled),
           for when the real file cannot be loaded or is slow to arrive */
        function simpleSleigh() {
          const g = new T.Group(), deer = [], PI = Math.PI;
          const mk = (hex, rough, metal, em) => new T.MeshStandardMaterial({ color: hex, roughness: rough, metalness: metal || 0, emissive: new T.Color(em != null ? em : hex).multiplyScalar(em != null ? 1 : 0.2), side: T.DoubleSide });
          const red = mk(0xc9202f, 0.5), gold = mk(0xf0b93f, 0.32, 0.35, 0x5a3a08), brown = mk(0x8a5530, 0.75), tan = mk(0xd8b988, 0.7), white = mk(0xfaf5ea, 0.8), skin = mk(0xf2bc98, 0.7), nose = mk(0xff2d2d, 0.3, 0, 0xff2020), dark = mk(0x2b1a12, 0.6), sack = mk(0xb5834f, 0.85), green = mk(0x2f8f55, 0.5), blue = mk(0x3a6fd0, 0.5);
          const put = (parent, geo, m, x, y, z, fn) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); if (fn) fn(o); parent.add(o); return o; };
          const ball = (r, sx, sy, sz) => { const o = new T.SphereGeometry(r, 14, 10); o.scale(sx || 1, sy || 1, sz || 1); return o; };
          const tube = (pts, r, seg) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), seg || 14, r, 6, false);
          /* ----- the sleigh: a rounded hull, a gold rim, curled runners ----- */
          const hull = new T.SphereGeometry(1, 20, 10, 0, PI * 2, PI / 2, PI / 2); hull.scale(0.098, 0.082, 0.185);
          put(g, hull, red, 0, 0.118, -0.3);
          const rim = []; for (let i = 0; i < 28; i++) { const a = i / 28 * PI * 2, back = Math.max(0, -Math.cos(a)), front = Math.max(0, Math.cos(a)); rim.push([Math.sin(a) * 0.098, 0.118 + 0.05 * back * back + 0.022 * front * front * front, -0.3 + Math.cos(a) * 0.185]); }
          rim.push(rim[0]); const rimG = new T.TubeGeometry(new T.CatmullRomCurve3(rim.slice(0, 28).map(p => new T.Vector3(p[0], p[1], p[2])), true), 56, 0.0085, 6, true);
          put(g, rimG, gold, 0, 0, 0);
          put(g, ball(1, 0.098, 0.062, 0.028), red, 0, 0.145, -0.48);                         /* the high curved back */
          put(g, ball(1, 0.098, 0.03, 0.2), gold, 0, 0.075, -0.3, o => { o.scale.set(0.1, 0.012, 0.19); });   /* gold band round the hull */
          [-1, 1].forEach(s => {
            put(g, tube([[s * 0.074, 0.012, -0.52], [s * 0.074, 0.0, -0.42], [s * 0.074, 0.0, -0.2], [s * 0.074, 0.012, -0.1], [s * 0.074, 0.05, -0.052], [s * 0.074, 0.088, -0.06], [s * 0.074, 0.098, -0.092]], 0.0075, 30), gold, 0, 0, 0);
            [-0.42, -0.2].forEach(z => put(g, tube([[s * 0.074, 0.005, z], [s * 0.084, 0.08, z]], 0.0048, 2), gold, 0, 0, 0));
          });
          /* ----- Santa, sitting up in the sleigh ----- */
          put(g, ball(0.056, 1, 1.12, 0.95), red, 0, 0.17, -0.305);
          put(g, ball(0.058, 1.01, 0.22, 1), dark, 0, 0.152, -0.305);
          put(g, ball(0.012, 0.8, 0.9, 0.5), gold, 0, 0.152, -0.248);
          put(g, ball(0.03), skin, 0, 0.245, -0.292);
          put(g, ball(0.027, 1.12, 0.85, 0.8), white, 0, 0.228, -0.272);                       /* beard */
          put(g, ball(0.007), skin, 0, 0.246, -0.264);
          put(g, new T.ConeGeometry(0.032, 0.075, 14), red, 0, 0.294, -0.298, o => { o.rotation.x = -0.45; });
          put(g, new T.TorusGeometry(0.03, 0.0095, 8, 18), white, 0, 0.265, -0.292, o => { o.rotation.x = PI / 2 - 0.08; });
          put(g, ball(0.011), white, 0, 0.318, -0.328);
          [-1, 1].forEach(s => { put(g, tube([[s * 0.05, 0.195, -0.3], [s * 0.065, 0.185, -0.25], [s * 0.04, 0.178, -0.2]], 0.014, 6), red, 0, 0, 0); put(g, ball(0.014), white, s * 0.04, 0.178, -0.195); });
          /* ----- the sack of presents ----- */
          put(g, ball(0.07, 1, 1.1, 0.92), sack, -0.01, 0.17, -0.43);
          put(g, ball(0.02, 1.1, 0.8, 1.1), sack, -0.01, 0.255, -0.43);
          const gift = (x, y, z, w, m, ry) => { const b = put(g, new T.BoxGeometry(w, w * 0.85, w), m, x, y, z, o => { o.rotation.y = ry; }); put(b, new T.BoxGeometry(w * 1.04, w * 0.88, w * 0.2), gold, 0, 0, 0); put(b, new T.BoxGeometry(w * 0.2, w * 0.88, w * 1.04), gold, 0, 0, 0); };
          gift(0.055, 0.165, -0.405, 0.058, green, 0.5); gift(-0.062, 0.14, -0.37, 0.048, blue, -0.4);
          /* ----- the team: Rudolph out front, then a pair ----- */
          const bodyG = new T.CapsuleGeometry(0.03, 0.075, 4, 12), neckG = new T.CapsuleGeometry(0.014, 0.035, 3, 8), headG = ball(0.021, 0.95, 0.9, 1.35), earG = new T.ConeGeometry(0.008, 0.026, 6), legG = new T.CapsuleGeometry(0.0055, 0.05, 3, 6), hoofG = ball(0.0075, 1, 0.8, 1.3);
          const antG = [tube([[0.008, 0.0, 0], [0.016, 0.03, -0.004], [0.03, 0.055, 0.004], [0.034, 0.083, 0.014]], 0.0026, 8), tube([[0.018, 0.034, -0.003], [0.03, 0.044, 0.012], [0.042, 0.06, 0.022]], 0.0019, 5), tube([[0.028, 0.055, 0.004], [0.016, 0.07, 0.016], [0.012, 0.088, 0.02]], 0.0019, 5)];
          const noseG = ball(0.009), tailG = ball(0.01, 1, 1, 1.4), antlerR = new T.Group();
          const row = [[0, 0.40, true], [-0.052, 0.255], [0.052, 0.255], [0, 0.0, false, true]].slice(0, 3);
          row.forEach((d, k) => {
            const r = new T.Group(), body = new T.Group(); r.position.set(d[0], 0.098, d[1]); r.add(body); g.add(r);
            put(body, bodyG, brown, 0, 0, 0, o => { o.rotation.x = PI / 2; });
            put(body, ball(0.034, 0.86, 0.7, 0.8), tan, 0, -0.008, 0.012);                      /* lighter chest */
            put(body, neckG, brown, 0, 0.032, 0.052, o => { o.rotation.x = 0.75; });
            put(body, headG, brown, 0, 0.066, 0.083);
            put(body, noseG, d[2] ? nose : dark, 0, 0.062, 0.108);
            put(body, tailG, white, 0, 0.012, -0.06);
            [-1, 1].forEach(s => {
              put(body, earG, brown, s * 0.016, 0.083, 0.07, o => { o.rotation.z = -s * 1.15; });
              antG.forEach(ag => put(body, ag, tan, 0, 0, 0, o => { o.position.set(s * 0.006, 0.086, 0.073); o.scale.x = s; }));
              [[0.026, 0.12, 0.55], [-0.04, 0.12, -0.7]].forEach(L => { const l = put(body, legG, brown, s * 0.017, -0.04, L[0], o => { o.rotation.x = L[2]; }); put(l, hoofG, dark, 0, -0.03, 0.002); });
            });
            if (d[2]) { const gl = new T.Sprite(new T.SpriteMaterial({ map: halo, color: 0xff4040, blending: T.AdditiveBlending, depthWrite: false, transparent: true, fog: false })); gl.scale.setScalar(0.07); gl.position.set(0, 0.062, 0.115); body.add(gl); }
            /* gold harness back to the sleigh */
            put(g, tube([[d[0] * 0.5, 0.1, d[1] - 0.03], [d[0] * 0.5, 0.115, (d[1] - 0.12) * 0.6], [d[0] * 0.4, 0.125, -0.13]], 0.0022, 6), gold, 0, 0, 0);
            deer.push({ o: r, y: r.position.y, ph: k * 1.3, a: 0.007, body });
          });
          return { g, deer };
        }
        const dropModel = m => m.traverse(o => { if (o.geometry) o.geometry.dispose(); const mt = o.material; if (mt) (Array.isArray(mt) ? mt : [mt]).forEach(x => x.dispose()); });
        /* put a sleigh on Santa; how is true for the real one, or the reason code for the plain one (shown, small, in the credit line) */
        function putModel(inner, deer, how) {
          const old = santa.model; if (old) { santa.g.remove(old); dropModel(old); }
          santa.g.add(inner); santa.deer = deer; santa.model = inner; ui.setCredit(how);
        }
        const loadScript = ctx.script || (src => new Promise((ok, no) => { const sc = document.createElement('script'); sc.src = src; sc.onload = ok; sc.onerror = () => no(bad('script', 'load failed: ' + src)); document.head.appendChild(sc); }));
        function loadSanta() {
          const standIn = why => { if (dead || santa.model) return; console.warn('sleigh model: using the plain sleigh (' + why + ')'); const s = simpleSleigh(); putModel(s.g, s.deer, why); };
          /* the smooth sleigh is built right here (no file to load); the old voxel file is only used on this computer with ?debug=1&glb=file */
          if (!(DEBUG && A.qs.get('glb') === 'file')) { const s = simpleSleigh(); putModel(s.g, s.deer, 'built'); return; }
          if (!ctx.model || A.qs.get('glb') === 'off') return standIn('model');
          const slow = setTimeout(() => standIn('timeout'), 15000);            /* too slow: the plain one stands in, and the real one still swaps in if it arrives later */
          const url = ctx.base + ctx.model + ctx.v;
          const needLoader = () => T.GLTFLoader ? Promise.resolve() : loadScript(ctx.base + 'GLTFLoader.js' + ctx.v).then(() => { if (!T.GLTFLoader) throw bad('script', 'GLTFLoader missing'); });
          const readOnce = k => new Promise((ok, no) => new T.GLTFLoader().load(k ? addQ(url, k) : url, ok, undefined, () => no(bad('model', 'sleigh file failed'))));
          needLoader().then(() => readOnce(0).catch(() => wait(700).then(() => readOnce(1)))).then(gltf => {
            clearTimeout(slow);
            if (dead) return;
            const root = gltf.scene, seen = new Set();
            root.traverse(o => {
              if (!o.isMesh) return;
              const c = o.geometry.attributes.color;
              /* the colors in the file are linear; the screen wants them brighter */
              if (c && !seen.has(o.geometry)) { seen.add(o.geometry); for (let i = 0; i < c.count; i++) c.setXYZ(i, Math.pow(c.getX(i), 1 / 2.2), Math.pow(c.getY(i), 1 / 2.2), Math.pow(c.getZ(i), 1 / 2.2)); c.needsUpdate = true; }
              const m = o.material; if (m && m.isMeshStandardMaterial) { m.roughness = 0.7; m.metalness = 0; m.emissive.setHex(0x1c0e06); if (m.map) m.map.anisotropy = maxAniso; }
            });
            /* the file leaves a long gap between the sleigh and the team: bring the reindeer up to the sleigh and make them a little bigger */
            ['Reindeer_Rudolph', 'Reindeer_1L', 'Reindeer_1R', 'Reindeer_2L', 'Reindeer_2R'].forEach(nm => { const o = root.getObjectByName(nm); if (o) { o.position.z = o.position.z * 0.86 - 0.35; o.scale.setScalar(1.22); } });
            const box = new T.Box3().setFromObject(root), size = box.getSize(new T.Vector3()), ctr = box.getCenter(new T.Vector3()), inner = new T.Group();
            root.position.sub(ctr); inner.add(root); inner.scale.setScalar(1 / Math.max(size.z, 1e-3));          /* one unit long, nose along +z */
            const deer = [];
            ['Reindeer_Rudolph', 'Reindeer_1L', 'Reindeer_1R', 'Reindeer_2L', 'Reindeer_2R'].forEach((nm, k) => { const o = root.getObjectByName(nm); if (o) deer.push({ o, y: o.position.y, ph: k * 1.3 }); });
            putModel(inner, deer, true);
          }).catch(e => { clearTimeout(slow); console.warn('sleigh model:', e && e.message); standIn(e && e.code || 'model'); });
        }
        loadSanta();

        /* sparkles: the comet tail and the present bursts */
        const mkSparks = (m) => {
          const pos = new Float32Array(m * 3), col = new Float32Array(m * 3), siz = new Float32Array(m), al = new Float32Array(m);
          const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aColor', new T.BufferAttribute(col, 3)); g.setAttribute('aSize', new T.BufferAttribute(siz, 1)); g.setAttribute('aAlpha', new T.BufferAttribute(al, 1));
          const p = new T.Points(g, mat(SPARK_VS, SPARK_FS, { uPx: U.px })); p.frustumCulled = false; p.renderOrder = 6; scene.add(p); return { p, pos, col, siz, al, g, m };
        };
        const tail = mkSparks(150), burst = mkSparks(150), snow = mkSparks(46);
        const tailSeed = Array.from({ length: tail.m }, () => ({ a: Math.random(), b: Math.random() * TAU, c: Math.random(), d: Math.random() * TAU }));
        const GOLDS = [[1, 0.85, 0.42], [1, 0.95, 0.72], [1, 0.62, 0.2]], BURSTC = [[1, 0.84, 0.4], [1, 0.32, 0.36], [0.35, 1, 0.55], [1, 1, 1], [1, 0.84, 0.4]];
        const parts = [];                           /* live burst particles: { p:[x,y,z], v:[...], n:[...], age, life, c } */
        const poleSeed = Array.from({ length: snow.m }, () => ({ a: Math.random() * TAU, r: Math.random() * 0.05, s: 0.02 + Math.random() * 0.05, ph: Math.random() }));

        /* ---------- clock, camera and input state ---------- */
        const clock = { sim: !ctx.eve, ms: 0, playing: true, speed: 1800 };
        clock.ms = ctx.eve ? A.now().getTime() : route.tStart - 6 * 6e4;
        const tNow = () => clock.ms;
        const cam = { dir: new T.Vector3(0, 0.5, 1).normalize(), dist: 6, look: new T.Vector3(), up: new T.Vector3(0, 1, 0) };
        let mode = 'follow', zoomMul = 1, floorMul = 0.04, selected = -1, lastStopIdx = -2;
        const layout = { fit: 3.4, rect: { x0: 0, y0: 0, x1: 100, y1: 100 }, W: 100, H: 100 };
        const S = new T.Vector3(), H = new T.Vector3(), tmp = new T.Vector3(), tmp2 = new T.Vector3(), tmpP = [0, 0, 0];
        let poleLon = COORDS[0][1];

        function resize() {
          const W = host.clientWidth || innerWidth, Hh = host.clientHeight || innerHeight;
          renderer.setPixelRatio(pr); renderer.setSize(W, Hh, false); U.px.value = pr;
          camera.aspect = W / Hh; ru.uRes.value.set(W * pr, Hh * pr);
          layout.W = W; layout.H = Hh;
          const r = ui.freeRect(); layout.rect = r;
          /* put the globe in the middle of whatever is left between the buttons, and size it to fit there */
          const cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
          camera.setViewOffset(W, Hh, -(cx - W / 2), -(cy - Hh / 2), W, Hh);
          const rad = 0.5 * Math.min(r.x1 - r.x0, r.y1 - r.y0) * 0.94, tf = Math.tan(camera.fov * D2R / 2);
          layout.fit = 1 / Math.sin(Math.atan(rad * tf / (Hh / 2)));
          camera.updateProjectionMatrix();
        }
        ui.onResize = resize; resize();

        /* where the camera wants to be, in follow mode */
        const dFar = () => Math.max(layout.fit * 1.02, 2.2), dNear = () => Math.max(layout.fit * 0.37, 1.34), dPole = () => Math.max(layout.fit * 0.62, 1.7);
        const rig = (st, prox, nearAmt, Sv, Hv, out) => {
          const away = T.MathUtils.clamp(Sv.dot(tmp.set(0, 1, 0)), -1, 1), atPole = away > 0.985;
          let near = nearAmt, dist, tilt, lead, az = 0;
          const floorMulOf = d => 1.1 / Math.max(d, 1e-3);
          if (atPole) { dist = dPole(); tilt = 30; lead = 12; near = 0.7; }
          else { dist = mix(dFar(), dNear(), near); tilt = mix(10, 28, near); lead = mix(15, 7, near); }
          near = Math.max(near, 1 - smooth(0.25, 0.7, zoomMul));       /* zoomed in close: look at the ground, not the middle of the Earth */
          floorMul = floorMulOf(dist);          /* the closest the camera may go is 1.1, so zoomMul below this changes nothing: pinch must never get stuck down there */
          dist = Math.max(dist * zoomMul, 1.1);
          /* a point a little ahead of Santa, turned by az around him */
          tmp.copy(Hv); if (az) { tmp2.copy(Sv).cross(Hv); tmp.multiplyScalar(Math.cos(az)).addScaledVector(tmp2, Math.sin(az)); }
          const fa = tmp2.copy(Sv).addScaledVector(tmp, Math.tan(lead * D2R)).normalize();
          let lat = latOf(fa) - tilt, lon = Math.abs(latOf(fa)) > 89.4 ? poleLon : lonOf(fa); if (Math.abs(latOf(fa)) < 89.4) poleLon = lon;
          lat = clamp(lat, -84, 86);
          const o = ll(lat, lon); out.dir.set(o[0], o[1], o[2]); out.dist = dist;
          out.look.copy(Sv).multiplyScalar(smooth(0.1, 0.9, near) * mix(0.97, 1.02, 1 - smooth(0.25, 0.7, zoomMul)));      /* zoomed right in: look straight at him */
        };
        const tgt = { dir: new T.Vector3(), dist: 4, look: new T.Vector3(), up: new T.Vector3(0, 1, 0) };

        /* first frame: start far out and dive in */
        {
          const st0 = ctx.state(new Date(tNow()));
          route.at(tNow(), tmpP); S.set(tmpP[0], tmpP[1], tmpP[2]); route.head(tNow(), H);
          rig(st0, 0, 0, S, H, tgt); cam.dir.copy(tgt.dir); cam.dist = tgt.dist * 1.9; cam.look.copy(tgt.look);
        }

        /* ---------- labels over the globe ---------- */
        const lbl = ui.labels;                         /* [{el, v:Vector3, id, kind}] */
        const proj = { x: 0, y: 0, front: false };
        const vp = new T.Vector3();
        function project(v, out) {
          vp.copy(v).project(camera);
          out.x = (vp.x * 0.5 + 0.5) * layout.W; out.y = (-vp.y * 0.5 + 0.5) * layout.H;
          out.front = v.dot(camera.position) > 1.0 && vp.z < 1 && vp.z > -1; return out;
        }

        /* ---------- the per-frame update ---------- */
        let lastTick = 0, hudAt = 0, perfSum = 0, perfN = 0, shrinks = 0, simSunAt = -1e12, santaFlip = -1, stCache = null, stAt = 0;
        const santaScr = { x: 0, y: 0, front: true }, tmp3 = new T.Vector3();
        const wpp = d => 2 * d * Math.tan(camera.fov * D2R / 2) / layout.H;      /* world units per screen pixel at distance d */

        function update(dt, real) {
          /* the clock */
          if (clock.sim) { if (clock.playing) clock.ms = Math.min(route.tEnd + 10 * 6e4, clock.ms + dt * 1000 * clock.speed); }
          else clock.ms = A.now().getTime() + (clock.off || 0);
          const Tm = clock.ms;
          if (Math.abs(Tm - stAt) > 15e3 || !stCache) { stCache = ctx.state(new Date(Tm)); stAt = Tm; }
          const st = stCache;
          U.time.value = real;

          /* Santa */
          route.at(Tm, tmpP); S.set(tmpP[0], tmpP[1], tmpP[2]); route.head(Tm, H);
          const arc = route.arc(Tm), westNow = route.west(Tm);
          const poleDist = Math.acos(clamp(S.y, -1, 1));

          /* which stop he has just passed, and how close to a stop he is */
          let idx = -1; for (let i = 0; i < n; i++) if (Tm >= route.stopT[i]) idx = i; else break;
          if (idx !== lastStopIdx) {
            if (lastStopIdx >= -1 && idx === lastStopIdx + 1 && idx >= 0) spawnBurst(idx);      /* he just passed the next stop in line (a jump on the scrubber does not count) */
            lastStopIdx = idx;
          }
          const tPrev = idx >= 0 ? route.stopT[idx] : route.tStart, tNext = idx + 1 < n ? route.stopT[idx + 1] : route.tEnd;
          let prox = 0;
          if (idx >= 0 && idx < n) {
            const dm = Math.min(Tm - tPrev, idx + 1 < n ? tNext - Tm : 1e12), leg = idx + 1 < n ? tNext - tPrev : 36e5, tau = Math.min(40 * 6e4, 0.4 * leg);
            prox = 1 - smooth(0, tau, dm);
          }
          const fastSim = clock.sim ? clamp((clock.speed - 1200) / 4800, 0, 1) : 0;
          let nearAmt = prox * (1 - fastSim * 0.85);
          if (homeIdx >= 0 && (idx === homeIdx || idx + 1 === homeIdx)) nearAmt *= 0.3;          /* fly past your own city, never dive into it */

          /* sun and the sweep */
          if (Math.abs(Tm - simSunAt) > 20e3) { sunVec(Tm, sun); simSunAt = Tm; }
          eu.uW.value = westNow; eu.uFront.value = (Tm > route.tFirst && Tm < route.tLast + 20 * 6e4) ? 1 - smooth(route.tLast, route.tLast + 20 * 6e4, Tm) : 0;
          cu.uLon.value = (route.lon0 - westNow) * D2R;
          cu.uSantaLat.value = Math.asin(clamp(S.y, -1, 1));
          cu.uAmt.value = (Tm > route.tFirst - 5 * 6e4 ? 1 : smooth(route.tFirst - 25 * 6e4, route.tFirst - 5 * 6e4, Tm)) * (1 - smooth(route.tLast, route.tLast + 40 * 6e4, Tm));
          world.curtain.visible = cu.uAmt.value > 0.01;
          du.uNow.value = (Tm - route.tStart) / 36e5; du.uCur.value = idx;
          ru.uS.value = arc;
          const camD = cam.dist;
          ru.uTail.value = clamp(0.085 * (camD - 0.85), 0.04, 0.42); ru.uDash.value = 1 / clamp(0.012 * (camD - 0.8), 0.006, 0.06);
          pu.uAmt.value = 0.35 + 0.65 * (1 - smooth(0.0, 0.5, poleDist)); au.uAmt.value = 0.45 + 0.5 * (1 - smooth(0.0, 1.4, poleDist));

          /* camera: following Santa, or wherever the hands have taken it */
          if (mode === 'follow') { rig(st, prox, nearAmt, S, H, tgt); tgt.up.set(0, 1, 0); }
          else {
            if (!ui.dragging && (fr.vx || fr.vy)) { panBy(fr.vx * dt, fr.vy * dt); const dk = Math.exp(-2.2 * dt); fr.vx *= dk; fr.vy *= dk; if (Math.abs(fr.vx) < 0.004 && Math.abs(fr.vy) < 0.004) fr.vx = fr.vy = 0; }
            freeTarget(tgt);
          }
          if (fr.fly > 0) fr.fly -= dt;
          const rate = mode === 'follow' ? 2.3 : ui.dragging ? 30 : fr.fly > 0 ? 3.2 : 12, rateD = mode === 'follow' ? 1.8 : ui.dragging ? 30 : fr.fly > 0 ? 3 : 11;
          slerpTo(cam.dir, tgt.dir, 1 - Math.exp(-rate * dt));
          cam.dist += (tgt.dist - cam.dist) * (1 - Math.exp(-rateD * dt));
          cam.look.lerp(tgt.look, 1 - Math.exp(-(mode === 'follow' ? 3.2 : 12) * dt));
          cam.up.lerp(tgt.up, 1 - Math.exp(-rate * dt)); if (cam.up.lengthSq() < 1e-6) cam.up.copy(tgt.up); cam.up.normalize();
          camera.position.copy(cam.dir).multiplyScalar(cam.dist);
          camera.up.copy(cam.up);
          camera.lookAt(cam.look);
          camera.updateMatrixWorld();

          /* Santa's glow and sleigh, sized by how far away the camera is so they stay readable */
          const surf = tmp3.copy(S).multiplyScalar(1.006), dC = camera.position.distanceTo(surf), px = wpp(dC);
          const farK = smooth(dNear() * 0.7, dFar(), cam.dist), pulse = 0.5 + 0.5 * Math.sin(real * 2.4);
          sHalo.position.copy(surf); sCore.position.copy(surf);
          /* the glow is a flat picture, not a thing in the world: it never takes part in the depth test (the Earth used to slice it in half when the camera tipped), and it simply fades out if Santa goes round the back */
          const gFront = smooth(0.985, 1.05, surf.dot(camera.position));
          if (santa.model) {
            santa.fade = Math.min(1, santa.fade + dt / 1.2); const fk = smooth(0, 1, santa.fade);
            sHalo.scale.setScalar(px * (40 + 4 * pulse)); sHalo.material.opacity = (0.26 * fk + 0.8 * (1 - fk)) * gFront; sCore.material.opacity = 0.9 * (1 - fk) * gFront; sCore.scale.setScalar(px * 18);
            const zoomK = 1 + 2.4 * (1 - smooth(0.3, 2.0, dC));            /* pinch in on him and the sleigh grows with you, so you can see the reindeer */
            const L = px * clamp(layout.W * 0.3, 104, 210) * mix(0.8, 1, farK) * zoomK * (0.5 + 0.5 * fk);
            /* which way he is turning, so the sleigh leans into the bend */
            route.head(Tm + 120e3, tmp2); tmp.crossVectors(H, tmp2);
            const turn = Math.atan2(tmp.dot(S), clamp(H.dot(tmp2), -1, 1));
            santa.bank += (clamp(turn * 2.4, -0.5, 0.5) - santa.bank) * (1 - Math.exp(-3 * dt));
            sR.crossVectors(S, H).normalize(); sM.makeBasis(sR, S, H); sQ.setFromRotationMatrix(sM);
            sQ.multiply(sQ2.setFromAxisAngle(AZ, santa.bank + Math.sin(real * 1.3) * 0.035)).multiply(sQ2.setFromAxisAngle(AX, Math.sin(real * 1.9) * 0.03));
            santa.g.quaternion.copy(sQ); santa.g.scale.setScalar(L * fk + 1e-6);
            santa.g.position.copy(surf).addScaledVector(S, L * 0.17 + Math.sin(real * 2.1) * L * 0.02);
            santa.g.visible = true;
            santa.deer.forEach(d => { d.o.position.y = d.y + Math.sin(real * 7 + d.ph) * (d.a || 0.05); });
            tmp.set(-0.7, 0.9, 0.55).applyQuaternion(camera.quaternion).multiplyScalar(4); keyL.position.copy(santa.g.position).add(tmp); keyL.target.position.copy(santa.g.position);
            /* "up" for the sky light is away from the Earth where he is (it used to stay pointing at the North Pole, so the sleigh's lighting turned over as he flew south) */
            fillL.position.copy(S);
            tmp.set(0.8, 0.25, -0.9).applyQuaternion(camera.quaternion).multiplyScalar(4); rimL.position.copy(santa.g.position).add(tmp); rimL.target.position.copy(santa.g.position);
          } else {
            sHalo.scale.setScalar(px * (58 + 6 * pulse)); sHalo.material.opacity = 0.8 * gFront; sCore.material.opacity = 0.95 * gFront; sCore.scale.setScalar(px * 20);
          }
          project(surf, santaScr);
          placeFlat(ringSanta, S, px * 46, 1.004); ringSanta.userData.u.uAlpha.value = 0.9;
          /* your city: a calm, steady ring (it never speeds up or flashes as he gets close) */
          const homeV = tmp.set(homePos[0], homePos[1], homePos[2]);
          eu.uHome.value = st.lvl >= 7 ? 0.35 : 1;
          ringHome.userData.u.uSpeed.value = 0.3; ringHome.userData.u.uAlpha.value = st.lvl >= 7 ? 0.25 : 0.55;
          placeFlat(ringHome, homeV, wpp(camera.position.distanceTo(homeV)) * 40, 1.004);
          du.uSel.value = selected;

          /* the comet tail: sparkles laid along the route behind him */
          {
            const len = ru.uTail.value * 2.2, sp = tail;
            for (let i = 0; i < sp.m; i++) {
              const sd = tailSeed[i], u = Math.pow(sd.a, 1.35), back = u * len;
              const t = route.tAtArc(Math.max(0, arc - back)); route.tabPos(t, tmpP);
              const j = (1 - u) * px * 7 * (0.4 + sd.c);
              tmp.set(tmpP[0], tmpP[1], tmpP[2]);
              tmp2.set(Math.cos(sd.b), Math.sin(sd.d), Math.sin(sd.b)).cross(tmp).normalize();      /* sideways, along the ground */
              tmp.addScaledVector(tmp2, j * Math.sin(real * 1.7 + sd.d * 5) * 0.8).multiplyScalar(1.008 + (1 - u) * px * 0.9);
              sp.pos[i * 3] = tmp.x; sp.pos[i * 3 + 1] = tmp.y; sp.pos[i * 3 + 2] = tmp.z;
              const tw = 0.55 + 0.45 * Math.sin(real * (4 + sd.c * 6) + sd.d * 9), c = GOLDS[(i % 3)];
              const fade = Math.pow(1 - u, 1.4);
              sp.al[i] = Math.min(1, fade * tw * 1.25); sp.siz[i] = (3.2 + sd.c * 5.6) * (0.35 + 0.65 * fade);
              sp.col[i * 3] = c[0]; sp.col[i * 3 + 1] = c[1]; sp.col[i * 3 + 2] = c[2];
            }
            ['position', 'aAlpha', 'aSize', 'aColor'].forEach(k => { sp.g.attributes[k].needsUpdate = true; });
          }
          /* snow sparkles drifting up from the workshop */
          {
            const sp = snow, show = 1 - smooth(0.2, 0.9, poleDist);
            for (let i = 0; i < sp.m; i++) {
              const s = poleSeed[i], ph = (s.ph + real * s.s * 0.9) % 1, a = s.a + real * 0.1, r = s.r * (1 + ph * 1.4);
              sp.pos[i * 3] = Math.cos(a) * r; sp.pos[i * 3 + 1] = 1.01 + ph * 0.3; sp.pos[i * 3 + 2] = Math.sin(a) * r;
              sp.al[i] = Math.sin(ph * Math.PI) * 0.9 * show; sp.siz[i] = 2 + 3 * s.r * 20 * (1 - ph) + 1; sp.col[i * 3] = 1; sp.col[i * 3 + 1] = 0.9; sp.col[i * 3 + 2] = 0.62;
            }
            ['position', 'aAlpha', 'aSize', 'aColor'].forEach(k => { sp.g.attributes[k].needsUpdate = true; });
          }
          stepBursts(dt, px);
          /* the shooting star */
          {
            shoot.next -= dt;
            if (shoot.next <= 0 && shoot.t >= shoot.dur) {
              const f = tmp.copy(camera.position).negate().normalize(), r = tmp2.set(1, 0, 0).applyQuaternion(camera.quaternion), u = tmp3.set(0, 1, 0).applyQuaternion(camera.quaternion);
              shoot.p0.copy(camera.position).addScaledVector(f, 70).addScaledVector(r, (Math.random() - 0.5) * 48).addScaledVector(u, (Math.random() - 0.1) * 30);
              shoot.ang = -(0.25 + Math.random() * 0.7) * (Math.random() < 0.5 ? 1 : -1) + (Math.random() < 0.5 ? 0 : Math.PI);
              shoot.v.set(Math.cos(shoot.ang), Math.sin(shoot.ang), 0).applyQuaternion(camera.quaternion).multiplyScalar(52);
              shoot.t = 0; shoot.next = 4 + Math.random() * 8; shoot.m.visible = true;
            }
            if (shoot.t < shoot.dur) {
              shoot.t += dt; const k = shoot.t / shoot.dur;
              shoot.m.position.copy(shoot.p0).addScaledVector(shoot.v, shoot.t); shoot.m.quaternion.copy(camera.quaternion); shoot.m.rotateZ(shoot.ang);
              shoot.m.scale.set(9, 0.12, 1); shoot.m.material.uniforms.uA.value = Math.sin(Math.PI * Math.min(1, k)) * 0.9;
              if (k >= 1) shoot.m.visible = false;
            }
          }

          /* labels and the words on screen */
          ui.frame({ Tm, idx, S, camera, layout, project, cam, selected, fit: layout.fit, santa: santaScr });
          if (real - hudAt > 0.2) { hudAt = real; ui.words(Tm, st, idx, clock); }
        }

        /* lay a flat ring on the ground at a spot */
        function placeFlat(mesh, v, radius, lift) {
          mesh.position.copy(v).multiplyScalar(lift); mesh.scale.setScalar(radius); mesh.up.set(0, 1, 0);
          tmp2.copy(v).multiplyScalar(2); if (Math.abs(v.y) > 0.999) mesh.up.set(0, 0, 1); mesh.lookAt(tmp2);
        }

        /* the present burst at a stop: a fountain of colored sparks and a ripple on the ground */
        function spawnBurst(i) {
          const o = ll(COORDS[i][0], COORDS[i][1]), c = new T.Vector3(o[0], o[1], o[2]), e = new T.Vector3(0, 1, 0).cross(c);
          if (e.lengthSq() < 1e-6) e.set(0, 0, 1); e.normalize(); const f = new T.Vector3().copy(c).cross(e);
          for (let k = 0; k < 30; k++) {
            const a = Math.random() * TAU, s = 0.25 + Math.random() * 0.75;
            parts.push({ p: c.clone().multiplyScalar(1.006), t: e.clone().multiplyScalar(Math.cos(a) * s).addScaledVector(f, Math.sin(a) * s), n: c, age: 0, life: 1.6 + Math.random() * 0.9, up: 0.55 + Math.random() * 0.8, c: BURSTC[k % BURSTC.length], sz: 3 + Math.random() * 4 });
          }
          if (parts.length > burst.m) parts.splice(0, parts.length - burst.m);
          const r = burstRings.find(x => x.userData.age > 3) || burstRings[0]; r.userData.age = 0; r.userData.at = c; r.visible = true;
        }
        function stepBursts(dt, px) {
          const sp = burst, sc = clamp(cam.dist * 0.045, 0.03, 0.2);
          for (let i = parts.length - 1; i >= 0; i--) if ((parts[i].age += dt) > parts[i].life) parts.splice(i, 1);
          for (let i = 0; i < sp.m; i++) {
            const q = parts[i]; if (!q) { sp.al[i] = 0; continue; }
            const a = q.age, h = q.up * sc * (a * 1.4 - a * a * 0.9), d = a * sc * 0.45;
            tmp.copy(q.p).addScaledVector(q.t, d).addScaledVector(q.n, Math.max(0, h) * 0.9);
            sp.pos[i * 3] = tmp.x; sp.pos[i * 3 + 1] = tmp.y; sp.pos[i * 3 + 2] = tmp.z;
            const k = a / q.life; sp.al[i] = (1 - k) * (0.6 + 0.4 * Math.sin(a * 30 + i)); sp.siz[i] = q.sz * (1 - k * 0.5);
            sp.col[i * 3] = q.c[0]; sp.col[i * 3 + 1] = q.c[1]; sp.col[i * 3 + 2] = q.c[2];
          }
          ['position', 'aAlpha', 'aSize', 'aColor'].forEach(k => { sp.g.attributes[k].needsUpdate = true; });
          burstRings.forEach(r => {
            const d = r.userData; if (d.age > 3) { r.visible = false; return; }
            d.age += dt; r.visible = true; placeFlat(r, d.at, wpp(camera.position.distanceTo(d.at)) * (30 + d.age * 90), 1.004);
            d.u.uAlpha.value = Math.max(0, 1 - d.age / 1.6) * 0.9; d.u.uSpeed.value = 0.0001; d.u.uTime.value = U.time.value;
          });
        }

        /* ---------- the player's hands ----------
           When the hands take over, the camera is described by a spot on the ground (n), which way is "up the screen" there (t),
           how far back the camera is (D) and how far it is tipped toward the horizon (tilt). Dragging slides the spot along the
           ground, twisting turns t around n, two fingers up or down tips it, pinching changes D. All of it is plain vectors,
           so there is no pole to get stuck at and nothing can flip over. */
        const fr = { n: new T.Vector3(1, 0, 0), t: new T.Vector3(0, 1, 0), tilt: 0, D: 4, vx: 0, vy: 0, fly: 0 };
        const MIN_D = 0.16, TILT_MAX = 84 * D2R, maxD = () => Math.max(layout.fit - 1, 1.2) * 1.35;
        const pq = new T.Quaternion(), pv = new T.Vector3(), pa = new T.Vector3(), pRg = new T.Vector3(), pc = new T.Vector3(), pd = new T.Vector3();
        const northTan = (nv, out) => { out.set(0, 1, 0).addScaledVector(nv, -nv.y); if (out.lengthSq() < 1e-8) out.set(0, 0, -1); return out.normalize(); };
        function frOrtho() { fr.t.addScaledVector(fr.n, -fr.t.dot(fr.n)); if (fr.t.lengthSq() < 1e-10) northTan(fr.n, fr.t); fr.t.normalize(); }
        /* slide the spot along the ground: ax toward the right of the screen, ay toward the top (in radians of arc) */
        function panBy(ax, ay) {
          pRg.crossVectors(fr.t, fr.n); pv.copy(pRg).multiplyScalar(ax).addScaledVector(fr.t, ay);
          const ang = pv.length(); if (ang < 1e-9) return;
          pa.crossVectors(fr.n, pv).normalize(); pq.setFromAxisAngle(pa, ang);
          fr.n.applyQuaternion(pq).normalize(); fr.t.applyQuaternion(pq); frOrtho();
        }
        /* the camera that goes with the spot, the tilt and the distance */
        function freeTarget(out) {
          const c = Math.cos(fr.tilt), s = Math.sin(fr.tilt);
          pc.copy(fr.n).multiplyScalar(1 + fr.D * c).addScaledVector(fr.t, -fr.D * s);
          out.dist = pc.length(); out.dir.copy(pc).divideScalar(out.dist);
          out.look.copy(fr.n).multiplyScalar(1 - smooth(0.9, 2.6, fr.D));
          out.up.copy(fr.t).multiplyScalar(c).addScaledVector(fr.n, s);
        }
        /* the moment a finger lands: work out where the camera is looking right now and carry on from exactly there (no jump) */
        function grab() {
          if (mode === 'free') return;
          mode = 'free'; ui.setMode('free'); selected = -1;
          const C = camera.position, f = pd.copy(cam.look).sub(C).normalize(), b = C.dot(f), disc = b * b - (C.lengthSq() - 1), P = pa;
          const s0 = disc >= 0 ? -b - Math.sqrt(disc) : -1;
          if (s0 > 0) P.copy(C).addScaledVector(f, s0); else { P.copy(C).addScaledVector(f, -b); if (P.lengthSq() < 1e-6) P.copy(C); }
          fr.n.copy(P).normalize();
          pv.copy(C).sub(fr.n); const D = pv.length() || 1; fr.D = clamp(D, MIN_D, maxD()); pv.divideScalar(D);
          const cth = clamp(pv.dot(fr.n), -1, 1), th = Math.acos(cth);
          pRg.copy(pv).addScaledVector(fr.n, -cth);
          if (pRg.length() > 1e-3 && th > 0.03) fr.t.copy(pRg).negate(); else fr.t.copy(cam.up);
          fr.tilt = clamp(th, 0, TILT_MAX); frOrtho(); fr.vx = fr.vy = 0; fr.fly = 0;
        }
        const homeV = new T.Vector3(homePos[0], homePos[1], homePos[2]).normalize();
        /* glide to a new spot (keeping the way "up" is turned as it was) */
        const flyTo = (nv, D, tilt) => { pq.setFromUnitVectors(fr.n, nv); fr.t.applyQuaternion(pq); fr.n.copy(nv); frOrtho(); if (D) fr.D = clamp(D, MIN_D, maxD()); if (tilt != null) fr.tilt = tilt; fr.vx = fr.vy = 0; fr.fly = 1.5; };
        function toFollow() { mode = 'follow'; zoomMul = 1; selected = -1; fr.vx = fr.vy = 0; ui.closePick(); ui.setMode('follow'); }
        ui.hooks = {
          drag(dx, dy, dtms) {
            grab();
            const k = wpp(Math.max(fr.D, 0.05)), ax = -dx * k, ay = dy * k / Math.max(0.4, Math.cos(fr.tilt));
            panBy(ax, ay);
            if (dtms > 0) { const a = 0.4, sec = Math.max(dtms, 16) / 1000; fr.vx = clamp(fr.vx * (1 - a) + (ax / sec) * a, -2.2, 2.2); fr.vy = clamp(fr.vy * (1 - a) + (ay / sec) * a, -2.2, 2.2); }
          },
          /* pinch or wheel: following Santa stays following (just closer or farther); on your own it goes from the whole Earth to a city */
          zoom(f) { if (mode === 'follow') zoomMul = clamp(Math.max(zoomMul, floorMul) * f, Math.max(0.04, floorMul), 1.5); else fr.D = clamp(fr.D * f, MIN_D, maxD()); },
          /* two fingers: pinch (f), twist (rot, radians, clockwise is positive), up or down (dTilt, radians) */
          multi(f, rot, dTilt) {
            if ((rot || dTilt) && mode !== 'free') grab();
            if (f !== 1) this.zoom(f);
            if (mode === 'free') {
              if (rot) { pq.setFromAxisAngle(fr.n, rot); fr.t.applyQuaternion(pq); frOrtho(); }
              if (dTilt) fr.tilt = clamp(fr.tilt + dTilt, 0, TILT_MAX);
            }
          },
          tap(x, y) {
            const dS = Math.hypot(x - santaScr.x, y - (santaScr.y - 14));
            if (dS < 52) { ui.say(santaScr, 'Ho ho ho!'); return; }
            let best = -1, bd = 34;
            lbl.forEach(l => { if (l.id < 0 || !l.front) return; const d = Math.hypot(x - l.x, y - l.y); if (d < bd) { bd = d; best = l.id; } });
            if (best >= 0) this.pick(best); else ui.closePick();
          },
          /* double tap a spot on the Earth: fly there and come closer */
          dtap(x, y) {
            if (Math.hypot(x - santaScr.x, y - (santaScr.y - 14)) < 64) { toFollow(); ui.hint('Following Santa'); return; }          /* double tap on him: back to following */
            pv.set((x / layout.W) * 2 - 1, -(y / layout.H) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
            const C = camera.position, b = C.dot(pv), disc = b * b - (C.lengthSq() - 1); if (disc < 0) return;
            const s0 = -b - Math.sqrt(disc); if (s0 <= 0) return;
            const hit = new T.Vector3().copy(C).addScaledVector(pv, s0).normalize();
            grab(); flyTo(hit, fr.D * 0.5, null);
          },
          pick(i) {
            grab(); selected = i; const o = ll(COORDS[i][0], COORDS[i][1]); fr.n.set(o[0], o[1], o[2]); northTan(fr.n, fr.t);
            fr.D = clamp(Math.max(0.5, (layout.fit - 1) * 0.3), MIN_D, maxD()); fr.tilt = 0.16; fr.vx = fr.vy = 0; fr.fly = 1.6; ui.showPick(i, clock.ms);
          },
          me() { grab(); selected = -1; ui.closePick(); fr.n.copy(homeV); northTan(fr.n, fr.t); fr.D = clamp(Math.max(0.6, (layout.fit - 1) * 0.42), MIN_D, maxD()); fr.tilt = 0.2; fr.vx = fr.vy = 0; fr.fly = 1.8; },
          reset() { grab(); selected = -1; ui.closePick(); fr.n.copy(S).normalize(); northTan(fr.n, fr.t); fr.D = clamp(layout.fit - 1, MIN_D, maxD()); fr.tilt = 0; fr.vx = fr.vy = 0; fr.fly = 1.6; },
          follow: toFollow,
          free() { grab(); },
          play(on) { clock.playing = on; },
          speed(s) { clock.speed = s; },
          seek(ms) { clock.ms = clamp(ms, route.tStart, route.tEnd); lastStopIdx = -2; parts.length = 0; },
          close: () => ctx.close()
        };
        ui.clock = clock; ui.ready(mode);

        /* ---------- the loop ---------- */
        /* a phone can take the 3D drawing away for a moment (another app, low memory): give it a few seconds to come back before giving up */
        const lost = e => { e.preventDefault(); if (dead) return; clearTimeout(lostT); lostT = setTimeout(() => { if (!dead) ctx.fail('context'); }, 4000); };
        canvas.addEventListener('webglcontextlost', lost, false);
        canvas.addEventListener('webglcontextrestored', () => { clearTimeout(lostT); lastTick = 0; }, false);
        onVis = () => { lastTick = 0; };
        document.addEventListener('visibilitychange', onVis);
        let first = true;
        function tick(ts, forcedDt) {
          if (dead) return;
          const t0 = performance.now();
          const dt = forcedDt != null ? forcedDt : (lastTick ? clamp((ts - lastTick) / 1000, 0, 0.1) : 0.016); lastTick = ts;
          update(dt, ts / 1000);
          renderer.render(scene, camera);
          if (first) { first = false; ui.show(); }
          /* if the phone cannot keep up, draw fewer pixels */
          if (forcedDt == null && document.visibilityState === 'visible') {
            perfSum += dt; perfN++;
            if (perfN >= 90) { const avg = perfSum / perfN; perfSum = perfN = 0; if (avg > 0.045 && pr > 1.25 && shrinks < 3) { pr = Math.max(1.25, pr * 0.85); shrinks++; resize(); } }
          }
          ui.frameMs = performance.now() - t0;
        }
        let tickErrs = 0;
        const loop = ts => {
          if (dead) return; raf = requestAnimationFrame(loop);
          if (document.visibilityState === 'hidden') return;
          try { tick(ts); tickErrs = 0; } catch (e) { console.error(e); if (++tickErrs >= 5 && !dead) ctx.fail('render'); }
        };
        raf = requestAnimationFrame(loop);

        /* what tracker.js holds on to */
        const ctl = {
          destroy() { teardown(); },
          /* test hooks (only wired up on this computer with ?debug=1) */
          _t: { tick, clock, cam, fr, grab, route, scene, camera, renderer, ui, S, H, spawnBurst, hooks: () => ui.hooks, mode: () => mode, rig: () => tgt, layout, step(nn, ms) { for (let i = 0; i < (nn || 1); i++) tick(performance.now(), (ms == null ? 16 : ms) / 1000); } }
        };
        if (DEBUG) window.__glCtl = ctl;
        /* draw the first frame right now, so a drawing program the phone refuses (or any error in the first frame) is caught here and falls
           back with a reason, instead of leaving a blank screen */
        try { tick(performance.now(), 0.016); } catch (e) { console.error(e); teardown(); return reject(bad('render', e && e.message)); }
        const refused = ((renderer.info && renderer.info.programs) || []).find(p => p.diagnostics && p.diagnostics.runnable === false);
        if (refused) { console.error('globe: a drawing program was refused', refused.diagnostics); teardown(); return reject(bad('shader', 'a drawing program was refused')); }
        resolve(ctl);
      }

      /* ---------- take it all down: no leaks, however often it is opened ---------- */
      function teardown() {
        if (dead) return; dead = true;
        cancelAnimationFrame(raf);
        try {
          if (scene) scene.traverse(o => {
            if (o.geometry) o.geometry.dispose();
            const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach(x => { Object.keys(x).forEach(k => { if (x[k] && x[k].isTexture) x[k].dispose(); }); if (x.uniforms) Object.keys(x.uniforms).forEach(k => { const v = x.uniforms[k].value; if (v && v.isTexture) v.dispose(); }); x.dispose(); });
          });
          tex.forEach(t => t.dispose());
          if (renderer) { const info = renderer.info.memory; ui.lastInfo = { geometries: info.geometries, textures: info.textures }; renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { } }
        } catch (e) { console.error(e); }
        clearTimeout(lostT);
        if (onVis) document.removeEventListener('visibilitychange', onVis);
        if (canvas) { canvas.width = canvas.height = 1; }
        ui.destroy();
        if (DEBUG) { window.__glLast = ui.lastInfo; window.__glCtl = null; }
      }
      ui.kill = teardown;
    });
  }

  /* ============================== 4. the screen: a few round buttons, a name, a countdown, a ribbon ============================== */

  A.css(`
    .sheet.tkg{max-width:none;width:100%;height:100%;max-height:none;border:0;border-radius:0;padding:0;background:#02050f;overflow:hidden}
    .sheet.tkg .sheet-head{display:none}
    .sheet.tkg .sheet-body{padding:0;overflow:hidden;flex:1 1 auto;min-height:0;position:relative}
    @media (min-width:700px) and (min-height:520px){.sheet.tkg{border-radius:0;transform:none!important}}
    .gl{position:absolute;inset:0;overflow:hidden;background:#02050f;color:#fff;font-family:var(--font);-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none;overscroll-behavior:none;opacity:0;pointer-events:none;transition:opacity .7s ease}
    .gl.on{opacity:1;pointer-events:auto}
    .gl canvas{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;outline:none;cursor:grab}
    .gl canvas:active{cursor:grabbing}
    .gl button{font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
    .gl svg{display:block}
    /* names that sit right on the globe: no boxes, just letters with a dark halo */
    .gl-lbs{position:absolute;inset:0;pointer-events:none;overflow:hidden}
    .gl-lb{position:absolute;left:0;top:0;white-space:nowrap;padding:2px 4px;font-family:var(--display);font-weight:600;font-size:15px;line-height:1;color:#fff;text-shadow:0 1px 2px #000,0 0 9px rgba(0,0,0,.95),0 0 18px rgba(0,0,0,.8);will-change:transform;display:none}
    .gl-lb.done{color:#ffe29a}.gl-lb.cur{font-size:18px}.gl-lb.next{color:#fff0c8;font-size:17px}.gl-lb.home{color:#ffe2a0}.gl-lb.pole{color:#ffe9b0}
    .gl-lb.sel{color:#fff;text-decoration:underline;text-decoration-color:#e9c46a;text-underline-offset:4px;text-decoration-thickness:2px}
    /* top: a red bauble to close, a candy-stripe pill, a quiet grown-up button */
    .gl-top{position:absolute;left:0;right:0;top:0;padding:calc(env(safe-area-inset-top) + 12px) calc(env(safe-area-inset-right) + 14px) 0 calc(env(safe-area-inset-left) + 14px);display:grid;grid-template-columns:1fr auto 1fr;align-items:center;pointer-events:none}
    .gl-top>*{pointer-events:auto}
    .gl-b{position:relative;flex:none;min-width:52px;height:52px;padding:0;border-radius:26px;display:inline-flex;align-items:center;justify-content:center;gap:9px;border:1.5px solid rgba(233,196,106,.9);color:#ffe9b0;background:radial-gradient(circle at 34% 26%,#4d6cae 0,#1e3465 46%,#0a1531 100%);box-shadow:0 7px 16px rgba(0,0,0,.55),inset 0 -7px 12px rgba(0,0,0,.35),inset 0 2px 3px rgba(255,255,255,.35);transition:transform .15s,min-width .25s,padding .25s}
    .gl-b::before{content:"";position:absolute;left:50%;top:-7px;width:13px;height:8px;margin-left:-6.5px;border-radius:2px 2px 0 0;background:linear-gradient(90deg,#a87822,#ffe9a6 45%,#a87822)}
    .gl-b:active{transform:scale(.92)}
    .gl-b svg{width:25px;height:25px;flex:none}
    .gl-b.red{background:radial-gradient(circle at 34% 26%,#ff7f8b 0,#d6283f 46%,#650b1a 100%);border-color:#ffd98a;color:#fff}
    .gl-x{justify-self:start;min-width:48px;height:48px;border-radius:24px}
    .gl-pill{justify-self:center;display:inline-flex;align-items:center;gap:8px;height:34px;padding:0 15px;border-radius:17px;font-weight:800;font-size:13px;letter-spacing:.08em;color:#fff;border:1.5px solid rgba(255,225,160,.9);box-shadow:0 5px 14px rgba(0,0,0,.5);text-shadow:0 1px 2px rgba(0,0,0,.55);white-space:nowrap}
    .gl-pill.live{background:repeating-linear-gradient(-45deg,#c7293e 0 8px,#9b1a2c 8px 16px)}
    .gl-pill.prac{background:repeating-linear-gradient(-45deg,#24905d 0 8px,#176a43 8px 16px);letter-spacing:.02em;font-size:13.5px}
    .gl-pill i{width:8px;height:8px;border-radius:50%;background:#fff;animation:gl-blink 1.6s ease-in-out infinite}
    .gl-pill em{font-style:normal;font-weight:700;color:#fff0bd;letter-spacing:0;font-size:12.5px}
    @keyframes gl-blink{0%,100%{opacity:1}50%{opacity:.3}}
    .gl-ga{justify-self:end;width:40px;height:40px;border-radius:50%;display:grid;place-items:center;color:rgba(255,233,176,.8);background:rgba(8,16,40,.5);border:1px solid rgba(233,196,106,.45);opacity:.65}
    .gl-ga-gap{justify-self:end;width:40px;height:40px}
    .gl-ga:hover,.gl-ga:focus-visible{opacity:1}
    .gl-ga svg{width:19px;height:19px}
    /* a stop you tapped, as one line under the top pill */
    .gl-pick{position:absolute;left:50%;top:calc(env(safe-area-inset-top) + 12px + 34px + 12px);transform:translate(-50%,-6px);opacity:0;pointer-events:none;display:inline-flex;align-items:center;gap:10px;max-width:calc(100% - 28px);padding:6px 6px 6px 16px;border-radius:999px;background:rgba(9,17,42,.9);border:1.5px solid rgba(233,196,106,.85);box-shadow:0 8px 22px rgba(0,0,0,.5);white-space:nowrap;transition:opacity .2s,transform .2s;z-index:3}
    .gl-pick.on{opacity:1;transform:translate(-50%,0);pointer-events:auto}
    .gl-pick b{font-family:var(--display);font-weight:600;font-size:19px;line-height:1}
    .gl-pick span{font-weight:700;font-size:14px;color:#ffe9b0}
    .gl-pick button{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.12)}
    .gl-pick svg{width:16px;height:16px}
    /* the round buttons that steer: your city, follow Santa, reset */
    .gl-ctl{position:absolute;left:0;right:0;bottom:calc(var(--bh,200px) + 8px);display:flex;justify-content:center;align-items:center;gap:20px;pointer-events:none;z-index:2}
    .gl-ctl>*{pointer-events:auto}
    .gl-fol span{display:none;font-weight:800;font-size:15.5px;white-space:nowrap}
    .gl.free .gl-fol{padding:0 22px;color:#3a2a06;border-color:#fff4cf;background:radial-gradient(circle at 34% 26%,#fff3bd 0,#f1cf70 46%,#b98a24 100%)}
    .gl.free .gl-fol span{display:inline}
    .gl-hint{position:absolute;left:50%;bottom:calc(var(--bh,200px) + 8px + 52px + 12px);transform:translateX(-50%);padding:5px 13px;border-radius:999px;font-weight:700;font-size:13.5px;color:#ffe9b0;background:rgba(9,17,42,.85);opacity:0;pointer-events:none;transition:opacity .25s;white-space:nowrap;z-index:2}
    .gl-hint.on{opacity:1}
    /* bottom: where he is, in big letters; no card */
    .gl-bottom{position:absolute;left:0;right:0;bottom:0;display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:0 calc(env(safe-area-inset-right) + 16px) calc(env(safe-area-inset-bottom) + 8px) calc(env(safe-area-inset-left) + 16px);max-width:640px;margin:0 auto;isolation:isolate;pointer-events:none}
    .gl-bottom>*{pointer-events:auto}
    .gl-bottom::before{content:"";position:absolute;left:-60px;right:-60px;bottom:0;top:-34px;background:linear-gradient(180deg,rgba(2,5,15,0),rgba(2,5,15,.8) 46%);z-index:-1;pointer-events:none}
    .gl-name.long{font-size:clamp(25px,7.2vw,34px)}
    .gl-name{text-align:center;font-family:var(--display);font-weight:600;font-size:clamp(32px,9.4vw,44px);line-height:1.2;padding:0 2px 2px;color:#fff6dc;text-shadow:0 0 24px rgba(255,205,110,.45),0 2px 6px rgba(0,0,0,.85);min-height:1.2em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .gl-chips{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;min-height:30px}
    .gl-chip{display:inline-flex;align-items:center;gap:7px;height:30px;padding:0 13px 0 10px;border-radius:15px;font-weight:700;font-size:14px;color:#ffe9b0;border:1.5px solid rgba(233,196,106,.75);background:rgba(8,16,40,.6);white-space:nowrap}
    .gl-chip svg{width:16px;height:16px;flex:none}
    .gl-chip>span:first-child{display:inline-flex}
    .gl-chip.home{color:#ffe9b0;border-color:rgba(255,214,140,.75)}
    .gl-chip[hidden]{display:none}
    .gl-soft{text-align:center;font-family:var(--display);font-style:italic;font-size:15px;line-height:1.25;color:#ffe9b0}
    .gl-soft:empty{display:none}
    /* the ribbon: a candy-cane line with a bead for every stop, and a gold star where he is */
    .gl-rib{position:relative;height:46px;margin:2px 0 0;touch-action:none;cursor:pointer;outline:none}
    .gl-track{position:absolute;left:8px;right:8px;top:20px;height:7px;border-radius:4px;overflow:hidden;background:repeating-linear-gradient(-45deg,rgba(255,255,255,.62) 0 5px,rgba(214,40,63,.62) 5px 10px);box-shadow:0 0 0 1px rgba(0,0,0,.35)}
    .gl-done{position:absolute;left:0;top:0;bottom:0;width:0;background:repeating-linear-gradient(-45deg,#fff3c4 0 5px,#e6b13e 5px 10px)}
    .gl-bead{position:absolute;top:50%;width:0;height:0;pointer-events:none}
    .gl-bead::before{content:"";position:absolute;left:-4.5px;top:-4.5px;width:9px;height:9px;border-radius:50%;background:#3b5190;box-shadow:0 0 0 2px #050c20}
    .gl-bead.done::before{background:#e9c46a}
    .gl-bead.next::before{left:-8px;top:-8px;width:16px;height:16px;background:radial-gradient(circle at 35% 30%,#ff98a2,#d6283f 60%);box-shadow:0 0 0 2px #050c20,0 0 13px rgba(255,90,110,.95)}
    .gl-bead.home::after{content:"";position:absolute;left:-10px;top:-10px;width:16px;height:16px;border-radius:50%;border:2px solid #ffe2a0}
    .gl-bead.sel::before{box-shadow:0 0 0 2px #050c20,0 0 0 4.5px #fff}
    .gl-mark{position:absolute;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;pointer-events:none;filter:drop-shadow(0 0 7px rgba(255,214,120,.95))}
    .gl-mark i{display:block;width:100%;height:100%;background:linear-gradient(#fff6c8,#f0c24f);clip-path:polygon(50% 0,61.5% 34%,98% 35%,69% 57%,79.5% 91%,50% 70%,20.5% 91%,31% 57%,2% 35%,38.5% 34%)}
    .gl-prac{display:flex;align-items:center;gap:12px;margin-top:2px}
    .gl-prac .gl-b{min-width:44px;height:44px;border-radius:22px}
    .gl-prac .gl-b svg{width:21px;height:21px}
    .gl-scrub{position:relative;flex:1;height:34px}
    .gl-scrub input{position:absolute;inset:0;width:100%;margin:0;background:transparent;-webkit-appearance:none;appearance:none;touch-action:none}
    .gl-scrub input::-webkit-slider-runnable-track{height:7px;border-radius:4px;background:linear-gradient(90deg,#e6b13e var(--p,0%),rgba(255,255,255,.28) var(--p,0%))}
    .gl-scrub input::-moz-range-track{height:7px;border-radius:4px;background:rgba(255,255,255,.28)}
    .gl-scrub input::-moz-range-progress{height:7px;border-radius:4px;background:#e6b13e}
    .gl-scrub input::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;margin-top:-9.5px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff6c8,#e9c46a 70%);border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.6)}
    .gl-scrub input::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:#e9c46a;border:2px solid #fff}
    .gl-spd{min-width:50px;height:36px;padding:0 12px;border-radius:18px;font-weight:800;font-size:14px;color:#3a2a06;background:linear-gradient(#ffe8a0,#e6b13e);border:1.5px solid #fff4cf}
    .gl-credit{text-align:center;font-size:10.5px;color:rgba(190,205,230,.55)}
    .gl-say{position:absolute;left:0;top:0;padding:8px 15px;border-radius:16px 16px 16px 4px;font-family:var(--display);font-weight:600;font-size:19px;color:#4a0c16;background:#fff6dc;box-shadow:0 8px 22px rgba(0,0,0,.45);opacity:0;pointer-events:none;transition:opacity .25s;white-space:nowrap;z-index:3}
    .gl-say.on{opacity:1}
    /* wide screens (a tablet on its side, a laptop): the words sit in a column on the left and the buttons stack on the right */
    @media (min-aspect-ratio:5/4){
      .gl-bottom{right:auto;margin:0;width:min(420px,40vw);max-width:none;padding-bottom:calc(env(safe-area-inset-bottom) + 10px)}
      .gl-bottom::before{left:-20px;right:-120px;top:-120px;background:linear-gradient(90deg,rgba(2,5,15,.82) 40%,rgba(2,5,15,0))}
      .gl-name{text-align:left;font-size:clamp(30px,5vw,46px)}
      .gl-chips{justify-content:flex-start}
      .gl-soft{text-align:left}
      .gl-credit{text-align:left}
      .gl-ctl{left:auto;right:calc(env(safe-area-inset-right) + 16px);top:50%;bottom:auto;transform:translateY(-50%);flex-direction:column;gap:22px}
      .gl-hint{left:auto;right:calc(env(safe-area-inset-right) + 16px + 52px + 12px);bottom:auto;top:50%;transform:translateY(-50%)}
      .gl.free .gl-fol{padding:0}
      .gl.free .gl-fol span{display:none}
    }
  `);

  const SVG_COMPASS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M15.4 8.6l-2 4.8-4.8 2 2-4.8z" fill="currentColor" stroke="none"/></svg>';
  const SPEEDS = [[600, '½×'], [1800, '1×'], [3600, '2×'], [7200, '4×']];

  function buildUI(host, ctx, route, names, homeOff) {
    const root = document.createElement('div'); root.className = 'gl';
    const eve = ctx.eve, n = names.length, homeIdx = ctx.stops.findIndex(s => s[1] === homeOff), homeT = ctx.arrival(homeOff).getTime();
    root.innerHTML =
      '<canvas aria-label="A globe showing where Santa is" role="img" tabindex="-1"></canvas>' +
      '<div class="gl-lbs"></div><div class="gl-say" id="glSay">Ho ho ho!</div>' +
      '<div class="gl-top"><button class="gl-b red gl-x" id="glX" type="button" aria-label="Close">' + A.icon('x', 22) + '</button>' +
        '<span class="gl-pill ' + (eve ? 'live' : 'prac') + '">' + (eve ? '<i></i>LIVE' : 'Practice flight<em id="glClock"></em>') + '</span>' +
        '<span class="gl-ga-gap" aria-hidden="true"></span></div>' +
      '<div class="gl-pick" id="glPick"><b id="glPickT"></b><span id="glPickS"></span><button type="button" id="glPickX" aria-label="Close">' + A.icon('x', 16) + '</button></div>' +
      '<div class="gl-hint" id="glHint"></div>' +
      '<div class="gl-ctl">' +
        '<button class="gl-b" id="glMe" type="button" aria-label="Center on my city" title="My city">' + A.icon('home', 25) + '</button>' +
        '<button class="gl-b gl-fol" id="glFollow" type="button" aria-label="Follow Santa" title="Follow Santa">' + A.icon('sleigh', 26) + '<span>Follow Santa</span></button>' +
        '<button class="gl-b" id="glReset" type="button" aria-label="Reset view" title="Reset view">' + SVG_COMPASS + '</button></div>' +
      '<div class="gl-bottom" id="glBottom">' +
        '<div class="gl-name" id="glHead" aria-live="polite"></div>' +
        '<div class="gl-chips"><span class="gl-chip" id="glNext"><span id="glNextIc"></span><span id="glNextT"></span></span><span class="gl-chip home" id="glYou" hidden><span id="glYouIc"></span><span id="glYouT"></span></span></div>' +
        '<div class="gl-soft" id="glSoft"></div>' +
        (eve ? '' : '<div class="gl-prac"><button class="gl-b" id="glPlay" type="button" aria-label="Pause">' + A.icon('pause', 21) + '</button>' +
          '<div class="gl-scrub"><input id="glScrub" type="range" min="0" max="10000" value="0" step="1" aria-label="Practice time"></div>' +
          '<button class="gl-spd" id="glSpd" type="button" aria-label="Speed">1×</button></div>') +
        '<div class="gl-rib" id="glRib" role="group" aria-label="Santa’s stops" tabindex="0"><div class="gl-track"><div class="gl-done" id="glDone"></div></div>' +
          names.map((s, i) => '<i class="gl-bead' + (i === homeIdx ? ' home' : '') + '" style="left:calc(8px + (100% - 16px) * ' + (i / (n - 1)).toFixed(4) + ')"></i>').join('') +
          '<div class="gl-mark" id="glMark"><i></i></div></div>' +
        '<div class="gl-credit">Earth images: NASA<span id="glCr2"></span></div>' +
      '</div>';
    host.appendChild(root);
    const $ = s => root.querySelector(s), canvas = $('canvas'), lbsEl = $('.gl-lbs');
    const ui = { root, canvas, dragging: false, hooks: null, labels: [], clock: null, onResize: null, frameMs: 0 };

    /* the names over the globe: one per stop, your city and the pole (shown a few at a time) */
    const mkLabel = (text, cls, id, v) => { const el = document.createElement('div'); el.className = 'gl-lb ' + cls; el.textContent = text; lbsEl.appendChild(el); return { el, id, v, x: 0, y: 0, front: false, shown: false, cls, text }; };
    names.forEach((s, i) => { const o = ll(COORDS[i][0], COORDS[i][1]); ui.labels.push(mkLabel(s, '', i, new T.Vector3(o[0], o[1], o[2]))); });
    const hp = route.at(homeT, [0, 0, 0]);
    ui.labels.push(mkLabel('Your city', 'home', -5, new T.Vector3(hp[0], hp[1], hp[2])));
    ui.labels.push(mkLabel('North Pole', 'pole', -6, new T.Vector3(0, 1, 0)));
    const L = ui.labels;

    /* a few plain helpers for the words */
    const fmtTime = ms => new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
    const fmtDay = ms => new Date(ms).toLocaleDateString([], { weekday: 'short' });
    const fmtWhen = ms => fmtDay(ms) + ' ' + fmtTime(ms);
    const brief = ms => { const m = Math.max(1, Math.round(ms / 6e4)); if (m < 60) return m + ' min'; const h = Math.floor(m / 60), r = m % 60; return h >= 36 ? Math.round(h / 24) + ' days' : h + ' h' + (r ? ' ' + r + ' min' : ''); };
    /* for your own city: never a count down to the minute, only a rough idea */
    const coarse = ms => { const h = ms / 36e5; return h >= 1.5 ? 'about ' + Math.round(h) + ' hours' : h >= 0.75 ? 'about an hour' : 'less than an hour'; };
    const etaFor = (i, ms) => i === homeIdx ? coarse(ms) : brief(ms);
    const set = (id, text) => { const e = $('#' + id); if (e && e.textContent !== text) e.textContent = text; };
    const seticon = (id, name) => { const e = $('#' + id); if (e && e.dataset.k !== name) { e.dataset.k = name; e.innerHTML = A.icon(name, 16); } };

    /* ----- which part of the screen is left for the globe ----- */
    const side = () => matchMedia('(min-aspect-ratio: 5/4)').matches;
    ui.freeRect = () => {
      const W = root.clientWidth, H = root.clientHeight, rb = root.getBoundingClientRect(), tb = $('.gl-top').getBoundingClientRect(), bt = $('#glBottom').getBoundingClientRect(), ct = $('.gl-ctl').getBoundingClientRect();
      const y0 = tb.bottom - rb.top + 6;
      if (side()) return { x0: bt.right - rb.left + 4, y0, x1: Math.max(bt.right - rb.left + 120, ct.left - rb.left - 6), y1: H - 10 };
      return { x0: 0, y0, x1: W, y1: Math.max(y0 + 120, ct.top - rb.top - 12) };
    };

    /* ----- buttons ----- */
    const on = (el, ev, fn) => el && el.addEventListener(ev, fn);
    on($('#glX'), 'click', () => ctx.close());
    on($('#glFollow'), 'click', () => { ui.hint('Following Santa'); ui.hooks.follow(); });
    on($('#glMe'), 'click', () => { ui.hint('Your city'); ui.hooks.me(); });
    on($('#glReset'), 'click', () => { ui.hint('Whole Earth'); ui.hooks.reset(); });
    on($('#glPickX'), 'click', () => ui.closePick());
    ui.setMode = m => { root.classList.toggle('free', m === 'free'); const f = $('#glFollow'); if (f) f.setAttribute('aria-pressed', m === 'follow' ? 'true' : 'false'); };
    let hintT = 0;
    ui.hint = t => { const e = $('#glHint'); e.textContent = t; e.classList.add('on'); clearTimeout(hintT); hintT = setTimeout(() => e.classList.remove('on'), 1300); };

    /* ----- practice flight: play, scrub, speed ----- */
    let playing = true, wasPlaying = true, scrubbing = false, spdI = 1;
    const scrub = $('#glScrub');
    if (!eve) {
      const setPlay = p => { playing = p; ui.hooks.play(p); const b = $('#glPlay'); b.innerHTML = A.icon(p ? 'pause' : 'play', 21); b.setAttribute('aria-label', p ? 'Pause' : 'Play'); };
      on($('#glPlay'), 'click', () => { if (ui.clock.ms >= route.tEnd - 60e3) ui.hooks.seek(route.tStart - 6 * 6e4); setPlay(!playing); });
      on($('#glSpd'), 'click', () => { spdI = (spdI + 1) % SPEEDS.length; $('#glSpd').textContent = SPEEDS[spdI][1]; ui.hooks.speed(SPEEDS[spdI][0]); });
      const seekTo = () => { ui.hooks.seek(route.tStart + (scrub.value / 10000) * (route.tEnd - route.tStart)); scrub.style.setProperty('--p', (scrub.value / 100) + '%'); };
      on(scrub, 'pointerdown', () => { scrubbing = true; wasPlaying = playing; ui.hooks.play(false); });
      on(scrub, 'input', seekTo);
      const done = () => { if (!scrubbing) return; scrubbing = false; ui.hooks.play(wasPlaying && playing); };
      on(scrub, 'pointerup', done); on(scrub, 'pointercancel', done); on(scrub, 'change', done);
      ui.setPlayUI = setPlay;
    }

    /* ----- the ribbon: touch or slide along it to pick a stop ----- */
    const rib = $('#glRib'), beads = Array.from(root.querySelectorAll('.gl-bead'));
    let ribDown = false, ribLast = -1;
    const ribIdx = e => { const r = rib.getBoundingClientRect(); return Math.round(clamp((e.clientX - r.left - 8) / Math.max(1, r.width - 16), 0, 1) * (n - 1)); };
    on(rib, 'pointerdown', e => { ribDown = true; try { rib.setPointerCapture(e.pointerId); } catch (x) { } ribLast = ribIdx(e); ui.hooks.pick(ribLast); });
    on(rib, 'pointermove', e => { if (!ribDown) return; const i = ribIdx(e); if (i !== ribLast) { ribLast = i; ui.hooks.pick(i); } });
    ['pointerup', 'pointercancel'].forEach(t => on(rib, t, () => { ribDown = false; }));
    on(rib, 'keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const i = clamp((ui.selId >= 0 ? ui.selId : Math.max(0, ui.curIdx)) + (e.key === 'ArrowRight' ? 1 : -1), 0, n - 1); ui.hooks.pick(i); } });

    /* ----- fingers and mouse on the globe ----- */
    const ptrs = new Map(); let moved = 0, downAt = 0, last = null, g2 = null, gs = null, lastTap = null, btnMode = 1;
    const two = () => { const p = [...ptrs.values()]; return { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), a: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x), cy: (p[0].y + p[1].y) / 2 }; };
    canvas.addEventListener('pointerdown', e => {
      try { canvas.setPointerCapture(e.pointerId); } catch (x) { }
      ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (e.pointerType === 'mouse') btnMode = (e.button === 2 || e.ctrlKey || e.shiftKey || e.altKey || e.metaKey) ? 2 : 1;
      if (ptrs.size === 1) { moved = 0; downAt = performance.now(); last = { t: downAt }; }
      else if (ptrs.size === 2) { moved = 99; g2 = two(); gs = { rot: 0, tilt: 0, armR: false, armT: false }; ui.dragging = true; }
    });
    canvas.addEventListener('pointermove', e => {
      const p = ptrs.get(e.pointerId); if (!p) return;
      if (ptrs.size === 1) {
        /* a finger wobbles a few pixels even when it is just tapping: only start dragging after a real move (and then carry on from where the finger first landed, so nothing is lost) */
        if (p.sx == null) { p.sx = p.x; p.sy = p.y; }
        const slop = e.pointerType === 'mouse' ? 3 : 9;
        if (!p.go) { if (Math.abs(e.clientX - p.sx) + Math.abs(e.clientY - p.sy) <= slop) { moved = Math.max(moved, Math.abs(e.clientX - p.sx) + Math.abs(e.clientY - p.sy)); return; } p.go = true; moved = 99; }
        const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
        if (moved > 3) {
          ui.dragging = true; const now = performance.now();
          if (btnMode === 2) ui.hooks.multi(1, dx * 0.011, -dy * 0.008); else ui.hooks.drag(dx, dy, now - last.t);
          last.t = now;
        }
      } else if (ptrs.size === 2 && g2) {
        p.x = e.clientX; p.y = e.clientY; const c = two();
        let da = c.a - g2.a; da = ((da + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        const dt = -(c.cy - g2.cy) * 0.008;
        gs.rot += da; gs.tilt += dt;
        if (!gs.armR && Math.abs(gs.rot) > 0.16) gs.armR = true;
        if (!gs.armT && Math.abs(gs.tilt) > 0.09) gs.armT = true;
        ui.hooks.multi(c.d > 0 ? g2.d / c.d : 1, gs.armR ? da : 0, gs.armT ? dt : 0);
        g2 = c;
      }
    });
    const up = e => {
      const had = ptrs.has(e.pointerId); ptrs.delete(e.pointerId);
      if (had && ptrs.size === 0) {
        const r = canvas.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, now = performance.now();
        if (moved < 8 && now - downAt < 450 && e.type === 'pointerup') {
          if (lastTap && now - lastTap.t < 330 && Math.hypot(x - lastTap.x, y - lastTap.y) < 34) { lastTap = null; ui.hooks.dtap(x, y); }
          else { lastTap = { t: now, x, y }; ui.hooks.tap(x, y); }
        }
        ui.dragging = false; btnMode = 1;
      }
      if (ptrs.size < 2) g2 = null;
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    /* on an iPhone the page must not scroll, bounce or pull-to-refresh while a finger is on the globe */
    canvas.addEventListener('touchmove', e => e.preventDefault(), { passive: false }); canvas.addEventListener('touchstart', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
    canvas.addEventListener('contextmenu', e => e.preventDefault());
    canvas.addEventListener('wheel', e => { e.preventDefault(); ui.hooks.zoom(Math.exp(clamp(e.deltaY, -240, 240) * 0.0016)); }, { passive: false });

    /* ----- sizing ----- */
    const bottomEl = $('#glBottom');
    const fit = () => { root.style.setProperty('--bh', bottomEl.offsetHeight + 'px'); ui.onResize && ui.onResize(); };
    let ro = null, bt = 0;
    if (window.ResizeObserver) { ro = new ResizeObserver(fit); ro.observe(root); ro.observe(bottomEl); }
    else { window.addEventListener('resize', fit); bt = setInterval(fit, 500); }
    window.addEventListener('orientationchange', fit);
    root.style.setProperty('--bh', bottomEl.offsetHeight + 'px');

    /* ----- a stop picked from the ribbon or the globe: one short line ----- */
    ui.selId = -1; ui.curIdx = -1;
    ui.showPick = (i, nowMs) => {
      const t = route.stopT[i];
      set('glPickT', names[i]); set('glPickS', i === homeIdx ? 'your city' : t <= nowMs ? 'visited' : fmtWhen(t));
      $('#glPick').classList.add('on'); ui.selId = i; beads.forEach((b, k) => b.classList.toggle('sel', k === i));
    };
    ui.closePick = () => { $('#glPick').classList.remove('on'); ui.selId = -1; beads.forEach(b => b.classList.remove('sel')); };

    /* ----- Ho ho ho ----- */
    let sayTimer = 0;
    ui.say = (pt, text) => {
      const e = $('#glSay'); e.textContent = text; e.style.transform = 'translate(' + Math.round(clamp(pt.x - 24, 8, root.clientWidth - 140)) + 'px,' + Math.round(clamp(pt.y - 96, 70, root.clientHeight - 120)) + 'px)';
      e.classList.add('on'); clearTimeout(sayTimer); sayTimer = setTimeout(() => e.classList.remove('on'), 2400);
    };
    /* true: the real sleigh (credit it); a text: the plain one is standing in, and this is the reason code; false: nothing yet */
    ui.setCredit = v => { set('glCr2', v === 'built' ? '' : v === true ? ' · Sleigh: Tribus Games (CC0)' : v ? ' · Plain sleigh (code: ' + v + ')' : ''); };

    /* ----- the words, a few times a second: a name, a countdown, your city in a few words ----- */
    ui.words = (Tm, st, idx, clock) => {
      const f = route.tFirst, l = route.tLast;
      let head, ic = 'sleigh', txt;
      if (Tm < f - LAUNCH) { head = 'North Pole'; txt = names[0] + ' · ' + etaFor(0, f - Tm); }
      else if (Tm < f) { head = 'North Pole'; ic = 'bell'; txt = 'Lift off · ' + etaFor(0, f - Tm); }
      else if (Tm >= l + HOME) { head = 'North Pole'; ic = 'star'; txt = 'All done'; }
      else if (Tm >= l) { head = 'Heading home'; txt = brief(l + HOME - Tm); }
      else {
        const i = Math.max(0, idx), here = i !== homeIdx && Tm - route.stopT[i] < 4 * 6e4;     /* never "he is here now" for your own zone */
        if (here) { head = names[i]; ic = 'gift'; txt = 'Now'; } else { head = names[i + 1]; txt = etaFor(i + 1, route.stopT[i + 1] - Tm); }
      }
      set('glHead', head); const hd = $('#glHead'); if (hd) hd.classList.toggle('long', head.length > 14); seticon('glNextIc', ic); set('glNextT', txt);
      /* your city: a rough idea of how far, then one calm line once he has been through */
      const yo = $('#glYou'), chip = st.homeChip || ''; yo.hidden = !chip;
      if (chip) { set('glYouT', chip); seticon('glYouIc', st.lvl >= 7 ? 'star' : 'home'); }
      set('glSoft', st.lvl >= 7 ? st.homeSub : '');
      /* ribbon */
      ui.curIdx = idx;
      const fi = Tm < f ? 0 : idx >= n - 1 ? n - 1 : idx + (Tm - route.stopT[idx]) / (route.stopT[idx + 1] - route.stopT[idx]), p = clamp(fi / (n - 1), 0, 1);
      $('#glDone').style.width = (p * 100).toFixed(2) + '%'; $('#glMark').style.left = 'calc(8px + (100% - 16px) * ' + p.toFixed(4) + ')';
      beads.forEach((b, k) => { b.classList.toggle('done', Tm >= f && k <= idx); b.classList.toggle('next', k === (Tm < f ? 0 : idx + 1) && Tm < l + 1); });
      if (!eve) {
        set('glClock', ' · ' + fmtWhen(Tm));
        if (!scrubbing) { const q = clamp((Tm - route.tStart) / (route.tEnd - route.tStart), 0, 1) * 10000; scrub.value = q; scrub.style.setProperty('--p', (q / 100) + '%'); }
        if (clock.ms >= route.tEnd - 1000 && playing) ui.setPlayUI(false);
      }
    };

    /* every frame: put the names where they belong and hide the ones that would crowd each other */
    ui.frame = o => {
      const { idx, Tm, project } = o, cand = [];
      const nearView = o.cam.dist < o.fit * 0.62;
      L.forEach(l => {
        project(l.v, l); const id = l.id; let pr = 0;
        if (!l.front) { l.want = false; return; }
        if (id === o.selected) pr = 100; else if (id === -5) pr = 70; else if (id === idx && Tm < route.tLast + HOME) pr = 90; else if (id === idx + 1 && Tm >= route.tFirst - LAUNCH) pr = 80; else if (id === -6) pr = o.S.y > 0.5 || nearView ? 60 : 0; else if (nearView) pr = 10 + (id >= 0 && id < idx ? 4 : 0);
        l.want = pr > 0; l.pr = pr;
        if (l.want) cand.push(l);
      });
      cand.sort((a, b) => b.pr - a.pr);
      const placed = [];
      cand.forEach(l => {
        const w = l.text.length * 8 + 10;
        if (l.id !== o.selected && Math.abs(l.x - o.santa.x) < 70 && l.y - o.santa.y > -50 && l.y - o.santa.y < 60) { l.want = false; return; }       /* not on top of the sleigh */
        if (placed.length > 6 || placed.some(p => Math.abs(p.x - l.x) < (p.w + w) / 2 && Math.abs(p.y - l.y) < 22)) { l.want = false; return; }
        placed.push({ x: l.x, y: l.y, w });
      });
      L.forEach(l => {
        const show = l.want && l.front; if (show !== l.shown) { l.el.style.display = show ? 'block' : 'none'; l.shown = show; }
        if (!show) return;
        const c = l.id === o.selected ? ' sel' : '', k = l.id === -5 ? ' home' : l.id === -6 ? ' pole' : l.id === idx && Tm < route.tLast + HOME ? ' cur' : l.id === idx + 1 && Tm >= route.tFirst - LAUNCH ? ' next' : l.id >= 0 && l.id < idx ? ' done' : '';
        const cn = 'gl-lb' + k + c; if (l.el.className !== cn) l.el.className = cn;
        l.el.style.transform = 'translate(' + Math.round(l.x) + 'px,' + Math.round(l.y) + 'px) translate(-50%,24%)';
      });
    };
    ui.ready = m => { ui.setMode(m); };
    ui.show = () => { root.classList.add('on'); };
    ui.destroy = () => {
      clearTimeout(sayTimer); clearTimeout(hintT); if (bt) clearInterval(bt); if (ro) ro.disconnect(); else window.removeEventListener('resize', fit); window.removeEventListener('orientationchange', fit);
      root.remove();
    };
    return ui;
  }

  /* ============================== the public door ============================== */
  A.globe = { mount, ok: true };

  /* a small test hook for this computer only */
  if (DEBUG) A.globe.debug = () => window.__glCtl;
})();
