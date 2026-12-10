import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { OFFICIAL_BRAND_IMAGE } from './BrandLogo';

interface Surreal3DStageProps {
  className?: string;
  compact?: boolean;
}

const _dummy = new THREE.Object3D();

/**
 * Car-free surreal 3D spatial backdrop with levitating neon-pink crown,
 * glowing orbital rings, reflective horizon grid, and orbiting financial prisms.
 */
export const Surreal3DStage: React.FC<Surreal3DStageProps> = ({
  className = '',
  compact = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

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
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(initWidth, initHeight);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';

    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x08080b);
    scene.fog = new THREE.FogExp2(0x08080b, 0.052);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, initWidth / initHeight, 0.1, 100);
    camera.position.set(0, 2.0, 6.2);
    camera.lookAt(0, 1.0, 0);

    const hemiLight = new THREE.HemisphereLight(0xffe4f0, 0x110510, 0.9);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.0);
    keyLight.position.set(4, 6, 4);
    scene.add(keyLight);

    const pinkRimLight = new THREE.PointLight(0xff0080, 16, 18, 1.5);
    pinkRimLight.position.set(-3.2, 2.4, -2.0);
    scene.add(pinkRimLight);

    const frontAccentLight = new THREE.PointLight(0xff2d87, 10, 14, 1.5);
    frontAccentLight.position.set(2.5, 1.4, 3.8);
    scene.add(frontAccentLight);

    const disposables: Array<{ dispose: () => void }> = [envTex];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Reflective obsidian ground + neon grid
    const floorMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x0b0b10,
        roughness: 0.2,
        metalness: 0.8,
      })
    );
    const floorGeo = track(new THREE.PlaneGeometry(40, 40));
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    scene.add(floorMesh);

    const gridHelper = new THREE.GridHelper(36, 36, 0xff0080, 0x3b0b26);
    gridHelper.position.y = 0.015;
    scene.add(gridHelper);

    const pinkNeonMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xff0080,
        emissive: 0xff0080,
        emissiveIntensity: 2.1,
        roughness: 0.18,
        metalness: 0.45,
      })
    );

    const pearlMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xffe4f0,
        emissive: 0xff2d87,
        emissiveIntensity: 0.6,
        metalness: 0.3,
        roughness: 0.1,
        clearcoat: 1,
      })
    );

    // Levitating 3D Pink Crown centerpiece
    const crownGroup = new THREE.Group();
    crownGroup.position.set(0, 1.35, 0);
    scene.add(crownGroup);

    const crownBaseGeo = track(new THREE.TorusGeometry(0.68, 0.08, 16, 40));
    crownBaseGeo.rotateX(Math.PI / 2);
    crownGroup.add(new THREE.Mesh(crownBaseGeo, pinkNeonMat));

    const peakGeo = track(new THREE.ConeGeometry(0.15, 0.56, 4));
    const pearlGeo = track(new THREE.SphereGeometry(0.085, 16, 16));
    for (let i = 0; i < 5; i++) {
      const angle = (i / 5) * Math.PI * 2;
      const px = Math.cos(angle) * 0.65;
      const pz = Math.sin(angle) * 0.65;
      const peak = new THREE.Mesh(peakGeo, pinkNeonMat);
      peak.position.set(px, 0.28, pz);
      peak.rotation.y = -angle;
      const pearl = new THREE.Mesh(pearlGeo, pearlMat);
      pearl.position.set(px, 0.6, pz);
      crownGroup.add(peak, pearl);
    }

    // Surreal Neon Orbital Halo Rings
    const haloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xff2d87,
        transparent: true,
        opacity: 0.45,
      })
    );
    const haloGeo1 = track(new THREE.TorusGeometry(1.55, 0.02, 10, 64));
    const haloRing1 = new THREE.Mesh(haloGeo1, haloMat);
    haloRing1.position.set(0, 1.35, 0);
    haloRing1.rotation.x = 1.1;
    scene.add(haloRing1);

    const haloGeo2 = track(new THREE.TorusGeometry(2.05, 0.015, 10, 64));
    const haloRing2 = new THREE.Mesh(haloGeo2, haloMat);
    haloRing2.position.set(0, 1.35, 0);
    haloRing2.rotation.x = -0.85;
    haloRing2.rotation.y = 0.6;
    scene.add(haloRing2);

    // Orbiting 3D Financial Prisms
    const prismCount = 26;
    const prismGeo = track(new THREE.OctahedronGeometry(0.16, 0));
    const prismMat = track(
      new THREE.MeshPhysicalMaterial({
        color: 0xff2d87,
        emissive: 0xff0080,
        emissiveIntensity: 0.7,
        metalness: 0.85,
        roughness: 0.14,
        clearcoat: 1.0,
      })
    );
    const prismsMesh = new THREE.InstancedMesh(prismGeo, prismMat, prismCount);
    prismsMesh.frustumCulled = false;
    scene.add(prismsMesh);

    const prismOrbits = Array.from({ length: prismCount }, (_, i) => ({
      angle: (i / prismCount) * Math.PI * 2,
      radius: 2.2 + (i % 4) * 0.85,
      height: 0.45 + (i % 5) * 0.45,
      speed: 0.25 + (i % 3) * 0.1,
      scale: 0.7 + (i % 3) * 0.25,
    }));

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let targetCamAzimuth = 0;
    let targetCamElev = 0.3;
    let currentAzimuth = 0;
    let currentElev = 0.3;

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      targetCamAzimuth = nx * 0.35;
      targetCamElev = THREE.MathUtils.clamp(0.3 - ny * 0.14, 0.16, 0.52);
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

    const onContextLost = (e: Event) => e.preventDefault();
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

      currentAzimuth = THREE.MathUtils.damp(currentAzimuth, targetCamAzimuth, 4.5, delta);
      currentElev = THREE.MathUtils.damp(currentElev, targetCamElev, 4.5, delta);
      const camDist = compact ? 6.5 : 6.0;
      camera.position.set(
        Math.sin(currentAzimuth) * camDist,
        Math.sin(currentElev) * camDist * 0.65 + 0.7,
        Math.cos(currentAzimuth) * camDist
      );
      camera.lookAt(0, 1.15, 0);

      crownGroup.position.y = 1.35 + Math.sin(elapsed * 2.2) * 0.14;
      crownGroup.rotation.y = elapsed * 0.7;

      haloRing1.rotation.z = elapsed * 0.45;
      haloRing2.rotation.z = -elapsed * 0.35;
      gridHelper.position.z = (elapsed * 1.4) % 1;

      for (let i = 0; i < prismCount; i++) {
        const p = prismOrbits[i];
        const a = p.angle + elapsed * p.speed;
        _dummy.position.set(
          Math.cos(a) * p.radius,
          p.height + Math.sin(elapsed * 2 + i) * 0.16,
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
          className="w-full h-full object-cover opacity-30"
        />
      </div>
    );
  }

  return <div ref={mountRef} className={`w-full h-full ${className}`} />;
};
