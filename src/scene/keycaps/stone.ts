import { MeshStandardMaterial, type Data3DTexture, type Texture } from "three";
import type { Tier } from "../world";
import { LEGEND_REACH } from "./field";
import type { Photos } from "./photos";
import { SLOPE_RANGE } from "./noise";

/** Both scans cover about 1.8 m, so the rock is life size next to the hero. */
const METRES_PER_TILE = 2;

const vertexHead = /* glsl */ `
attribute vec3 aWear;
attribute vec4 aLegend;
attribute vec3 aLook;
varying vec3 vWear;
varying vec3 vCap;
varying vec3 vCapNormal;
flat varying vec4 vLegend;
flat varying vec3 vLook;
flat varying float vCapScale;
flat varying mat3 vCapToView;
`;

const vertexBody = /* glsl */ `
#include <begin_vertex>
vWear = aWear;
vCap = position;
vCapNormal = normal;
vLegend = aLegend;
vLook = aLook;
vCapScale = length(instanceMatrix[0].xyz);
vCapToView = mat3(viewMatrix) * mat3(modelMatrix) * mat3(instanceMatrix) / vCapScale;
`;

const fragmentHead = /* glsl */ `
uniform highp sampler3D uNoise;
uniform sampler2D uLegends;
uniform sampler2D uCliff, uCliffRelief, uBoulder, uBoulderRelief;
varying vec3 vWear;
varying vec3 vCap;
varying vec3 vCapNormal;
flat varying vec4 vLegend;
flat varying vec3 vLook;
flat varying float vCapScale;
flat varying mat3 vCapToView;
float stoneOpen = 1.0;
/* Taken once outside every branch: implicit derivatives break at the edge of the legend. */
vec2 legendDx, legendDy;

vec4 rock(vec3 p) {
  vec4 t = texture(uNoise, p);
  return vec4((t.rgb - 0.5) * ${(SLOPE_RANGE * 2).toFixed(1)}, t.a * 2.0 - 1.0);
}
/* Photographed rock: colour, slope along the two texture axes, and occlusion. */
struct Photo { vec3 color; vec2 slope; float open; };
Photo snap(sampler2D colors, sampler2D relief, vec2 uv, vec2 dx, vec2 dy) {
  vec3 r = textureGrad(relief, uv, dx, dy).rgb;
  vec2 n = r.rg * 2.0 - 1.0;
  return Photo(textureGrad(colors, uv, dx, dy).rgb, -n / sqrt(max(1.0 - dot(n, n), 0.12)), r.b);
}
/* Two shifted copies meet along a ragged line that follows the rock, so the tile never shows as a grid. */
Photo photo(sampler2D colors, sampler2D relief, vec2 uv, vec2 dx, vec2 dy, float where) {
#ifdef FULL_STONE
  float zone = where * 5.0 + 20.0, step0 = floor(zone);
  Photo a = snap(colors, relief, uv + sin(vec2(3.0, 7.0) * step0), dx, dy);
  float turn = fract(zone);
  if (turn < 0.3) return a;
  Photo b = snap(colors, relief, uv + sin(vec2(3.0, 7.0) * (step0 + 1.0)), dx, dy);
  float k = smoothstep(0.4, 0.6, clamp((turn - 0.3) / 0.7, 0.0, 1.0) + 0.35 * dot(b.color - a.color, vec3(1.0)) * turn * (1.0 - turn) * 4.0);
  return Photo(mix(a.color, b.color, k), mix(a.slope, b.slope, k), mix(a.open, b.open, k));
#else
  return snap(colors, relief, uv, dx, dy);
#endif
}
/* Signed distance to the engraved legend, in cap units. Negative is inside the stroke. */
float legendAt(vec2 p) {
  vec2 q = (p - vLegend.xy) / vLegend.z;
  if (max(abs(q.x), abs(q.y)) > 0.49) return ${LEGEND_REACH.toFixed(3)} * vLegend.z;
  vec2 cell = vec2(mod(vLegend.w, 4.0), floor(vLegend.w / 4.0));
  return (textureGrad(uLegends, (cell + q + 0.5) / 4.0, legendDx, legendDy).r * 2.0 - 1.0) * ${LEGEND_REACH.toFixed(3)} * vLegend.z;
}
`;

