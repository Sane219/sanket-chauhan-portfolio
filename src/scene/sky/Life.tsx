import { BufferAttribute, DoubleSide, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Color, UniformsLib, UniformsUtils } from "three";
import type { SceneProps } from "../world";
import { createAir, sampleAir } from "./air";
import { premultiplied, RigMount, type CreateRig } from "./rig";

/** Birds far out over the clouds. They give the eye something to measure the sky with. */
const BIRD_VERT = /* glsl */ `
in vec4 bird;
in float wing;
uniform float uTime;
varying float vWing;
#include <fog_pars_vertex>
void main() {
  float t = uTime * 0.045 + bird.x * 0.05;
  float beat = uTime * (5.0 + bird.w) + bird.w * 40.0;
  float glide = smoothstep(-0.2, 0.5, sin(uTime * 0.6 + bird.w * 17.0));
  vec2 centre = vec2(-26.0 + 30.0 * sin(t), -62.0 + 20.0 * cos(t * 0.8));
  vec2 ahead = normalize(vec2(30.0 * cos(t), -16.0 * sin(t * 0.8)) + 1e-3);
  vec3 p = position * 0.62;
  p.y += abs(wing) * (sin(beat - abs(wing) * 0.9) * 0.42 * glide + 0.1);
  vec3 at = vec3(centre.x, 5.0 + 3.0 * sin(t * 1.7), centre.y) + bird.xyz * vec3(1.0, 0.7, 1.0);
  at.xz += p.z * ahead + p.x * vec2(-ahead.y, ahead.x);
  at.y += p.y + 0.3 * sin(uTime * 0.7 + bird.w * 9.0);
  vec4 mvPosition = viewMatrix * vec4(at, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  vWing = abs(wing);
  #include <fog_vertex>
}`;
const BIRD_FRAG = /* glsl */ `
uniform vec3 uTint;
uniform float uDay;
varying float vWing;
#include <common>
#include <fog_pars_fragment>
void main() {
  gl_FragColor = vec4(uTint * (0.7 + 0.5 * vWing), 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
  gl_FragColor *= uDay;
}`;

/** Specks close to the lens that light up when they pass in front of the sun. */
const MOTE_VERT = /* glsl */ `
in vec4 mote;
uniform float uTime;
out vec2 vAt;
out float vGlow;
uniform vec3 uLight;
void main() {
  vec3 drift = vec3(uTime * 0.13, uTime * 0.05 + 0.2 * sin(uTime * 0.4 + mote.w * 30.0), uTime * 0.04);
  vec3 span = vec3(7.0, 4.0, 7.0);
  vec3 at = cameraPosition + (fract(mote.xyz + (drift - cameraPosition) / span) - 0.5) * span;
  vec4 view = viewMatrix * vec4(at, 1.0);
  float far = -view.z;
  /* Out of focus near the lens: larger and fainter. */
  float blur = clamp(1.4 / max(far, 0.2) - 0.35, 0.0, 2.0);
  float size = 0.0035 + 0.006 * blur * far * 0.6;
  view.xy += position.xy * size * (0.6 + mote.w);
  vAt = position.xy;
  vec3 ray = normalize(at - cameraPosition);
  float toSun = max(dot(ray, uLight), 0.0);
  vGlow = (0.12 + 2.4 * pow(toSun, 10.0)) / (1.0 + blur * 5.0) * smoothstep(0.25, 0.7, far) * smoothstep(3.5, 2.4, far);
  gl_Position = projectionMatrix * view;
}`;
const MOTE_FRAG = /* glsl */ `
in vec2 vAt;
in float vGlow;
uniform vec3 uSunlight;
void main() {
  float a = smoothstep(1.0, 0.55, length(vAt)) * vGlow * 0.35;
  gl_FragColor = vec4(uSunlight, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * a, a * 0.15);
}`;

const FLOCK = 17;
const createLife: CreateRig = (_gl, tier) => {
  const air = createAir();
  let state = 7;
  const next = () => (state = (state * 16807) % 2147483647) / 2147483647;

  const birdShape = new InstancedBufferGeometry();
  // Two bent wings and a sliver of body, nose towards +z.
  const wing = [0, 0, 0.32, 0, 0, -0.3, 0.75, 0, 0.12, 0.75, 0, 0.12, 0, 0, -0.3, 0.7, 0, -0.16, 0.75, 0, 0.12, 0.7, 0, -0.16, 1.7, 0, -0.42];
  const mirrored = wing.map((v, i) => (i % 3 === 0 ? -v : v));
  const position = new Float32Array([...wing, ...mirrored]);
  birdShape.setAttribute("position", new BufferAttribute(position, 3));
  birdShape.setAttribute("wing", new BufferAttribute(Float32Array.from({ length: position.length / 3 }, (_, i) => position[i * 3]), 1));
  const birds = Array.from({ length: FLOCK }, (_, i) => {
    const row = Math.ceil(i / 2);
    const side = i % 2 ? 1 : -1;
    return [side * row * 1.7 + next() * 1.4, next() * 1.6, -row * 1.3 + next() * 1.4, next()];
  });
  birdShape.setAttribute("bird", new InstancedBufferAttribute(new Float32Array(birds.flat()), 4));
  birdShape.instanceCount = FLOCK;
  const birdPaint = new ShaderMaterial({
    vertexShader: BIRD_VERT,
    fragmentShader: BIRD_FRAG,
    uniforms: UniformsUtils.merge([UniformsLib.fog, { uTime: { value: 0 }, uDay: { value: 1 }, uTint: { value: new Color(0.03, 0.03, 0.045) } }]),
    side: DoubleSide,
    transparent: true,
    fog: true,
    ...premultiplied,
  });
  const flock = new Mesh(birdShape, birdPaint);

  const count = tier === "full" ? 260 : 70;
  const moteShape = new InstancedBufferGeometry();
  moteShape.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
  moteShape.setAttribute("mote", new InstancedBufferAttribute(Float32Array.from({ length: count * 4 }, next), 4));
  moteShape.instanceCount = count;
  const motePaint = new ShaderMaterial({
    vertexShader: MOTE_VERT,
    fragmentShader: MOTE_FRAG,
    uniforms: { uTime: { value: 0 }, uLight: { value: air.light }, uSunlight: { value: air.lightColor } },
    transparent: true,
    depthWrite: false,
    ...premultiplied,
  });
  const motes = new Mesh(moteShape, motePaint);
  flock.frustumCulled = motes.frustumCulled = false;
  motes.renderOrder = 12;

  return {
    object: new Group().add(flock, motes),
    update(world) {
      sampleAir(world.day, air);
      birdPaint.uniforms.uTime.value = motePaint.uniforms.uTime.value = world.time;
      birdPaint.uniforms.uDay.value = 1 - air.night;
      flock.visible = air.night < 0.99;
    },
    dispose() {
      for (const r of [birdShape, birdPaint, moteShape, motePaint]) r.dispose();
    },
  };
};

export const Life = ({ world }: SceneProps) => <RigMount world={world} create={createLife} />;
