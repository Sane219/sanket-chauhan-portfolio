import { Color, DoubleSide, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, RGBADepthPacking, Uniform, Vector3, type Material, type Texture } from "three";

export const AMBER = new Color("#ff8a2a");

/** Shared by every material of the machine, so one write a frame moves everything. */
export const createUniforms = (wear: Texture) => ({
  uWear: new Uniform(wear),
  uTime: new Uniform(0),
  /** How far the flight has got, which decides what has locked into place. */
  uReach: new Uniform(-1),
  /** Middle and radius of the part of the machine under load. */
  uHot: new Uniform(new Vector3(0, -99, 0)),
  uHotSize: new Uniform(1),
  /** Squeezes the load along an axis, so it can follow a long part. */
  uHotShape: new Uniform(new Vector3(1, 1, 1)),
  uPower: new Uniform(0),
  /** How far along each trace the current has got. Only the opening holds it back. */
  uFront: new Uniform(1e4),
  uAmber: new Uniform(AMBER),
});
export type Uniforms = ReturnType<typeof createUniforms>;

/** Parts fly in from above, turning, and stop hard. aLock is when to land, and a random number. */
const LOCK = /* glsl */ `
#ifdef USE_INSTANCING
attribute vec2 aLock;
#endif
uniform float uReach;
varying vec3 vWorld;
varying vec3 vLocal;
varying vec3 vFacing;
varying float vLanding;
mat3 lockTurn; vec3 lockMove; float lockSize;
void lockIn() {
  lockTurn = mat3(1.0); lockMove = vec3(0.0); lockSize = 1.0; vLanding = 0.0;
#ifdef USE_INSTANCING
  float t = clamp((uReach - aLock.x + 0.16) / 0.16, 0.0, 1.0);
  float left = pow(1.0 - t, 3.0);
  float s = aLock.y;
  float a = left * (s - 0.5) * 5.0, b = left * (fract(s * 7.31) - 0.5) * 3.0;
  float ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
  lockTurn = mat3(ca, 0.0, -sa, 0.0, 1.0, 0.0, sa, 0.0, ca) * mat3(1.0, 0.0, 0.0, 0.0, cb, sb, 0.0, -sb, cb);
  lockMove = vec3((fract(s * 3.7) - 0.5) * 5.0, 5.0 + 5.0 * fract(s * 5.3), (fract(s * 9.1) - 0.5) * 5.0) * left;
  lockSize = smoothstep(0.0, 0.25, t);
  vLanding = smoothstep(0.86, 0.97, t) * (1.0 - smoothstep(0.97, 1.0, t));
#endif
}
`;

interface Recipe {
  color: string;
  metalness: number;
  roughness: number;
  /** How strongly scratches, smudges and brushing show. */
  wear: [scratch: number, smudge: number, brush: number];
  /** Wear pattern repeats per centimetre. */
  scale: number;
  coat?: number;
  /** Light the surface gives off by itself, so the name can be read in the dark. */
  lit?: number;
  /** Clear when seen straight on, bright at the edges. */
  clear?: boolean;
  /** Broken into marks as fine as laser etching when seen close. */
  etched?: boolean;
}
const RECIPES: Record<string, Recipe> = {
  steel: { color: "#b9bcc2", metalness: 1, roughness: 0.27, wear: [0.4, 0.3, 0.16], scale: 0.32 },
  alu: { color: "#6b7078", metalness: 1, roughness: 0.4, wear: [0.3, 0.2, 0.35], scale: 0.22 },
  dark: { color: "#20242b", metalness: 0.92, roughness: 0.36, wear: [0.35, 0.3, 0.2], scale: 0.2 },
  copper: { color: "#e0956c", metalness: 1, roughness: 0.25, wear: [0.2, 0.3, 0], scale: 0.3 },
  gold: { color: "#e7b153", metalness: 1, roughness: 0.27, wear: [0.3, 0.2, 0], scale: 0.4 },
  tin: { color: "#a9adb1", metalness: 1, roughness: 0.46, wear: [0.2, 0.35, 0], scale: 0.6 },
  plastic: { color: "#101216", metalness: 0, roughness: 0.44, wear: [0.25, 0.3, 0], scale: 0.18 },
  epoxy: { color: "#17191d", metalness: 0, roughness: 0.58, wear: [0.15, 0.22, 0], scale: 0.4 },
  ferrite: { color: "#2b2d31", metalness: 0.15, roughness: 0.72, wear: [0.2, 0.3, 0], scale: 0.35 },
  ceramic: { color: "#8d6a45", metalness: 0, roughness: 0.46, wear: [0, 0.2, 0], scale: 0.8 },
  tape: { color: "#a8660e", metalness: 0, roughness: 0.3, wear: [0.1, 0.25, 0], scale: 0.3, coat: 0.6 },
  pcb: { color: "#0c1417", metalness: 0, roughness: 0.4, wear: [0.12, 0.2, 0], scale: 0.09, coat: 0.35 },
  mark: { color: "#aeb4b8", metalness: 0, roughness: 0.6, wear: [0, 0.2, 0], scale: 0.5, etched: true },
  enamel: { color: "#efe9dc", metalness: 0, roughness: 0.42, wear: [0.3, 0.14, 0], scale: 0.9, lit: 0.2 },
  glass: { color: "#26343b", metalness: 0, roughness: 0.04, wear: [0.05, 0.15, 0], scale: 0.4, clear: true },
  glow: { color: "#1a0d04", metalness: 0, roughness: 0.5, wear: [0, 0, 0], scale: 1 },
};
export type MaterialName = keyof typeof RECIPES;

