import { Color, DoubleSide, MeshDepthMaterial, MeshPhysicalMaterial, MeshStandardMaterial, RGBADepthPacking, Uniform, Vector2, Vector3, Vector4, type Material, type Texture } from "three";
import { createPieces, PIECES } from "./blocks";
import { MEMORY_Y } from "./journey";
import layout from "./layout.json";

export const AMBER = new Color("#ff8a2a");
export const PACKETS = 8;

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
  /** Where each loose piece is and how it glows. blocks.ts has the numbers. */
  uPieces: new Uniform(createPieces()),
  /** A wave that runs through the machine from whatever was touched: its middle, how far it has got, and how strong it is. */
  uSurge: new Uniform(new Vector4(0, 0, 0, 0)),
  uSurgeGain: new Uniform(0),
  /** Whatever is raised out of its surroundings, a coil or a district of the chip: x and z of its middle, radius, height. */
  uLift: new Uniform(new Vector4(0, 0, 0, 0)),
  /** The memory stick being read: where it stands, how bright, and the clock of its bits. */
  uStick: new Uniform(new Vector3(0, 0, 0)),
  uChips: new Uniform(new Float32Array(10)),
  /** Heat of each power phase, and how far the vapour in the cooler's pipes has risen. */
  uPhases: new Uniform(new Float32Array(layout.phases.length)),
  uVapour: new Uniform(new Vector2(0, 0)),
  /** Packets on the network cable, as distances from the nose of the plug. */
  uPackets: new Uniform(new Float32Array(PACKETS).fill(-9)),
});
export type Uniforms = ReturnType<typeof createUniforms>;

