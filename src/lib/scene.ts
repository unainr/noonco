import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { applyFlavourToBottle, type BottleRig, createBottleRig } from './bottleMesh';
import {
  computeBottlePose,
  computeDomColorDelay,
  computeFooterDockOffsetY,
  computeSwitchState,
} from './bottleMath';
import { COLORS, FLAVOURS, type FlavourKey, getOppositeFlavour, OBJECT_CROPS } from './flavours';
import {
  BOTTLE_BODY_RADIUS,
  CAMERA_FOV_DEG,
  computeFrame,
  computeObjectScreenState,
  type FloatingObjectSpec,
  type FrameMetrics,
  getFloatingObjectsForFrame,
  PAGE_DEPTH_Z,
} from './layout';
import {
  createBotanicalObjectSheetTexture,
  createBrushedAluminumRoughnessMap,
  createCanWrapTextures,
  createHeroTextures,
  createSection1Texture,
  createSection2Texture,
  createSection3Texture,
  createShadowTexture,
  type HeroTextures,
  loadAllAssets,
} from './textures';
import { type AntonMetrics, waitForBrandFonts } from './typography';

export interface DomColorTarget {
  id: string;
  centerX: number;
}

export interface SceneCallbacks {
  onFirstFrame: () => void;
  onFrameMetrics: (frame: FrameMetrics, metrics: AntonMetrics) => void;
  onFlavourCommit: (flavour: FlavourKey) => void;
  onDomTargetColour: (targetId: string, flavour: FlavourKey) => void;
  onGetDomColorTargets: () => DomColorTarget[];
  onSwitchStateChange?: (active: boolean, targetFlavour: FlavourKey) => void;
}