function dress(material: MeshStandardMaterial, uniforms: Uniforms, recipe: Recipe, glow: boolean) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uMarks: new Uniform(new Vector3(...recipe.wear)), uScale: new Uniform(recipe.scale) });
    shader.vertexShader = LOCK + shader.vertexShader
      .replace("#include <beginnormal_vertex>", "lockIn();\nvec3 objectNormal = lockTurn * normal;")
      .replace("#include <begin_vertex>", `vec3 transformed = lockTurn * (position * lockSize) + lockMove;
        vLocal = position; vFacing = normal;`)
      .replace("#include <worldpos_vertex>", `#include <worldpos_vertex>
        vec4 placed = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          placed = instanceMatrix * placed;
        #endif
        vWorld = (modelMatrix * placed).xyz;`);
    shader.fragmentShader = `
      uniform sampler2D uWear;
      uniform vec3 uMarks, uHot, uHotShape, uAmber;
      uniform float uScale, uHotSize, uPower, uTime;
      varying vec3 vWorld, vLocal, vFacing;
      varying float vLanding;
      vec3 marks;
      ${shader.fragmentShader}`
      .replace("#include <color_fragment>", `
        vec3 way = abs(vFacing);
        vec2 spot = way.y > max(way.x, way.z) ? vLocal.xz : way.x > way.z ? vLocal.zy : vLocal.xy;
        marks = texture2D(uWear, spot * uScale + floor(vWorld.xz * 0.21) * 0.37).rgb;
        #ifdef USE_COLOR
          float shade = vColor.r;
          diffuseColor.rgb *= mix(0.5, 1.0, shade);
        #endif
        diffuseColor.rgb *= 1.0 - uMarks.y * 0.55 * (1.0 - marks.g);
        ${recipe.etched ? `vec2 point = floor(spot / 0.0125);
        float ink = step(0.45, fract(sin(dot(point, vec2(12.9898, 78.233))) * 43758.5453));
        diffuseColor.rgb = mix(vec3(0.02), diffuseColor.rgb, mix(ink, 0.5, smoothstep(0.35, 0.9, fwidth(spot.x + spot.y) / 0.0125)));` : ""}`)
      .replace("#include <roughnessmap_fragment>", `
        float roughnessFactor = roughness + (marks.g - 0.5) * uMarks.y * 0.7 + (marks.b - 0.5) * uMarks.z - marks.r * uMarks.x * 0.35;
        roughnessFactor = clamp(roughnessFactor, 0.09, 1.0);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        vec2 lean = vec2(dFdx(marks.r + marks.b * 0.35), dFdy(marks.r + marks.b * 0.35));
        normal = normalize(normal - vec3(lean, 0.0) * (uMarks.x + uMarks.z) * 0.5);
        ${recipe.clear ? "diffuseColor.a = mix(0.2, 0.9, pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.0));" : ""}`)
      .replace("#include <aomap_fragment>", `
        #ifdef USE_COLOR
          reflectedLight.indirectDiffuse *= shade;
          reflectedLight.indirectSpecular *= mix(shade, shade * shade, 0.5);
          reflectedLight.directSpecular *= mix(0.25, 1.0, shade);
        #endif
        #include <aomap_fragment>`)
      .replace("#include <emissivemap_fragment>", `
        float load = exp(-pow(length((vWorld - uHot) * uHotShape) / uHotSize, 2.0)) * uPower;
        ${glow ? "totalEmissiveRadiance += uAmber * (0.7 + 2.0 * load) * (0.25 + 0.75 * uPower);" : "totalEmissiveRadiance += uAmber * diffuseColor.rgb * load * 0.2;"}
        ${recipe.etched ? "totalEmissiveRadiance += uAmber * load * ink * 0.9;" : ""}
        ${recipe.lit ? `totalEmissiveRadiance += diffuseColor.rgb * ${recipe.lit.toFixed(2)};` : ""}
        totalEmissiveRadiance += uAmber * vLanding * 0.6;`);
  };
}

export function createMaterials(uniforms: Uniforms) {
  const made = new Map<string, MeshStandardMaterial>();
  for (const [name, recipe] of Object.entries(RECIPES)) {
    const base = { color: recipe.color, metalness: recipe.metalness, roughness: recipe.roughness, vertexColors: true };
    const material = recipe.coat
      ? new MeshPhysicalMaterial({ ...base, clearcoat: recipe.coat, clearcoatRoughness: 0.22 })
      : new MeshStandardMaterial(base);
    if (recipe.clear) Object.assign(material, { transparent: true, depthWrite: false, envMapIntensity: 3.5 });
    dress(material, uniforms, recipe, name === "glow");
    material.name = name;
    made.set(name, material);
  }
  /** Shadows have to follow the parts while they fly in. */
  const shadow = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide });
  shadow.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = LOCK + shader.vertexShader.replace("#include <begin_vertex>", "lockIn();\nvec3 transformed = lockTurn * (position * lockSize) + lockMove;");
  };
  return {
    shadow,
    get(name: string): Material {
      const material = made.get(name.replace(/\.\d+$/, ""));
      if (!material) throw new Error(`The machine has no material called "${name}"`);
      return material;
    },
    dispose() {
      for (const m of made.values()) m.dispose();
      shadow.dispose();
    },
  };
}
