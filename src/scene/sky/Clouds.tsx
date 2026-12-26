import {
  DoubleSide,
  Group,
  HalfFloatType,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Matrix4,
  Mesh,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
} from "three";
import type { SceneProps } from "../world";
import { createAir, sampleAir } from "./air";
import { bakePuffs, bakeShape, bakeStreaks, bakeTowers, CLOUD_SPAN, SEA_LEVEL, TOWER_BAND } from "./bake";
import { createEmblemGlow, EMBLEM, ignition } from "./emblem";
import { createSkyMap, SCREEN_VERT, SKY_GLSL } from "./glsl";
import { createScreen, premultiplied, RigMount, type CreateRig } from "./rig";

const MARCH = /* glsl */ `
in vec2 vUv;
in vec3 vRay;
uniform sampler3D uPuffs, uTowers;
uniform sampler2D uShape, uEmblem;
uniform vec3 uLight, uCloudSun, uCloudSky, uCloudGround;
uniform float uTime, uFrame, uNight, uFlare, uSewn;
${SKY_GLSL}
const float SEA = ${SEA_LEVEL.toFixed(1)}, SPAN = ${CLOUD_SPAN.toFixed(1)}, FAR = 660.0;
const vec3 BANK = vec3(${EMBLEM.x.toFixed(1)}, ${EMBLEM.y.toFixed(1)}, ${(EMBLEM.z - 3).toFixed(1)});
const vec3 BANK_SIZE = vec3(20.0, 9.6, 5.5);

/** x: signed distance to the smooth cloud body (m), y: billow size (m), z: 0 for the sea, 1 for a tower. */
vec3 body(vec3 p, float lod) {
  vec4 s = textureLod(uShape, p.xz / SPAN + 0.5, lod);
  vec3 b = vec3((p.y - s.x) * s.y, 2.6, 0.0);
  if (dot(p.xz, p.xz) > 12000.0) {
    vec3 at = vec3(p.x / SPAN + 0.5, (p.y - ${TOWER_BAND.from.toFixed(1)}) / ${(TOWER_BAND.to - TOWER_BAND.from).toFixed(1)}, p.z / SPAN + 0.5);
    float tower = textureLod(uTowers, at, 0.0).r;
    float share = clamp(0.5 + 0.5 * (b.x - tower) / 14.0, 0.0, 1.0);
    b = vec3(mix(b.x, tower, share) - share * (1.0 - share) * 14.0, mix(2.6, 8.0, share), share);
  }
  if (uNight > 0.02) {
    vec3 q = (p - vec3(BANK.x, mix(SEA - 9.0, BANK.y, uNight), BANK.z)) / BANK_SIZE;
    float bank = (length(q) - 1.0) * 5.5;
    if (bank < b.x) b = vec3(bank, 3.2, 0.14);
  }
  return b;
}
const float FINE = 1.0 / 26.0, COARSE = 1.0 / 76.0;
vec4 billows(vec3 p, float lod, float share) {
  if (share < 0.02) return textureLod(uPuffs, p * FINE, lod);
  vec4 coarse = textureLod(uPuffs, p * COARSE, max(lod - 1.5, 0.0));
  return share > 0.98 ? coarse : mix(textureLod(uPuffs, p * FINE, lod), coarse, share);
}
float depthIn(vec3 p, vec3 b, float lod, bool fine) {
  vec3 wind = vec3(uTime * 0.35, -uTime * 0.1, uTime * 0.08);
  float d = (billows(p + wind, lod, b.z).r - 0.62) * 3.4 * b.y - b.x;
  if (fine && d > -b.y * 0.5) {
    d -= (1.0 - billows((p + wind * 1.7) * 2.9, lod + 1.0, b.z).g) * b.y * 0.85;
    if (lod < 3.0) d -= (1.0 - billows((p.zxy + wind * 2.3) * 8.3, lod + 2.0, b.z).g) * b.y * 0.32 * (1.0 - lod / 3.0);
  }
  return d;
}

/** How much light turns towards the eye. Averages to 1 over all directions. */
float lobe(float mu, float g) { return (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * mu, 1.5); }

void main() {
  vec3 d = normalize(vRay), ro = cameraPosition;
  float jitter = fract(dither(gl_FragCoord.xy) + uFrame * 0.61803399);
  float t = d.y < 0.0 ? clamp((SEA + 9.0 - ro.y) / d.y, 6.0, 24.0) : 24.0;
  vec3 light = normalize(vec3(uLight.x, max(uLight.y, 0.26), uLight.z));
  float mu = dot(d, light) * 0.5 + 0.5;
  float facing = dot(d, normalize(uLight));
  vec3 phases = vec3(
    mix(lobe(facing, 0.8), lobe(facing, -0.25), 0.45),
    mix(lobe(facing, 0.4), lobe(facing, -0.12), 0.45),
    1.0);
  vec3 air = clearSky(normalize(vec3(d.x, max(d.y, 0.004), d.z)));
  vec3 sum = vec3(0.0);
  float through = 1.0;
  t += jitter * (0.8 + t * 0.03);

  for (int i = 0; i < STEPS; i++) {
    vec3 p = ro + d * t;
    if (t > FAR || (d.y > 0.0 && p.y > 128.0) || through < 0.03) break;
    float lod = clamp(log2(t * 0.013), 0.0, 4.0);
    vec3 b = body(p, max(lod - 1.0, 0.0));
    float stride = (0.32 + t * DETAIL) * (0.6 + 0.8 * jitter);
    if (b.x > b.y * 1.4) {
      t += clamp((b.x - b.y * 1.3) * (b.z > 0.01 ? 0.75 : 0.8 + t * 0.005), stride, 4.0 + t * 0.13);
      continue;
    }
    float depth = depthIn(p, b, lod, true);
    if (depth > 0.0) {
      float soft = b.y * 0.2;
      float density = min(depth / soft, 1.0) * 2.4 / b.y;
      float alpha = 1.0 - exp(-density * stride * 1.6);

      float shadow = 0.0, reach = b.y * 0.3, last = 0.0;
      for (int k = 0; k < TAPS; k++) {
        vec3 q = p + light * reach;
        shadow += clamp(depthIn(q, body(q, lod), lod + 0.5, false) / soft, 0.0, 1.0) * (reach - last);
        last = reach;
        reach *= 2.3;
      }
      float shade = textureLod(uShape, (p.xz + light.xz * 30.0) / SPAN + 0.5, 0.0).z;
      float tau = shadow * 2.6 / b.y + (1.0 - max(shade, b.z)) * 1.1;
      float open = exp(-max(depth, 0.0) / (b.y * 0.8));
      float crown = smoothstep(-1.5, 0.9, b.x / b.y);
      /* Light that bounced once, twice, three times: each pass is dimmer, less directed and reaches deeper. */
      vec3 passes = vec3(exp(-tau), 0.55 * exp(-tau * 0.32), 0.3 * exp(-tau * 0.09));
      float direct = dot(passes, phases);
      /* Thin edges facing away from the sun send little light back, which draws the dark creases. */
      float crease = mix(1.0, 1.0 - 0.75 * exp(-tau * 2.2 - depth / soft * 0.8), 0.6 * (1.0 - mu));
      vec3 c = uCloudSun * direct * crease;
      c += mix(uCloudGround, uCloudSky, crown) * (0.35 + 0.65 * open) * (0.4 + 0.6 * crown);

      if (uSewn > 0.0) {
        vec3 r = p - vec3(BANK.xy, BANK.z + 3.0);
        vec2 e = (ro.xy + d.xy * ((BANK.z + 3.0 - ro.z) / d.z) - BANK.xy) / ${(EMBLEM.half * 2.5).toFixed(2)} + 0.5;
        float mark = texture(uEmblem, e).r * smoothstep(0.0, 0.08, e.y) * smoothstep(12.0, 3.0, abs(r.z));
        float grain = 0.2 + 0.9 * crown + 0.35 * open;
        vec3 gold = vec3(1.0, 0.55, 0.2);
        c += gold * uFlare * grain * (mark * 0.62 + 0.24 * exp(-dot(r, r) / 110.0) + 0.17 * exp(-dot(r, r) / 480.0));
        c += gold * uSewn * mark * 0.05;
        c += gold * uFlare * grain * 0.3 * exp(-length(p - vec3(-7.0, SEA, -22.0)) / 11.0);
      }

      float haze = 1.0 - exp(-pow(t / 400.0, 1.4));
      c = mix(c, air, haze);
      sum += through * alpha * c;
      through *= 1.0 - alpha;
      t += stride;
    } else {
      t += max(stride, min(-depth * 0.5, t * 0.06));
    }
  }
  if (d.y < 0.0) {
    float floorIn = smoothstep(0.0, -0.012, d.y);
    sum += through * floorIn * mix(uCloudSun * 0.35 + uCloudSky * 0.8, air, 1.0 - exp(-pow(SEA / d.y / 400.0, 1.4)));
    through *= 1.0 - floorIn;
  }
  gl_FragColor = vec4(sum, 1.0 - through);
}`;