const fragmentBody = /* glsl */ `
#include <normal_fragment_maps>
{
  vec3 n0 = normalize(vCapNormal);
  vec3 p = vCap * vCapScale + vLook.x * 3.17;
  vec3 up = normalize(vec3(viewMatrix[1].xyz) * vCapToView);
  vec4 broad = rock(p * 0.043);
  vec4 mid = rock(p * 0.21);
  vec4 fine = rock(p * 0.93 + 0.31);

  /*
   * Weathered boulder on the top and underside, layered cliff on the walls. A wall is projected along
   * the nearest of eight headings, not three axes, so a slanted fracture shows sharp rock and no smear.
   */
  vec3 q = p / ${METRES_PER_TILE.toFixed(1)}, qx = dFdx(q), qy = dFdy(q);
  float ledge = smoothstep(0.68, 0.8, abs(n0.y) + fine.a * 0.15);
  float heading = atan(n0.z, n0.x) / 0.7853982;
  float turn = smoothstep(0.42, 0.58, fract(heading) + fine.a * 0.15);
#ifndef FULL_STONE
  ledge = step(0.5, ledge);
  turn = step(0.5, turn);
#endif
  vec3 stone = vec3(0.0), slope = vec3(0.0);
  float cavity = 0.0;
  if (ledge > 0.0) {
    Photo s = photo(uBoulder, uBoulderRelief, q.xz, qx.xz, qy.xz, broad.a);
    stone = ledge * s.color; slope = ledge * vec3(s.slope.x, 0.0, s.slope.y) * 1.4; cavity = ledge * s.open;
  }
  for (float i = 0.0; i < 2.0; i++) {
    float part = (1.0 - ledge) * mix(1.0 - turn, turn, i);
    if (part <= 0.0) continue;
    float way = mod(floor(heading) + i, 8.0);
    vec3 along = vec3(-sin(way * 0.7853982), 0.0, cos(way * 0.7853982));
    Photo s = photo(uCliff, uCliffRelief, vec2(dot(q, along) + way * 0.37, q.y), vec2(dot(qx, along), qx.y), vec2(dot(qy, along), qy.y), broad.a);
    stone += part * s.color; slope += part * (along * s.slope.x + vec3(0.0, s.slope.y, 0.0)); cavity += part * s.open;
  }
  float light = dot(stone, vec3(0.2126, 0.7152, 0.0722));
  float micro = clamp((light - 0.24) * 3.0, -1.0, 1.0);
  slope += mid.xyz * 0.21 * 0.05 + fine.xyz * 0.93 * 0.012;

  /* Weather stains and the tone of each cap, on top of the photographed colour. */
  stone = mix(stone, light * vec3(0.82, 0.92, 1.05), clamp(0.3 + vLook.z * 1.2 + broad.a * 0.5, 0.0, 0.65));
  stone *= 1.0 - 0.3 * clamp(vLook.z, -0.3, 1.0);
  stone *= 1.0 + 0.4 * broad.a + 0.25 * mid.a;
  float edge = smoothstep(0.35, 0.8, vWear.y + fine.a * 0.35);
  stone = mix(stone, stone * 1.25 + 0.03, edge * 0.5);

  float open = vWear.x;
  float damp = smoothstep(0.45, 1.0, vWear.z + mid.a * 0.35) * 0.5;
  stone *= mix(vec3(1.0), vec3(0.5, 0.52, 0.56), damp);
  float rough = mix(0.95 - 0.12 * micro, 0.68, damp);

  /* Moss takes ledges and hollows. */
  float level = dot(n0, up);
  float moss = smoothstep(0.55, 0.8, mid.a * 0.8 + fine.a * 0.5 - micro * 0.35 + (1.0 - cavity) * 0.6 + broad.a * 0.5 + (1.0 - open) * 0.8 + smoothstep(0.1, 0.9, level) * 0.2);
  moss *= smoothstep(-0.25, 0.3, level);
  vec3 mossColor = mix(vec3(0.03, 0.036, 0.014), vec3(0.12, 0.12, 0.045), smoothstep(-0.4, 0.6, fine.a * 0.5 + micro)) * (0.6 + 1.6 * light);
  stone = mix(stone, mossColor, moss * 0.8);
  rough = mix(rough, 1.0, moss);

  /* Engraving: look down into the cut and see either its gold floor or its wall. */
  float metal = 0.0;
  vec3 glow = vec3(0.0);
  vec2 at = vCap.xz + (mid.xy + fine.xy) * 0.0004 * vLegend.z;
  legendDx = dFdx(vCap.xz) / max(vLegend.z * 4.0, 0.001);
  legendDy = dFdy(vCap.xz) / max(vLegend.z * 4.0, 0.001);
  float soft = clamp(max(length(legendDx), length(legendDy)) * 2.4, 0.004, 0.05);
  if (n0.y > 0.4 && vLegend.z > 0.0) {
    float cut = vLegend.z * 0.036;
    float lip = legendAt(at) + fine.a * 0.0015 * vLegend.z;
    float inside = smoothstep(soft, -soft, lip / vLegend.z);
    vec3 eye = normalize(vViewPosition) * vCapToView;
#ifdef FULL_STONE
    float facing = dot(eye, n0);
    vec2 floorAt = at - (eye - n0 * facing).xz / max(facing, 0.16) * cut;
#else
    vec2 floorAt = at;
#endif
    float ground = legendAt(floorAt);
    float onFloor = smoothstep(soft, -soft, ground / vLegend.z);
    float worn = smoothstep(-0.5, 0.1, fine.a * 0.8 + mid.a * 0.6 + micro * 0.3);
    float gilt = inside * onFloor;
    float shade = mix(0.42, 1.0, smoothstep(0.0, -0.03, ground / vLegend.z));
#if defined(FULL_STONE) && NUM_DIR_LIGHTS > 0
    vec3 sun = directionalLights[0].direction * vCapToView;
    shade *= mix(0.45, 1.0, smoothstep(0.01, -0.01, legendAt(floorAt + sun.xz / max(sun.y, 0.2) * cut) / vLegend.z));
#endif
    stone = mix(stone, stone * 0.5, inside);
    vec3 gold = mix(vec3(0.60, 0.27, 0.06), vec3(1.0, 0.57, 0.18), smoothstep(-0.4, 0.4, fine.a + micro * 0.5));
    gold *= mix(0.62, 1.0, worn);
    stone = mix(stone, gold * shade, gilt);
    metal = gilt * 0.3;
    rough = mix(rough, 0.34 + 0.2 * micro + 0.3 * (1.0 - worn), gilt);
    /* The lip of the cut is a worn bevel facing away from the stroke. */
    float e = 0.012 * vLegend.z;
    vec2 away = vec2(legendAt(at + vec2(e, 0.0)) - legendAt(at - vec2(e, 0.0)), legendAt(at + vec2(0.0, e)) - legendAt(at - vec2(0.0, e))) / (2.0 * e);
    float bevel = smoothstep(0.022, 0.0, abs(lip) / vLegend.z);
    float wall = inside * (1.0 - onFloor);
    slope += vec3(away.x, 0.0, away.y) * (bevel * 0.75 + wall * 1.6);
    slope *= 1.0 - gilt * 0.6;
    open *= mix(1.0, 0.6, wall);
    glow = gold * gilt * 0.16 + vec3(1.0, 0.50, 0.11) * vLook.y * (gilt * 2.3 + wall * 0.5 + (1.0 - inside) * 0.07 * smoothstep(0.1, 0.0, lip / vLegend.z));
  }

  vec3 n = normalize(n0 - (slope - n0 * dot(slope, n0)));
  normal = normalize(vCapToView * n);
  diffuseColor.rgb = clamp(stone * mix(1.25, 1.0, metal * 2.0), 0.0, 0.9);
  roughnessFactor = clamp(rough, 0.05, 1.0);
  metalnessFactor = metal;
  totalEmissiveRadiance += glow;
  stoneOpen = mix(0.3, 1.0, open) * mix(cavity, 1.0, metal);
}
`;

const fragmentLight = /* glsl */ `
#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= stoneOpen;
reflectedLight.indirectSpecular *= stoneOpen;
reflectedLight.directDiffuse *= mix(0.7, 1.0, stoneOpen);
`;

/** One photographed rock material shared by every instanced cap. */
export function createStone(tier: Tier, noise: Data3DTexture, legends: Texture, photos: Photos): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 1 });
  if (tier === "full") material.defines = { ...material.defines, FULL_STONE: "" };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNoise = { value: noise };
    shader.uniforms.uLegends = { value: legends };
    Object.assign(shader.uniforms, photos);
    shader.vertexShader = vertexHead + shader.vertexShader.replace("#include <begin_vertex>", vertexBody);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <lights_pars_begin>", `#include <lights_pars_begin>\n${fragmentHead}`)
      .replace("#include <normal_fragment_maps>", fragmentBody)
      .replace("#include <lights_fragment_end>", fragmentLight);
  };
  return material;
}
