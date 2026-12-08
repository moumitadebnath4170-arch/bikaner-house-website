import { useEffect, useRef, useState, type RefObject } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createBikanerMascot3D,
  exportBikanerMascotGLB,
  updateBikanerMascotPose,
  type BikanerMascotRig,
  type Mascot3DMood,
} from '../three/bikanerMascot3D';
import type { BagItemVisual } from '../utils/floatingMascotLogic';
import type { MascotActivityClip } from '../utils/mascotRoutineLogic';
import type { MascotExpression } from '../utils/mascotExpressionLogic';

export interface Mascot3DMotionRefData {
  headingYaw: number;
  bankRoll: number;
  spinTrigger: number;
}

let cachedIsSoftwareGl: boolean | null = null;
function detectSoftwareWebGL(): boolean {
  if (cachedIsSoftwareGl !== null) return cachedIsSoftwareGl;
  if (typeof document === 'undefined') return true;
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) {
      cachedIsSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedIsSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedIsSoftwareGl;
  } catch {
    cachedIsSoftwareGl = true;
    return true;
  }
}

export interface BikanerMascot3DCanvasProps {
  width: number;
  height: number;
  bagVisuals: readonly BagItemVisual[];
  mood: Mascot3DMood;
  /** Optional explicit 9-state facial expression (happy, excited, curious, thinking, sad, surprised, sleepy, working, proud) */
  expression?: MascotExpression;
  /** Scheduled hourly employee routine activity clip */
  activityClip?: MascotActivityClip | null;
  /** Enables desk, laptop, and packing parcel 3D props (for Hero/Storyboard) */
  showWorkspaceProps?: boolean;
  /** Smoothly faces camera & animates mouth while speech bubble is open */
  speakingToCustomer?: boolean;
  reducedMotion: boolean;
  paused?: boolean;
  /** Heading yaw in radians (e.g. facing flight direction or customer) */
  headingYaw?: number;
  /** Subtle body bank/roll in radians while curving */
  bankRoll?: number;
  /** Incrementing counter that triggers a smooth full 360-degree rotation */
  spinTrigger?: number;
  /** Optional high-frequency ref for heading/bank/spin updates without React re-renders */
  motionRef?: RefObject<Mascot3DMotionRefData>;
  /** Hero mode allows user drag-to-orbit 360 degrees & automatic gentle showcase turns */
  interactiveOrbit?: boolean;
  /** Optional ref callback to trigger GLB download from UI */
  onRegisterGlbExporter?: (fn: (() => Promise<void>) | null) => void;
  testId?: string;
  className?: string;
}

/**
 * Real-time Three.js WebGL renderer for the genuine rigged 3D Bikaner House shopping-bag mascot.
 * - 100% transparent background (NO white rectangle, card, or circle backdrop).
 * - RoomEnvironment PBR studio lighting + warm key / cool hemisphere fill / rim light.
 * - Software-WebGL guard + afterDraw() pacing so headless Chromium and low-GPU devices never stall.
 * - IntersectionObserver + document.hidden auto-pause for smooth battery-friendly performance.
 */
