import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export type OrbState = 'idle' | 'listening' | 'thinking' | 'responding' | 'success' | 'error';

interface LivingOrbProps {
  state?: OrbState;
  size?: number;
  interactive?: boolean;
  className?: string;
}

const STATE_PALETTES: Record<
  OrbState,
  { core: number; lattice: number; ringA: number; ringB: number; speed: number; pulseAmp: number }
> = {
  idle: {
    core: 0x4c1d95,
    lattice: 0xa855f7,
    ringA: 0x00d9ff,
    ringB: 0x2563eb,
    speed: 0.45,
    pulseAmp: 0.04,
  },
  listening: {
    core: 0x0284c7,
    lattice: 0x00d9ff,
    ringA: 0x00d9ff,
    ringB: 0xa855f7,
    speed: 0.9,
    pulseAmp: 0.09,
  },
  thinking: {
    core: 0x7e22ce,
    lattice: 0xec4899,
    ringA: 0x00d9ff,
    ringB: 0xa855f7,
    speed: 1.9,
    pulseAmp: 0.12,
  },
  responding: {
    core: 0x2563eb,
    lattice: 0x00d9ff,
    ringA: 0xa855f7,
    ringB: 0x00d9ff,
    speed: 1.4,
    pulseAmp: 0.11,
  },
  success: {
    core: 0x0891b2,
    lattice: 0x34d399,
    ringA: 0x00d9ff,
    ringB: 0x34d399,
    speed: 1.1,
    pulseAmp: 0.08,
  },
  error: {
    core: 0x9f1239,
    lattice: 0xf43f5e,
    ringA: 0xf43f5e,
    ringB: 0xa855f7,
    speed: 0.7,
    pulseAmp: 0.06,
  },
};

