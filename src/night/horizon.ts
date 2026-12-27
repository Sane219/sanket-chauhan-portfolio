import { BackSide, CylinderGeometry, Group, Mesh, PlaneGeometry, ShaderMaterial } from "three";
import { up } from "./journey";
import type { Uniforms } from "./materials";

const VERTEX = "varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

/** What stands behind the machine, so that leaving a scale never means flying into black. */
export function createHorizon(uniforms: Uniforms) {
  /** Outside the port: the far wall of the server room, racks of ports whose lights blink with traffic. */
  const wall = new PlaneGeometry(120, 30).rotateY(Math.PI / 2);
  const racks = new ShaderMaterial({
    uniforms: { uTime: uniforms.uTime },
    vertexShader: VERTEX,
    fragmentShader: `uniform float uTime; varying vec2 vAt;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 43758.5); }
      void main() {
        vec2 at = vAt * vec2(120.0, 30.0);
        float rack = fract(at.x / 15.0);
        float inside = step(0.07, rack) * step(rack, 0.93);
        vec2 grid = vec2(at.x / 0.86, at.y / 1.5);
        vec2 cell = floor(grid), spot = (fract(grid) - 0.5) * vec2(0.86, 1.5);
        float unit = floor(at.y / 1.5);
        float used = step(0.38, hash(vec2(unit, floor(at.x / 15.0)))) * step(0.22, hash(cell));
        float blink = 0.35 + 0.65 * step(0.4, hash(cell + floor(uTime * (1.5 + 4.0 * hash(cell + 7.0)))));
        float lamp = smoothstep(0.2, 0.05, length(spot)) * used * blink * inside;
        float edge = smoothstep(0.03, 0.0, abs(fract(grid.y) - 0.04)) * inside * 0.02;
        float post = smoothstep(0.02, 0.0, min(abs(rack - 0.07), abs(rack - 0.93))) * 0.05;
        vec3 color = mix(vec3(1.0, 0.5, 0.14), vec3(0.3, 0.72, 0.95), step(0.62, hash(vec2(unit, 3.0))));
        float low = exp(-at.y * 0.22);
        gl_FragColor = vec4(color * lamp * 2.6 + vec3(0.32, 0.52, 0.7) * (edge + post) + vec3(0.05, 0.09, 0.13) * low + vec3(0.004, 0.006, 0.009), 1.0);
      }`,
  });
  const outside = new Mesh(wall, racks);
  outside.position.copy(up(-52, 2, 13.8));

  /** Round the chip: the cut edge glows where the flight goes in, and a cold haze lies along the rest. */
  const ring = new CylinderGeometry(46, 46, 26, 64, 1, true);
  const haze = new ShaderMaterial({
    vertexShader: `varying vec3 vWay; void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vWay; void main() {
        float tall = max(vWay.y + 13.0, 0.0);
        float ahead = pow(max(normalize(vWay.xz).x, 0.0), 14.0);
        float fine = 0.75 + 0.25 * sin(atan(vWay.z, vWay.x) * 420.0);
        vec3 color = vec3(0.03, 0.05, 0.075) * exp(-tall * 0.3) + vec3(1.0, 0.36, 0.08) * ahead * exp(-tall * 0.42) * fine * 0.5;
        gl_FragColor = vec4(color, 1.0);
      }`,
    side: BackSide,
  });
  const round = new Mesh(ring, haze);
  round.position.y = 11;
  const machine = new Group().add(outside);
  const die = new Group().add(round);
  return { machine, die, dispose: () => { wall.dispose(); racks.dispose(); ring.dispose(); haze.dispose(); } };
}
