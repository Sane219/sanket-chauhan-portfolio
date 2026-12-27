import { DoubleSide, type Material, MeshPhysicalMaterial, MeshStandardMaterial, type MeshStandardMaterialParameters, type WebGLProgramParametersWithUniforms } from "three";
import type { Tier } from "../world";

type Patch = [chunk: string, code: string];

/** Adds GLSL after named three.js chunks. */
function patch(material: Material, key: string, vertex: Patch[], fragment: Patch[], uniforms: Record<string, { value: number }> = {}) {
  const apply = (source: string, patches: Patch[]) =>
    patches.reduce((glsl, [chunk, code]) => glsl.replace(`#include <${chunk}>`, `#include <${chunk}>\n${code}`), source);
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = apply(shader.vertexShader, vertex);
    shader.fragmentShader = apply(shader.fragmentShader, fragment);
  };
  material.customProgramCacheKey = () => key;
}

/** Bends the normal by a height in metres, using screen derivatives. */
const RELIEF = /* glsl */ `
vec3 relief(vec3 p, vec3 n, float h) {
  vec3 dx = dFdx(p), dy = dFdy(p);
  vec3 r1 = cross(dy, n), r2 = cross(n, dx);
  float det = dot(dx, r1);
  return normalize(abs(det) * n - sign(det) * (dFdx(h) * r1 + dFdy(h) * r2));
}
/** Rest-space surface coordinates: x runs along the limb, y around it. */
vec2 grain(vec3 p) {
  return abs(p.x) > 0.2 && p.y > 1.3 ? vec2(p.x, atan(p.y - 1.44, p.z + 0.07) * 0.0621) : vec2(p.y, p.x + p.z);
}
/** Diagonal woven rib. Fades out before it can shimmer. */
float ribs(vec2 g, float pitch) {
  vec2 k = vec2(g.x + g.y, g.x - g.y) * 6.2831853 / pitch;
  float fade = 1.0 - smoothstep(0.9, 2.4, max(fwidth(k.x), fwidth(k.y)));
  return max(sin(k.x), sin(k.y) * 0.7) * fade;
}
float mottle(vec3 p) {
  return sin(p.x * 31.0 + sin(p.y * 23.0) * 2.0) * sin(p.y * 27.0 + sin(p.z * 37.0) * 2.0) * sin(p.z * 29.0 + p.x * 11.0);
}`;

/** The sun behind him catches the nap of the cloth. Follows every directional light, so it follows the day. */
const RIM: Patch = ["lights_fragment_end", /* glsl */ `
#if NUM_DIR_LIGHTS > 0
{
  vec3 view = normalize(vViewPosition);
  // Skinned normals lag on the shoulders where the arm hangs, so the true face has a say.
  vec3 flatNormal = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));
  float edge = 1.0 - smoothstep(0.2, 0.86, min(dot(normal, view), abs(dot(flatNormal, view))));
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) {
    vec3 sun = directionalLights[i].direction;
    float behind = saturate(-dot(view, sun) * 0.7 + 0.3);
    float facing = smoothstep(-0.4, 0.3, dot(normal, sun));
    reflectedLight.directDiffuse += directionalLights[i].color * (diffuseColor.rgb * 1.7 + 0.15 * pow2(1.0 - metalnessFactor)) * edge * behind * facing;
  }
}
#endif`];

/** Thread and hair are thinner than a pixel: hold their glints below the bloom, in their own hue. */
const glint = (most: string): Patch => ["opaque_fragment", `gl_FragColor.rgb *= min(1.0, ${most} / max(max(gl_FragColor.r, gl_FragColor.g), max(gl_FragColor.b, 1e-4)));`];
const GLINT = glint("0.95");

const REST_VERTEX: Patch[] = [
  ["common", "attribute vec3 aRest;\nvarying vec3 vRest;"],
  ["begin_vertex", "vRest = aRest;"],
];

/** Cloth and skin differ in sheen, which only the full tier pays for. */
const surface = (tier: Tier, parameters: MeshStandardMaterialParameters) =>
  tier === "full"
    ? new MeshPhysicalMaterial({ ...parameters, sheen: 0.22, sheenRoughness: 0.42, sheenColor: "#5c5a80" })
    : new MeshStandardMaterial(parameters);

