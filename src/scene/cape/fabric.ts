import {
  Color,
  DataTexture,
  DoubleSide,
  FloatType,
  type Material,
  MeshDepthMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  RGBAFormat,
  type Texture,
  Vector4,
} from "three";
import type { Tier } from "../world";
import type { CapeSim } from "./sim";
import { BAND_LAYOUT, CUT } from "./textile";

export const MAX_CAPSULES = 16;

export const createUniforms = (sim: CapeSim, textile: Texture, bands: number) => {
  const cloth = new DataTexture(sim.out, sim.o.nx, sim.o.ny, RGBAFormat, FloatType);
  cloth.needsUpdate = true;
  return {
    uCloth: { value: cloth },
    uTextile: { value: textile },
    uWoven: { value: 0 },
    uTime: { value: 0 },
    uFlutter: { value: 0 },
    uPixel: { value: 1 / 900 },
    uGlow: { value: new Array<number>(bands).fill(0) },
    uQuiet: { value: 0 },
    /** How busy the visitor's hands are: the seams glow. */
    uStir: { value: 0 },
    uCapA: { value: Array.from({ length: MAX_CAPSULES }, () => new Vector4()) },
    uCapB: { value: Array.from({ length: MAX_CAPSULES }, () => new Vector4()) },
    uCaps: { value: 0 },
  };
};
export type CapeUniforms = ReturnType<typeof createUniforms>;

const EDGE = /* glsl */ `
uniform float uWoven;
/** Where the loom has got to in this column, as a fraction of the cape length. */
float edgeAt(float u) {
  float wander = .022 * sin(u * 9. + 1.3) + .013 * sin(u * 23. + 4.) + .007 * sin(u * 61.);
  float picks = .007 * fract(sin(floor(u * 70.) * 12.9898) * 43758.5453);
  return uWoven + (wander + picks) * smoothstep(1.06, .98, uWoven);
}`;

/** Cubic B-spline over the simulation grid, so a small grid renders as smooth dense cloth. */
const CLOTH = /* glsl */ `
uniform highp sampler2D uCloth;
struct Cloth { vec3 p, u, v; float fold; };
vec4 bw(float t) { float s = 1. - t; return vec4(s*s*s, 3.*t*t*t - 6.*t*t + 4., 3.*s*s*s - 6.*s*s + 4., t*t*t) / 6.; }
vec4 bd(float t) { float s = 1. - t; return vec4(-s*s, 3.*t*t - 4.*t, -3.*s*s + 4.*s, t*t) * .5; }
vec4 bc(float t) { return vec4(1. - t, 3.*t - 2., 1. - 3.*t, t); }
Cloth clothAt(vec2 at) {
  ivec2 hi = textureSize(uCloth, 0) - 1;
  vec2 g = clamp(at, 0., 1.) * vec2(hi), i = min(floor(g), vec2(hi) - 1.), f = g - i;
  vec4 wx = bw(f.x), wy = bw(f.y), dx = bd(f.x), dy = bd(f.y), cx = bc(f.x);
  Cloth c = Cloth(vec3(0.), vec3(0.), vec3(0.), 0.);
  vec3 bend = vec3(0.);
  for (int b = 0; b < 4; b++) for (int a = 0; a < 4; a++) {
    vec3 q = texelFetch(uCloth, clamp(ivec2(i) + ivec2(a - 1, b - 1), ivec2(0), hi), 0).xyz;
    c.p += q * wx[a] * wy[b];
    c.u += q * dx[a] * wy[b];
    c.v += q * wx[a] * dy[b];
    bend += q * cx[a] * wy[b];
  }
  c.fold = dot(bend, normalize(cross(c.v, c.u) + 1e-9)) / (dot(c.u, c.u) + 1e-7);
  return c;
}`;

/** How much sun gets past the body to this point: the hero's shadow falls on the glowing cloth. */
const SUN = /* glsl */ `
uniform vec4 uCapA[${MAX_CAPSULES}];
uniform vec4 uCapB[${MAX_CAPSULES}];
uniform int uCaps;
#if NUM_DIR_LIGHTS > 0
struct DirectionalLight { vec3 direction; vec3 color; };
uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
#endif
float sunAt(vec3 p) {
  float lit = 1.;
#if NUM_DIR_LIGHTS > 0
  vec3 l = normalize((vec4(directionalLights[0].direction, 0.) * viewMatrix).xyz);
  for (int i = 0; i < uCaps; i++) {
    vec3 a = uCapA[i].xyz, e = uCapB[i].xyz - a, w = p - a;
    float el = dot(e, l), ee = dot(e, e) + 1e-6, den = max(ee - el * el, 1e-5);
    float s = clamp((dot(w, e) - dot(w, l) * el) / den, 0., 1.);
    float t = max(dot(a + e * s - p, l), 0.);
    float d = distance(p + l * t, a + e * s), r = uCapA[i].w, soft = .02 + t * .1;
    lit *= smoothstep(r - soft, r + soft, d);
  }
#endif
  return lit;
}`;

