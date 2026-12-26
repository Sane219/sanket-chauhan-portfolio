import { MeshStandardMaterial, type Data3DTexture, type Texture } from "three";
import type { Tier } from "../world";
import { LEGEND_REACH } from "./field";
import { SLOPE_RANGE } from "./noise";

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
  float side = 1.0 - smoothstep(0.35, 0.8, abs(n0.y));

  vec4 broad = rock(p * 0.043);
  vec4 mid = rock(p * 0.21);
  vec4 fine = rock(p * 0.93 + 0.31);
  vec3 bedScale = vec3(0.025, 0.62, 0.025);
  vec4 bed = rock(p * bedScale + vec3(0.0, broad.a * 0.12, 0.0));
  vec3 slope = mid.xyz * 0.21 * 0.11 + fine.xyz * 0.93 * 0.022 + bed.xyz * bedScale * 0.05 * (0.25 + side);
  vec4 grit = rock(p.yzx * 3.3 + fine.a * 0.05);
  float micro = grit.a;
  slope += grit.zxy * 3.3 * 0.007;
  vec3 laminaScale = vec3(0.06, 2.3, 0.06);
  vec4 lamina = rock(p * laminaScale + vec3(0.0, mid.a * 0.05, 0.0));
  slope += lamina.xyz * laminaScale * 0.017 * side;
#ifdef FULL_STONE
  vec4 grain = rock(p.zxy * 13.0 + mid.a);
  slope += grain.yzx * 13.0 * 0.0013;
  micro = micro * 0.75 + grain.a * 0.6;
#endif

  /* Bedding planes: thin dark seams between pale courses. */
  float seam = smoothstep(0.05 + 0.13 * smoothstep(-0.3, 0.3, mid.a), 0.0, abs(bed.a - 0.08)) * smoothstep(-0.5, 0.1, fine.a + mid.a) * (0.2 + 0.8 * side);
  vec3 limestone = mix(vec3(0.27, 0.215, 0.155), vec3(0.47, 0.40, 0.31), smoothstep(-0.3, 0.4, bed.a + mid.a * 0.4));
  vec3 slate = mix(vec3(0.095, 0.105, 0.125), vec3(0.23, 0.24, 0.25), smoothstep(-0.35, 0.4, bed.a * 0.6 + mid.a));
  vec3 stone = mix(limestone, slate, smoothstep(-0.25, 0.25, broad.a * 1.2 + bed.a * 0.35 + vLook.z));
  stone = mix(stone, vec3(0.30, 0.15, 0.065), 0.4 * smoothstep(0.15, 0.55, mid.a - bed.a * 0.6));
  stone *= 1.0 - 0.45 * seam;
  stone *= 0.86 + 0.32 * fine.a + 0.22 * micro;

  stone *= 1.0 - side * (0.55 * smoothstep(-0.05, -0.4, lamina.a) - 0.18 * smoothstep(0.1, 0.4, lamina.a));

  /* Pits, then chipped edges that show paler, fresher stone. */
  float pit = smoothstep(-0.2, -0.5, micro * 0.55 + fine.a * 0.6) * smoothstep(-0.1, 0.25, mid.a);
  stone *= 1.0 - 0.5 * pit;
  float edge = smoothstep(0.25, 0.75, vWear.y + fine.a * 0.35);
  stone = mix(stone, stone * 1.3 + vec3(0.05, 0.042, 0.03), edge * 0.6);

  float open = vWear.x;
  float damp = smoothstep(0.35, 1.0, vWear.z + mid.a * 0.35) * 0.55;
  stone *= mix(vec3(1.0), vec3(0.42, 0.45, 0.5), damp);
  float rough = mix(0.92, 0.6, damp);

  /* Moss takes ledges and hollows, lichen takes dry sunny faces. */
  float level = dot(n0, up);
  float moss = smoothstep(0.32, 0.62, mid.a * 0.75 + fine.a * 0.45 + micro * 0.18 + broad.a * 0.5 + (1.0 - open) * 0.9 + smoothstep(0.1, 0.9, level) * 0.3 - 0.08);
  moss *= smoothstep(-0.25, 0.3, level);
#ifdef FULL_STONE
  vec4 crust = rock(p * 0.52 + 0.67);
  float lichen = smoothstep(0.2, 0.3, crust.a + micro * 0.3) * (1.0 - smoothstep(0.0, 0.2, moss)) * smoothstep(-0.2, 0.4, level);
  vec3 crustColor = mix(vec3(0.33, 0.35, 0.26), vec3(0.42, 0.22, 0.05), smoothstep(0.05, 0.25, broad.a + mid.a * 0.4));
  stone = mix(stone, crustColor * (0.85 + 0.5 * micro), lichen * 0.36);
#endif
  vec3 mossColor = mix(vec3(0.022, 0.030, 0.010), vec3(0.105, 0.110, 0.030), smoothstep(-0.4, 0.5, fine.a * 0.6 + micro));
  stone = mix(stone, mossColor, moss * 0.9);
  rough = mix(rough, 1.0, moss);
  slope *= 1.0 + moss * 0.6;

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
  diffuseColor.rgb = clamp(stone * mix(1.55, 1.0, metal * 2.0), 0.0, 0.9);
  roughnessFactor = clamp(rough, 0.05, 1.0);
  metalnessFactor = metal;
  totalEmissiveRadiance += glow;
  stoneOpen = mix(0.3, 1.0, open) * (1.0 - 0.35 * pit);
}
`;

const fragmentLight = /* glsl */ `
#include <lights_fragment_end>
reflectedLight.indirectDiffuse *= stoneOpen;
reflectedLight.indirectSpecular *= stoneOpen;
reflectedLight.directDiffuse *= mix(0.7, 1.0, stoneOpen);
`;

/** One weathered limestone and slate material shared by every instanced cap. */
export function createStone(tier: Tier, noise: Data3DTexture, legends: Texture): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ roughness: 1 });
  if (tier === "full") material.defines = { ...material.defines, FULL_STONE: "" };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uNoise = { value: noise };
    shader.uniforms.uLegends = { value: legends };
    shader.vertexShader = vertexHead + shader.vertexShader.replace("#include <begin_vertex>", vertexBody);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <lights_pars_begin>", `#include <lights_pars_begin>\n${fragmentHead}`)
      .replace("#include <normal_fragment_maps>", fragmentBody)
      .replace("#include <lights_fragment_end>", fragmentLight);
  };
  return material;
}
