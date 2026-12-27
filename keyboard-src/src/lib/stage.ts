import * as THREE from "three";
import { loadTextures, createStudioEnvironment } from "./textures";
import { createKeyboard } from "./keyboard";
import { createRig } from "./rig";
import { createPost } from "./post";
import { createPreloader } from "./preloader";
import { createScroll, sectionProgress, type Scroll } from "./scroll";
import { createLabels } from "./labels";
import { createKeyHover } from "./hover";
import { KEYS, VIBE, ACCEPT_INDEX } from "./layout";
import type { UiRefs } from "./ui";

declare const __DEV__: boolean;

// values the timelines tween; the frame loop reads them
// tilt: how much the keyboard leans toward the cursor (0 in the preloader);
// hoverKeys: keys rise under the cursor (hero only);
// light: a dimmer on the studio lights (the preloader starts inside, in the dark);
// rim: the back light alone (seen low and flat, the keyboard mirrors it);
// rake: the same light swung round low across the logic board (preloader)
export interface Stage {
  desk: number;
  idle: number;
  shadow: number;
  tilt: number;
  hoverKeys: number;
  light: number;
  rim: number;
  rake: number;
  kbPose: { y: number; rx: number; ry: number; rz: number };
  focusOverride: "keyStack" | null;
}

export interface Experience {
  dispose: () => void;
}