export interface NoonSceneController {
  triggerSwitch: (toFlavour?: FlavourKey) => void;
  scrollToSection: (sectionIndex: number) => void;
  dispose: () => void;
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

const HERO_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const HERO_FRAGMENT_SHADER = `
  uniform sampler2D tA;
  uniform sampler2D tB;
  uniform sampler2D wA;
  uniform sampler2D wB;
  uniform vec3 cwA;
  uniform vec3 cwB;
  uniform sampler2D oA;
  uniform sampler2D oB;
  uniform float pw;
  uniform float wordBaselineUv;
  uniform float wordCapHeightUv;
  varying vec2 vUv;

  void main() {
    float wave = 0.045 * sin(vUv.y * 7.0 + pw * 6.28318530718) + 0.025 * sin(vUv.y * 15.0 - pw * 9.0);
    float edge = mix(1.12, -0.12, pw) + wave * smoothstep(0.0, 0.15, pw) * smoothstep(1.0, 0.85, pw);
    float onNew = step(edge, vUv.x);

    float near = exp(-pow((vUv.x - edge) / 0.16, 2.0));
    float s = sin((vUv.y - wordBaselineUv) / max(0.001, wordCapHeightUv) * 6.28318530718 + 1.2);
    float bend = 0.07 * near * s * smoothstep(0.0, 0.12, pw) * smoothstep(1.0, 0.88, pw);

    vec2 uvOld = vUv + vec2(pw * 0.30 + bend, 0.0);
    vec2 uvNew = vUv + vec2(-(1.0 - pw) * 0.22 + bend, 0.0);

    float maskOld = (uvOld.x >= 0.0 && uvOld.x <= 1.0) ? texture2D(wA, uvOld).a : 0.0;
    float maskNew = (uvNew.x >= 0.0 && uvNew.x <= 1.0) ? texture2D(wB, uvNew).a : 0.0;

    vec4 baseA = texture2D(tA, vUv);
    vec4 baseB = texture2D(tB, vUv);
    vec3 col = mix(baseA.rgb, baseB.rgb, onNew);

    col = mix(col, cwA, maskOld * (1.0 - onNew));
    col = mix(col, cwB, maskNew * onNew);

    vec4 ovA = texture2D(oA, vUv);
    vec4 ovB = texture2D(oB, vUv);
    vec4 ov = mix(ovA, ovB, onNew);
    col = mix(col, ov.rgb, ov.a);

    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

export async function mountNoonScene(
  container: HTMLElement,
  callbacks: SceneCallbacks,
): Promise<NoonSceneController> {
  let disposed = false;
  const isSoftwareGl = detectSoftwareGl();
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMotionQuery.matches;

  const [metrics, assets] = await Promise.all([waitForBrandFonts(), loadAllAssets()]);
  if (disposed) {
    return { triggerSwitch: () => {}, scrollToSection: () => {}, dispose: () => {} };
  }

  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl,
    powerPreference: 'high-performance',
  });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.setClearColor(COLORS.stage, 1);

  const getDpr = () => (isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.setPixelRatio(getDpr());
  renderer.setSize(window.innerWidth, window.innerHeight, false);

  renderer.domElement.style.position = 'fixed';
  renderer.domElement.style.inset = '0';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  renderer.domElement.style.zIndex = '0';
  renderer.domElement.style.pointerEvents = 'none';
  renderer.domElement.setAttribute('data-testid', 'noon-canvas');
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(COLORS.stage);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const roomEnv = new RoomEnvironment();
  scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
  roomEnv.dispose();
  pmrem.dispose();

  // Bright daylight studio lighting rig
  const keyLight = new THREE.DirectionalLight(0xfff9f0, 2.45);
  keyLight.position.set(-0.55, 1.05, 0.95);
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xe5f1ff, 1.05);
  rimLight.position.set(0.85, -0.65, 0.45);
  scene.add(rimLight);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.56);
  scene.add(ambientLight);

  let frame = computeFrame(window.innerWidth, window.innerHeight);
  callbacks.onFrameMetrics(frame, metrics);

  const camera = new THREE.PerspectiveCamera(
    CAMERA_FOV_DEG,
    frame.vw / frame.vh,
    10,
    5000,
  );
  camera.position.set(0, 0, frame.camZ);
  camera.lookAt(0, 0, 0);

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

  // Can textures
  const canWrapTextures = createCanWrapTextures(metrics, maxAnisotropy);
  const brushedRoughnessMap = createBrushedAluminumRoughnessMap(maxAnisotropy);

  // Can rig
  let currentFlavour: FlavourKey = 'peach';
  const canRig: BottleRig = createBottleRig(
    currentFlavour,
    canWrapTextures,
    brushedRoughnessMap,
  );
  scene.add(canRig.poseGroup);

  // Soft white-studio shadow plane under can
  const shadowTex = createShadowTexture(maxAnisotropy);
  const shadowGeo = new THREE.PlaneGeometry(1, 1);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    toneMapped: false,
  });
  const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
  shadowMesh.position.z = -1097;
  shadowMesh.renderOrder = 0;
  scene.add(shadowMesh);

  // Hero textures cache for both flavours
  let heroTexByFlavour: Record<FlavourKey, HeroTextures> = {
    peach: createHeroTextures('peach', frame, getDpr(), metrics, maxAnisotropy),
    guava: createHeroTextures('guava', frame, getDpr(), metrics, maxAnisotropy),
  };

  const heroPlaneGeo = new THREE.PlaneGeometry(1, 1);
  const heroMat = new THREE.ShaderMaterial({
    uniforms: {
      tA: { value: heroTexByFlavour.peach.staticTex },
      tB: { value: heroTexByFlavour.peach.staticTex },
      wA: { value: heroTexByFlavour.peach.wordMaskTex },
      wB: { value: heroTexByFlavour.peach.wordMaskTex },
      cwA: { value: new THREE.Color(FLAVOURS.peach.wordColor) },
      cwB: { value: new THREE.Color(FLAVOURS.peach.wordColor) },
      oA: { value: heroTexByFlavour.peach.overlayTex },
      oB: { value: heroTexByFlavour.peach.overlayTex },
      pw: { value: 0 },
      wordBaselineUv: { value: heroTexByFlavour.peach.wordBaselineUv },
      wordCapHeightUv: { value: heroTexByFlavour.peach.wordCapHeightUv },
    },
    vertexShader: HERO_VERTEX_SHADER,
    fragmentShader: HERO_FRAGMENT_SHADER,
    depthWrite: true,
  });

  const sectionPlaneGeo = new THREE.PlaneGeometry(1, 1);
  let sec1Tex = createSection1Texture(frame, getDpr(), metrics, maxAnisotropy);
  let sec2Tex = createSection2Texture(frame, getDpr(), metrics, assets.drinkPhotoImg, maxAnisotropy);
  let sec3Tex = createSection3Texture(frame, getDpr(), metrics, maxAnisotropy);

  const sec1Mat = new THREE.MeshBasicMaterial({ map: sec1Tex, toneMapped: false });
  const sec2Mat = new THREE.MeshBasicMaterial({ map: sec2Tex, toneMapped: false });
  const sec3Mat = new THREE.MeshBasicMaterial({ map: sec3Tex, toneMapped: false });

  const heroPlane = new THREE.Mesh(heroPlaneGeo, heroMat);
  const sec1Plane = new THREE.Mesh(sectionPlaneGeo, sec1Mat);
  const sec2Plane = new THREE.Mesh(sectionPlaneGeo, sec2Mat);
  const sec3Plane = new THREE.Mesh(sectionPlaneGeo, sec3Mat);

  const sectionPlanes = [heroPlane, sec1Plane, sec2Plane, sec3Plane];
  for (const p of sectionPlanes) {
    p.position.z = PAGE_DEPTH_Z;
    p.renderOrder = -2;
    scene.add(p);
  }

  // Floating botanical & ice objects
  const objectSheetTex = createBotanicalObjectSheetTexture(maxAnisotropy);
  const objectMat = new THREE.MeshBasicMaterial({
    map: objectSheetTex,
    alphaTest: 0.5,
    transparent: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  interface ObjectInstance {
    mesh: THREE.Mesh;
    spec: FloatingObjectSpec;
    aspect: number;
    idlePhase: number;
  }

  let objectSpecs = getFloatingObjectsForFrame(frame.isMobile);
  const objectInstances: ObjectInstance[] = objectSpecs.map((spec, idx) => {
    const crop = OBJECT_CROPS[spec.cell];
    const geo = new THREE.PlaneGeometry(1, 1);
    const uvAttr = geo.attributes.uv as THREE.BufferAttribute;
    const u0 = crop.x;
    const u1 = crop.x + crop.w;
    const v0 = 1 - (crop.y + crop.h);
    const v1 = 1 - crop.y;
    const arr = uvAttr.array as Float32Array;
    arr[0] = u0;
    arr[1] = v1;
    arr[2] = u1;
    arr[3] = v1;
    arr[4] = u0;
    arr[5] = v0;
    arr[6] = u1;
    arr[7] = v0;

    const mesh = new THREE.Mesh(geo, objectMat);
    mesh.position.z = PAGE_DEPTH_Z;
    mesh.renderOrder = -1;
    scene.add(mesh);

    return {
      mesh,
      spec,
      aspect: crop.h / crop.w,
      idlePhase: idx * 1.7 + Math.random() * Math.PI * 2,
    };
  });

  function syncHeroUniforms(
    flavourA: FlavourKey,
    flavourB: FlavourKey,
    pw: number,
  ): void {
    const a = heroTexByFlavour[flavourA];
    const b = heroTexByFlavour[flavourB];
    heroMat.uniforms.tA.value = a.staticTex;
    heroMat.uniforms.tB.value = b.staticTex;
    heroMat.uniforms.wA.value = a.wordMaskTex;
    heroMat.uniforms.wB.value = b.wordMaskTex;
    (heroMat.uniforms.cwA.value as THREE.Color).set(FLAVOURS[flavourA].wordColor);
    (heroMat.uniforms.cwB.value as THREE.Color).set(FLAVOURS[flavourB].wordColor);
    heroMat.uniforms.oA.value = a.overlayTex;
    heroMat.uniforms.oB.value = b.overlayTex;
    heroMat.uniforms.pw.value = pw;
    heroMat.uniforms.wordBaselineUv.value = a.wordBaselineUv;
    heroMat.uniforms.wordCapHeightUv.value = a.wordCapHeightUv;
  }

  function applySectionPlaneScales(): void {
    const w = frame.vw * frame.kz;
    const h = frame.vh * frame.kz;
    for (const p of sectionPlanes) {
      p.scale.set(w, h, 1);
    }
  }

  applySectionPlaneScales();
  syncHeroUniforms(currentFlavour, currentFlavour, 0);

  let lenis: LenisInstance | null = null;
  function setupLenis(): void {
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }
    if (!reducedMotion && window.Lenis) {
      lenis = new window.Lenis({
        lerp: 0.085,
        wheelMultiplier: 0.9,
        smoothWheel: true,
      });
    }
  }
  setupLenis();

  let switchActive = false;
  let switchStartMs = 0;
  let switchFrom: FlavourKey = 'peach';
  let switchTo: FlavourKey = 'guava';
  let switchCanSwapped = false;
  let domSchedule: Array<{ id: string; delay: number; fired: boolean }> = [];
  let autoSwitchElapsed = 0;
  let lastScrollSections = 0;

  function startSwitch(toFlavour?: FlavourKey): void {
    if (switchActive) return;
    const target = toFlavour ?? getOppositeFlavour(currentFlavour);
    if (target === currentFlavour) return;

    if (reducedMotion) {
      currentFlavour = target;
      applyFlavourToBottle(canRig, currentFlavour, canWrapTextures);
      syncHeroUniforms(currentFlavour, currentFlavour, 0);
      callbacks.onFlavourCommit(currentFlavour);
      for (const t of callbacks.onGetDomColorTargets()) {
        callbacks.onDomTargetColour(t.id, currentFlavour);
      }
      autoSwitchElapsed = 0;
      return;
    }

    switchActive = true;
    switchStartMs = performance.now();
    switchFrom = currentFlavour;
    switchTo = target;
    switchCanSwapped = false;
    autoSwitchElapsed = 0;

    syncHeroUniforms(switchFrom, switchTo, 0);

    const targets = callbacks.onGetDomColorTargets();
    domSchedule = targets.map((t) => ({
      id: t.id,
      delay: computeDomColorDelay(t.centerX, frame.vw),
      fired: false,
    }));

    callbacks.onSwitchStateChange?.(true, switchTo);
  }

  let resizeTimer: number | null = null;
  function rebuildForViewport(): void {
    if (disposed) return;
    const dpr = getDpr();
    frame = computeFrame(window.innerWidth, window.innerHeight);

    camera.aspect = frame.vw / frame.vh;
    camera.position.z = frame.camZ;
    camera.updateProjectionMatrix();

    renderer.setPixelRatio(dpr);
    renderer.setSize(frame.vw, frame.vh, false);

    const oldHero = heroTexByFlavour;
    heroTexByFlavour = {
      peach: createHeroTextures('peach', frame, dpr, metrics, maxAnisotropy),
      guava: createHeroTextures('guava', frame, dpr, metrics, maxAnisotropy),
    };
    oldHero.peach.staticTex.dispose();
    oldHero.peach.wordMaskTex.dispose();
    oldHero.peach.overlayTex.dispose();
    oldHero.guava.staticTex.dispose();
    oldHero.guava.wordMaskTex.dispose();
    oldHero.guava.overlayTex.dispose();

    const oldS1 = sec1Tex;
    const oldS2 = sec2Tex;
    const oldS3 = sec3Tex;
    sec1Tex = createSection1Texture(frame, dpr, metrics, maxAnisotropy);
    sec2Tex = createSection2Texture(frame, dpr, metrics, assets.drinkPhotoImg, maxAnisotropy);
    sec3Tex = createSection3Texture(frame, dpr, metrics, maxAnisotropy);
    sec1Mat.map = sec1Tex;
    sec2Mat.map = sec2Tex;
    sec3Mat.map = sec3Tex;
    oldS1.dispose();
    oldS2.dispose();
    oldS3.dispose();

    objectSpecs = getFloatingObjectsForFrame(frame.isMobile);
    objectInstances.forEach((inst, i) => {
      inst.spec = objectSpecs[i];
    });

    applySectionPlaneScales();
    if (switchActive) {
      syncHeroUniforms(switchFrom, switchTo, heroMat.uniforms.pw.value as number);
    } else {
      syncHeroUniforms(currentFlavour, currentFlavour, 0);
    }

    callbacks.onFrameMetrics(frame, metrics);
    lenis?.resize();
  }

  const onResize = () => {
    if (resizeTimer !== null) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(rebuildForViewport, 80);
  };
  window.addEventListener('resize', onResize);

  const onMotionChange = (e: MediaQueryListEvent) => {
    reducedMotion = e.matches;
    setupLenis();
  };
  reducedMotionQuery.addEventListener('change', onMotionChange);

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      autoSwitchElapsed = 0;
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  let frameId = 0;
  let lastNow = performance.now();
  let firstFrameSent = false;

  function afterDraw(cb: () => void): void {
    const gl = renderer.getContext();
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function updateAndRender(now: number): void {
    const dt = Math.min(0.1, Math.max(0, (now - lastNow) / 1000));
    lastNow = now;

    if (lenis) {
      lenis.raf(now);
    }

    const scrollY = lenis ? lenis.animatedScroll : window.scrollY;
    const sc = scrollY / Math.max(1, frame.vh);
    const timeSec = now / 1000;

    if (!reducedMotion && !switchActive && document.visibilityState === 'visible') {
      if (sc < 0.25) {
        if (lastScrollSections >= 0.25) {
          autoSwitchElapsed = 0;
        }
        autoSwitchElapsed += dt;
        if (autoSwitchElapsed >= 5.0) {
          startSwitch();
        }
      } else {
        autoSwitchElapsed = 0;
      }
    }
    lastScrollSections = sc;

    let canOffsetPx = 0;
    let canVisible = true;
    if (switchActive) {
      const elapsed = (now - switchStartMs) / 1000;
      const st = computeSwitchState(elapsed, frame.vw, frame.bottleLengthPx);

      if (st.swappedMaterials && !switchCanSwapped) {
        switchCanSwapped = true;
        applyFlavourToBottle(canRig, switchTo, canWrapTextures);
      }

      for (const item of domSchedule) {
        if (!item.fired && elapsed >= item.delay) {
          item.fired = true;
          callbacks.onDomTargetColour(item.id, switchTo);
        }
      }

      heroMat.uniforms.pw.value = st.pw;
      canOffsetPx = st.bottleOffsetPx;
      canVisible = st.bottleVisible;

      if (st.finished) {
        switchActive = false;
        currentFlavour = switchTo;
        if (!switchCanSwapped) {
          applyFlavourToBottle(canRig, currentFlavour, canWrapTextures);
        }
        for (const item of domSchedule) {
          if (!item.fired) {
            item.fired = true;
            callbacks.onDomTargetColour(item.id, currentFlavour);
          }
        }
        syncHeroUniforms(currentFlavour, currentFlavour, 0);
        callbacks.onFlavourCommit(currentFlavour);
        callbacks.onSwitchStateChange?.(false, currentFlavour);
        autoSwitchElapsed = 0;
      }
    }

    for (let i = 0; i < sectionPlanes.length; i++) {
      sectionPlanes[i].position.y = -(i * frame.vh - scrollY) * frame.kz;
    }

    for (const inst of objectInstances) {
      const s = computeObjectScreenState(
        inst.spec,
        frame,
        scrollY,
        timeSec,
        inst.idlePhase,
        reducedMotion,
      );
      inst.mesh.visible = s.visible;
      if (s.visible) {
        const wx = (s.screenX - frame.vw / 2) * frame.kz;
        const wy = (frame.vh / 2 - s.screenY) * frame.kz;
        const ww = s.widthPx * frame.kz;
        const wh = s.widthPx * inst.aspect * frame.kz;
        inst.mesh.position.set(wx, wy, PAGE_DEPTH_Z);
        inst.mesh.scale.set(ww, wh, 1);
        inst.mesh.rotation.z = s.rot;
      }
    }

    // Pose cold drink can (lifts cleanly out of view when scrolling into Footer Section 4)
    const footerDockY = computeFooterDockOffsetY(scrollY, frame.vh);
    const pose = computeBottlePose(scrollY, frame.vh);
    const baseScreenX = frame.bottleCenterX - frame.bottleLengthPx / 2 + canOffsetPx;
    const baseScreenY = frame.bottleCenterY - footerDockY;
    const worldBaseX = (baseScreenX - frame.vw / 2) / frame.perspMag;
    const worldBaseY = (frame.vh / 2 - baseScreenY) / frame.perspMag;
    const worldCanScale = frame.bottleScale / frame.perspMag;

    canRig.poseGroup.visible = canVisible && baseScreenY > -frame.vh;
    canRig.poseGroup.position.set(worldBaseX, worldBaseY, frame.bottleZ);
    canRig.poseGroup.rotation.set(0, pose.yaw, pose.tilt, 'YXZ');
    canRig.spinGroup.rotation.y = pose.roll;
    canRig.spinGroup.scale.setScalar(worldCanScale);

    // Contact shadow under can
    shadowMesh.visible = canRig.poseGroup.visible;
    if (shadowMesh.visible) {
      const shadowScreenX = frame.bottleCenterX + canOffsetPx + 10 * frame.scale;
      const shadowScreenY =
        frame.bottleCenterY - footerDockY + 0.95 * BOTTLE_BODY_RADIUS * frame.bottleScale;
      const shadowW = frame.bottleLengthPx * (1.05 - 0.3 * pose.yawProgress) * frame.kz;
      const shadowH = 1.15 * BOTTLE_BODY_RADIUS * frame.bottleScale * frame.kz;

      shadowMesh.position.set(
        (shadowScreenX - frame.vw / 2) * frame.kz,
        (frame.vh / 2 - shadowScreenY) * frame.kz,
        -1097,
      );
      shadowMesh.scale.set(shadowW, shadowH, 1);
      shadowMesh.rotation.z = pose.tilt;
    }

    renderer.render(scene, camera);

    if (!firstFrameSent) {
      firstFrameSent = true;
      callbacks.onFirstFrame();
    }
  }

  function tick(now: number): void {
    if (disposed) return;
    updateAndRender(now);
    if (isSoftwareGl) {
      afterDraw(() => {
        if (!disposed) tick(performance.now());
      });
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  tick(performance.now());

  return {
    triggerSwitch: (toFlavour?: FlavourKey) => startSwitch(toFlavour),
    scrollToSection: (idx: number) => {
      const targetY = idx * frame.vh;
      if (lenis) {
        lenis.scrollTo(targetY, { duration: 1.2 });
      } else {
        window.scrollTo({ top: targetY, behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', onResize);
      reducedMotionQuery.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);

      lenis?.destroy();
      canRig.dispose();

      heroTexByFlavour.peach.staticTex.dispose();
      heroTexByFlavour.peach.wordMaskTex.dispose();
      heroTexByFlavour.peach.overlayTex.dispose();
      heroTexByFlavour.guava.staticTex.dispose();
      heroTexByFlavour.guava.wordMaskTex.dispose();
      heroTexByFlavour.guava.overlayTex.dispose();
      sec1Tex.dispose();
      sec2Tex.dispose();
      sec3Tex.dispose();
      canWrapTextures.peach.dispose();
      canWrapTextures.guava.dispose();
      brushedRoughnessMap.dispose();
      shadowTex.dispose();
      objectSheetTex.dispose();

      heroPlaneGeo.dispose();
      sectionPlaneGeo.dispose();
      shadowGeo.dispose();
      heroMat.dispose();
      sec1Mat.dispose();
      sec2Mat.dispose();
      sec3Mat.dispose();
      shadowMat.dispose();
      objectMat.dispose();
      for (const inst of objectInstances) {
        inst.mesh.geometry.dispose();
      }
      if (scene.environment) {
        scene.environment.dispose();
      }
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
