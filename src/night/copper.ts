import { BufferAttribute, BufferGeometry, MeshStandardMaterial } from "three";
import type { Uniforms } from "./materials";

export interface Trace {
  /** Width. */
  w: number;
  /** 0 signal, 1 power, 2 printed line, 3 a dark groove with nothing but current in it. */
  k: number;
  p: number[][];
}

/**
 * Every trace as one mesh of flat ribbons. Real geometry stays sharp however close the camera comes,
 * and the distance along each ribbon lets a pulse run through its corners.
 */
export function createRibbons(traces: Trace[], height: number) {
  const place: number[] = [];
  const run: number[] = [];
  const index: number[] = [];
  traces.forEach(({ w, k, p }, n) => {
    const seed = (n * 0.754877) % 1;
    let along = 0;
    const start = place.length / 3;
    p.forEach(([x, y], i) => {
      const [ax, ay] = p[Math.max(i - 1, 0)];
      const [bx, by] = p[Math.min(i + 1, p.length - 1)];
      along += i ? Math.hypot(x - ax, y - ay) : 0;
      const into = Math.atan2(y - ay, x - ax);
      const out = Math.atan2(by - y, bx - x);
      const [d0, d1] = [i ? into : out, i < p.length - 1 ? out : into];
      const middle = Math.atan2(Math.sin(d0) + Math.sin(d1), Math.cos(d0) + Math.cos(d1));
      const reach = w / 2 / Math.max(Math.cos((d1 - d0) / 2), 0.4);
      for (const s of [-1, 1]) {
        place.push(x - Math.sin(middle) * reach * s, height * (1 + k), -(y + Math.cos(middle) * reach * s));
        run.push(along, s, seed, k);
      }
      if (i) {
        const a = start + i * 2;
        index.push(a - 2, a - 1, a, a - 1, a + 1, a);
      }
    });
  });
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(new Float32Array(place), 3));
  shape.setAttribute("aRun", new BufferAttribute(new Float32Array(run), 4));
  shape.setAttribute("normal", new BufferAttribute(new Float32Array(place.map((_, i) => (i % 3 === 1 ? 1 : 0))), 3));
  shape.setIndex(index);
  return shape;
}

/** Copper under solder mask, with current running through it once the flight comes near. */
export function createCopper(uniforms: Uniforms) {
  const material = new MeshStandardMaterial({ color: "#1d3a40", metalness: 0.55, roughness: 0.34, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: 2 });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `attribute vec4 aRun; varying vec4 vRun; varying vec3 vWorld;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      "#include <begin_vertex>\nvRun = aRun; vWorld = (modelMatrix * vec4(position, 1.0)).xyz;",
    );
    shader.fragmentShader = `uniform float uTime, uPower, uHotSize, uFront, uSurgeGain; uniform vec4 uSurge; uniform vec3 uAmber, uHot, uHotShape; varying vec4 vRun; varying vec3 vWorld;\n${shader.fragmentShader}`
      .replace("#include <color_fragment>", `
        float power = step(0.5, vRun.w) - step(1.5, vRun.w);
        float ink = step(1.5, vRun.w) - step(2.5, vRun.w);
        float groove = step(2.5, vRun.w);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.004), groove);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.5, 0.21, 0.085), power * 0.9);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.34, 0.37, 0.38), ink);
        /* Thin lines far away would shimmer, so they sink into the board instead. */
        float seen = clamp(1.0 / (fwidth(vRun.y) * 1.1), 0.0, 1.0);
        diffuseColor.rgb *= mix(0.4, 1.0, seen);`)
      .replace("#include <emissivemap_fragment>", `
        float pace = mix(2.6 + vRun.z * 2.2, 5.0, max(power, groove));
        float gap = mix(5.0 + vRun.z * 9.0, 7.0 - 3.6 * groove, max(power, groove));
        float head = fract((vRun.x - uTime * pace) / gap + vRun.z * 7.0);
        float tail = pow(head, mix(26.0, 9.0 - 5.0 * groove, max(power, groove))) * (1.0 - smoothstep(0.955, 1.0, head));
        float busy = step(0.45, fract(vRun.z * 13.7));
        float load = exp(-pow(length((vWorld - uHot) * uHotShape) / (uHotSize * 1.6), 2.0));
        float live = uPower * seen * (1.0 - ink) * (1.0 - smoothstep(uFront - 1.0, uFront, vRun.x));
        totalEmissiveRadiance += uAmber * live * (tail * (busy * 3.4 * (1.0 - groove) + power * 1.6 + groove * 11.0) + 0.02 + groove * 0.8 + load * 0.35);
        float wave = distance(vWorld, uSurge.xyz) - uSurge.w;
        totalEmissiveRadiance += uAmber * live * uSurgeGain * exp(-wave * wave * 0.9) * 1.6;
        totalEmissiveRadiance += vec3(1.0, 0.8, 0.55) * live * pow(head, 160.0) * busy * 5.0;`);
  };
  return material;
}
