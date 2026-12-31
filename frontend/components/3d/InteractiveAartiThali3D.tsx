'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { observeCanvasVisibility } from '@/lib/canvas-visibility';
import { templeAudio } from '@/lib/templeAudio';
import { Flame, RotateCw, Sparkles } from 'lucide-react';

interface InteractiveAartiThali3DProps {
  className?: string;
  onAartiCompleted?: () => void;
}

// ============================================================================
// PROCEDURAL HIGH-DETAIL CANVAS TEXTURES
// ============================================================================

function createEngravedBrassTexture(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Base metallic brass radial sheen
  const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  bg.addColorStop(0, '#f3c95f');
  bg.addColorStop(0.35, '#d49a2a');
  bg.addColorStop(0.7, '#b57b1a');
  bg.addColorStop(0.92, '#e3b342');
  bg.addColorStop(1, '#8c5a0d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  // Subtle brushed circular lathe lines
  for (let r = 20; r < size * 0.49; r += 4) {
    ctx.strokeStyle = r % 8 === 0 ? 'rgba(255, 240, 180, 0.08)' : 'rgba(90, 50, 5, 0.07)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Concentric engraved rings
  const rings = [120, 138, 250, 266, 392, 412, 456, 472];
  rings.forEach((r, idx) => {
    ctx.strokeStyle = idx % 2 === 0 ? '#7a4b09' : '#ffe394';
    ctx.lineWidth = idx === 4 || idx === 6 ? 5 : 3;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    bCtx.strokeStyle = idx % 2 === 0 ? '#303030' : '#d8d8d8';
    bCtx.lineWidth = 4;
    bCtx.beginPath();
    bCtx.arc(cx, cy, r, 0, Math.PI * 2);
    bCtx.stroke();
  });

  // Inner 16-petal lotus mandala
  const drawLotusRing = (radius: number, petals: number, petalLen: number, petalW: number) => {
    for (let i = 0; i < petals; i++) {
      const a = (Math.PI * 2 * i) / petals;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, -radius);
      ctx.quadraticCurveTo(-petalW, -radius - petalLen * 0.55, 0, -radius - petalLen);
      ctx.quadraticCurveTo(petalW, -radius - petalLen * 0.55, 0, -radius);
      ctx.fillStyle = 'rgba(255, 224, 130, 0.25)';
      ctx.fill();
      ctx.strokeStyle = '#6e4206';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      ctx.restore();

      bCtx.save();
      bCtx.translate(cx, cy);
      bCtx.rotate(a);
      bCtx.beginPath();
      bCtx.moveTo(0, -radius);
      bCtx.quadraticCurveTo(-petalW, -radius - petalLen * 0.55, 0, -radius - petalLen);
      bCtx.quadraticCurveTo(petalW, -radius - petalLen * 0.55, 0, -radius);
      bCtx.fillStyle = '#b8b8b8';
      bCtx.fill();
      bCtx.strokeStyle = '#2a2a2a';
      bCtx.lineWidth = 3;
      bCtx.stroke();
      bCtx.restore();
    }
  };

  drawLotusRing(142, 16, 102, 22);
  drawLotusRing(272, 24, 114, 24);

  // Outer beaded embossing dots
  for (let i = 0; i < 48; i++) {
    const a = (Math.PI * 2 * i) / 48;
    const x = cx + Math.cos(a) * 434;
    const y = cy + Math.sin(a) * 434;

    ctx.fillStyle = '#ffe59c';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#6e4206';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    bCtx.fillStyle = '#f0f0f0';
    bCtx.beginPath();
    bCtx.arc(x, y, 7, 0, Math.PI * 2);
    bCtx.fill();
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const bump = new THREE.CanvasTexture(bumpCanvas);
  return { map, bump };
}

function createCamphorFlameTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 512);

  const cx = 128;
  const drawFlame = (wScale: number, baseY: number, tipY: number, sway = 0) => {
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.bezierCurveTo(
      cx - 82 * wScale + sway * 0.4,
      baseY - 60,
      cx - 98 * wScale + sway * 0.8,
      baseY - 245,
      cx - 18 * wScale + sway,
      tipY + 75
    );
    ctx.quadraticCurveTo(cx - 4 + sway, tipY + 20, cx, tipY);
    ctx.quadraticCurveTo(cx + 4 + sway, tipY + 20, cx + 18 * wScale + sway, tipY + 75);
    ctx.bezierCurveTo(
      cx + 98 * wScale + sway * 0.8,
      baseY - 245,
      cx + 82 * wScale + sway * 0.4,
      baseY - 60,
      cx,
      baseY
    );
    ctx.closePath();
  };

  // Outer amber-saffron corona
  drawFlame(1.0, 480, 26);
  const g1 = ctx.createLinearGradient(cx, 480, cx, 26);
  g1.addColorStop(0, 'rgba(30, 95, 255, 0.92)');
  g1.addColorStop(0.14, 'rgba(95, 165, 255, 0.82)');
  g1.addColorStop(0.28, 'rgba(255, 185, 20, 0.95)');
  g1.addColorStop(0.62, 'rgba(255, 105, 0, 0.85)');
  g1.addColorStop(0.88, 'rgba(220, 35, 0, 0.42)');
  g1.addColorStop(1, 'rgba(180, 20, 0, 0)');
  ctx.fillStyle = g1;
  ctx.fill();

  // Mid golden body
  drawFlame(0.68, 466, 78, 3);
  const g2 = ctx.createLinearGradient(cx, 466, cx, 78);
  g2.addColorStop(0, 'rgba(140, 210, 255, 0.88)');
  g2.addColorStop(0.18, 'rgba(255, 245, 135, 0.96)');
  g2.addColorStop(0.55, 'rgba(255, 200, 25, 0.96)');
  g2.addColorStop(0.85, 'rgba(255, 120, 0, 0.65)');
  g2.addColorStop(1, 'rgba(255, 70, 0, 0)');
  ctx.fillStyle = g2;
  ctx.fill();

  // White-hot core
  drawFlame(0.38, 450, 150, -2);
  const g3 = ctx.createLinearGradient(cx, 450, cx, 150);
  g3.addColorStop(0, 'rgba(255,255,255,1)');
  g3.addColorStop(0.55, 'rgba(255,252,215,0.96)');
  g3.addColorStop(0.9, 'rgba(255,215,100,0.4)');
  g3.addColorStop(1, 'rgba(255,190,60,0)');
  ctx.fillStyle = g3;
  ctx.fill();

  // Camphor blue foot bulb
  const bg = ctx.createRadialGradient(cx, 458, 4, cx, 462, 52);
  bg.addColorStop(0, 'rgba(30, 115, 255, 0.95)');
  bg.addColorStop(0.5, 'rgba(15, 65, 225, 0.65)');
  bg.addColorStop(1, 'rgba(10, 25, 160, 0)');
  ctx.fillStyle = bg;
  ctx.beginPath();
  ctx.ellipse(cx, 462, 52, 26, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHaloTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
  g.addColorStop(0, 'rgba(255, 248, 200, 0.95)');
  g.addColorStop(0.22, 'rgba(255, 205, 60, 0.62)');
  g.addColorStop(0.52, 'rgba(255, 130, 0, 0.24)');
  g.addColorStop(0.8, 'rgba(180, 50, 0, 0.08)');
  g.addColorStop(1, 'rgba(120, 20, 0, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createMarigoldFlowerTexture(c1: string, c2: string, core: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  const drawRing = (r: number, n: number, l: number, w: number) => {
    for (let i = 0; i < n; i++) {
      const a = (Math.PI * 2 * i) / n;
      ctx.save();
      ctx.translate(64 + Math.cos(a) * r, 64 + Math.sin(a) * r);
      ctx.rotate(a);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, l);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-w / 2, 0);
      ctx.quadraticCurveTo(-w * 0.7, l * 0.75, 0, l);
      ctx.quadraticCurveTo(w * 0.7, l * 0.75, w / 2, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  };
  drawRing(28, 18, 22, 11);
  drawRing(18, 14, 18, 9);
  drawRing(9, 10, 12, 7);
  ctx.fillStyle = core;
  ctx.beginPath();
  ctx.arc(64, 64, 9, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRosePetalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.save();
  ctx.translate(64, 64);
  ctx.beginPath();
  ctx.moveTo(0, 48);
  ctx.bezierCurveTo(-48, 26, -50, -32, 0, -48);
  ctx.bezierCurveTo(50, -32, 48, 26, 0, 48);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, 48, 0, -48);
  g.addColorStop(0, '#4a0014');
  g.addColorStop(0.35, '#a80030');
  g.addColorStop(0.75, '#e01b57');
  g.addColorStop(1, '#ff7aa3');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPowderTexture(base: string, light: string, dark: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    ctx.fillStyle = i % 2 === 0 ? light : dark;
    ctx.globalAlpha = 0.25 + Math.random() * 0.35;
    ctx.beginPath();
    ctx.arc(Math.random() * 128, Math.random() * 128, 0.8 + Math.random() * 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ============================================================================
// COMPONENT
// ============================================================================

export default function InteractiveAartiThali3D({
  className = 'w-full h-[400px] sm:h-[440px]',
  onAartiCompleted,
}: InteractiveAartiThali3DProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isCircling, setIsCircling] = useState(false);
  const isCirclingRef = useRef(false);
  isCirclingRef.current = isCircling;
  const [secondsLeft, setSecondsLeft] = useState(11);
  const [aartiCount, setAartiCount] = useState(0);
  const aartiTimerRef = useRef<NodeJS.Timeout | null>(null);

  const handleStartCircling = () => {
    if (isCircling) {
      if (aartiTimerRef.current) clearInterval(aartiTimerRef.current);
      aartiTimerRef.current = null;
      setIsCircling(false);
      setSecondsLeft(11);
      return;
    }

    setIsCircling(true);
    setSecondsLeft(11);
    try {
      templeAudio.playTempleBell(0.6);
    } catch {}
    setAartiCount((c) => c + 1);
    if (onAartiCompleted) onAartiCompleted();

    let remaining = 11;
    if (aartiTimerRef.current) clearInterval(aartiTimerRef.current);

    aartiTimerRef.current = setInterval(() => {
      remaining -= 1;
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        if (aartiTimerRef.current) clearInterval(aartiTimerRef.current);
        aartiTimerRef.current = null;
        setIsCircling(false);
        setSecondsLeft(11);
      }
    }, 1000);
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 3.65, 5.2);
    camera.lookAt(0, 0.25, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'default',
        failIfMajorPerformanceCaveat: false,
      });
    } catch (e) {
      console.warn('WebGL not available in InteractiveAartiThali3D:', e);
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => e.preventDefault();
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost, false);

    // Rich Devotional Studio Lighting
    scene.add(new THREE.AmbientLight(0xffe9c8, 0.75));
    const hemi = new THREE.HemisphereLight(0xffdca0, 0x2c0e0c, 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffdfa0, 2.3);
    keyLight.position.set(3.5, 6.5, 4.5);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff8c2b, 1.4);
    rimLight.position.set(-4, 3, -4);
    scene.add(rimLight);

    const camphorLight = new THREE.PointLight(0xff9922, 4.2, 12);
    camphorLight.position.set(0, 1.1, 0);
    scene.add(camphorLight);

    // Shared procedural textures
    const brassTex = createEngravedBrassTexture();
    const flameTex = createCamphorFlameTexture();
    const haloTex = createHaloTexture();
    const yellowMarigoldTex = createMarigoldFlowerTexture('#ffea00', '#f59e0b', '#92400e');
    const orangeMarigoldTex = createMarigoldFlowerTexture('#ff9800', '#c2410c', '#7c2d12');
    const rosePetalTex = createRosePetalTexture();
    const kumkumTex = createPowderTexture('#b91c1c', '#ef4444', '#7f1d1d');
    const haldiTex = createPowderTexture('#eab308', '#fef08a', '#a16207');

    // Materials
    const polishedBrassMat = new THREE.MeshStandardMaterial({
      color: 0xf4c44e,
      metalness: 0.9,
      roughness: 0.22,
    });
    const engravedPlateMat = new THREE.MeshStandardMaterial({
      map: brassTex.map,
      bumpMap: brassTex.bump,
      bumpScale: 0.045,
      metalness: 0.86,
      roughness: 0.26,
    });
    const antiqueBrassMat = new THREE.MeshStandardMaterial({
      color: 0xc98f28,
      metalness: 0.88,
      roughness: 0.3,
    });
    const flameMat = new THREE.MeshBasicMaterial({
      map: flameTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // Main Thali Group
    const thaliGroup = new THREE.Group();

    // 1. Sculpted Brass Thali Plate (Lathe profile with raised flared lip)
    const platePts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.88, 0.0),
      new THREE.Vector2(2.08, 0.06),
      new THREE.Vector2(2.26, 0.2),
      new THREE.Vector2(2.34, 0.22),
      new THREE.Vector2(2.36, 0.16),
      new THREE.Vector2(2.18, 0.0),
      new THREE.Vector2(0.0, -0.08),
    ];
    const plateBody = new THREE.Mesh(new THREE.LatheGeometry(platePts, 72), polishedBrassMat);
    thaliGroup.add(plateBody);

    // Engraved mandala inner surface disc
    const innerDisc = new THREE.Mesh(new THREE.CircleGeometry(2.06, 72), engravedPlateMat);
    innerDisc.rotation.x = -Math.PI / 2;
    innerDisc.position.y = 0.062;
    thaliGroup.add(innerDisc);

    // Beaded gold decorative rim balls
    const beadGeo = new THREE.SphereGeometry(0.042, 10, 10);
    for (let i = 0; i < 48; i++) {
      const a = (Math.PI * 2 * i) / 48;
      const bead = new THREE.Mesh(beadGeo, polishedBrassMat);
      bead.position.set(Math.cos(a) * 2.29, 0.215, Math.sin(a) * 2.29);
      thaliGroup.add(bead);
    }

    // Traditional curved brass Aarti handle (extending toward back-right)
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.28, 0.16, 0),
      new THREE.Vector3(2.72, 0.22, 0),
      new THREE.Vector3(3.15, 0.12, 0),
      new THREE.Vector3(3.38, 0.06, 0),
    ]);
    const handleMesh = new THREE.Mesh(
      new THREE.TubeGeometry(handleCurve, 24, 0.055, 12, false),
      polishedBrassMat
    );
    thaliGroup.add(handleMesh);
    const handleFinial = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 14), polishedBrassMat);
    handleFinial.position.set(3.4, 0.06, 0);
    thaliGroup.add(handleFinial);

    // 2. Central Sculpted Karpoora Deepam (Pedestal + Camphor Bowl + Crystals)
    const deepamPts = [
      new THREE.Vector2(0.0, 0.06),
      new THREE.Vector2(0.42, 0.06),
      new THREE.Vector2(0.36, 0.12),
      new THREE.Vector2(0.18, 0.18),
      new THREE.Vector2(0.14, 0.34),
      new THREE.Vector2(0.24, 0.42),
      new THREE.Vector2(0.56, 0.56),
      new THREE.Vector2(0.62, 0.62),
      new THREE.Vector2(0.54, 0.64),
      new THREE.Vector2(0.48, 0.54),
      new THREE.Vector2(0.0, 0.48),
    ];
    const centralDeepam = new THREE.Mesh(new THREE.LatheGeometry(deepamPts, 48), antiqueBrassMat);
    thaliGroup.add(centralDeepam);

    // Glowing white camphor tablets inside the cup
    const camphorMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffe4b5,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    for (let c = 0; c < 5; c++) {
      const a = (Math.PI * 2 * c) / 5;
      const cube = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.09, 0.18), camphorMat);
      cube.position.set(Math.cos(a) * 0.13, 0.54, Math.sin(a) * 0.13);
      cube.rotation.set(0.15, a + 0.4, 0.12);
      thaliGroup.add(cube);
    }

    // Photorealistic Multi-Plane Central Camphor Flame (3 crossed additive quads)
    const centralFlameGroup = new THREE.Group();
    const bigFlameGeo = new THREE.PlaneGeometry(0.56, 1.05);
    bigFlameGeo.translate(0, 0.525, 0);
    for (let i = 0; i < 3; i++) {
      const p = new THREE.Mesh(bigFlameGeo, flameMat);
      p.rotation.y = (Math.PI * i) / 3;
      centralFlameGroup.add(p);
    }
    // Brighter inner core
    const innerFlameGeo = new THREE.PlaneGeometry(0.32, 0.68);
    innerFlameGeo.translate(0, 0.34, 0);
    for (let i = 0; i < 2; i++) {
      const p = new THREE.Mesh(innerFlameGeo, flameMat);
      p.rotation.y = Math.PI / 6 + (Math.PI * i) / 2;
      centralFlameGroup.add(p);
    }
    centralFlameGroup.position.set(0, 0.56, 0);
    thaliGroup.add(centralFlameGroup);

    // Radiant golden bloom halo
    const haloSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        blending: THREE.AdditiveBlending,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    haloSprite.position.set(0, 0.96, 0);
    haloSprite.scale.set(1.9, 1.9, 1);
    thaliGroup.add(haloSprite);

    // 3. Four Traditional Surrounding Ghee Diyas
    const diyaFlames: THREE.Group[] = [];
    const diyaPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.18, 0.0),
      new THREE.Vector2(0.26, 0.08),
      new THREE.Vector2(0.29, 0.14),
      new THREE.Vector2(0.24, 0.14),
      new THREE.Vector2(0.17, 0.06),
      new THREE.Vector2(0.0, 0.06),
    ];
    const diyaGeo = new THREE.LatheGeometry(diyaPts, 28);
    const smallFlameGeo = new THREE.PlaneGeometry(0.18, 0.34);
    smallFlameGeo.translate(0, 0.17, 0);

    for (let i = 0; i < 4; i++) {
      const angle = (Math.PI * 2 * i) / 4 + Math.PI / 4;
      const dx = Math.cos(angle) * 1.38;
      const dz = Math.sin(angle) * 1.38;

      const diya = new THREE.Mesh(diyaGeo, polishedBrassMat);
      diya.position.set(dx, 0.062, dz);
      thaliGroup.add(diya);

      // Golden melted ghee pool
      const ghee = new THREE.Mesh(
        new THREE.CircleGeometry(0.21, 24),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.15, metalness: 0.1 })
      );
      ghee.rotation.x = -Math.PI / 2;
      ghee.position.set(dx, 0.155, dz);
      thaliGroup.add(ghee);

      const dfGroup = new THREE.Group();
      for (let p = 0; p < 2; p++) {
        const fp = new THREE.Mesh(smallFlameGeo, flameMat);
        fp.rotation.y = (Math.PI * p) / 2;
        dfGroup.add(fp);
      }
      dfGroup.position.set(dx, 0.15, dz);
      thaliGroup.add(dfGroup);
      diyaFlames.push(dfGroup);
    }

    // 4. Sculpted Brass Katoris with Textured Kumkum & Haldi Mounds
    const katoriPts = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(0.24, 0.0),
      new THREE.Vector2(0.32, 0.16),
      new THREE.Vector2(0.34, 0.24),
      new THREE.Vector2(0.29, 0.24),
      new THREE.Vector2(0.22, 0.06),
      new THREE.Vector2(0.0, 0.06),
    ];
    const katoriGeo = new THREE.LatheGeometry(katoriPts, 32);

    const addKatori = (x: number, z: number, powderTex: THREE.CanvasTexture) => {
      const k = new THREE.Mesh(katoriGeo, polishedBrassMat);
      k.position.set(x, 0.062, z);
      thaliGroup.add(k);

      const mound = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
        new THREE.MeshStandardMaterial({ map: powderTex, roughness: 0.92 })
      );
      mound.scale.set(1, 0.52, 1);
      mound.position.set(x, 0.23, z);
      thaliGroup.add(mound);
    };

    addKatori(-1.38, 0, kumkumTex); // Deep Crimson Kumkum
    addKatori(1.38, 0, haldiTex);   // Sacred Saffron Haldi

    // 5. Realistic Marigold Blossoms & Rose Petals Garland
    const flowerSprites: THREE.Sprite[] = [];
    const totalFlowers = 24;
    for (let i = 0; i < totalFlowers; i++) {
      const a = (Math.PI * 2 * i) / totalFlowers;
      const radius = 1.82;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;

      const mod = i % 3;
      const mat = new THREE.SpriteMaterial({
        map: mod === 0 ? yellowMarigoldTex : mod === 1 ? orangeMarigoldTex : rosePetalTex,
        transparent: true,
        rotation: a + Math.random() * 0.4,
      });
      const sp = new THREE.Sprite(mat);
      const sz = mod === 2 ? 0.28 : 0.34;
      sp.scale.set(sz, sz, 1);
      sp.position.set(x, 0.16, z);
      thaliGroup.add(sp);
      flowerSprites.push(sp);
    }

    // Scattered delicate rose petals near the central deepam
    for (let p = 0; p < 10; p++) {
      const a = (Math.PI * 2 * p) / 10 + 0.2;
      const r = 0.8 + (p % 2) * 0.16;
      const petal = new THREE.Mesh(
        new THREE.PlaneGeometry(0.24, 0.24),
        new THREE.MeshStandardMaterial({
          map: rosePetalTex,
          transparent: true,
          side: THREE.DoubleSide,
          roughness: 0.65,
        })
      );
      petal.rotation.x = -Math.PI / 2;
      petal.rotation.z = a;
      petal.position.set(Math.cos(a) * r, 0.072, Math.sin(a) * r);
      thaliGroup.add(petal);
    }

    scene.add(thaliGroup);

    // 6. Floating Soft Golden Embers & Aura Sparkles
    const emberCount = 34;
    const emberPos = new Float32Array(emberCount * 3);
    const emberSpeeds = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i++) {
      emberPos[i * 3] = (Math.random() - 0.5) * 2.4;
      emberPos[i * 3 + 1] = 0.6 + Math.random() * 2.2;
      emberPos[i * 3 + 2] = (Math.random() - 0.5) * 2.4;
      emberSpeeds[i] = 0.005 + Math.random() * 0.009;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    const emberMat = new THREE.PointsMaterial({
      map: haloTex,
      color: 0xffd566,
      size: 0.14,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const embers = new THREE.Points(emberGeo, emberMat);
    scene.add(embers);

    // Interactive gentle pointer tilt
    let pointerX = 0;
    let pointerY = 0;
    const handlePointerMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    };
    container.addEventListener('mousemove', handlePointerMove);

    let clock = 0;
    let animationId: number | null = null;
    let isCanvasVisible = true;

    const animate = () => {
      if (!isCanvasVisible) {
        animationId = null;
        return;
      }
      animationId = requestAnimationFrame(animate);
      clock += 0.016;

      // Graceful circling motion when Aarti is active
      if (isCirclingRef.current) {
        thaliGroup.position.x = Math.sin(clock * 2.4) * 0.62;
        thaliGroup.position.y = Math.cos(clock * 2.4) * 0.22 + 0.12;
        thaliGroup.position.z = Math.cos(clock * 2.4) * 0.35;
        thaliGroup.rotation.z = Math.sin(clock * 2.4) * -0.07;
        thaliGroup.rotation.y += 0.012;
        camphorLight.intensity = 5.4 + Math.sin(clock * 14) * 0.9;
      } else {
        thaliGroup.position.x += (0 - thaliGroup.position.x) * 0.08;
        thaliGroup.position.y += (Math.sin(clock * 1.1) * 0.04 - thaliGroup.position.y) * 0.08;
        thaliGroup.position.z += (0 - thaliGroup.position.z) * 0.08;
        thaliGroup.rotation.z += (pointerX * -0.04 - thaliGroup.rotation.z) * 0.06;
        thaliGroup.rotation.x += (pointerY * 0.08 - thaliGroup.rotation.x) * 0.06;
        thaliGroup.rotation.y += 0.0025;
        camphorLight.intensity = 4.2 + Math.sin(clock * 8) * 0.45;
      }

      // Natural camphor flame flutter
      const fx = 1 + Math.sin(clock * 13) * 0.07;
      const fy = 1 + Math.cos(clock * 10) * 0.11;
      centralFlameGroup.scale.set(fx, fy, fx);
      centralFlameGroup.rotation.z = Math.sin(clock * 7) * 0.04;

      const hs = (isCirclingRef.current ? 2.25 : 1.9) + Math.sin(clock * 9) * 0.15;
      haloSprite.scale.set(hs, hs, 1);

      // Flicker surrounding ghee diyas
      diyaFlames.forEach((df, i) => {
        const dfScale = 0.96 + Math.sin(clock * 11 + i * 1.7) * 0.1;
        df.scale.set(1, dfScale, 1);
      });

      // Drift golden embers upward
      const ep = emberGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < emberCount; i++) {
        ep[i * 3 + 1] += emberSpeeds[i];
        ep[i * 3] += Math.sin(clock * 1.6 + i) * 0.0025;
        if (ep[i * 3 + 1] > 3.1) {
          ep[i * 3 + 1] = 0.55;
          ep[i * 3] = (Math.random() - 0.5) * 1.8;
          ep[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
        }
      }
      emberGeo.attributes.position.needsUpdate = true;

      renderer.render(scene, camera);
    };

    const stopObserver = observeCanvasVisibility(container, (visible) => {
      isCanvasVisible = visible;
      if (visible && animationId === null) animate();
    });
    animate();

    const handleResize = () => {
      if (!container) return;
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      stopObserver();
      container.removeEventListener('mousemove', handlePointerMove);
      window.removeEventListener('resize', handleResize);
      if (animationId !== null) cancelAnimationFrame(animationId);
      if (aartiTimerRef.current) clearInterval(aartiTimerRef.current);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.dispose();
    };
  }, []);

  return (
    <div
      className={`relative rounded-3xl overflow-hidden bg-[radial-gradient(ellipse_at_center,_#3b120e_0%,_#1a0706_55%,_#090302_100%)] border-2 border-devotional-gold/60 shadow-[0_24px_70px_rgba(120,40,10,0.45)] ${className}`}
    >
      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Warm ambient glow vignette */}
      <div
        className={`absolute inset-0 pointer-events-none transition-opacity duration-700 ${
          isCircling
            ? 'opacity-100 bg-[radial-gradient(circle_at_center,rgba(255,190,60,0.14)_0%,transparent_65%)]'
            : 'opacity-60 bg-[radial-gradient(circle_at_center,rgba(255,160,40,0.08)_0%,transparent_60%)]'
        }`}
      />

      {/* Top Left Title Badge */}
      <div className="absolute top-3.5 left-3.5 sm:top-4 sm:left-4 z-10 px-3.5 py-1.5 rounded-full bg-stone-950/75 backdrop-blur-md border border-amber-400/50 text-amber-300 text-[11px] sm:text-xs font-bold flex items-center gap-1.5 shadow-lg">
        <Flame className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
        <span>3D KARPOORA AARTI THALI</span>
      </div>

      {/* Top Right Aarti Count Badge */}
      {aartiCount > 0 && (
        <div className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-10 px-3 py-1.5 rounded-full bg-amber-500/20 backdrop-blur-md border border-amber-400/50 text-amber-200 text-[11px] font-bold flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>{aartiCount} Offered</span>
        </div>
      )}

      {/* Bottom Interactive Bar */}
      <div className="absolute bottom-3.5 inset-x-3.5 sm:bottom-4 sm:inset-x-4 z-10 flex items-center justify-between gap-3 bg-stone-950/75 backdrop-blur-md px-3.5 sm:px-4 py-2.5 rounded-2xl border border-devotional-gold/40 shadow-2xl">
        <span className="text-[11px] sm:text-xs text-amber-100/80 font-serif hidden sm:inline truncate">
          {isCircling
            ? 'Offering sacred Karpoora Harathi with divine blessings...'
            : 'Move cursor to admire engraved brass • Click to circle Aarti'}
        </span>

        <button
          type="button"
          onClick={handleStartCircling}
          className={`w-full sm:w-auto px-5 py-2.5 rounded-full text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer border whitespace-nowrap shrink-0 shadow-lg ${
            isCircling
              ? 'bg-gradient-to-r from-amber-400 via-orange-400 to-amber-300 text-stone-950 border-amber-100 ring-2 ring-amber-300/60'
              : 'bg-gradient-to-r from-[#6b1410] via-[#a33213] to-[#d97706] text-amber-100 border-amber-400/60 hover:brightness-110'
          }`}
        >
          <RotateCw className={`w-3.5 h-3.5 ${isCircling ? 'animate-spin' : ''}`} />
          <span>{isCircling ? `Circling Aarti (${secondsLeft}s)` : 'Circle Aarti Thali'}</span>
        </button>
      </div>
    </div>
  );
}
