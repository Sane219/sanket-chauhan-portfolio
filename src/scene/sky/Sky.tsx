import { DirectionalLight, FogExp2, Group, HemisphereLight, ShaderChunk, ShaderMaterial } from "three";
import type { SceneProps } from "../world";
import { createAir, sampleAir } from "./air";
import { bakeStreaks } from "./bake";
import { createSkyMap, SCREEN_VERT, SKY_GLSL } from "./glsl";
import { createScreen, RigMount, type CreateRig } from "./rig";

/** Every fogged material also sinks into the cloud sea, so nothing meets it in a hard line. */
ShaderChunk.fog_pars_vertex = ShaderChunk.fog_pars_vertex.replace("varying float vFogDepth;", "varying float vFogDepth;\nvarying float vFogHeight;");
ShaderChunk.fog_vertex = ShaderChunk.fog_vertex.replace(
  "vFogDepth = - mvPosition.z;",
  "vFogDepth = - mvPosition.z;\nvFogHeight = cameraPosition.y + dot( viewMatrix[ 1 ].xyz, mvPosition.xyz );",
);
ShaderChunk.fog_pars_fragment = ShaderChunk.fog_pars_fragment.replace("varying float vFogDepth;", "varying float vFogDepth;\nvarying float vFogHeight;");
ShaderChunk.fog_fragment = ShaderChunk.fog_fragment.replace(
  "gl_FragColor.rgb = mix(",
  "fogFactor = max( fogFactor, smoothstep( -8.0, -14.5, vFogHeight ) );\n\tgl_FragColor.rgb = mix(",
);

const FRAG = /* glsl */ `
in vec2 vUv;
in vec3 vRay;
uniform vec3 uMoon, uGlow, uCloudSun, uCloudSky;
uniform float uNight, uTime;
uniform sampler2D uStreaks;
${SKY_GLSL}

vec3 hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.xxy + p.yxx) * p.zyx);
}
vec3 stars(vec3 d, float cells, float amount, float size, float pixel) {
  vec3 p = d * cells, cell = floor(p), r = hash(cell);
  if (r.x > amount) return vec3(0.0);
  vec3 seed = hash(cell + 71.0);
  vec3 at = normalize(cell + 0.25 + 0.5 * seed);
  float radius = max(size, pixel * 0.9);
  float dist = length(d - at);
  float bright = pow(r.y, 5.0) * 2.6 + 0.22;
  float twinkle = 0.82 + 0.18 * sin(uTime * (0.7 + 2.0 * r.z) + r.y * 40.0);
  vec3 tint = mix(vec3(1.0, 0.8, 0.62), vec3(0.68, 0.8, 1.0), smoothstep(0.15, 0.7, seed.z));
  return tint * bright * twinkle * smoothstep(radius, radius * 0.25, dist) * min(1.0, size / radius);
}

void main() {
  vec3 d = normalize(vRay);
  vec3 c = clearSky(d);

  if (uNight > 0.01 && d.y > 0.0) {
    float pixel = length(fwidth(d));
    vec3 axis = normalize(vec3(0.62, 0.5, 0.45));
    float across = dot(d, axis) + 0.06;
    float band = exp(-across * across * 16.0) * 0.6;
    c += band * uNight * vec3(0.045, 0.035, 0.075);
    vec3 s = stars(d, 30.0, 0.2, 0.0019, pixel) * 1.7 + stars(d, 70.0, 0.12 + band * 0.2, 0.0011, pixel) + stars(d, 170.0, 0.05 + band * 0.5, 0.0006, pixel) * 0.6;
    c += s * uNight * uNight * smoothstep(0.02, 0.3, d.y);

    float m = dot(d, uMoon);
    c += vec3(0.16, 0.22, 0.42) * uNight * (0.35 * pow(max(m, 0.0), 40.0) + 0.7 * pow(max(m, 0.0), 500.0));
    float edge = length(d - uMoon) / 0.029;
    if (edge < 1.1) {
      vec2 face = vec2(dot(d - uMoon, normalize(cross(vec3(0, 1, 0), uMoon))), d.y - uMoon.y) / 0.029;
      float seas = smoothstep(0.4, 0.62, texture(uStreaks, face * 0.11 + 0.62).r);
      float limb = sqrt(max(1.0 - edge * edge, 0.0));
      vec3 moon = mix(vec3(1.02, 0.98, 0.88), vec3(0.62, 0.67, 0.78), seas * 0.85) * (0.7 + 0.35 * limb);
      float soft = max(pixel / 0.029, 0.03);
      c = mix(c, moon, smoothstep(1.0 + soft, 1.0 - soft, edge) * uNight);
    }
  }

  if (d.y > 0.0) {
    vec2 plane = d.xz / (d.y + 0.16);
    vec2 drift = vec2(uTime * 0.0011, 0.0);
    vec2 bend = vec2(texture(uStreaks, plane * 0.05 + 0.4).r, texture(uStreaks, plane * 0.05).r) - 0.5;
    vec2 q = mat2(0.94, 0.34, -0.34, 0.94) * plane + bend * 1.5;
    float veil = texture(uStreaks, q * vec2(0.035, 0.11) + drift).r;
    float comb = texture(uStreaks, q * vec2(0.05, 0.42) + drift * 1.6).r;
    float hair = texture(uStreaks, q * vec2(0.11, 1.3) + drift * 2.0).r;
    float patches = texture(uStreaks, plane * 0.032 + 0.71 + drift * 0.5).r;
    float ice = smoothstep(0.42, 0.95, veil * 0.45 + comb * 0.33 + hair * 0.22 + (patches - 0.5) * 1.1);
    ice *= smoothstep(0.03, 0.22, d.y) * mix(0.55, 0.05, uNight);
    /* Ice crystals throw most light forward, so cirrus glows around the sun and stays thin elsewhere. */
    float mu = max(dot(d, uSun), 0.0);
    vec3 lit = uCloudSun * (0.3 + 1.6 * pow(mu, 24.0) + 0.5 * pow(mu, 4.0)) + uCloudSky * 0.7;
    c = c * (1.0 - ice * 0.75) + lit * ice;
  }

  float disc = length(d - uSun) / 0.013;
  float risen = smoothstep(-0.03, 0.03, uSun.y);
  c += uGlow * risen * (0.5 * exp(-disc * 0.22) + 1.6 * exp(-disc * 0.9));
  c = mix(c, (uGlow * 0.5 + 0.5) * 26.0, risen * smoothstep(1.1, 0.9, disc));

  gl_FragColor = vec4(c, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (dither(gl_FragCoord.xy) - 0.5) / 255.0;
}`;

