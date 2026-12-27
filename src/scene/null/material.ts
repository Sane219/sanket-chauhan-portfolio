import { type DataTexture, MeshStandardMaterial, Vector3, type Vector4 } from "three";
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
  /** Its head, trunk and limbs as balls, in the world: middle and radius. They shade each other. */
  uMass: { value: Vector4[] };
}
/** Balls in uMass. */
export const MASSES = 13;

const vertexHead = /* glsl */ `
attribute vec2 aLegend;
attribute vec4 aLook;
uniform highp sampler2D uBlocks;
uniform vec4 uMass[${MASSES}];
varying vec3 vRest, vRestNormal, vPlace;
varying vec3 vLook;
varying vec2 vLegend, vShade;
flat varying float vTone, vKind;
flat varying mat3 vTurn;
#if NUM_DIR_LIGHTS > 0
struct DirectionalLight { vec3 direction; vec3 color; };
uniform DirectionalLight directionalLights[NUM_DIR_LIGHTS];
#endif
/* x: open sky left by the rest of the body, y: sun that gets past it. The crevices baked into the model only know the
   pose it was built in, and an arm over the chest has to darken it. */
vec2 shadeAt(vec3 p, vec3 n) {
  float open = 1.0, sun = 1.0;
#if NUM_DIR_LIGHTS > 0
  vec3 l = normalize((vec4(directionalLights[0].direction, 0.0) * viewMatrix).xyz);
#else
  vec3 l = vec3(0.0, 1.0, 0.0);
#endif
  for (int i = 0; i < ${MASSES}; i++) {
    vec3 to = uMass[i].xyz - p;
    float r = uMass[i].w, dd = dot(to, to) + 1e-3, along = dot(to, l);
    open *= 1.0 - 0.8 * max(dot(n, to) / sqrt(dd), 0.0) * min(r * r / dd, 1.0);
    float off = sqrt(max(dd - along * along, 0.0)), soft = 0.08 * r + 0.05 * max(along, 0.0);
    sun *= mix(1.0, smoothstep(r - soft, r + soft, off), smoothstep(0.3 * r, 1.1 * r, along));
  }
  return vec2(open, sun);
}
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
vShade = shadeAt(transformed, objectNormal);
vLook = aLook.yzw;
vLegend = aLegend;
vTone = trait.x;
vKind = trait.y;
vTurn = mat3(viewMatrix) * turn;
`;

const fragmentHead = /* glsl */ `
uniform sampler2D uCliff, uBoulder, uBoulderRelief, uLegends;
uniform vec3 uEyeAt;
uniform float uEye, uHeat, uTime;
varying vec3 vRest, vRestNormal, vPlace;
varying vec3 vLook;
varying vec2 vLegend, vShade;
flat varying float vTone, vKind;
flat varying mat3 vTurn;
float stoneOpen = 1.0;

struct Rock { vec3 color; vec3 slope; float open; };
/* One face of the rock: colour, slope in rest space and occlusion. */
void face(inout Rock rock, vec2 uv, vec2 dx, vec2 dy, vec3 across, vec3 upward, float part) {
  vec3 r = textureGrad(uBoulderRelief, uv, dx, dy).rgb;
  vec2 n = r.rg * 2.0 - 1.0;
  n = -n / sqrt(max(1.0 - dot(n, n), 0.12));
  rock.color += part * textureGrad(uBoulder, uv, dx, dy).rgb;
  rock.slope += part * (across * n.x + upward * n.y);
  rock.open += part * r.b;
}
/* The boulder on every side: the beds of the cliff, blown up to this size, look like wood grain. */
Rock quarry(vec3 q, vec3 w) {
  vec3 dx = dFdx(q), dy = dFdy(q);
  Rock rock = Rock(vec3(0.0), vec3(0.0), 0.0);
  if (w.x > 0.0) face(rock, q.zy, dx.zy, dy.zy, vec3(0, 0, 1), vec3(0, 1, 0), w.x);
  if (w.z > 0.0) face(rock, q.xy + 0.37, dx.xy, dy.xy, vec3(1, 0, 0), vec3(0, 1, 0), w.z);
  if (w.y > 0.0) face(rock, q.xz, dx.xz, dy.xz, vec3(1, 0, 0), vec3(0, 0, 1), w.y);
  return rock;
}
/* Grey value of the boulder, for lava and its crust. */
float churn(vec2 at, vec2 dx, vec2 dy) { return dot(textureGrad(uBoulder, at, dx, dy).rgb, vec3(0.3, 0.5, 0.2)); }
`;

/** The scans show 2 m of rock. Here one tile spans this many metres, and a second, finer one is laid over it. */
const BROAD = 10;
const FINE = 2.7;