/** Blends the jittered march into last frame's result, so few steps read as smooth volume. */
const SETTLE = /* glsl */ `
in vec2 vUv;
in vec3 vRay;
uniform sampler2D uFresh, uPast;
uniform mat4 uPastView;
uniform float uKeep;
void main() {
  vec4 now = texture(uFresh, vUv);
  ivec2 at = ivec2(gl_FragCoord.xy), edge = textureSize(uFresh, 0) - 1;
  vec4 lo = now, hi = now;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec4 s = texelFetch(uFresh, clamp(at + ivec2(x, y), ivec2(0), edge), 0);
    lo = min(lo, s);
    hi = max(hi, s);
  }
  vec3 d = normalize(vRay);
  float far = d.y < -0.01 ? min((${SEA_LEVEL.toFixed(1)} - cameraPosition.y) / d.y, 200.0) : 200.0;
  vec4 was = uPastView * vec4(cameraPosition + d * far, 1.0);
  vec2 uv = was.xy / was.w * 0.5 + 0.5;
  bool seen = was.w > 0.0 && all(greaterThan(uv, vec2(0.0))) && all(lessThan(uv, vec2(1.0)));
  vec4 slack = (hi - lo) * 0.5 + 0.01;
  gl_FragColor = seen ? mix(now, clamp(texture(uPast, uv), lo - slack, hi + slack), uKeep) : now;
}`;