const VARYINGS = /* glsl */ `
varying vec2 vAt;
varying vec3 vWeft, vWarp;
varying float vFold, vSun, vSeed, vCover;`;

const CAPE_VERTEX = /* glsl */ `
Cloth cloth = clothAt(vec2(uv.x, 1. - uv.y));
vAt = vec2(uv.x, 1. - uv.y);
vWeft = normalize((viewMatrix * vec4(cloth.u, 0.)).xyz);
vWarp = normalize((viewMatrix * vec4(cloth.v, 0.)).xyz);
vFold = cloth.fold;
vSun = sunAt(cloth.p);
vSeed = 0.;
vCover = 1.;
vec3 objectNormal = normalize(cross(cloth.v, cloth.u));`;

/** Loose warp: one flowing sheet of fine separate threads that wander apart and taper to nothing. */
const THREAD_VERTEX = /* glsl */ `
float along = position.y;
float start = edgeAt(aThread.x) - .02;
float tip = aThread.z * mix(1.08, 1., smoothstep(.76, .97, uWoven)) - .4 * pow(abs(aThread.x * 2. - 1.), 9.);
float reach = max(tip - start, 0.) * step(start + .03, tip);
float at = start + reach * along;
float free = max(at - start, 0.) * ${CUT.length.toFixed(3)};
float phase = aThread.y * 40.;
float column = clamp(aThread.x + (aThread.y - .5) * .03 * smoothstep(0., .6, free), .003, .997);
Cloth cloth = clothAt(vec2(column, at));
cloth.p += normalize(cloth.v) * max(at - 1., 0.) * ${CUT.length.toFixed(3)};
vec3 side = normalize(cross(normalize(cloth.v), normalize(cameraPosition - cloth.p)) + 1e-6);
vec3 face = normalize(cross(side, normalize(cloth.v)));
float swell = aThread.x * 11. - uTime * 2.;
cloth.p += (side * sin(free * 4. + swell) * .6 + face * sin(free * 3.1 + swell * 1.3)) * free * free * (.015 + .06 * uFlutter);
cloth.p += (side * sin(free * 6. + phase - uTime * 2.7) + face * sin(free * 5. + phase * 2.3 - uTime * 2.1))
  * free * (.006 + .014 * uFlutter);
cloth.p.y = max(cloth.p.y, .02);
float depth = max(-(viewMatrix * vec4(cloth.p, 1.)).z, .1);
float want = mix(.0012, .00035, along);
float half_ = max(want, uPixel * depth * .5);
cloth.p += side * position.x * half_;
vAt = vec2(aThread.x, at);
vCover = clamp(want / half_, 0., 1.) * smoothstep(1., .55, along);
vWeft = normalize((viewMatrix * vec4(side, 0.)).xyz);
vWarp = normalize((viewMatrix * vec4(cloth.v, 0.)).xyz);
vFold = 0.;
vSun = sunAt(cloth.p);
vSeed = aThread.y;
vec3 objectNormal = normalize(face + side * position.x * .7);`;

const SURFACE_PARS = /* glsl */ `
${VARYINGS}
${EDGE}
uniform sampler2D uTextile;
uniform float uGlow[BANDS];
uniform float uQuiet, uStir, uTime;
const vec3 CRIMSON = vec3(.40, .006, .022);
const vec3 SHADE = vec3(.085, .002, .010);
const vec3 GOLD = vec3(.96, .57, .19);
float gold = 0., litThread = 0., relief = 1.;
vec2 bump = vec2(0.);
float hash1(float n) { return fract(sin(n * 78.233) * 43758.5453); }`;