export function BikanerMascot3DCanvas({
  width,
  height,
  bagVisuals,
  mood,
  expression,
  activityClip = null,
  showWorkspaceProps = false,
  speakingToCustomer = false,
  reducedMotion,
  paused = false,
  headingYaw = 0,
  bankRoll = 0,
  spinTrigger = 0,
  motionRef,
  interactiveOrbit = false,
  onRegisterGlbExporter,
  testId,
  className = '',
}: BikanerMascot3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglReady, setWebglReady] = useState(true);

  // Store reactive props in refs so WebGLRenderer mounts ONCE and never tears down on cart/mood updates
  const propsRef = useRef({
    width,
    height,
    bagVisuals,
    mood,
    expression,
    activityClip,
    showWorkspaceProps,
    speakingToCustomer,
    reducedMotion,
    paused,
    headingYaw,
    bankRoll,
    spinTrigger,
    motionRef,
    interactiveOrbit,
  });
  propsRef.current = {
    width,
    height,
    bagVisuals,
    mood,
    expression,
    activityClip,
    showWorkspaceProps,
    speakingToCustomer,
    reducedMotion,
    paused,
    headingYaw,
    bankRoll,
    spinTrigger,
    motionRef,
    interactiveOrbit,
  };

  const rigRef = useRef<BikanerMascotRig | null>(null);
  const spinTargetRef = useRef(0);
  const lastSpinTriggerRef = useRef(spinTrigger);
  const dragStateRef = useRef({ active: false, lastX: 0, userYawOffset: 0 });
  const visibleRef = useRef(true);

  // Track 360° spin triggers cleanly
  useEffect(() => {
    if (spinTrigger > lastSpinTriggerRef.current) {
      spinTargetRef.current += Math.PI * 2;
      lastSpinTriggerRef.current = spinTrigger;
    }
  }, [spinTrigger]);

  // Synchronize real-cart 3D items whenever cart changes (without touching renderer!)
  useEffect(() => {
    rigRef.current?.updateBagItems(bagVisuals);
  }, [bagVisuals]);

  // Resize renderer smoothly if canvas dimensions prop changes (e.g. desktop <-> mobile)
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const elapsedRef = useRef(0.25);

  useEffect(() => {
    if (rendererRef.current && cameraRef.current) {
      rendererRef.current.setSize(width, height, false);
      cameraRef.current.aspect = width / height;
      cameraRef.current.updateProjectionMatrix();
    }
  }, [width, height]);

  // Immediately render a fresh frame whenever expression, mood, activity, or bag items change
  useEffect(() => {
    const rig = rigRef.current;
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!rig || !renderer || !scene || !camera) return;

    const p = propsRef.current;
    const refMotion = p.motionRef?.current;
    const liveHeadingYaw = refMotion ? refMotion.headingYaw : p.headingYaw;
    const liveBankRoll = refMotion ? refMotion.bankRoll : p.bankRoll;
    const yaw = p.interactiveOrbit
      ? Math.sin(elapsedRef.current * 0.85) * 0.42 + dragStateRef.current.userYawOffset
      : liveHeadingYaw;

    updateBikanerMascotPose(rig, {
      mood: p.mood,
      expression: p.expression,
      activityClip: p.activityClip,
      showWorkspaceProps: p.showWorkspaceProps,
      speakingToCustomer: p.speakingToCustomer,
      elapsed: elapsedRef.current,
      dt: 0.08,
      targetYaw: yaw,
      targetPitch: p.interactiveOrbit ? Math.sin(elapsedRef.current * 1.1) * 0.08 : 0.04,
      targetRoll: liveBankRoll,
      spinOffsetRad: 0,
      reducedMotion: p.reducedMotion,
    });
    renderer.render(scene, camera);
  }, [expression, mood, activityClip, speakingToCustomer, showWorkspaceProps, bagVisuals, reducedMotion]);

  // Mount WebGL scene once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: false,
      });
    } catch {
      setWebglReady(false);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(propsRef.current.width, propsRef.current.height, false);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.background = 'transparent';
    container.innerHTML = '';
    container.appendChild(canvas);

    rendererRef.current = renderer;

    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // Studio RoomEnvironment reflection map on every device (keeps glossy eyes & sneakers crisp)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.65;
    pmrem.dispose();

    // Warm/cool 3-point studio lighting rig with strong dimensional shading
    const hemiLight = new THREE.HemisphereLight(0xf3f7ff, 0x6b4428, 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1dc, 1.38);
    keyLight.position.set(2.9, 3.8, 3.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(512, 512);
      keyLight.shadow.camera.left = -2.2;
      keyLight.shadow.camera.right = 2.2;
      keyLight.shadow.camera.top = 2.2;
      keyLight.shadow.camera.bottom = -2.2;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xd2e4ff, 0.58);
    rimLight.position.set(-2.6, 2.2, -3.0);
    scene.add(rimLight);

    const camera = new THREE.PerspectiveCamera(
      34,
      propsRef.current.width / propsRef.current.height,
      0.1,
      30
    );
    camera.position.set(0, 0.24, propsRef.current.showWorkspaceProps ? 6.05 : 5.45);
    camera.lookAt(0, propsRef.current.showWorkspaceProps ? -0.02 : 0.06, 0);
    cameraRef.current = camera;

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const rig = createBikanerMascot3D(maxAniso);
    rig.updateBagItems(propsRef.current.bagVisuals);
    scene.add(rig.root);
    rigRef.current = rig;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    if (onRegisterGlbExporter) {
      onRegisterGlbExporter(async () => {
        const blob = await exportBikanerMascotGLB(rig);
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'bikaner-house-mascot-3d.glb';
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      });
    }

    // Pause rendering automatically when scrolled out of viewport
    const observer = new IntersectionObserver(
      (entries) => {
        visibleRef.current = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.02 }
    );
    observer.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let currentSpin = 0;
    let nextHeroAutoSpinAt = 8.5;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== 'function' || typeof gl.clientWaitSync !== 'function') {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      if (!sync) {
        frameId = window.setTimeout(cb, 90);
        return;
      }
      gl.flush();
      let polls = 0;
      const poll = () => {
        if (disposed) {
          gl.deleteSync(sync);
          return;
        }
        polls += 1;
        const waitStatus = gl.clientWaitSync(sync, gl.SYNC_FLUSH_COMMANDS_BIT, 0);
        const done =
          waitStatus === gl.ALREADY_SIGNALED ||
          waitStatus === gl.CONDITION_SATISFIED ||
          waitStatus === gl.WAIT_FAILED ||
          polls >= 16;
        if (!done) {
          frameId = window.setTimeout(poll, 10);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 85);
        }
      };
      frameId = window.setTimeout(poll, 10);
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.08, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const p = propsRef.current;
      const shouldRender = !document.hidden && visibleRef.current && !p.paused;

      if (shouldRender) {
        elapsed += dt;
        elapsedRef.current = elapsed;

        // Pick up high-frequency motionRef spin triggers without React re-renders
        const refMotion = p.motionRef?.current;
        if (refMotion && refMotion.spinTrigger > lastSpinTriggerRef.current) {
          const deltaSpins = refMotion.spinTrigger - lastSpinTriggerRef.current;
          spinTargetRef.current += Math.PI * 2 * deltaSpins;
          lastSpinTriggerRef.current = refMotion.spinTrigger;
        }

        // Occasional natural 360-degree showcase rotation for the large hero mascot
        if (p.interactiveOrbit && !p.reducedMotion && !dragStateRef.current.active && elapsed > nextHeroAutoSpinAt) {
          spinTargetRef.current += Math.PI * 2;
          nextHeroAutoSpinAt = elapsed + 10.5;
        }

        currentSpin = THREE.MathUtils.damp(currentSpin, spinTargetRef.current, 3.6, dt);

        // Gentle organic 3D showcase turn for hero mascot, or directional flight heading for roaming mascot
        const liveHeadingYaw = refMotion ? refMotion.headingYaw : p.headingYaw;
        const liveBankRoll = refMotion ? refMotion.bankRoll : p.bankRoll;
        const heroIdleYaw = p.interactiveOrbit
          ? Math.sin(elapsed * 0.85) * 0.42 + dragStateRef.current.userYawOffset
          : liveHeadingYaw;
        const heroIdlePitch = p.interactiveOrbit ? Math.sin(elapsed * 1.1) * 0.08 : 0.04;

        updateBikanerMascotPose(rig, {
          mood: p.mood,
          expression: p.expression,
          activityClip: p.activityClip,
          showWorkspaceProps: p.showWorkspaceProps,
          speakingToCustomer: p.speakingToCustomer,
          elapsed,
          dt,
          targetYaw: heroIdleYaw,
          targetPitch: heroIdlePitch,
          targetRoll: liveBankRoll,
          spinOffsetRad: currentSpin,
          reducedMotion: p.reducedMotion,
        });

        renderer.render(scene, camera);
      }

      if (isSoftwareGl) {
        if (shouldRender) {
          afterDraw(tick);
        } else {
          frameId = window.setTimeout(tick, 180);
        }
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    // Draw initial crisp frame immediately before pacing loop
    updateBikanerMascotPose(rig, {
      mood: propsRef.current.mood,
      expression: propsRef.current.expression,
      activityClip: propsRef.current.activityClip,
      showWorkspaceProps: propsRef.current.showWorkspaceProps,
      speakingToCustomer: propsRef.current.speakingToCustomer,
      elapsed: 0.25,
      dt: 0.016,
      targetYaw: 0.16,
      targetPitch: 0.04,
      targetRoll: 0,
      spinOffsetRad: 0,
      reducedMotion: propsRef.current.reducedMotion,
    });
    renderer.render(scene, camera);

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      observer.disconnect();
      onRegisterGlbExporter?.(null);
      rig.dispose();
      envRT.dispose();
      renderer.dispose();
      rigRef.current = null;
      rendererRef.current = null;
      cameraRef.current = null;
      sceneRef.current = null;
    };
  }, [onRegisterGlbExporter]);

  return (
    <div
      ref={mountRef}
      data-testid={testId}
      data-webgl-ready={webglReady ? 'true' : 'false'}
      data-mascot-mood={mood}
      data-mascot-expression={expression ?? 'auto'}
      data-mascot-activity={activityClip ?? 'none'}
      onPointerDown={(e) => {
        if (!interactiveOrbit) return;
        dragStateRef.current.active = true;
        dragStateRef.current.lastX = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (!interactiveOrbit || !dragStateRef.current.active) return;
        const dx = e.clientX - dragStateRef.current.lastX;
        dragStateRef.current.lastX = e.clientX;
        dragStateRef.current.userYawOffset += dx * 0.014;
      }}
      onPointerUp={(e) => {
        if (!interactiveOrbit) return;
        dragStateRef.current.active = false;
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      }}
      style={{ width: `${width}px`, height: `${height}px`, background: 'transparent' }}
      className={`select-none bg-transparent ${interactiveOrbit ? 'cursor-grab active:cursor-grabbing' : ''} ${className}`}
    />
  );
}
