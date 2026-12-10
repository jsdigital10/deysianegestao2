import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OFFICIAL_BRAND_IMAGE } from './BrandLogo';

interface Surreal3DStageProps {
  className?: string;
  compact?: boolean;
  activeShift?: boolean;
}

const _dummy = new THREE.Object3D();

export const Surreal3DStage: React.FC<Surreal3DStageProps> = ({
  className = '',
  compact = false,
  activeShift = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const activeShiftRef = useRef(activeShift);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    activeShiftRef.current = activeShift;
  }, [activeShift]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setWebglFailed(true);
      return;
    }

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const initWidth = Math.max(1, container.clientWidth);
    const initHeight = Math.max(1, container.clientHeight);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initWidth, initHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x08080b);
    scene.fog = new THREE.FogExp2(0x08080b, 0.048);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, initWidth / initHeight, 0.1, 100);
    camera.position.set(4.3, 2.25, 5.4);
    camera.lookAt(0, 0.7, 0);

    // Three-point studio + neon rim lighting
    const hemiLight = new THREE.HemisphereLight(0xffe4f0, 0x110510, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.2);
    keyLight.position.set(5, 7, 4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 22;
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const pinkRimLight = new THREE.PointLight(0xff0080, 14, 18, 1.6);
    pinkRimLight.position.set(-3.8, 2.2, -2.5);
    scene.add(pinkRimLight);

    const frontAccentLight = new THREE.PointLight(0xff2d87, 9, 14, 1.5);
    frontAccentLight.position.set(2.5, 1.2, 4.2);
    scene.add(frontAccentLight);

    // Track disposable resources
    const disposables: Array<{ dispose: () => void }> = [envTex];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // --- 1. Surreal Reflective Road & Neon Grid ---
    const roadMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0b0b10,
        roughness: 0.22,
        metalness: 0.75,
      })
    );
    const roadGeo = track(new THREE.PlaneGeometry(40, 40));
    const roadMesh = new THREE.Mesh(roadGeo, roadMat);
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.receiveShadow = true;
    scene.add(roadMesh);

    const gridHelper = new THREE.GridHelper(36, 36, 0xff0080, 0x3b0b26);
    gridHelper.position.y = 0.015;
    scene.add(gridHelper);

    // Soft pink underbody halo on the ground
    const glowCanvas = document.createElement('canvas');
    glowCanvas.width = 256;
    glowCanvas.height = 256;
    const gCtx = glowCanvas.getContext('2d');
    if (gCtx) {
      const grad = gCtx.createRadialGradient(128, 128, 10, 128, 128, 126);
      grad.addColorStop(0, 'rgba(255, 0, 128, 0.65)');
      grad.addColorStop(0.55, 'rgba(255, 45, 135, 0.22)');
      grad.addColorStop(1, 'rgba(8, 8, 11, 0)');
      gCtx.fillStyle = grad;
      gCtx.fillRect(0, 0, 256, 256);
    }
    const glowTex = track(new THREE.CanvasTexture(glowCanvas));
    glowTex.colorSpace = THREE.SRGBColorSpace;
    const underglowMat = track(
      new THREE.MeshBasicMaterial({
        map: glowTex,
        transparent: true,
        depthWrite: false,
      })
    );
    const underglowGeo = track(new THREE.PlaneGeometry(4.8, 2.8));
    const underglow = new THREE.Mesh(underglowGeo, underglowMat);
    underglow.rotation.x = -Math.PI / 2;
    underglow.position.y = 0.028;
    scene.add(underglow);

    // --- 2. Multi-Part Composite Black Luxury Sedan (10+ parts) ---
    const carGroup = new THREE.Group();
    scene.add(carGroup);

    const blackCarPaint = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f0f15,
        metalness: 0.85,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      })
    );
    const darkGlassMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0x06070c,
        metalness: 0.2,
        roughness: 0.06,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.9,
      })
    );
    const chromeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf4f4f8,
        metalness: 0.96,
        roughness: 0.14,
      })
    );
    const pinkNeonMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xff0080,
        emissive: 0xff0080,
        emissiveIntensity: 2.2,
        roughness: 0.2,
        metalness: 0.4,
      })
    );
    const headlightMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffe4f0,
        emissiveIntensity: 2.6,
        roughness: 0.1,
      })
    );
    const goldEmblemMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf5b82e,
        emissive: 0x7a4f00,
        emissiveIntensity: 0.4,
        metalness: 0.9,
        roughness: 0.2,
      })
    );
    const tireMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x16161b,
        metalness: 0.1,
        roughness: 0.85,
      })
    );

    // Sculpted lower body profile via ExtrudeGeometry
    const bodyShape = new THREE.Shape();
    bodyShape.moveTo(-1.85, 0.22);
    bodyShape.lineTo(1.85, 0.22);
    bodyShape.lineTo(1.94, 0.56);
    bodyShape.lineTo(1.75, 0.72);
    bodyShape.lineTo(0.88, 0.78);
    bodyShape.lineTo(-1.72, 0.82);
    bodyShape.lineTo(-1.9, 0.58);
    bodyShape.closePath();

    const bodyGeo = track(
      new THREE.ExtrudeGeometry(bodyShape, {
        depth: 1.48,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.06,
        bevelSegments: 3,
      })
    );
    bodyGeo.translate(0, 0, -0.74);
    const bodyMesh = new THREE.Mesh(bodyGeo, blackCarPaint);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    carGroup.add(bodyMesh);

    // Sculpted cabin / roof profile
    const cabinShape = new THREE.Shape();
    cabinShape.moveTo(-1.25, 0.76);
    cabinShape.lineTo(0.84, 0.74);
    cabinShape.lineTo(0.32, 1.24);
    cabinShape.lineTo(-0.78, 1.24);
    cabinShape.closePath();

    const cabinGeo = track(
      new THREE.ExtrudeGeometry(cabinShape, {
        depth: 1.22,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.05,
        bevelSegments: 3,
      })
    );
    cabinGeo.translate(0, 0, -0.61);
    const cabinMesh = new THREE.Mesh(cabinGeo, darkGlassMat);
    cabinMesh.castShadow = true;
    carGroup.add(cabinMesh);

    // Roof shell accent
    const roofGeo = track(new THREE.BoxGeometry(1.16, 0.06, 1.18));
    const roofMesh = new THREE.Mesh(roofGeo, blackCarPaint);
    roofMesh.position.set(-0.22, 1.26, 0);
    carGroup.add(roofMesh);

    // Front grille + Chevrolet-inspired bowtie emblem
    const grilleGeo = track(new THREE.BoxGeometry(0.08, 0.24, 1.04));
    const grilleMesh = new THREE.Mesh(grilleGeo, chromeMat);
    grilleMesh.position.set(1.94, 0.44, 0);
    carGroup.add(grilleMesh);

    const emblemGeo = track(new THREE.BoxGeometry(0.05, 0.07, 0.22));
    const emblemMesh = new THREE.Mesh(emblemGeo, goldEmblemMat);
    emblemMesh.position.set(1.98, 0.46, 0);
    carGroup.add(emblemMesh);

    // LED Headlights
    const headlightGeo = track(new THREE.BoxGeometry(0.1, 0.09, 0.32));
    [-0.58, 0.58].forEach((zPos) => {
      const hl = new THREE.Mesh(headlightGeo, headlightMat);
      hl.position.set(1.92, 0.56, zPos);
      carGroup.add(hl);
    });

    // Rear neon pink taillight bar
    const tailGeo = track(new THREE.BoxGeometry(0.08, 0.08, 1.38));
    const tailMesh = new THREE.Mesh(tailGeo, pinkNeonMat);
    tailMesh.position.set(-1.91, 0.64, 0);
    carGroup.add(tailMesh);

    // Side pink neon trim strips
    const trimGeo = track(new THREE.BoxGeometry(2.4, 0.035, 0.04));
    [-0.81, 0.81].forEach((zPos) => {
      const strip = new THREE.Mesh(trimGeo, pinkNeonMat);
      strip.position.set(0, 0.25, zPos);
      carGroup.add(strip);
    });

    // 4 Detailed Wheels (tire + rim + glowing pink caliper ring)
    const wheelPositions: Array<[number, number]> = [
      [1.18, 0.78],
      [1.18, -0.78],
      [-1.18, 0.78],
      [-1.18, -0.78],
    ];
    const tireGeo = track(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 24));
    tireGeo.rotateX(Math.PI / 2);
    const rimGeo = track(new THREE.CylinderGeometry(0.21, 0.21, 0.24, 16));
    rimGeo.rotateX(Math.PI / 2);
    const wheelRingGeo = track(new THREE.TorusGeometry(0.22, 0.018, 8, 24));

    const wheels: THREE.Group[] = [];
    wheelPositions.forEach(([wx, wz]) => {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.32, wz);
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      const rim = new THREE.Mesh(rimGeo, chromeMat);
      const ring = new THREE.Mesh(wheelRingGeo, pinkNeonMat);
      ring.position.z = wz > 0 ? 0.12 : -0.12;
      wg.add(tire, rim, ring);
      carGroup.add(wg);
      wheels.push(wg);
    });

    // --- 3. Levitating 3D Pink Crown above the car ---
    const crownGroup = new THREE.Group();
    crownGroup.position.set(-0.2, 2.02, 0);
    scene.add(crownGroup);

    const crownBaseGeo = track(new THREE.TorusGeometry(0.46, 0.06, 14, 32));
    crownBaseGeo.rotateX(Math.PI / 2);
    const crownBase = new THREE.Mesh(crownBaseGeo, pinkNeonMat);
    crownGroup.add(crownBase);

    const peakGeo = track(new THREE.ConeGeometry(0.11, 0.42, 4));
    const pearlGeo = track(new THREE.SphereGeometry(0.065, 14, 14));
    const pearlMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffe4f0,
        emissive: 0xff2d87,
        emissiveIntensity: 0.55,
        metalness: 0.3,
        roughness: 0.12,
        clearcoat: 1,
      })
    );

    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const px = Math.cos(angle) * 0.44;
      const pz = Math.sin(angle) * 0.44;
      const peak = new THREE.Mesh(peakGeo, pinkNeonMat);
      peak.position.set(px, 0.2, pz);
      peak.rotation.y = -angle;
      const pearl = new THREE.Mesh(pearlGeo, pearlMat);
      pearl.position.set(px, 0.44, pz);
      crownGroup.add(peak, pearl);
    }

    // --- 4. Orbiting 3D Financial Prisms & Road Light Streaks (InstancedMesh) ---
    const streakCount = 28;
    const streakGeo = track(new THREE.BoxGeometry(0.75, 0.025, 0.045));
    const streakMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xff2d87,
        transparent: true,
        opacity: 0.7,
      })
    );
    const streaksMesh = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
    streaksMesh.frustumCulled = false;
    scene.add(streaksMesh);

    const streakData = Array.from({ length: streakCount }, (_, i) => ({
      x: (Math.random() - 0.5) * 28,
      y: 0.04,
      z: (i % 2 === 0 ? 1 : -1) * (2.2 + Math.random() * 8),
      speed: 5 + Math.random() * 6,
      scale: 0.6 + Math.random() * 1.4,
    }));

    const prismCount = 24;
    const prismGeo = track(new THREE.OctahedronGeometry(0.14, 0));
    const prismMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xff2d87,
        emissive: 0xff0080,
        emissiveIntensity: 0.65,
        metalness: 0.85,
        roughness: 0.15,
        clearcoat: 1.0,
      })
    );
    const prismsMesh = new THREE.InstancedMesh(prismGeo, prismMat, prismCount);
    prismsMesh.frustumCulled = false;
    scene.add(prismsMesh);

    const prismOrbits = Array.from({ length: prismCount }, (_, i) => ({
      angle: (i / prismCount) * Math.PI * 2,
      radius: 2.6 + (i % 4) * 0.75,
      height: 0.5 + (i % 5) * 0.42,
      speed: 0.25 + (i % 3) * 0.12,
      scale: 0.75 + (i % 3) * 0.25,
    }));

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer / Touch parallax
    let targetCamAzimuth = 0.68;
    let targetCamElev = 0.36;
    let currentAzimuth = 0.68;
    let currentElev = 0.36;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetCamAzimuth = 0.68 + nx * 0.34;
      targetCamElev = THREE.MathUtils.clamp(0.36 - ny * 0.14, 0.2, 0.58);
    };
    container.addEventListener('pointermove', handlePointerMove, { passive: true });

    const handleResize = () => {
      if (!container) return;
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const onContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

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
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();
      const shiftBoost = activeShiftRef.current ? 1.85 : 1.0;

      // Smooth camera orbit damping
      currentAzimuth = THREE.MathUtils.damp(currentAzimuth, targetCamAzimuth, 4.5, delta);
      currentElev = THREE.MathUtils.damp(currentElev, targetCamElev, 4.5, delta);
      const camDist = compact ? 6.4 : 5.9;
      camera.position.set(
        Math.sin(currentAzimuth) * camDist,
        Math.sin(currentElev) * camDist * 0.72 + 0.65,
        Math.cos(currentAzimuth) * camDist
      );
      camera.lookAt(0, 0.72, 0);

      // Subtle floating car suspension & spinning wheels
      carGroup.position.y = Math.sin(elapsed * 2.1) * 0.03;
      wheels.forEach((w) => {
        w.rotation.z -= delta * 5.2 * shiftBoost;
      });

      // Levitating pink crown
      crownGroup.position.y = 2.04 + Math.sin(elapsed * 2.6) * 0.1;
      crownGroup.rotation.y = elapsed * 0.85;

      // Grid forward cruise illusion
      gridHelper.position.x = -((elapsed * 2.4 * shiftBoost) % 1);

      // Update speed streaks
      for (let i = 0; i < streakCount; i++) {
        const s = streakData[i];
        s.x -= s.speed * shiftBoost * delta;
        if (s.x < -14) s.x = 14;
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(s.scale * shiftBoost, 1, 1);
        _dummy.updateMatrix();
        streaksMesh.setMatrixAt(i, _dummy.matrix);
      }
      streaksMesh.instanceMatrix.needsUpdate = true;

      // Update orbiting financial prisms
      for (let i = 0; i < prismCount; i++) {
        const p = prismOrbits[i];
        const a = p.angle + elapsed * p.speed * shiftBoost;
        _dummy.position.set(
          Math.cos(a) * p.radius,
          p.height + Math.sin(elapsed * 2 + i) * 0.14,
          Math.sin(a) * p.radius
        );
        _dummy.rotation.set(elapsed * 0.9 + i, elapsed * 1.1, 0);
        _dummy.scale.setScalar(p.scale);
        _dummy.updateMatrix();
        prismsMesh.setMatrixAt(i, _dummy.matrix);
      }
      prismsMesh.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compact]);

  if (webglFailed) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#2B071C] via-[#120810] to-[#08080B] ${className}`}
      >
        <img
          src={OFFICIAL_BRAND_IMAGE}
          alt="Deysiane Gestão"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover opacity-35"
        />
      </div>
    );
  }

  return <div ref={mountRef} className={`w-full h-full ${className}`} />;
};