export async function startExperience({ canvas, ui, lite }: { canvas: HTMLCanvasElement; ui: UiRefs; lite: boolean }): Promise<Experience> {
  const textures = await loadTextures();
  const abort = new AbortController();
  const { signal } = abort;

  // DEV stills: ?t=2.1 pins the flight, ?p=0.35 pins the scroll timeline,
  // both with the clock stopped (for comparing screenshots)
  const params = __DEV__ ? new URLSearchParams(location.search) : new URLSearchParams();
  const FROZEN = params.has("t") || params.has("p");

  /* ----------------------------------------------------------- renderer */

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: false,
    stencil: false,
    depth: false,
    // let dual-GPU Macs stay on the integrated GPU
    powerPreference: "default",
  });
  // resolution: capped at 1.25x, and lowered further (to 0.8x) on machines that
  // can't hold the frame rate; see adaptResolution
  const DPR_CAP = Math.min(devicePixelRatio, 1.25);
  const floor = lite ? 0.7 : 0.8;
  let dprScale = 1;
  renderer.setPixelRatio(DPR_CAP);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000);
  const env = createStudioEnvironment(renderer);
  scene.environment = env;
  scene.environmentIntensity = 0.45;

  const camera = new THREE.PerspectiveCamera(32, 1, 0.3, 400);

  /* -------------------------------------------------------------- stage */

  const kb = createKeyboard(textures);
  scene.add(kb.root);

  // matte only: a specular desk sheens grey at grazing angles
  const deskMat = new THREE.MeshLambertMaterial({ color: 0x1c1815 });
  const deskColor = deskMat.color.clone();
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2), deskMat);
  desk.receiveShadow = true;
  scene.add(desk);

  const keyLight = new THREE.SpotLight(0xfff0e2, 1.9, 0, 0.42, 1, 0);
  keyLight.position.set(-8, 36, 20);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(lite ? 512 : 1024, lite ? 512 : 1024);
  keyLight.shadow.camera.near = 15;
  keyLight.shadow.camera.far = 90;
  keyLight.shadow.bias = -0.0002;
  keyLight.shadow.normalBias = 0.02;
  keyLight.shadow.radius = 4;
  scene.add(keyLight, keyLight.target);

  const rim = new THREE.DirectionalLight(0xffffff, 0.9);
  const RIM_HOME = new THREE.Vector3(5, 10, -26);
  const RAKE_DIR = new THREE.Vector3(14, 1.7, 8); // low from the front right
  rim.position.copy(RIM_HOME);
  scene.add(rim);

  const stage: Stage = { desk: 0, idle: 0, shadow: 1, tilt: 0, hoverKeys: 0, light: 1, rim: 1, rake: 0, kbPose: { y: 0, rx: 0, ry: 0, rz: 0 }, focusOverride: null };

  // the middle of the vibe row, in the keyboard's own frame, for focus pulls
  const rowFocus = new THREE.Vector3(VIBE.reduce((x, i) => x + KEYS[i].x, 0) / VIBE.length, 2.0, KEYS[VIBE[0]].z);
  const focusTmp = new THREE.Vector3();

  const rig = createRig(signal);
  // a light spring toward the cursor, so the lean overshoots a touch and settles
  const lean = { x: 0, y: 0, vx: 0, vy: 0 };
  function springLean(dt: number) {
    const h = Math.min(dt, 1 / 30);
    lean.vx += ((rig.pointer.x - lean.x) * 38 - lean.vx * 8.5) * h;
    lean.vy += ((rig.pointer.y - lean.y) * 38 - lean.vy * 8.5) * h;
    lean.x += lean.vx * h;
    lean.y += lean.vy * h;
  }

  const post = createPost(renderer, scene, camera);
  if (lite) post.ao.enabled = false;
  const labels = createLabels({ kb, camera, root: ui.labels });
  const hover = createKeyHover({ kb, camera, signal });

  let W = 0;
  let H = 0;
  function resize() {
    W = ui.view.clientWidth;
    H = ui.view.clientHeight;
    renderer.setSize(W, H, false);
    post.composer.setSize(W, H, false);
  }
  addEventListener("resize", resize, { signal });
  resize();

  /* ----------------------------------------------------------- sequence */

  let scroll: Scroll | null = null;
  const preloader = createPreloader({ kb, rig, post, stage, ui, onDone: finishPreloader });

  function finishPreloader() {
    if (scroll) return;
    preloader.tl.pause();
    preloader.update();
    scroll = createScroll({ kb, rig, post, stage, ui, signal });
  }

  function skipPreloader() {
    if (scroll) return;
    preloader.tl.seek(preloader.end);
    finishPreloader();
  }

  /* --------------------------------------------------------------- loop */

  let last = performance.now();

  function frame(now = performance.now()) {
    const dt = FROZEN ? 0 : Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    const t = FROZEN ? 0 : now / 1000;

    if (scroll) scroll.update(dt);
    else {
      // scrolling on during the flight hurries it along instead of cutting it
      preloader.advance(dt, sectionProgress(ui) > 0 ? 2.5 : 1);
      preloader.update();
    }

    const idle = stage.idle;
    springLean(dt);
    const tilt = stage.tilt;
    kb.root.position.y = stage.kbPose.y + Math.sin(t * 0.9) * 0.16 * idle - lean.y * 0.3 * tilt;
    kb.root.rotation.set(
      stage.kbPose.rx + Math.sin(t * 0.7 + 1) * 0.012 * idle + lean.y * 0.07 * tilt,
      stage.kbPose.ry + Math.sin(t * 0.45) * 0.02 * idle + lean.x * 0.15 * tilt,
      stage.kbPose.rz + Math.sin(t * 0.55) * 0.012 * idle - lean.x * 0.03 * tilt,
    );
    kb.root.updateMatrixWorld();
    hover.update(dt, stage.hoverKeys);
    kb.update();

    deskMat.color.copy(deskColor).multiplyScalar(stage.desk);
    desk.visible = stage.desk > 0.002;
    keyLight.target.position.set(0, kb.root.position.y, 0);
    keyLight.shadow.intensity = stage.shadow;
    keyLight.intensity = 1.9 * stage.light;
    rim.position.lerpVectors(RIM_HOME, RAKE_DIR, stage.rake);
    rim.intensity = THREE.MathUtils.lerp(0.9 * stage.light * stage.rim, 0.9, stage.rake);
    scene.environmentIntensity = 0.45 * (0.25 + 0.75 * stage.light);

    rig.apply(camera, W, H, dt);
    // labels project through the camera before the render would update it
    camera.updateMatrixWorld();
    if (stage.focusOverride === "keyStack") kb.keyPart(ACCEPT_INDEX, "switch", post.focusTarget);
    else post.focusTarget.lerpVectors(rig.target, kb.root.localToWorld(focusTmp.copy(rowFocus)), post.fx.focusRow);
    post.apply();

    labels.update(W, H, scroll?.glow);
    kb.renderGlow(renderer, scene);
    post.composer.render(dt);
  }

  // compile without blocking the page, then draw one frame ahead of time so
  // nothing stutters when the section arrives
  await renderer.compileAsync(scene, camera);
  frame();

  // Watch real frame intervals while rendering at full rate: sustained slow
  // frames step the resolution down, sustained fast ones step it back up.
  let slowFor = 0;
  let fastFor = 0;
  function adaptResolution(interval: number) {
    if (interval > 1 / 40) slowFor += interval;
    else slowFor = Math.max(0, slowFor - interval * 0.5);
    if (interval < 1 / 57) fastFor += interval;
    else fastFor = 0;
    let next = dprScale;
    if (slowFor > 1) next = Math.max(floor / DPR_CAP, dprScale - 0.12);
    else if (fastFor > 4) next = Math.min(1, dprScale + 0.06);
    if (next !== dprScale) {
      dprScale = next;
      slowFor = fastFor = 0;
      renderer.setPixelRatio(DPR_CAP * dprScale);
      post.composer.setSize(W, H, false);
    }
  }

  // When nothing is moving (no scroll in flight, cursor still), render at
  // 30 fps: the idle float doesn't need 60, and the GPU gets half the work.
  let lastInput = performance.now();
  for (const type of ["pointermove", "pointerdown", "wheel", "scroll", "keydown", "touchstart"]) {
    addEventListener(type, () => (lastInput = performance.now()), { passive: true, signal });
  }
  let tick = 0;
  let lastLoop = 0;
  function loop(now: number) {
    const resting = scroll !== null && scroll.isSettled() && now - lastInput > 1500;
    if (resting && tick++ % 2) return;
    // (not during the preloader: reallocating the buffers would hitch the flight)
    if (!resting && lastLoop && scroll && !FROZEN) adaptResolution((now - lastLoop) / 1000);
    lastLoop = resting ? 0 : now;
    frame(now);
  }

  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (params.has("t")) preloader.tl.seek(Number(params.get("t")));
  else if (params.has("p")) {
    skipPreloader();
    scroll!.pin(Number(params.get("p")));
  }

  // draw only while the section is on screen, and start the flight once it
  // fills most of the view (arriving from below, or with reduced motion, skip it)
  let running = false;
  const look = () => {
    const r = ui.section.getBoundingClientRect();
    const seen = r.top < H && r.bottom > 0 && !document.hidden;
    if (seen !== running) {
      running = seen;
      last = performance.now();
      lastLoop = 0;
      renderer.setAnimationLoop(seen ? loop : null);
    }
    if (!seen || FROZEN || scroll) return;
    if (reduced || sectionProgress(ui) > 0.12 && !preloader.started()) {
      skipPreloader();
      scroll!.pin(sectionProgress(ui));
    } else if (!preloader.started() && r.top < H * 0.45) preloader.play();
  };
  addEventListener("scroll", look, { passive: true, signal });
  addEventListener("resize", look, { signal });
  document.addEventListener("visibilitychange", look, { signal });
  look();

  return {
    dispose() {
      abort.abort();
      renderer.setAnimationLoop(null);
      preloader.tl.kill();
      (scroll as Scroll | null)?.dispose();
      post.composer.dispose();
      kb.dispose();
      env.dispose();
      deskMat.dispose();
      desk.geometry.dispose();
      renderer.dispose();
    },
  };
}
