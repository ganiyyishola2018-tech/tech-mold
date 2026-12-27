// The DOM the 3D experience drives: React renders it, the timelines fade and
// move it (see preloader.ts, scroll.ts) and the labels follow the model.
export interface UiRefs {
  section: HTMLElement; // the tall section whose scroll drives the scene
  view: HTMLElement; // the pinned screen inside it
  veil: HTMLElement;
  hero: HTMLElement;
  scrollCue: HTMLElement;
  inside: HTMLElement;
  vibeCopy: HTMLElement;
  keyCopy: HTMLElement;
  final: HTMLElement;
  labels: HTMLElement;
}

