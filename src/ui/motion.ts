import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export const MOVES = "(prefers-reduced-motion: no-preference)";
export const canMove = () => matchMedia(MOVES).matches;
export { gsap, ScrollTrigger, useGSAP };