const CAPE_COLOR = /* glsl */ `
float under = edgeAt(vAt.x) - vAt.y;
if (under < 0.) discard;
float across = (vAt.x - .5) * mix(${CUT.topWidth.toFixed(3)}, ${CUT.hemWidth.toFixed(3)}, vAt.y);
vec2 m = vec2(across, vAt.y * ${CUT.length.toFixed(3)});
vec2 page = vec2(across / ${CUT.hemWidth.toFixed(3)} + .5, vAt.y);
float px = max(length(dFdx(m)), length(dFdy(m)));

if (under * ${CUT.length.toFixed(3)} < hash1(floor(m.x / .0028)) * .022) discard;

vec2 yarn = m / .0016, cell = fract(yarn) - .5, id = floor(yarn);
float seeYarn = 1. - smoothstep(.22, .6, px / .0016), seeWale = 1. - smoothstep(.16, .42, px / .0052);
float over = step(.5, fract((id.x + id.y) * .25));
float wale = (m.x + m.y) / .0052 * 6.28318;
bump = mix(vec2(cell.x * 1.5, sin(cell.y * 6.28318) * .3), vec2(sin(cell.x * 6.28318) * .3, cell.y * 1.5), over) * seeYarn * .7
     + vec2(cos(wale)) * .09 * seeWale;
relief = mix(1., .92 + .08 * sin(wale), seeWale) * mix(1., 1.18 - 1.3 * dot(cell, cell), seeYarn);

float slub = .5 * hash1(floor(m.y / .0032)) * (1. - smoothstep(.0012, .0032, px))
           + .5 * (.5 + .5 * sin(m.y * 31. + 2. * sin(m.x * 3.)) * sin(m.x * 5.3 + m.y * 2.));
diffuseColor.rgb = CRIMSON * (.84 + .3 * slub);

vec2 stitch = texture2D(uTextile, page).rg;
float bandAt = (vAt.y - ${BAND_LAYOUT.top.toFixed(5)}) / ${BAND_LAYOUT.height.toFixed(5)};
int band = clamp(int(floor(bandAt)), 0, BANDS - 1);
float glow = bandAt > 0. && bandAt < float(BANDS) ? uGlow[band] : 0.;
float quiet = uQuiet * (1. - glow);
float outside = gl_FrontFacing ? 1. : 0.;
gold = stitch.r * mix(.12, 1., outside);
litThread = glow * outside * (stitch.r + stitch.g * .35);
if (uStir > 0.) {
  /* Light runs up the side seams and the working edge, towards his shoulders, and soaks a little into the cloth. */
  float selvage = (.5 - abs(vAt.x - .5)) * mix(${CUT.topWidth.toFixed(3)}, ${CUT.hemWidth.toFixed(3)}, vAt.y);
  float seam = min(selvage, under * ${CUT.length.toFixed(3)});
  float line = 1. - smoothstep(.003, .006 + px, abs(seam - .014));
  float run = .55 + .45 * sin(vAt.y * 16. + uTime * 7.);
  litThread += uStir * run * (line * 1.3 + .3 * exp(-seam * 26.)) * mix(.5, 1., outside) + uStir * stitch.r * outside * .22;
}
diffuseColor.rgb = mix(diffuseColor.rgb, SHADE, stitch.g * .82 * outside);
#ifdef RAISED
{
  float e = max(.0011, px * .7);
  vec2 d = vec2(e / ${CUT.hemWidth.toFixed(3)}, e / ${CUT.length.toFixed(3)});
  vec2 up = texture2D(uTextile, page + vec2(d.x, 0.)).rg - texture2D(uTextile, page - vec2(d.x, 0.)).rg;
  vec2 dn = texture2D(uTextile, page + vec2(0., d.y)).rg - texture2D(uTextile, page - vec2(0., d.y)).rg;
  float near = 1. - smoothstep(.0018, .005, px);
  bump += vec2(up.x + up.y * .6, dn.x + dn.y * .6) * 1.3 * near * outside;
  float strand = (m.x * .5 + m.y) / .0013 * 6.28318;
  bump += vec2(.25, .5) * cos(strand) * gold * (1. - smoothstep(.2, .5, px / .0013));
}
#endif
/* Far away the letters average into the cloth, so the gold is lifted to keep the bands visible. */
gold = min(gold * (1. + 1.6 * smoothstep(.0055, .009, px)), 1.);
diffuseColor.rgb = mix(diffuseColor.rgb, GOLD, gold * (1. - .25 * quiet));
diffuseColor.rgb *= relief * (1. - .28 * quiet) * mix(.62, 1., outside);
gold *= 1. - .25 * quiet;`;

const THREAD_COLOR = /* glsl */ `
gold = step(.88, vSeed);
diffuseColor.rgb = mix(CRIMSON * (.45 + .6 * hash1(vSeed * 91.)), GOLD, gold);
/* Faint ends leave no depth behind, or the lens would focus on nothing. */
if (vCover < .3) discard;
diffuseColor.a = vCover;
`;

const BUMP = /* glsl */ `
normal = normalize(normal + (vWeft * bump.x + vWarp * bump.y) * faceDirection);`;