export function LivingOrb({
  state = 'idle',
  size = 380,
  interactive = true,
  className = '',
}: LivingOrbProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<OrbState>(state);
  const pointerRef = useRef({ x: 0, y: 0, pulse: 0 });

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReduced =
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.classList.contains('reduced-motion');

    // Software WebGL detection per Three.js skill
    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(size, size);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    camera.position.set(0, 0, 5.4);

    // Studio environment map
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);
    const violetLight = new THREE.PointLight(0xa855f7, 6, 18);
    violetLight.position.set(-3, 2.5, 3);
    scene.add(violetLight);
    const cyanLight = new THREE.PointLight(0x00d9ff, 5, 18);
    cyanLight.position.set(3, -2, 3);
    scene.add(cyanLight);

    // Composite 6-part holographic AI orb assembly
    const orbGroup = new THREE.Group();
    scene.add(orbGroup);

    // 1. Inner energetic core
    const coreGeo = new THREE.IcosahedronGeometry(0.95, 2);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x4c1d95,
      emissive: 0x4c1d95,
      emissiveIntensity: 1.1,
      roughness: 0.2,
      metalness: 0.75,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    orbGroup.add(coreMesh);

    // 2. Refractive wireframe lattice shell
    const latticeGeo = new THREE.IcosahedronGeometry(1.22, 1);
    const latticeMat = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      wireframe: true,
      transparent: true,
      opacity: 0.55,
    });
    const latticeMesh = new THREE.Mesh(latticeGeo, latticeMat);
    orbGroup.add(latticeMesh);

    // 3. Equatorial energy ring A
    const ringAGeo = new THREE.TorusGeometry(1.62, 0.022, 16, 84);
    const ringAMat = new THREE.MeshStandardMaterial({
      color: 0x00d9ff,
      emissive: 0x00d9ff,
      emissiveIntensity: 1.4,
      roughness: 0.25,
      metalness: 0.9,
    });
    const ringAMesh = new THREE.Mesh(ringAGeo, ringAMat);
    ringAMesh.rotation.x = Math.PI * 0.36;
    orbGroup.add(ringAMesh);

    // 4. Secondary inclined ring B
    const ringBGeo = new THREE.TorusGeometry(1.88, 0.016, 12, 84);
    const ringBMat = new THREE.MeshStandardMaterial({
      color: 0x2563eb,
      emissive: 0xa855f7,
      emissiveIntensity: 1.0,
      roughness: 0.35,
      metalness: 0.85,
    });
    const ringBMesh = new THREE.Mesh(ringBGeo, ringBMat);
    ringBMesh.rotation.y = Math.PI * 0.28;
    ringBMesh.rotation.x = -Math.PI * 0.22;
    orbGroup.add(ringBMesh);

    // 5. Outer telemetry halo ring C
    const ringCGeo = new THREE.TorusGeometry(2.08, 0.01, 10, 96);
    const ringCMat = new THREE.MeshBasicMaterial({
      color: 0x00d9ff,
      transparent: true,
      opacity: 0.35,
    });
    const ringCMesh = new THREE.Mesh(ringCGeo, ringCMat);
    ringCMesh.rotation.x = Math.PI * 0.48;
    ringCMesh.rotation.y = -Math.PI * 0.16;
    orbGroup.add(ringCMesh);

    // 6. Orbiting particle cloud
    const particleCount = 160;
    const particlePos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const phi = Math.acos(2 * Math.random() - 1);
      const theta = Math.random() * Math.PI * 2;
      const radius = 1.42 + Math.random() * 0.72;
      particlePos[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      particlePos[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta);
      particlePos[i * 3 + 2] = radius * Math.cos(phi);
    }
    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePos, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x00d9ff,
      size: 0.042,
      transparent: true,
      opacity: 0.82,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    orbGroup.add(particles);

    const onPointerMove = (e: MouseEvent) => {
      if (!interactive) return;
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      pointerRef.current.x = Math.max(-1, Math.min(1, nx));
      pointerRef.current.y = Math.max(-1, Math.min(1, ny));
    };

    const onClick = () => {
      if (!interactive) return;
      pointerRef.current.pulse = 1.0;
    };

    if (interactive) {
      container.addEventListener('mousemove', onPointerMove, { passive: true });
      container.addEventListener('click', onClick);
    }

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let elapsed = 0;
    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsed += dt;
      const palette = STATE_PALETTES[stateRef.current];

      coreMat.color.lerp(new THREE.Color(palette.core), 0.1);
      coreMat.emissive.lerp(new THREE.Color(palette.core), 0.1);
      latticeMat.color.lerp(new THREE.Color(palette.lattice), 0.1);
      ringAMat.color.lerp(new THREE.Color(palette.ringA), 0.1);
      ringAMat.emissive.lerp(new THREE.Color(palette.ringA), 0.1);
      ringBMat.emissive.lerp(new THREE.Color(palette.ringB), 0.1);

      const pulse = 1 + Math.sin(elapsed * 3.2) * palette.pulseAmp + pointerRef.current.pulse * 0.14;
      pointerRef.current.pulse *= 0.92;
      coreMesh.scale.setScalar(pulse);
      latticeMesh.scale.setScalar(1 + Math.sin(elapsed * 2.2) * (palette.pulseAmp * 0.6));

      coreMesh.rotation.y += dt * palette.speed * 0.7;
      coreMesh.rotation.x += dt * palette.speed * 0.35;
      latticeMesh.rotation.y -= dt * palette.speed * 0.5;
      ringAMesh.rotation.z += dt * palette.speed * 0.9;
      ringBMesh.rotation.z -= dt * palette.speed * 0.75;
      ringCMesh.rotation.z += dt * palette.speed * 0.4;
      particles.rotation.y += dt * palette.speed * 0.3;

      // Mouse-responsive parallax
      orbGroup.rotation.y += (pointerRef.current.x * 0.35 - orbGroup.rotation.y) * 0.08;
      orbGroup.rotation.x += (pointerRef.current.y * 0.25 - orbGroup.rotation.x) * 0.08;

      renderer.render(scene, camera);

      if (prefersReduced) {
        return; // Render single frame when reduced-motion is requested
      }
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      if (interactive) {
        container.removeEventListener('mousemove', onPointerMove);
        container.removeEventListener('click', onClick);
      }
      coreGeo.dispose();
      coreMat.dispose();
      latticeGeo.dispose();
      latticeMat.dispose();
      ringAGeo.dispose();
      ringAMat.dispose();
      ringBGeo.dispose();
      ringBMat.dispose();
      ringCGeo.dispose();
      ringCMat.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      envTexture.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [size, interactive]);

  return (
    <div
      ref={containerRef}
      data-testid="living-ai-orb"
      data-orb-state={state}
      style={{ width: size, height: size }}
      className={`relative select-none ${interactive ? 'cursor-pointer' : ''} ${className}`}
      aria-label={`ZYQORA Living AI Orb in ${state} mode`}
      role="img"
    />
  );
}