const fragmentBody = /* glsl */ `
#include <normal_fragment_maps>
/* The cloud sea laps at it: soft lobes that drift, not a line. */
{
  float lobes = textureLod(uBoulder, vPlace.xz * 0.021 + vPlace.y * 0.004 + uTime * 0.0013, 4.0).g - 0.36;
  float wisps = textureLod(uCliff, vec2(vPlace.x - vPlace.z, vPlace.y * 1.6) * 0.03 - uTime * 0.002, 3.0).g - 0.33;
  diffuseColor.a = smoothstep(-13.6, -8.6, vPlace.y + lobes * 22.0 + wisps * 14.0);
  if (diffuseColor.a < 0.01) discard;
}
if (vKind > 5.5) {
  diffuseColor.rgb = vec3(0.02);
  totalEmissiveRadiance += mix(vec3(1.0, 0.34, 0.04), vec3(1.0, 0.5, 0.12), min(uEye * 0.2, 1.0)) * uEye * FIRE;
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
  stone *= mix(1.0, 0.7, soot);
  float rough = 0.95 - 0.1 * nano;

  /* Molten rock down in the cracks: plates of black crust on a slow bright river, seen some way below the edge. */
  float deep = vLook.z;
  float breath = 0.75 + 0.25 * sin(uTime * 0.7 + vRest.y * 0.23 + vTone * 6.0);
  vec3 melt = vec3(0.0);
  vec3 eyeWay = normalize(vViewPosition) * vTurn;
  vec3 low = vRest - eyeWay * 1.1;
  vec2 pool = vec2(low.x + low.z * 0.83, low.y - low.z * 0.31) * 0.1 + vTone * 7.0;
  vec2 poolX = dFdx(pool), poolY = dFdy(pool);
  if (deep * uHeat > 0.02) {
    float warp = churn(pool * 0.6 - vec2(0.0, uTime * 0.004), poolX, poolY);
    pool += vec2(warp * 0.35, uTime * 0.011 + warp * 0.2);
    float river = churn(pool, poolX, poolY), plates = churn(pool * 2.7 + 0.3, poolX * 2.7, poolY * 2.7);
    /* The bright seams run where two noises cross, so they join up into a net. */
    float seam = 1.0 - smoothstep(0.0, 0.012 + 0.03 * deep, abs(river - 0.26 + (plates - 0.24) * 0.5));
    float bed = smoothstep(0.12, 0.62, deep + micro * 0.16 + nano * 0.12);
    float heat = bed * uHeat * breath * (0.07 + 1.1 * seam + 0.5 * smoothstep(0.3, 0.4, river));
    melt = vec3(1.0, 0.075, 0.008) * smoothstep(0.06, 0.4, heat) * 0.42 + vec3(1.0, 0.33, 0.045) * smoothstep(0.25, 0.75, heat) * 1.7 + vec3(1.0, 0.66, 0.25) * smoothstep(0.72, 1.1, heat) * 2.6;
    stone = mix(stone, vec3(0.018, 0.014, 0.013) * (0.5 + 4.0 * plates), bed * 0.9);
    slope += (plates - 0.24) * bed * vec3(1.6, 2.2, 1.2);
    /* The walls of the crack catch its light. */
    melt += stone * vec3(1.0, 0.26, 0.04) * smoothstep(0.02, 0.3, deep) * (1.0 - bed) * (1.0 - bed) * uHeat * breath * 0.14;
  }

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
  totalEmissiveRadiance += melt * FIRE;
  stoneOpen = mix(0.42, 1.0, open) * mix(0.35, 1.0, cavity);
}
`;

/* The sun stands behind it for most of the fight, and stone dust and frayed edges catch it. */
const fragmentLight = /* glsl */ `
#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= stoneOpen * mix(0.4, 1.0, vShade.x);
reflectedLight.indirectSpecular *= stoneOpen * vShade.x;
reflectedLight.directDiffuse *= mix(0.45, 1.0, stoneOpen) * vShade.y;
reflectedLight.directSpecular *= vShade.y;
#if NUM_DIR_LIGHTS > 0
{
  vec3 shape = normalize(vTurn * vRestNormal);
  float graze = pow(1.0 - clamp(dot(shape, geometryViewDir), 0.0, 1.0), 3.0);
  float behind = 0.25 + 0.75 * pow(clamp(dot(-geometryViewDir, directionalLights[0].direction) * 0.5 + 0.5, 0.0, 1.0), 3.0);
  float side = smoothstep(-0.35, 0.5, dot(shape, directionalLights[0].direction));
  reflectedLight.directDiffuse += directionalLights[0].color * graze * behind * side * vShade.y * smoothstep(0.35, 0.9, vLook.x) * 0.22 * diffuseColor.rgb * 2.2;
}
#endif
`;

/** Haze takes the stone only so far, or the giant turns into a ghost, and its fire burns through most of it. */
const fragmentHaze = /* glsl */ `
#ifdef USE_FOG
float haze = min(0.65 - 0.65 * exp(-fogDensity * fogDensity * vFogDepth * vFogDepth), 0.32);
gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, haze) + min(totalEmissiveRadiance, 1.5) * haze * 0.6;
#endif
`;

/** The keycaps' photographed rock at thirty metres, with every block moved by its own row of a texture. */
export function nullStone(tier: Tier, photos: Photos, uniforms: NullUniforms) {
  // Drawn after the clouds, so that it can fade into them.
  const material = new MeshStandardMaterial({ roughness: 1, transparent: true });
  // Without bloom a strong light only burns out to cream.
  material.defines = { ...material.defines, ...(tier === "full" ? { FULL_STONE: "", FIRE: "1.0" } : { FIRE: "0.4" }) };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, photos, uniforms);
    shader.vertexShader = vertexHead + shader.vertexShader
      .replace("#include <beginnormal_vertex>", vertexNormal)
      .replace("#include <begin_vertex>", vertexPlace);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <lights_pars_begin>", `#include <lights_pars_begin>\n${fragmentHead}`)
      .replace("#include <normal_fragment_maps>", fragmentBody)
      .replace("#include <lights_fragment_end>", fragmentLight)
      .replace("#include <fog_fragment>", fragmentHaze);
  };
  return material;
}