const LIGHT_END = /* glsl */ `
float valley = smoothstep(13., -6., vFold * faceDirection);
/* Hemisphere light alone is flat, so folds and stitches also shade towards the open sky, up and to the left. */
float open = clamp(.62 + .5 * dot(normal, normalize(vec3(-.6, .5, .45))), .2, 1.15);
float cavity = mix(.2, 1., valley) * open * 1.12;
#if NUM_DIR_LIGHTS > 0
for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
  vec3 l = directionalLights[i].direction;
  float behind = max(-dot(normal, l), 0.);
  float halo = pow(max(dot(-geometryViewDir, l), 0.), 4.);
  vec3 through = mix(vec3(.34, .004, .016), vec3(1.1, .50, .08), gold * .7) * (1. - gold * GOLD_BLOCKS);
  reflectedLight.directDiffuse += through * mix(directionalLights[i].color, vec3(luminance(directionalLights[i].color)), .6)
    * behind * (.2 + .75 * halo) * mix(.2, 1., valley) * (i == 0 ? vSun : 1.) * relief * TRANSLUCENCY;
}
#endif
reflectedLight.indirectDiffuse *= cavity;
reflectedLight.directDiffuse *= mix(.62, 1., valley);
reflectedLight.directSpecular *= mix(.4, 1., valley);
#ifdef USE_SHEEN
sheenSpecularDirect *= mix(.4, 1., valley);
sheenSpecularIndirect *= cavity;
#endif
totalEmissiveRadiance += vec3(1., .56, .12) * litThread * 1.5;`;

/** Low sun is orange and film tone mapping bends bright red the same way. Dye wins over both. */
const DYE = /* glsl */ `
float red = outgoingLight.r / (1. + .5 * outgoingLight.r);
outgoingLight = mix(vec3(red, min(outgoingLight.g, red * .035), clamp(outgoingLight.b, red * .09, red * .2)), outgoingLight, max(smoothstep(.12, .6, gold), litThread));
#include <opaque_fragment>`;

interface Surface {
  kind: "cape" | "threads";
  tier: Tier;
  uniforms: CapeUniforms;
}

function hook(material: Material, { kind, tier, uniforms }: Surface) {
  const cape = kind === "cape";
  material.customProgramCacheKey = () => `cape-${kind}-${tier}-${material.type}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    const defines = `#define TRANSLUCENCY ${cape ? "1." : ".55"}\n#define GOLD_BLOCKS ${cape ? ".75" : "0."}\n#define BANDS ${uniforms.uGlow.value.length}\n${tier === "full" && cape ? "#define RAISED\n" : ""}`;
    const pars = cape ? "" : "attribute vec3 aThread;\nuniform float uTime, uFlutter, uPixel;\n";
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\n${defines}${pars}${VARYINGS}\n${EDGE}\n${CLOTH}\n${SUN}`)
      .replace("#include <beginnormal_vertex>", cape ? CAPE_VERTEX : THREAD_VERTEX)
      .replace("#include <begin_vertex>", "vec3 transformed = cloth.p;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${defines}${SURFACE_PARS}`)
      .replace("#include <color_fragment>", cape ? CAPE_COLOR : THREAD_COLOR)
      .replace(
        "#include <metalnessmap_fragment>",
        "#include <metalnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .42, gold);\nmetalnessFactor = .2 * gold;",
      )
      .replace("#include <normal_fragment_maps>", BUMP)
      .replace(
        "#include <lights_physical_fragment>",
        "#include <lights_physical_fragment>\n#ifdef USE_SHEEN\nmaterial.sheenColor *= 1. - .8 * gold;\n#endif",
      )
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>\n${LIGHT_END}`)
      .replace("#include <opaque_fragment>", DYE);
  };
}

export function createFabric(surface: Surface): MeshStandardMaterial {
  const loose = surface.kind === "threads";
  const base = { side: DoubleSide, roughness: 0.82, transparent: loose };
  const material =
    surface.tier === "full" && surface.kind === "cape"
      ? new MeshPhysicalMaterial({
          ...base,
          sheen: 1,
          sheenColor: new Color(0.62, 0.075, 0.085),
          sheenRoughness: 0.42,
          specularIntensity: 0.5,
        })
      : new MeshStandardMaterial(base);
  hook(material, surface);
  return material;
}

/** Shadow pass for the cape: same cloth, same working edge. */
export function createShadowFabric(uniforms: CapeUniforms): MeshDepthMaterial {
  const material = new MeshDepthMaterial({ side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vAt;\n${CLOTH}`)
      .replace("#include <begin_vertex>", "vAt = vec2(uv.x, 1. - uv.y);\nvec3 transformed = clothAt(vAt).p;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying vec2 vAt;\n${EDGE}`)
      .replace("#include <map_fragment>", "if (vAt.y > edgeAt(vAt.x)) discard;");
  };
  return material;
}