const SHOW = /* glsl */ `
in vec2 vUv;
uniform sampler2D uClouds;
uniform vec2 uTexel;
float grain(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))) - 0.5; }
void main() {
  vec4 c = texture(uClouds, vUv) * 0.36;
  c += texture(uClouds, vUv + uTexel * vec2(0.7, 0.3)) * 0.16;
  c += texture(uClouds, vUv + uTexel * vec2(-0.3, 0.7)) * 0.16;
  c += texture(uClouds, vUv + uTexel * vec2(-0.7, -0.3)) * 0.16;
  c += texture(uClouds, vUv + uTexel * vec2(0.3, -0.7)) * 0.16;
  gl_FragColor = vec4(c.rgb / max(c.a, 1e-3), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += grain(gl_FragCoord.xy) / 255.0;
  gl_FragColor = vec4(gl_FragColor.rgb * c.a, c.a);
}`;

const WISP_VERT = /* glsl */ `
in vec4 place;
in vec2 shape;
uniform float uTime;
out vec2 vAt;
out float vSeed, vFade;
void main() {
  vec3 centre = place.xyz;
  centre.x = mod(centre.x + uTime * shape.y + 16.0, 32.0) - 16.0;
  vec4 view = viewMatrix * vec4(centre, 1.0);
  view.xy += position.xy * vec2(place.w, place.w * shape.x);
  vAt = position.xy * 2.0;
  vSeed = place.z * 0.37 + place.w;
  vFade = smoothstep(16.0, 10.0, abs(centre.x)) * smoothstep(1.5, 5.0, -view.z);
  gl_Position = projectionMatrix * view;
}`;
const WISP_FRAG = /* glsl */ `
in vec2 vAt;
in float vSeed, vFade;
uniform sampler2D uStreaks;
uniform vec3 uCloudSun, uCloudSky;
uniform float uTime;
void main() {
  vec2 q = vAt * vec2(0.075, 0.05) + vSeed;
  float bend = texture(uStreaks, q + uTime * 0.002).r - 0.5;
  float n = texture(uStreaks, q * vec2(1.0, 1.7) + bend * 0.16 - uTime * 0.003).r;
  float body = max(1.0 - dot(vAt, vAt), 0.0);
  float a = smoothstep(0.36, 0.86, n + body * 0.3 - 0.1) * body * body * vFade * 0.42;
  gl_FragColor = vec4(uCloudSky * 0.9 + uCloudSun * mix(0.25, 0.7, smoothstep(0.35, 0.7, n + vAt.y * 0.12)), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a);
}`;
/** x, y, z, width, then height ratio and drift speed (m/s). */
const WISPS = [
  [-9, -1.6, -8, 9, 0.24, 0.22],
  [4, -2.4, -5, 8, 0.22, 0.3],
  [10, -0.4, -14, 13, 0.2, 0.26],
  [-3, -3.2, -12, 12, 0.26, 0.2],
];