/** Parts fly in from above, turning, and stop hard. aLock is when to land, a random number, and 1 when a wave can make it hop. */
const LOCK = /* glsl */ `
#ifdef USE_INSTANCING
attribute vec3 aLock;
#endif
uniform float uReach, uSurgeGain, uPackets[${PACKETS}];
uniform vec4 uPieces[${PIECES.count}], uSurge, uLift;
varying vec3 vWorld;
varying vec3 vLocal;
varying vec3 vFacing;
varying float vLanding, vGlow;
mat3 lockTurn; vec3 lockMove; float lockSize;
void lockIn() {
  lockTurn = mat3(1.0); lockMove = vec3(0.0); lockSize = 1.0; vLanding = vGlow = 0.0;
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
  vec3 root = instanceMatrix[3].xyz;
  float front = distance(root, uSurge.xyz) - uSurge.w;
  lockMove.y += aLock.z * uSurgeGain * 0.16 * exp(-front * front * 1.4);
  float held = aLock.z * (1.0 - smoothstep(uLift.z * 0.6, uLift.z, distance(root.xz, uLift.xy)));
  lockMove.y += held * uLift.w;
  vGlow = held * uLift.w * 0.12;
#endif
}
/* A loose piece carries its number in the green of its shade. */
void loosen(inout vec3 at, inout vec3 facing) {
#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
  int piece = int(color.g * 85.0 + 0.5);
  if (piece == 0) return;
  vec4 move = uPieces[piece];
  vGlow += move.w;
  if (piece >= ${PIECES.leaf} && piece < ${PIECES.cable}) {
    float ca = cos(move.x), sa = sin(move.x);
    vec2 p = vec2(at.x * (1.0 + move.y), at.y - 0.58);
    at.xy = vec2(p.x * ca - p.y * sa + move.z, p.x * sa + p.y * ca + 0.58);
    facing.xy = vec2(facing.x * ca - facing.y * sa, facing.x * sa + facing.y * ca);
  } else if (piece >= ${PIECES.cable} && piece < ${PIECES.led}) {
    float run = length(at - vec3(0.0, 0.78, 0.0));
    for (int i = 0; i < ${PACKETS}; i++) {
      float d = (run - uPackets[i]) * 3.4;
      float bulge = exp(-d * d);
      vGlow += bulge * 2.4 * (1.0 - smoothstep(4.5, 5.5, run));
      if (piece == ${PIECES.cable}) at += facing * bulge * 0.06;
    }
  } else {
    /* Bars and pillars keep their feet on the floor and stretch. */
    float foot = piece >= ${PIECES.edge} || piece < ${PIECES.bar} ? -1.0 : piece >= ${PIECES.node} ? 0.4 : piece >= ${PIECES.volume} ? 0.28 : 0.5;
    if (at.y > foot) at += move.xyz;
  }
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
  /** Shows what is stored in the memory being read. */
  stores?: boolean;
  /** Glows with the heat of its power phase, and with the vapour in the cooler. */
  heats?: number;
  /** Broken into marks as fine as laser etching when seen close. */
  etched?: boolean;
}
const RECIPES: Record<string, Recipe> = {
  steel: { color: "#b9bcc2", metalness: 1, roughness: 0.27, wear: [0.4, 0.3, 0.16], scale: 0.32 },
  alu: { color: "#6b7078", metalness: 1, roughness: 0.4, wear: [0.3, 0.2, 0.35], scale: 0.22 },
  dark: { color: "#20242b", metalness: 0.92, roughness: 0.36, wear: [0.35, 0.3, 0.2], scale: 0.2 },
  copper: { color: "#e0956c", metalness: 1, roughness: 0.25, wear: [0.2, 0.3, 0], scale: 0.3, heats: 1 },
  gold: { color: "#e7b153", metalness: 1, roughness: 0.27, wear: [0.3, 0.2, 0], scale: 0.4 },
  tin: { color: "#a9adb1", metalness: 1, roughness: 0.46, wear: [0.2, 0.35, 0], scale: 0.6 },
  plastic: { color: "#101216", metalness: 0, roughness: 0.44, wear: [0.25, 0.3, 0], scale: 0.18 },
  epoxy: { color: "#17191d", metalness: 0, roughness: 0.58, wear: [0.15, 0.22, 0], scale: 0.4, stores: true },
  ferrite: { color: "#2b2d31", metalness: 0.15, roughness: 0.72, wear: [0.2, 0.3, 0], scale: 0.35, heats: 0.08 },
  ceramic: { color: "#8d6a45", metalness: 0, roughness: 0.46, wear: [0, 0.2, 0], scale: 0.8 },
  tape: { color: "#a8660e", metalness: 0, roughness: 0.3, wear: [0.1, 0.25, 0], scale: 0.3, coat: 0.6 },
  pcb: { color: "#0c1417", metalness: 0, roughness: 0.4, wear: [0.12, 0.2, 0], scale: 0.09, coat: 0.35 },
  mark: { color: "#aeb4b8", metalness: 0, roughness: 0.6, wear: [0, 0.2, 0], scale: 0.5, etched: true },
  enamel: { color: "#efe9dc", metalness: 0, roughness: 0.42, wear: [0.3, 0.14, 0], scale: 0.9, lit: 0.2 },
  glass: { color: "#6f8a96", metalness: 0, roughness: 0.1, wear: [0.3, 0.3, 0], scale: 0.4, clear: true },
  glow: { color: "#1a0d04", metalness: 0, roughness: 0.5, wear: [0, 0, 0], scale: 1 },
};
export type MaterialName = keyof typeof RECIPES;

/** Ten chips stand along the stick being read. A live one shows its cells, row by row. */
const STORE = `
  if (uAnswers.y + uTraits.y > 0.5 && uStick.y > 0.0 && abs(vWorld.x - uStick.x) < 0.24 && vWorld.y > 1.24) {
    float along = -vWorld.z - ${MEMORY_Y.toFixed(2)};
    float side = abs(along) - 0.91;
    float slot = floor(side / 1.08);
    if (side > 0.0 && slot < 5.0) {
      float heat = uChips[int(along < 0.0 ? 4.0 - slot : 5.0 + slot)] * uStick.y;
      if (uTraits.y > 0.5) totalEmissiveRadiance += uAmber * heat * 1.6;
      vec2 cell = vec2((side - slot * 1.08) * 11.0, vLocal.y * 11.0);
      vec2 inCell = abs(fract(cell) - 0.5);
      float bit = step(0.52, fract(sin(dot(floor(cell), vec2(12.99, 78.23)) + floor(uStick.z + floor(cell.y) * 0.13) * 3.17 + slot) * 43758.5));
      float row = exp(-abs(fract(floor(cell.y) / 12.0 + uStick.z * 0.31) - 0.5) * 9.0);
      float crisp = 1.0 - smoothstep(0.5, 1.3, fwidth(cell.x));
      float lit = mix(0.42, bit * step(max(inCell.x, inCell.y), 0.34), crisp);
      totalEmissiveRadiance += uAmber * heat * (0.025 + lit * (0.32 + 1.5 * row)) * uAnswers.y;
    }
  }`;
const HEAT = `
  if (uAnswers.z <= 0.0) {
  } else if (vWorld.y < 1.9 && abs(vWorld.x + 7.35) < 0.62) {
    float phase = (${layout.phases[0].toFixed(2)} + vWorld.z) / 1.22 + 0.5;
    if (phase > 0.0 && phase < ${layout.phases.length}.0) {
      float heat = uPhases[int(phase)];
      /* Every turn of the wire is brightest along its middle, so the winding stays legible while it glows. */
      float turned = abs(dot(normal, normalize(vViewPosition)));
      float middle = 0.12 + 0.88 * turned * turned * turned;
      totalEmissiveRadiance += mix(vec3(1.0, 0.12, 0.01), vec3(1.0, 0.36, 0.08), heat) * heat * heat * 1.25 * uAnswers.z * middle;
    }
  } else if (vWorld.y > 0.9 && vWorld.x < 3.0 && vWorld.z < -3.0) {
    float rise = fract(vWorld.y * 0.16 + abs(vWorld.x + 2.7) * 0.1 - uVapour.x);
    totalEmissiveRadiance += uAmber * uVapour.y * pow(rise, 7.0) * (1.0 - smoothstep(0.93, 1.0, rise)) * 0.7 * uAnswers.z;
  }`;

function dress(material: MeshStandardMaterial, uniforms: Uniforms, recipe: Recipe, glow: boolean) {
  // three.js takes materials with the same onBeforeCompile for the same program, so one shader serves every recipe
  // and what differs between them has to be a uniform. Code that differs would be lost without a word.
  const own = {
    uMarks: new Uniform(new Vector3(...recipe.wear)), uScale: new Uniform(recipe.scale),
    uTraits: new Uniform(new Vector4(glow ? 1 : 0, recipe.etched ? 1 : 0, recipe.lit ?? 0, recipe.clear ? 1 : 0)),
    uAnswers: new Uniform(new Vector3(recipe.metalness > 0.5 ? 1 : 0, recipe.stores ? 1 : 0, recipe.heats ?? 0)),
  };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, own);
    shader.vertexShader = LOCK + shader.vertexShader
      .replace("#include <beginnormal_vertex>", "lockIn();\nvec3 loose = position, facing = normal;\nloosen(loose, facing);\nvec3 objectNormal = lockTurn * facing;")
      .replace("#include <begin_vertex>", `vec3 transformed = lockTurn * (loose * lockSize) + lockMove;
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
      uniform float uScale, uHotSize, uPower, uTime, uSurgeGain, uChips[10], uPhases[${layout.phases.length}];
      uniform vec4 uSurge;
      /* Glows, is etched, gives off light, is clear. */
      uniform vec4 uTraits;
      /* Is metal, stores data, share of heat it takes. */
      uniform vec3 uAnswers;
      uniform vec3 uStick;
      uniform vec2 uVapour;
      varying vec3 vWorld, vLocal, vFacing;
      varying float vLanding, vGlow;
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
        float ink = 1.0;
        if (uTraits.y > 0.5) {
          vec2 point = floor(spot / 0.008);
          ink = step(0.24, fract(sin(dot(point, vec2(12.9898, 78.233))) * 43758.5453));
          diffuseColor.rgb = mix(vec3(0.02), diffuseColor.rgb, mix(ink, 0.76, smoothstep(0.3, 0.8, fwidth(spot.x + spot.y) / 0.008)));
        }`)
      .replace("#include <roughnessmap_fragment>", `
        float roughnessFactor = roughness + (marks.g - 0.5) * uMarks.y * 0.7 + (marks.b - 0.5) * uMarks.z - marks.r * uMarks.x * 0.35;
        roughnessFactor = clamp(roughnessFactor, 0.09, 1.0);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        vec2 lean = vec2(dFdx(marks.r + marks.b * 0.35), dFdy(marks.r + marks.b * 0.35));
        normal = normalize(normal - vec3(lean, 0.0) * (uMarks.x + uMarks.z) * 0.5);
        if (uTraits.w > 0.5) diffuseColor.a = mix(0.1, 0.92, pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 1.5));`)
      .replace("#include <aomap_fragment>", `
        #ifdef USE_COLOR
          reflectedLight.indirectDiffuse *= shade;
          reflectedLight.indirectSpecular *= mix(shade, shade * shade, 0.5);
          reflectedLight.directSpecular *= mix(0.25, 1.0, shade);
        #endif
        #include <aomap_fragment>`)
      .replace("#include <emissivemap_fragment>", `
        float load = exp(-pow(length((vWorld - uHot) * uHotShape) / uHotSize, 2.0)) * uPower;
        totalEmissiveRadiance += uAmber * mix(diffuseColor.rgb * load * 0.2, vec3((0.7 + 2.0 * load) * (0.25 + 0.75 * uPower)), uTraits.x);
        totalEmissiveRadiance += uAmber * load * ink * 0.9 * uTraits.y + diffuseColor.rgb * uTraits.z;
        float front = distance(vWorld, uSurge.xyz) - uSurge.w;
        float wave = uSurgeGain * exp(-front * front * 1.1);
        totalEmissiveRadiance += uAmber * wave * mix(diffuseColor.rgb * (0.5 + 0.6 * uAnswers.x), vec3(0.9 * ink), uTraits.y);
        totalEmissiveRadiance += uAmber * vGlow * (0.1 + diffuseColor.rgb * 1.3);
        ${STORE}
        ${HEAT}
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
  shadow.vertexColors = true;
  shadow.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = LOCK + shader.vertexShader.replace("#include <begin_vertex>", "lockIn();\nvec3 loose = position, facing = normal;\nloosen(loose, facing);\nvec3 transformed = lockTurn * (loose * lockSize) + lockMove;");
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
