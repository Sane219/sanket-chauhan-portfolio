import { type DataTexture, MeshStandardMaterial, Vector3 } from "three";
import type { Photos } from "../keycaps/photos";
import type { Tier } from "../world";

export interface NullUniforms {
  /** Four texels a block: three rows of its matrix, then its tone. */
  uBlocks: { value: DataTexture };
  uLegends: { value: DataTexture };
  /** The cursor, in rest space, and how bright it burns. */
  uEyeAt: { value: Vector3 };
  uEye: { value: number };
  uHeat: { value: number };
  uTime: { value: number };
}

const vertexHead = /* glsl */ `
attribute vec2 aLegend;
attribute vec4 aLook;
uniform highp sampler2D uBlocks;
varying vec3 vRest, vRestNormal, vPlace;
varying vec3 vLook;
varying vec2 vLegend;
flat varying float vTone, vKind;
flat varying mat3 vTurn;
`;
const vertexNormal = /* glsl */ `
int id = int(aLook.x * 255.0 + 0.5);
vec4 rowX = texelFetch(uBlocks, ivec2(0, id), 0), rowY = texelFetch(uBlocks, ivec2(1, id), 0), rowZ = texelFetch(uBlocks, ivec2(2, id), 0);
vec4 trait = texelFetch(uBlocks, ivec2(3, id), 0);
mat3 turn = transpose(mat3(rowX.xyz, rowY.xyz, rowZ.xyz));
vec3 objectNormal = turn * normal;
`;
const vertexPlace = /* glsl */ `
vec3 transformed = turn * position + vec3(rowX.w, rowY.w, rowZ.w);
vRest = position;
vRestNormal = normal;
vPlace = transformed;
vLook = aLook.yzw;
vLegend = aLegend;
vTone = trait.x;
vKind = trait.y;
vTurn = mat3(viewMatrix) * turn;
`;

const fragmentHead = /* glsl */ `
uniform sampler2D uCliff, uCliffRelief, uBoulder, uBoulderRelief, uLegends;
uniform vec3 uEyeAt;
uniform float uEye, uHeat, uTime;
varying vec3 vRest, vRestNormal, vPlace;
varying vec3 vLook;
varying vec2 vLegend;
flat varying float vTone, vKind;
flat varying mat3 vTurn;
float stoneOpen = 1.0;
vec3 rimmed = vec3(0.0);

struct Rock { vec3 color; vec3 slope; float open; };
/* One face of the rock: colour, slope in rest space and occlusion. */
void face(inout Rock rock, sampler2D colors, sampler2D relief, vec2 uv, vec2 dx, vec2 dy, vec3 across, vec3 upward, float part) {
  vec3 r = textureGrad(relief, uv, dx, dy).rgb;
  vec2 n = r.rg * 2.0 - 1.0;
  n = -n / sqrt(max(1.0 - dot(n, n), 0.12));
  rock.color += part * textureGrad(colors, uv, dx, dy).rgb;
  rock.slope += part * (across * n.x + upward * n.y);
  rock.open += part * r.b;
}
Rock quarry(vec3 q, vec3 w) {
  vec3 dx = dFdx(q), dy = dFdy(q);
  Rock rock = Rock(vec3(0.0), vec3(0.0), 0.0);
  if (w.x > 0.0) face(rock, uCliff, uCliffRelief, q.zy, dx.zy, dy.zy, vec3(0, 0, 1), vec3(0, 1, 0), w.x);
  if (w.z > 0.0) face(rock, uCliff, uCliffRelief, q.xy + 0.37, dx.xy, dy.xy, vec3(1, 0, 0), vec3(0, 1, 0), w.z);
  if (w.y > 0.0) face(rock, uBoulder, uBoulderRelief, q.xz, dx.xz, dy.xz, vec3(1, 0, 0), vec3(0, 0, 1), w.y);
  return rock;
}
`;

/** The scans show 2 m of rock. Here one tile spans this many metres, and a second, finer one is laid over it. */
const BROAD = 13;
const FINE = 3.1;

