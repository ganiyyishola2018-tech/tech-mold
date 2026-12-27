import { startExperience } from "./lib/stage";

// The keyboard section: finds its own markup (index.html, #keyboard) and runs
// the scene in it. page.js loads this file shortly before the section is reached.
export function start(section: HTMLElement) {
  const q = (name: string) => section.querySelector<HTMLElement>(`[data-kb="${name}"]`)!;
  const lite = matchMedia("(pointer: coarse)").matches && Math.min(screen.width, screen.height) <= 820;
  return startExperience({
    canvas: q("canvas") as HTMLCanvasElement,
    lite,
    ui: { section, view: q("view"), veil: q("veil"), hero: q("hero"), scrollCue: q("cue"), inside: q("inside"), vibeCopy: q("vibe"), keyCopy: q("key"), final: q("final"), labels: q("labels") },
  });
}