const createClouds: CreateRig = (gl, tier) => {
  const full = tier === "full";
  const air = createAir();
  const puffs = bakePuffs(gl, full ? 96 : 64);
  const towers = bakeTowers(gl);
  const shape = bakeShape(gl, full ? 1024 : 512);
  const streaks = bakeStreaks(gl);
  const emblem = createEmblemGlow();
  const map = createSkyMap();
  const target = () => new WebGLRenderTarget(1, 1, { type: HalfFloatType, depthBuffer: false });
  const fresh = target();
  let past = target();
  let next = target();

  const tones = {
    uCloudSun: { value: air.cloudSun },
    uCloudSky: { value: air.cloudSky },
    uCloudGround: { value: air.cloudGround },
    uTime: { value: 0 },
  };
  const march = new ShaderMaterial({
    vertexShader: SCREEN_VERT,
    fragmentShader: MARCH,
    depthTest: false,
    depthWrite: false,
    defines: full ? { STEPS: 72, TAPS: 4, DETAIL: "0.017" } : { STEPS: 46, TAPS: 2, DETAIL: "0.028" },
    uniforms: {
      uSky: map.uniform,
      uSun: { value: air.sun },
      ...tones,
      uLight: { value: air.light },
      uPuffs: { value: puffs.texture },
      uTowers: { value: towers.texture },
      uShape: { value: shape.texture },
      uEmblem: { value: emblem },
      uFrame: { value: 0 },
      uNight: { value: 0 },
      uFlare: { value: 0 },
      uSewn: { value: 0 },
    },
  });
  const settle = new ShaderMaterial({
    vertexShader: SCREEN_VERT,
    fragmentShader: SETTLE,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uFresh: { value: fresh.texture },
      uPast: { value: past.texture },
      uPastView: { value: new Matrix4() },
      uKeep: { value: 0 },
    },
  });
  const show = new ShaderMaterial({
    vertexShader: SCREEN_VERT,
    fragmentShader: SHOW,
    depthWrite: false,
    ...premultiplied,
    uniforms: { uClouds: { value: next.texture }, uTexel: { value: new Vector2() } },
  });
  const marchScreen = createScreen(march);
  const settleScreen = createScreen(settle);
  const showScreen = createScreen(show);
  showScreen.renderOrder = 11;
  const marchScene = new Scene().add(marchScreen);
  const settleScene = new Scene().add(settleScreen);

  const quad = new PlaneGeometry();
  const wispShape = new InstancedBufferGeometry();
  wispShape.index = quad.index;
  wispShape.setAttribute("position", quad.getAttribute("position"));
  wispShape.setAttribute("place", new InstancedBufferAttribute(new Float32Array(WISPS.flatMap((w) => w.slice(0, 4))), 4));
  wispShape.setAttribute("shape", new InstancedBufferAttribute(new Float32Array(WISPS.flatMap((w) => w.slice(4))), 2));
  wispShape.instanceCount = WISPS.length;
  const wispPaint = new ShaderMaterial({
    vertexShader: WISP_VERT,
    fragmentShader: WISP_FRAG,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    ...premultiplied,
    uniforms: { ...tones, uStreaks: { value: streaks.texture } },
  });
  const wisps = new Mesh(wispShape, wispPaint);
  wisps.frustumCulled = false;

  const budget = full ? 480_000 : 110_000;
  const screen = new Vector2();
  const drawn = new Vector2();

  const resize = () => {
    gl.getDrawingBufferSize(screen);
    if (screen.equals(drawn)) return;
    drawn.copy(screen);
    const scale = Math.min(Math.sqrt(budget / (screen.x * screen.y)), 0.6);
    const w = Math.max(Math.round(screen.x * scale), 1);
    const h = Math.max(Math.round(screen.y * scale), 1);
    for (const t of [fresh, past, next]) t.setSize(w, h);
    show.uniforms.uTexel.value.set(1 / w, 1 / h);
    settle.uniforms.uKeep.value = 0;
  };

  return {
    object: new Group().add(showScreen, wisps),
    update(world, camera) {
      sampleAir(world.day, air);
      const { sewn, flare } = ignition(world.signal);
      march.uniforms.uTime.value = world.time;
      march.uniforms.uFrame.value = (march.uniforms.uFrame.value + 1) % 64;
      march.uniforms.uNight.value = air.night;
      march.uniforms.uFlare.value = flare * air.night;
      march.uniforms.uSewn.value = sewn * air.night;
      map.update(gl, camera, air);
      resize();
      camera.updateMatrixWorld();

      const before = gl.getRenderTarget();
      gl.setRenderTarget(fresh);
      gl.render(marchScene, camera);
      settle.uniforms.uPast.value = past.texture;
      gl.setRenderTarget(next);
      gl.render(settleScene, camera);
      gl.setRenderTarget(before);

      show.uniforms.uClouds.value = next.texture;
      settle.uniforms.uPastView.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      settle.uniforms.uKeep.value = 0.9;
      [past, next] = [next, past];
    },
    dispose() {
      for (const t of [map, puffs, towers, shape, streaks, emblem, fresh, past, next, march, settle, show, quad, wispShape, wispPaint]) t.dispose();
      for (const s of [marchScreen, settleScreen, showScreen]) s.geometry.dispose();
    },
  };
};

export const Clouds = ({ world }: SceneProps) => <RigMount world={world} create={createClouds} />;