const fragmentBody = /* glsl */ `
#include <normal_fragment_maps>
/* The cloud sea laps at it: soft lobes that drift, not a line. */
{
  float lobes = textureLod(uBoulder, vPlace.xz * 0.021 + vPlace.y * 0.004 + uTime * 0.0013, 4.0).g - 0.36;
  float wisps = textureLod(uCliff, vec2(vPlace.x - vPlace.z, vPlace.y * 1.6) * 0.03 - uTime * 0.002, 3.0).g - 0.33;
  diffuseColor.a = smoothstep(-13.6, -8.6, vPlace.y + lobes * 22.0 + wisps * 14.0);
  if (diffuseColor.a < 0.01) discard;
}
float hot = 0.0;
if (vKind > 5.5) {
  diffuseColor.rgb = vec3(0.02);
  totalEmissiveRadiance += mix(vec3(1.0, 0.34, 0.04), vec3(1.0, 0.5, 0.12), min(uEye * 0.2, 1.0)) * uEye;
} else {
  vec3 n0 = normalize(vRestNormal);
  vec3 w = pow(abs(n0), vec3(5.0));
  w /= w.x + w.y + w.z;
  w = max(w - 0.06, 0.0);
  w /= w.x + w.y + w.z;
  /* Every block was quarried somewhere else. */
  vec3 q = vRest + vTone * vec3(31.0, 17.0, 23.0);
  Rock big = quarry(q / ${BROAD.toFixed(1)}, w);
#ifdef FULL_STONE
  Rock small = quarry(q / ${FINE.toFixed(1)} + 0.43, w);
#else
  Rock small = big;
#endif
  float light = dot(big.color, vec3(0.2126, 0.7152, 0.0722));
  float grit = dot(small.color, vec3(0.2126, 0.7152, 0.0722));
  float micro = clamp((light - 0.24) * 3.0, -1.0, 1.0), nano = clamp((grit - 0.24) * 3.0, -1.0, 1.0);
  vec3 stone = big.color * (0.55 + 1.75 * grit);
  vec3 slope = big.slope * 1.15 + small.slope * 0.8;
  float cavity = big.open * mix(1.0, small.open, 0.7);
  light *= 0.55 + 1.75 * grit;

  /* The keycaps' weathering, on a grimmer stone. */
  stone = mix(stone, light * vec3(0.82, 0.92, 1.05), clamp(0.42 + (vTone - 0.5) * 0.7 + micro * 0.2, 0.05, 0.8));
  stone *= 0.62 + 0.4 * vTone;
  float edge = smoothstep(0.35, 0.85, vLook.y + nano * 0.2);
  stone = mix(stone, stone * 1.35 + 0.035, edge * 0.7);
  float open = vLook.x;
  float soot = smoothstep(0.6, 0.1, open + micro * 0.15);
  stone *= mix(1.0, 0.45, soot);
  float rough = 0.95 - 0.1 * nano;

  /* Molten rock far down in the cracks. */
  float deep = vLook.z;
  float breath = 0.75 + 0.25 * sin(uTime * 0.7 + vRest.y * 0.23 + vTone * 6.0);
  hot = smoothstep(0.12, 0.95, deep + micro * 0.22 + nano * 0.12) * uHeat;
  vec3 melt = mix(vec3(0.9, 0.10, 0.012), vec3(1.0, 0.42, 0.09), hot) * hot * (0.6 + 2.6 * hot) * breath;

  /* Letters cut into its keys. */
  float ink = texture2D(uLegends, vLegend).r;
  if (vKind > 1.5 && vKind < 2.5) {
    vec2 px = max(fwidth(vLegend), vec2(0.0012));
    float below = texture2D(uLegends, vLegend - vec2(0.0, px.y * 1.5)).r;
    float cut = smoothstep(0.35, 0.65, ink), wall = max(cut - smoothstep(0.35, 0.65, below), 0.0);
    stone = mix(stone, stone * 0.35, cut);
    melt += vec3(1.0, 0.36, 0.05) * cut * (0.3 + 0.7 * smoothstep(-0.5, 0.5, nano)) * uHeat * 0.55 * breath * (1.0 - 0.6 * wall);
    open *= mix(1.0, 0.5, wall);
  }

  /* The cursor lights the slot it burns in, the brow and the jaw. */
  vec3 to = uEyeAt - vRest;
  float near = dot(to, to);
  melt += vec3(1.0, 0.4, 0.07) * uEye * 0.5 * (0.35 + 0.65 * max(dot(n0, to / sqrt(near + 0.01)), 0.0)) / (1.0 + near * near * 0.35) * step(3.5, vKind) * stone * 4.0;

  vec3 n = normalize(n0 - (slope - n0 * dot(slope, n0)));
  normal = normalize(vTurn * n);
  diffuseColor.rgb = clamp(stone * 1.25, 0.0, 0.9);
  roughnessFactor = clamp(rough, 0.05, 1.0);
  totalEmissiveRadiance += melt;
  stoneOpen = mix(0.18, 1.0, open) * cavity;
}
`;

/* The sun stands behind it for most of the fight, and stone dust and frayed edges catch it. */
const fragmentLight = /* glsl */ `
#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= stoneOpen;
reflectedLight.indirectSpecular *= stoneOpen;
reflectedLight.directDiffuse *= mix(0.55, 1.0, stoneOpen);
#if NUM_DIR_LIGHTS > 0
{
  vec3 shape = normalize(vTurn * vRestNormal);
  float graze = pow(1.0 - clamp(dot(shape, geometryViewDir), 0.0, 1.0), 3.0);
  float behind = 0.25 + 0.75 * pow(clamp(dot(-geometryViewDir, directionalLights[0].direction) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  float side = smoothstep(-0.35, 0.5, dot(shape, directionalLights[0].direction));
  reflectedLight.directDiffuse += directionalLights[0].color * graze * behind * side * smoothstep(0.35, 0.9, vLook.x) * 0.22 * diffuseColor.rgb * 2.2;
}
#endif
`;

/** The keycaps' photographed rock at thirty metres, with every block moved by its own row of a texture. */
export function nullStone(tier: Tier, photos: Photos, uniforms: NullUniforms) {
  // Drawn after the clouds, so that it can fade into them.
  const material = new MeshStandardMaterial({ roughness: 1, transparent: true });
  if (tier === "full") material.defines = { ...material.defines, FULL_STONE: "" };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, photos, uniforms);
    shader.vertexShader = vertexHead + shader.vertexShader
      .replace("#include <beginnormal_vertex>", vertexNormal)
      .replace("#include <begin_vertex>", vertexPlace);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <lights_pars_begin>", `#include <lights_pars_begin>\n${fragmentHead}`)
      .replace("#include <normal_fragment_maps>", fragmentBody)
      .replace("#include <lights_fragment_end>", fragmentLight);
  };
  return material;
}