export function suitMaterial(tier: Tier): MeshStandardMaterial {
  const m = surface(tier, { vertexColors: true, roughness: 1, metalness: 1 });
  const detail = tier === "full";
  patch(
    m, `hero-suit-${tier}`,
    [...REST_VERTEX, ["common", "attribute vec4 aFabric;\nvarying vec4 vFabric;"], ["begin_vertex", "vFabric = aFabric;"]],
    [
      ["common", `varying vec3 vRest;\nvarying vec4 vFabric;\n${RELIEF}`],
      ["color_fragment", /* glsl */ `
float hem = vFabric.w;
float cloth = 1.0 - smoothstep(0.3, 0.7, vFabric.y);
float px = fwidth(hem);
// Drawn wider from afar, or the panels melt into one.
float seam = (1.0 - smoothstep(0.0011 + px * 0.5, 0.0024 + px * 1.4, abs(hem - 0.0095))) * cloth;
diffuseColor.rgb *= 1.0 + 0.10 * mottle(vRest) * cloth;
diffuseColor.rgb *= 1.0 - 0.55 * seam;
diffuseColor.rgb *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.004, hem)) * cloth;`],
      ["roughnessmap_fragment", "roughnessFactor = vFabric.x + 0.06 * mottle(vRest * 2.3);"],
      ["metalnessmap_fragment", "metalnessFactor = vFabric.y;"],
      RIM,
      GLINT,
      ...(detail ? [["normal_fragment_maps", /* glsl */ `
float height = -0.0012 * seam - 0.0035 * pow(1.0 - clamp(hem / 0.007, 0.0, 1.0), 2.0) * cloth;
if (vFabric.z > 0.0) height += 0.00055 * ribs(grain(vRest), vFabric.z) * smoothstep(0.25, 0.7, dot(normal, normalize(vViewPosition))) * smoothstep(0.011, 0.014, hem);
else height += 0.00012 * mottle(vRest * 14.0) * cloth;
normal = relief(-vViewPosition, normal, height);`] satisfies Patch] : []),
    ],
  );
  return m;
}

/** The base layer under the panels: ribbed cloth to the neck, skin above it. */
export function bodyMaterial(tier: Tier, source: MeshStandardMaterial): MeshStandardMaterial {
  const m = surface(tier, { map: source.map, normalMap: source.normalMap, roughness: 0.62, metalness: 0 });
  m.normalScale.setScalar(0.55);
  const detail = tier === "full";
  patch(
    m, `hero-body-${tier}`,
    [...REST_VERTEX, ["common", "attribute float aShade;\nvarying float vShade;"], ["begin_vertex", "vShade = aShade;"]],
    [
      ["common", `varying vec3 vRest;\nvarying float vShade;\n${RELIEF}`],
      ["map_fragment", /* glsl */ `
if (vRest.y < 0.075) discard;
float skin = smoothstep(1.574, 1.577, vRest.y) * step(abs(vRest.x), 0.2);
float glove = smoothstep(0.70, 0.71, abs(vRest.x));
// Hair colour painted on the scalp, so no skin shows between the locks.
vec3 skull = normalize(vRest - vec3(0.0, 1.715, -0.012));
float ahead = skull.z / max(length(skull.xz), 1e-4);
float line = ahead < 0.05 ? -0.62 + 0.5 * max(ahead + 0.45, 0.0) : -0.38 + 0.95 * ahead;
float scalp = smoothstep(0.0, 0.1, skull.y - line) * step(1.6, vRest.y) * step(abs(vRest.x), 0.079);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.010, 0.006, 0.008), scalp);
vec3 weave = mix(vec3(0.040, 0.040, 0.088), vec3(0.042, 0.030, 0.058), glove);
weave *= 1.0 + 0.12 * mottle(vRest);
diffuseColor.rgb = mix(weave, diffuseColor.rgb * vec3(0.80, 0.77, 0.78), skin) * vShade;`],
      ["roughnessmap_fragment", "roughnessFactor = mix(roughnessFactor, 0.5, max(skin, glove));"],
      RIM,
      GLINT,
      ...(detail ? [["normal_fragment_maps", /* glsl */ `
normal = relief(-vViewPosition, normal, 0.0005 * ribs(grain(vRest), 0.0055) * (1.0 - skin) * (1.0 - glove));`] satisfies Patch] : []),
    ],
  );
  return m;
}

export interface HairUniforms extends Record<string, { value: number }> {
  uTime: { value: number };
  uWind: { value: number };
}

export function hairMaterial(tier: Tier, uniforms: HairUniforms): MeshStandardMaterial {
  const m = surface(tier, { color: "#1c1216", roughness: 0.66, metalness: 0, side: DoubleSide });
  const detail = tier === "full";
  patch(
    m, `hero-hair-${tier}`,
    [
      ["common", "attribute vec3 aLock;\nvarying vec3 vLock;\nuniform float uTime;\nuniform float uWind;"],
      ["begin_vertex", /* glsl */ `
vLock = aLock;
float loose = aLock.y * aLock.y * smoothstep(1.70, 1.86, position.y);
float flutter = sin(uTime * 5.3 + aLock.z * 2.0 + position.z * 40.0) * 0.4 + sin(uTime * 2.1 + position.x * 30.0) * 0.6;
transformed += vec3(0.010, 0.003, 0.004) * loose * uWind * (1.0 + flutter);`],
    ],
    [
      ["common", `varying vec3 vLock;\n${RELIEF}`],
      ["color_fragment", /* glsl */ `
float strand = sin(vLock.x * 17.0 + vLock.z * 3.0) * 0.6 + sin(vLock.x * 31.0) * 0.4;
diffuseColor.rgb *= mix(0.35, 1.35, smoothstep(0.0, 0.7, vLock.y)) * (1.0 + 0.22 * strand);`],
      RIM,
      glint("0.3"),
      ...(detail ? [["normal_fragment_maps", "normal = relief(-vViewPosition, normal, 0.0003 * strand * (1.0 - smoothstep(0.5, 1.6, fwidth(vLock.x * 17.0))));"] satisfies Patch] : []),
    ],
    uniforms,
  );
  return m;
}