const createSky: CreateRig = (gl, tier, scene) => {
  const air = createAir();
  const streaks = bakeStreaks(gl);
  const map = createSkyMap();
  const material = new ShaderMaterial({
    vertexShader: SCREEN_VERT,
    fragmentShader: FRAG,
    depthWrite: false,
    uniforms: {
      uSky: map.uniform,
      uSun: { value: air.sun },
      uGlow: { value: air.glow },
      uMoon: { value: air.moon },
      uCloudSun: { value: air.cloudSun },
      uCloudSky: { value: air.cloudSky },
      uNight: { value: 0 },
      uTime: { value: 0 },
      uStreaks: { value: streaks.texture },
    },
  });
  const dome = createScreen(material);
  dome.renderOrder = 10;

  const key = new DirectionalLight();
  key.castShadow = true;
  key.shadow.mapSize.setScalar(tier === "full" ? 2048 : 1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -2.4;
  key.shadow.camera.right = key.shadow.camera.top = 2.4;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 14;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.012;
  key.shadow.radius = 3;
  const fill = new HemisphereLight();
  const fog = new FogExp2(0xffffff, 0.0062);
  scene.fog = fog;

  return {
    object: new Group().add(dome, key, key.target, fill),
    update(world, camera) {
      sampleAir(world.day, air);
      map.update(gl, camera, air);
      material.uniforms.uNight.value = air.night;
      material.uniforms.uTime.value = world.time;
      const { at } = world.saga.hero;
      key.target.position.set(at[0], at[1] + 0.95, at[2]);
      key.position.copy(air.light).multiplyScalar(7).add(key.target.position);
      key.color.copy(air.lightColor);
      key.intensity = air.lightPower;
      fill.color.copy(air.hemiSky);
      fill.groundColor.copy(air.hemiGround);
      fill.intensity = air.hemiPower;
      fog.color.copy(air.horizon);
    },
    dispose() {
      if (scene.fog === fog) scene.fog = null;
      streaks.dispose();
      map.dispose();
      dome.geometry.dispose();
      material.dispose();
      key.dispose();
      fill.dispose();
    },
  };
};

export const Sky = ({ world }: SceneProps) => <RigMount world={world} create={createSky} />;
