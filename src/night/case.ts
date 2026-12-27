import { AdditiveBlending, BoxGeometry, CircleGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, PlaneGeometry, Quaternion, ShaderMaterial, Color, Vector3, type Material } from "three";
import type { Batch } from "./build";
import { up } from "./journey";
import layout from "./layout.json";

type MakeBatch = (part: string, spots: Matrix4[]) => Batch;

/** The wall the ports look out of stands just outside their mouths. */
const REAR = -12.32;
/** Three case fans in the far wall, lit from behind. The flight turns in front of them. */
const FANS = [-4.6, 8.6, 21.8].map((x) => up(x, 21.4, 6.1));

/** Openings in the rear wall: middle across, middle up, half width, half height. */
const PORTS: number[][] = [
  [layout.ports.ethernet, 0.74, 0.86, 0.76],
  ...layout.ports.usb.map((y) => [y, 0.81, 0.78, 0.86]),
];

/** Sheet steel with punched holes. The holes are cut in the shader, so they stay round however close the camera is. */
function punched(steel: Material, cut: string, color = "#2a3038", metalness = 1) {
  const sheet = steel.clone() as MeshStandardMaterial;
  sheet.vertexColors = false;
  sheet.color.set(color);
  sheet.metalness = metalness;
  sheet.onBeforeCompile = (shader, gl) => {
    steel.onBeforeCompile(shader, gl);
    // One sheet is one piece, so its wear must not jump from tile to tile as it does between parts.
    shader.fragmentShader = shader.fragmentShader.replace("floor(vWorld.xz * 0.21) * 0.37", "0.0").replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n${cut}`);
  };
  sheet.customProgramCacheKey = () => cut;
  return sheet;
}
const HOLES = (across: string, pitch = "0.62") => `
  vec2 hole = vec2(${across}, vWorld.y) / ${pitch};
  hole.x += 0.5 * mod(floor(hole.y / 0.866), 2.0);
  vec2 cell = vec2(fract(hole.x) - 0.5, (fract(hole.y / 0.866) - 0.5) * 0.866);`;

/** The box round the machine, so the flight always has a room to turn in and a wall to leave through. */
export function createCase(make: MakeBatch, steel: Material) {
  const group = new Group();
  const trash: { dispose: () => void }[] = [];
  const box = new BoxGeometry();
  trash.push(box);
  const wall = (at: Vector3, size: [number, number, number], paint: Material) => {
    const mesh = new Mesh(box, paint);
    mesh.position.copy(at);
    mesh.scale.set(...size);
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  const plain = punched(steel, "");
  const ports = PORTS.map(([y, z, w, h]) => `if (abs(vWorld.z - ${(-y).toFixed(3)}) < ${w.toFixed(2)} && abs(vWorld.y - ${z.toFixed(3)}) < ${h.toFixed(2)}) discard;`).join("\n");
  const rims = PORTS.map(([y, z, w, h]) => `{ vec2 out2 = abs(vec2(vWorld.z - ${(-y).toFixed(3)}, vWorld.y - ${z.toFixed(3)})) - vec2(${w.toFixed(2)}, ${h.toFixed(2)}); float gap = max(out2.x, out2.y); press *= mix(1.0, 2.1, smoothstep(0.1, 0.02, gap)) * mix(0.45, 1.0, smoothstep(0.1, 0.22, abs(gap - 0.14) + 0.1)); }`).join("\n");
  const rear = punched(steel, `${ports}
    float press = 1.0;
    ${rims}
    /* The ports sit in a pressed shield with a seam round it. */
    vec2 shield = abs(vec2(vWorld.z + 6.0, vWorld.y - 0.95)) - vec2(5.6, 1.32);
    press *= mix(0.3, 1.0, smoothstep(0.0, 0.05, abs(max(shield.x, shield.y))));
    diffuseColor.rgb *= press;${HOLES("vWorld.z", "0.4")} if (vWorld.y > 2.95 && vWorld.y < 11.4 && length(cell) < 0.3) discard;`, "#7d8288", 0.85);
  const far = punched(steel, `
    float ring = length(vec2(mod(vWorld.x + 11.2, 13.2) - 6.6, vWorld.y - 6.1));
    if (ring < 5.75 && abs(vWorld.x - 8.6) < 19.8) discard;${HOLES("vWorld.x")} if (ring > 7.6 && vWorld.y < 0.9 && vWorld.y > -0.6 && length(cell) < 0.36) discard;`);
  trash.push(plain, rear, far);
  wall(up(REAR, 2, 5.4), [0.16, 13.4, 39], rear);
  wall(up(12, 20.4, 5.4), [48, 13.4, 0.16], far);
  // Warm light from inside leaks through the vent. It faces out, so the flight inside never sees it.
  const leak = new PlaneGeometry(36, 8).rotateY(-Math.PI / 2);
  const warm = new ShaderMaterial({
    uniforms: { uLeak: { value: 0.2 } },
    vertexShader: "varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform float uLeak; varying vec2 vAt; void main() { float a = exp(-pow((vAt.x - 0.52) * 3.4, 2.0)) * smoothstep(1.0, 0.0, vAt.y); gl_FragColor = vec4(vec3(1.0, 0.3, 0.05) * uLeak * a, 1.0); }",
  });
  const inside = new Mesh(leak, warm);
  inside.position.copy(up(REAR + 0.5, 2, 6.6));
  group.add(inside);
  trash.push(leak, warm);
  // Folded edges and rails catch the light where two sheets meet.
  for (const x of [REAR + 0.25, 36]) wall(up(x, 20.1, 5.4), [0.5, 13.4, 0.5], plain);
  wall(up(12, 20.0, 12), [48, 0.5, 0.9], plain);
  wall(up(12, 20.0, -0.9), [48, 0.4, 0.9], plain);
  wall(up(REAR + 0.3, 2, 12), [0.8, 0.5, 39], plain);

  const face = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), Math.PI / 2);
  const spots = FANS.map((at) => new Matrix4().compose(at, face, new Vector3(1, 1, 1)));
  const rotors = make("fan_rotor", spots);
  group.add(make("fan_frame", spots).group, make("fan_guard", spots).group, rotors.group);
  const disc = new CircleGeometry(7, 40);
  const cold = new ShaderMaterial({
    uniforms: { uColor: { value: new Color("#4d9cc8") } },
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 uColor; varying vec2 vAt; void main() { gl_FragColor = vec4(uColor * 1.5 * smoothstep(7.0, 1.0, length(vAt)), 1.0); }",
    transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2,
  });
  trash.push(disc, cold);
  for (const at of FANS) {
    const light = new Mesh(disc, cold);
    light.position.copy(at).add(up(0, 2.6, 0));
    group.add(light);
  }

  const m = new Matrix4();
  const spin = new Matrix4();
  return {
    group,
    /** How brightly the machine shines out through its own vent. */
    leak(light: number) {
      warm.uniforms.uLeak.value = light;
    },
    turn(time: number) {
      spots.forEach((spot, i) => rotors.move(i, m.copy(spot).multiply(spin.makeRotationY(time * (2.6 + i * 0.4)))));
      rotors.touch();
    },
    dispose: () => trash.forEach((d) => d.dispose()),
  };
}
