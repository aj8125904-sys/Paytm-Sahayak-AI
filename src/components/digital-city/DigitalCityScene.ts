import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createCityTextures } from './textures';
import { buildDigitalCity, type AnimatedRig } from './builders';

export interface SceneController {
  setTargetProgress: (p: number) => void;
  setReducedMotion: (rm: boolean) => void;
  dispose: () => void;
}

const CAMERA_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 4.3, 22.8),   // 0.00: Scene 01 — Gateway Arch (full shield in frame)
  new THREE.Vector3(-0.9, 2.9, 5.2), // 0.28: Scene 02 — Digital Street & Tea Stall
  new THREE.Vector3(0.4, 2.4, -5.6), // 0.56: Scene 03 — Merchant QR Counter
  new THREE.Vector3(0.0, 3.9, -15.8),// 0.82: Scene 04 — Intelligence Engine
  new THREE.Vector3(0.0, 5.1, -18.2),// 1.00: Scene 05 — Horizon / Dashboard Arrival
]);

const LOOK_PATH = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 4.9, 8.2),    // 0.00: Arch & shield
  new THREE.Vector3(-0.4, 2.1, -3.5),// 0.28: Gully street & rickshaw
  new THREE.Vector3(1.85, 2.1, -12.0),// 0.56: QR Standee
  new THREE.Vector3(0.0, 3.6, -25.0),// 0.82: Intelligence Core
  new THREE.Vector3(0.0, 3.9, -25.0),// 1.00: Pull back gently
]);

export function mountDigitalCity(
  container: HTMLElement,
  onWebGLFail?: () => void
): SceneController {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch {
    onWebGLFail?.();
    return { setTargetProgress: () => {}, setReducedMotion: () => {}, dispose: () => {} };
  }

  // Detect software WebGL (e.g., SwiftShader / llvmpipe) to pace frames smoothly
  let isSoftwareGl = false;
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const info = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
      isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(info);
    }
  } catch {
    isSoftwareGl = false;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSoftwareGl ? 1 : 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.shadowMap.enabled = false; // Lightweight, crisp PBR + IBL lighting

  container.innerHTML = '';
  container.appendChild(renderer.domElement);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';

  const scene = new THREE.Scene();
  const fogHex = 0x0a1326;
  scene.background = new THREE.Color(fogHex);
  scene.fog = new THREE.FogExp2(fogHex, 0.022);

  const camera = new THREE.PerspectiveCamera(
    46,
    (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
    0.1,
    160
  );

  // Studio-grade RoomEnvironment IBL reflections for metallic rings & arch
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmrem.dispose();

  // Balanced twilight lighting: cool sky/ground Hemisphere + warm key Directional + cyan rim
  const hemi = new THREE.HemisphereLight(0x8ec5ff, 0x1e293b, 0.9);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1d6, 1.35);
  key.position.set(14, 24, 16);
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x38bdf8, 0.85);
  rim.position.set(-14, 10, -28);
  scene.add(rim);

  const textures = createCityTextures(renderer.capabilities.getMaxAnisotropy());
  const rig: AnimatedRig = buildDigitalCity(scene, textures);

  let targetProgress = 0;
  let currentProgress = 0;
  let reducedMotion = false;
  let disposed = false;
  let rafId = 0;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  const startMs = performance.now();
  let lastMs = startMs;

  const camPos = new THREE.Vector3();
  const lookPos = new THREE.Vector3();

  const renderFrame = () => {
    if (disposed) return;
    const nowMs = performance.now();
    const elapsed = (nowMs - startMs) * 0.001;
    const dt = Math.min(0.05, Math.max(0.008, (nowMs - lastMs) * 0.001));
    lastMs = nowMs;

    // Smooth camera damping (instant snap if reduced motion)
    if (reducedMotion) {
      currentProgress = targetProgress;
    } else {
      const alpha = 1 - Math.exp(-5.0 * dt);
      currentProgress += (targetProgress - currentProgress) * alpha;
    }
    const u = Math.max(0, Math.min(1, currentProgress));
    CAMERA_PATH.getPoint(u, camPos);
    LOOK_PATH.getPoint(u, lookPos);
    camera.position.copy(camPos);
    camera.lookAt(lookPos);

    if (!reducedMotion) {
      rig.shieldEmblem.rotation.y = Math.sin(elapsed * 0.9) * 0.32;
      rig.shieldEmblem.position.y = 8.7 + Math.sin(elapsed * 1.4) * 0.16;
      rig.scanBeam.position.y = 2.25 + Math.sin(elapsed * 2.2) * 0.95;
      rig.engineRingA.rotation.y = elapsed * 0.38;
      rig.engineRingA.rotation.x = Math.sin(elapsed * 0.25) * 0.2;
      rig.engineRingB.rotation.z = -elapsed * 0.55;
      rig.engineRingC.rotation.x = elapsed * 0.72;
      rig.engineCore.rotation.y = -elapsed * 0.45;
      rig.orbitParticles.rotation.y = elapsed * 0.18;
      rig.autoRickshaw.position.z = 2.5 - ((elapsed * 0.95) % 14);
    }

    renderer.render(scene, camera);

    if (isSoftwareGl) {
      timeoutId = setTimeout(() => {
        if (!disposed) rafId = requestAnimationFrame(renderFrame);
      }, 85);
    } else {
      rafId = requestAnimationFrame(renderFrame);
    }
  };

  renderFrame();

  const onResize = () => {
    if (disposed) return;
    const w = container.clientWidth || window.innerWidth;
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  return {
    setTargetProgress: (p: number) => {
      targetProgress = Math.max(0, Math.min(1, p));
    },
    setReducedMotion: (rm: boolean) => {
      reducedMotion = rm;
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      if (timeoutId) clearTimeout(timeoutId);
      ro.disconnect();
      textures.dispose();
      envTex.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
          obj.geometry?.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material?.dispose();
        }
      });
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
