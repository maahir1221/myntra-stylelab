"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export interface MannequinOutfitSwatch {
  slot: "top" | "bottom" | "layer" | "footwear" | "accessory";
  title: string;
  imageUrl: string;
  /** Optional subtle color hint for the temporary preview silhouette. */
  colorHex?: string;
}

export interface FashionMannequin3DProps {
  /** Path under `public/` to a licensed full-body humanoid GLB/glTF asset. */
  modelUrl?: string;
  /** Selected outfit pieces displayed in the honest 2D garment strip. */
  equippedItems?: MannequinOutfitSwatch[];
  /** Optional callback when user switches view. */
  className?: string;
}

type CameraPreset = "front" | "threeQuarter" | "side" | "back";
type FinishMode = "porcelain" | "chrome";

const DEFAULT_MODEL_URL = "/models/fashion-mannequin.glb";

const PRESET_VIEWS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  front: { pos: [0, 1.05, 3.35], target: [0, 0.92, 0], label: "Front" },
  threeQuarter: {
    pos: [2.25, 1.12, 2.55],
    target: [0, 0.92, 0],
    label: "3/4 View",
  },
  side: { pos: [3.25, 1.05, 0.25], target: [0, 0.92, 0], label: "Side" },
  back: { pos: [0, 1.05, -3.35], target: [0, 0.92, 0], label: "Back" },
};

const FINISH_CONFIG: Record<
  FinishMode,
  { baseHex: string; roughness: number; metalness: number; clearcoat: number }
> = {
  porcelain: {
    baseHex: "#E9E2D7",
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.08,
  },
  chrome: {
    baseHex: "#DCE0E6",
    roughness: 0.14,
    metalness: 0.88,
    clearcoat: 0.24,
  },
};

interface CachedGlbMesh {
  mesh: THREE.Mesh;
  material: THREE.MeshPhysicalMaterial;
  /** World-space normalized vertex positions (feet y=0.0, crown y=1.80, centered x/z). */
  normPositions: Float32Array;
}

function applyZoneVertexColors(
  cached: CachedGlbMesh[],
  colors: Partial<Record<MannequinOutfitSwatch["slot"], string>>,
  finishMode: FinishMode
): void {
  const cfg = FINISH_CONFIG[finishMode];
  const baseColor = new THREE.Color(cfg.baseHex);
  const footColor = colors.footwear ? new THREE.Color(colors.footwear) : null;
  const bottomColor = colors.bottom ? new THREE.Color(colors.bottom) : null;
  const topColor = colors.top ? new THREE.Color(colors.top) : null;
  const layerColor = colors.layer ? new THREE.Color(colors.layer) : null;

  for (const entry of cached) {
    entry.material.roughness = cfg.roughness;
    entry.material.metalness = cfg.metalness;
    entry.material.clearcoat = cfg.clearcoat;
    entry.material.needsUpdate = true;

    const { normPositions, mesh } = entry;
    const count = normPositions.length / 3;
    const colorAttr = mesh.geometry.getAttribute(
      "color"
    ) as THREE.BufferAttribute | undefined;
    const arr =
      colorAttr && colorAttr.count === count
        ? (colorAttr.array as Float32Array)
        : new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      const idx = i * 3;
      const x = normPositions[idx];
      const y = normPositions[idx + 1];
      const z = normPositions[idx + 2];

      let c = baseColor;

      if (y <= 0.13) {
        // Footwear zone
        c = footColor ?? baseColor;
      } else if (y <= 0.93) {
        // Bottom / Trousers zone
        c = bottomColor ?? baseColor;
      } else if (y <= 1.46 && !(Math.abs(x) > 0.44 && y < 1.05)) {
        // Top / Outer Layer zone (excluding outer hand tips)
        if (topColor && layerColor) {
          c = Math.abs(x) < 0.08 && z > 0.02 ? topColor : layerColor;
        } else {
          c = layerColor ?? topColor ?? baseColor;
        }
      } else {
        // Head, neck, and hand tips keep base mannequin finish
        c = baseColor;
      }

      arr[idx] = c.r;
      arr[idx + 1] = c.g;
      arr[idx + 2] = c.b;
    }

    if (colorAttr && colorAttr.count === count) {
      colorAttr.needsUpdate = true;
    } else {
      mesh.geometry.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    }
  }
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext("webgl2") || canvas.getContext("webgl"))
    );
  } catch {
    return false;
  }
}

/** Subtle procedural linen/twill fabric weave texture so garment tints never look flat. */
function createFabricWeaveTexture(repeatX = 10, repeatY = 10): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#e8e8e8";
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.06)";
      ctx.fillRect(0, y, size, 1);
    }
    for (let x = 0; x < size; x += 2) {
      ctx.fillStyle = x % 4 === 0 ? "rgba(0,0,0,0.05)" : "rgba(255,255,255,0.14)";
      ctx.fillRect(x, 0, 1, size);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  return tex;
}

/**
 * Builds a continuous, anatomically proportioned 1.80m temporary matte-ivory
 * showroom mannequin (used ONLY until `public/models/fashion-mannequin.glb`
 * is provided). Uses smooth LatheGeometry & CatmullRomCurve3 lofted geometry
 * with subtle fabric weave maps, five-finger hands, and grounded feet.
 */
function buildTemporaryShowroomMannequin(
  colors: Partial<Record<MannequinOutfitSwatch["slot"], string>>
): THREE.Group {
  const root = new THREE.Group();
  root.name = "TemporaryShowroomMannequin";

  const weaveTex = createFabricWeaveTexture(12, 12);

  // Warm matte ivory porcelain — balanced reflections, zero overexposed white
  const porcelainMat = new THREE.MeshPhysicalMaterial({
    color: 0xe6dfd3,
    roughness: 0.48,
    metalness: 0.02,
    clearcoat: 0.08,
    clearcoatRoughness: 0.55,
  });

  // Subtle textured showroom overlay materials when garments are selected
  const topTint = colors.top
    ? new THREE.MeshStandardMaterial({
        color: colors.top,
        roughness: 0.88,
        metalness: 0.01,
        bumpMap: weaveTex,
        bumpScale: 0.0025,
      })
    : null;
  const layerTint = colors.layer
    ? new THREE.MeshStandardMaterial({
        color: colors.layer,
        roughness: 0.82,
        metalness: 0.03,
        bumpMap: weaveTex,
        bumpScale: 0.003,
        side: THREE.DoubleSide,
      })
    : null;
  const bottomTint = colors.bottom
    ? new THREE.MeshStandardMaterial({
        color: colors.bottom,
        roughness: 0.9,
        metalness: 0.01,
        bumpMap: weaveTex,
        bumpScale: 0.0028,
      })
    : null;
  const shoeTint = colors.footwear
    ? new THREE.MeshStandardMaterial({
        color: colors.footwear,
        roughness: 0.52,
        metalness: 0.06,
      })
    : null;

  // 1. Head & neutral facial planes (smooth sculpted cranium + jaw + neck)
  const headPts = [
    new THREE.Vector2(0.001, -0.095),
    new THREE.Vector2(0.028, -0.088),
    new THREE.Vector2(0.052, -0.068),
    new THREE.Vector2(0.068, -0.034),
    new THREE.Vector2(0.075, 0.008),
    new THREE.Vector2(0.078, 0.05),
    new THREE.Vector2(0.068, 0.088),
    new THREE.Vector2(0.046, 0.112),
    new THREE.Vector2(0.018, 0.122),
    new THREE.Vector2(0.001, 0.124),
  ];
  const headGeo = new THREE.LatheGeometry(headPts, 48);
  const head = new THREE.Mesh(headGeo, porcelainMat);
  head.scale.set(0.88, 1.0, 1.06);
  // Subtle relaxed showroom contrapposto head tilt
  head.position.set(0.004, 1.665, 0.008);
  head.rotation.x = 0.03;
  head.rotation.y = -0.06;
  root.add(head);

  // Subtle abstract nose bridge & brow contour (neutral fashion display aesthetic)
  const nose = new THREE.Mesh(
    new THREE.ConeGeometry(0.013, 0.048, 16),
    porcelainMat
  );
  nose.scale.set(0.75, 1.0, 0.95);
  nose.rotation.x = Math.PI * 0.46;
  nose.position.set(0, 1.652, 0.082);
  root.add(nose);

  // Continuous tapered neck flowing into trapezius/clavicle base
  const neckPts = [
    new THREE.Vector2(0.082, 0.0),
    new THREE.Vector2(0.056, 0.028),
    new THREE.Vector2(0.044, 0.072),
    new THREE.Vector2(0.041, 0.125),
    new THREE.Vector2(0.045, 0.165),
  ];
  const neck = new THREE.Mesh(new THREE.LatheGeometry(neckPts, 36), porcelainMat);
  neck.scale.set(1.0, 1.0, 0.94);
  neck.position.set(0, 1.435, -0.004);
  root.add(neck);

  // 2. Continuous sculpted torso (shoulders → chest → defined waist → hips → pelvis)
  const torsoPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.118, 0.015),
    new THREE.Vector2(0.146, 0.07),
    new THREE.Vector2(0.15, 0.145),
    new THREE.Vector2(0.132, 0.235),
    new THREE.Vector2(0.122, 0.305),
    new THREE.Vector2(0.138, 0.395),
    new THREE.Vector2(0.158, 0.485),
    new THREE.Vector2(0.164, 0.56),
    new THREE.Vector2(0.144, 0.625),
    new THREE.Vector2(0.094, 0.662),
    new THREE.Vector2(0.052, 0.678),
    new THREE.Vector2(0.001, 0.68),
  ];
  const torsoMat = topTint ?? porcelainMat;
  const torso = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 56), torsoMat);
  torso.scale.set(1.18, 1.0, 0.68);
  torso.position.set(0, 0.80, 0);
  root.add(torso);

  // Clean crew neckline border when top tint is previewed
  if (topTint) {
    const neckSkin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.044, 0.064, 0.032, 32),
      porcelainMat
    );
    neckSkin.position.set(0, 1.468, 0.0);
    root.add(neckSkin);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.064, 0.008, 12, 36),
      topTint
    );
    collar.rotation.x = Math.PI / 2 + 0.12;
    collar.position.set(0, 1.468, 0.004);
    root.add(collar);
  }

  // Smooth continuous clavicle/shoulder bridge eliminating step seam
  const clavicle = new THREE.Mesh(
    new THREE.SphereGeometry(0.165, 32, 20),
    topTint ?? porcelainMat
  );
  clavicle.scale.set(1.22, 0.34, 0.64);
  clavicle.position.set(0, 1.405, -0.005);
  root.add(clavicle);

  // Subtle waistband collar when bottom tint is previewed
  if (bottomTint) {
    const waistband = new THREE.Mesh(
      new THREE.TorusGeometry(0.152, 0.012, 12, 42),
      bottomTint
    );
    waistband.scale.set(1.16, 0.68, 1.0);
    waistband.rotation.x = Math.PI / 2;
    waistband.position.set(0, 0.885, 0);
    root.add(waistband);
  }

  // Optional subtle open-front outer layer shell when a layer is equipped
  if (layerTint) {
    const layerPts = [
      new THREE.Vector2(0.154, 0.02),
      new THREE.Vector2(0.142, 0.18),
      new THREE.Vector2(0.136, 0.3),
      new THREE.Vector2(0.152, 0.44),
      new THREE.Vector2(0.172, 0.55),
      new THREE.Vector2(0.156, 0.63),
      new THREE.Vector2(0.088, 0.67),
    ];
    const jacket = new THREE.Mesh(
      new THREE.LatheGeometry(layerPts, 48, 0.42, Math.PI * 2 - 0.84),
      layerTint
    );
    jacket.scale.set(1.2, 1.0, 0.72);
    jacket.position.set(0, 0.80, -0.003);
    root.add(jacket);

    // Structured collar & lapels aligned smoothly to shoulders
    const jacketCollar = new THREE.Mesh(
      new THREE.TorusGeometry(0.072, 0.014, 12, 36, Math.PI * 1.45),
      layerTint
    );
    jacketCollar.rotation.x = Math.PI / 2 + 0.14;
    jacketCollar.rotation.z = Math.PI * 0.78;
    jacketCollar.position.set(0, 1.468, -0.01);
    root.add(jacketCollar);

    ([-1, 1] as const).forEach((s) => {
      const lapel = new THREE.Mesh(
        new THREE.BoxGeometry(0.042, 0.28, 0.014),
        layerTint
      );
      lapel.position.set(s * 0.068, 1.29, 0.105);
      lapel.rotation.z = -s * 0.16;
      lapel.rotation.y = -s * 0.22;
      lapel.rotation.x = -0.08;
      root.add(lapel);
    });
  }

  // 3. Relaxed continuous arms (deltoid → upper arm → elbow → forearm → wrist) + 5-finger hands
  const buildArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.178, 1.405, -0.006),
      new THREE.Vector3(side * 0.214, 1.29, -0.01),
      new THREE.Vector3(side * 0.228, 1.145, 0.004),
      new THREE.Vector3(side * 0.214, 0.99, 0.028),
      new THREE.Vector3(side * 0.194, 0.86, 0.046),
    ]);
    const tube = new THREE.TubeGeometry(curve, 36, 0.039, 24, false);
    const pos = tube.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = Math.max(0, Math.min(1, (1.405 - y) / 0.545));
      const c = curve.getPointAt(t);
      // Slight muscle swell on bicep & forearm, slender wrist
      const taper = 1.12 - t * 0.42 + Math.sin(t * Math.PI) * 0.08;
      pos.setX(i, c.x + (pos.getX(i) - c.x) * taper);
      pos.setZ(i, c.z + (pos.getZ(i) - c.z) * taper);
    }
    tube.computeVertexNormals();
    const armMat = layerTint ?? topTint ?? porcelainMat;
    armGroup.add(new THREE.Mesh(tube, armMat));

    // Smooth blended shoulder cap
    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(0.052, 24, 20),
      armMat
    );
    shoulder.scale.set(1.04, 0.96, 0.92);
    shoulder.position.set(side * 0.176, 1.402, -0.006);
    armGroup.add(shoulder);

    // Sculpted wrist & palm with 5 distinct fingers
    const handGroup = new THREE.Group();
    handGroup.position.set(side * 0.192, 0.848, 0.048);
    handGroup.rotation.z = -side * 0.12;
    handGroup.rotation.x = 0.08;

    const wrist = new THREE.Mesh(
      new THREE.CylinderGeometry(0.022, 0.024, 0.042, 18),
      porcelainMat
    );
    wrist.position.y = 0.015;
    handGroup.add(wrist);

    const palm = new THREE.Mesh(
      new THREE.SphereGeometry(0.03, 20, 16),
      porcelainMat
    );
    palm.scale.set(0.62, 1.24, 0.42);
    palm.position.set(0, -0.024, 0);
    handGroup.add(palm);

    // Four relaxed tapered fingers (index, middle, ring, pinky)
    const fingerSpecs = [
      { z: 0.015, len: 0.058, r: 0.0065, x: -side * 0.004 },
      { z: 0.005, len: 0.064, r: 0.0066, x: -side * 0.005 },
      { z: -0.006, len: 0.059, r: 0.0062, x: -side * 0.004 },
      { z: -0.016, len: 0.047, r: 0.0054, x: -side * 0.002 },
    ];
    for (const f of fingerSpecs) {
      const fGeo = new THREE.CapsuleGeometry(f.r, f.len, 6, 10);
      const finger = new THREE.Mesh(fGeo, porcelainMat);
      finger.position.set(f.x, -0.072 - f.len * 0.16, f.z);
      finger.rotation.z = -side * 0.08;
      finger.rotation.x = 0.08;
      handGroup.add(finger);
    }

    // Opposable thumb
    const thumb = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.0072, 0.04, 6, 10),
      porcelainMat
    );
    thumb.position.set(-side * 0.016, -0.028, 0.022);
    thumb.rotation.x = 0.55;
    thumb.rotation.z = side * 0.25;
    handGroup.add(thumb);

    armGroup.add(handGroup);
    return armGroup;
  };
  root.add(buildArm(-1));
  root.add(buildArm(1));

  // 4. Continuous sculpted legs (thigh → knee → calf → ankle)
  const legMat = bottomTint ?? porcelainMat;
  const buildLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.088, 0.87, 0.0),
      new THREE.Vector3(side * 0.094, 0.68, 0.008),
      new THREE.Vector3(side * 0.096, 0.48, 0.012),
      new THREE.Vector3(side * 0.098, 0.28, -0.006),
      new THREE.Vector3(side * 0.102, 0.085, -0.01),
    ]);
    const tube = new THREE.TubeGeometry(curve, 44, 0.068, 28, false);
    const pos = tube.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i);
      const t = Math.max(0, Math.min(1, (0.87 - y) / 0.785));
      const c = curve.getPointAt(t);
      // Natural thigh → knee pinch → calf swell → slender ankle
      const calfBump = Math.exp(-Math.pow((t - 0.68) / 0.14, 2)) * 0.14;
      const kneePinch = -Math.exp(-Math.pow((t - 0.49) / 0.08, 2)) * 0.1;
      const baseTaper = 1.16 - t * 0.62;
      const scale = Math.max(0.46, baseTaper + calfBump + kneePinch);
      pos.setX(i, c.x + (pos.getX(i) - c.x) * scale);
      pos.setZ(i, c.z + (pos.getZ(i) - c.z) * (scale * 1.04));
    }
    tube.computeVertexNormals();
    legGroup.add(new THREE.Mesh(tube, legMat));

    // Smooth hip transition
    const hip = new THREE.Mesh(new THREE.SphereGeometry(0.088, 24, 20), legMat);
    hip.scale.set(0.96, 0.94, 0.92);
    hip.position.set(side * 0.082, 0.86, 0.0);
    legGroup.add(hip);

    // 5. Grounded sculpted feet / footwear resting flush on pedestal (y = 0)
    const fMat = shoeTint ?? porcelainMat;
    const footGroup = new THREE.Group();
    footGroup.position.set(side * 0.104, 0.0, 0.042);
    footGroup.rotation.y = side * 0.11;

    const sole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.042, 0.044, 0.022, 24),
      shoeTint ? new THREE.MeshStandardMaterial({ color: 0xe6e1d9, roughness: 0.72 }) : porcelainMat
    );
    sole.scale.set(1.02, 1.0, 2.25);
    sole.position.set(0, 0.011, 0.018);
    footGroup.add(sole);

    const upper = new THREE.Mesh(new THREE.SphereGeometry(0.042, 24, 18), fMat);
    upper.scale.set(0.96, 0.72, 2.15);
    upper.position.set(0, 0.036, 0.015);
    footGroup.add(upper);

    const ankleJoin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.034, 0.04, 0.072, 22),
      fMat
    );
    ankleJoin.position.set(0, 0.068, -0.044);
    footGroup.add(ankleJoin);

    legGroup.add(footGroup);
    return legGroup;
  };
  root.add(buildLeg(-1));
  root.add(buildLeg(1));

  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return root;
}

export function FashionMannequin3D({
  modelUrl = DEFAULT_MODEL_URL,
  equippedItems = [],
  className = "",
}: FashionMannequin3DProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const glbMeshesRef = useRef<CachedGlbMesh[]>([]);
  const lerpGoalRef = useRef<{
    pos: THREE.Vector3;
    target: THREE.Vector3;
  } | null>(null);
  const latestColorsRef = useRef<
    Partial<Record<MannequinOutfitSwatch["slot"], string>>
  >({});
  const latestFinishRef = useRef<FinishMode>("porcelain");
  const autoRotateRef = useRef<boolean>(false);

  const [status, setStatus] = useState<"loading" | "glb" | "temporary" | "nowebgl">(
    "loading"
  );
  const [activePreset, setActivePreset] = useState<CameraPreset>("front");
  const [finishMode, setFinishMode] = useState<FinishMode>("porcelain");
  const [autoRotate, setAutoRotate] = useState<boolean>(false);

  const colorMap: Partial<Record<MannequinOutfitSwatch["slot"], string>> = {};
  for (const item of equippedItems) {
    if (item.colorHex) colorMap[item.slot] = item.colorHex;
  }
  const colorSignature = JSON.stringify(colorMap);

  useEffect(() => {
    latestColorsRef.current = JSON.parse(colorSignature) as Partial<
      Record<MannequinOutfitSwatch["slot"], string>
    >;
    latestFinishRef.current = finishMode;
    if (glbMeshesRef.current.length > 0) {
      applyZoneVertexColors(
        glbMeshesRef.current,
        latestColorsRef.current,
        finishMode
      );
    }
  }, [colorSignature, finishMode]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!prefersReduced) {
      Promise.resolve().then(() => setAutoRotate(true));
    }
  }, []);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    if (!isWebGLAvailable()) {
      Promise.resolve().then(() => setStatus("nowebgl"));
      return;
    }

    const width = host.clientWidth || 640;
    const height = host.clientHeight || 520;

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(34, width / height, 0.05, 50);
    camera.position.set(...PRESET_VIEWS.front.pos);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.92;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    // Real PMREM soft-box showroom environment map (natural matte porcelain reflections)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Showroom studio lighting — balanced, soft, zero overexposure
    const hemi = new THREE.HemisphereLight(0xfffaf2, 0xc2b7a8, 0.65);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 0.98);
    keyLight.position.set(2.8, 4.6, 3.6);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -1.6;
    keyLight.shadow.camera.right = 1.6;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -0.2;
    keyLight.shadow.bias = -0.0004;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf3ece2, 0.52);
    fillLight.position.set(-2.6, 2.2, 2.8);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe5edf8, 0.55);
    rimLight.position.set(-1.8, 3.0, -3.2);
    scene.add(rimLight);

    // Elegant circular showroom display pedestal
    const pedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.66, 0.06, 64),
      new THREE.MeshStandardMaterial({
        color: 0xd8d0c4,
        roughness: 0.62,
        metalness: 0.08,
      })
    );
    pedestal.position.y = -0.03;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const pedestalRim = new THREE.Mesh(
      new THREE.RingGeometry(0.585, 0.605, 64),
      new THREE.MeshBasicMaterial({
        color: 0xb5aa9a,
        transparent: true,
        opacity: 0.55,
      })
    );
    pedestalRim.rotation.x = -Math.PI / 2;
    pedestalRim.position.y = 0.001;
    scene.add(pedestalRim);

    // Soft ground shadow plane
    const shadowPlane = new THREE.Mesh(
      new THREE.CircleGeometry(2.4, 64),
      new THREE.ShadowMaterial({ opacity: 0.16 })
    );
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0.0005;
    shadowPlane.receiveShadow = true;
    scene.add(shadowPlane);

    // OrbitControls — real 360° drag/touch + bounded zoom
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...PRESET_VIEWS.front.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 1.85;
    controls.maxDistance = 5.2;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.autoRotateSpeed = 1.25;
    controls.autoRotate = autoRotateRef.current;
    controls.update();
    controls.addEventListener("start", () => {
      // Cancel preset lerp immediately when the user starts dragging/zooming
      lerpGoalRef.current = null;
    });
    controlsRef.current = controls;

    // Container for active figure (either loaded GLB or temporary sculpted fallback)
    const figureSlot = new THREE.Group();
    scene.add(figureSlot);

    const clearSlot = () => {
      while (figureSlot.children.length > 0) {
        figureSlot.remove(figureSlot.children[0]);
      }
      glbMeshesRef.current = [];
    };

    let disposed = false;
    const loader = new GLTFLoader();

    loader.load(
      modelUrl,
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        const box = new THREE.Box3().setFromObject(model);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetHeight = 1.8;
        const scale = size.y > 0 ? targetHeight / size.y : 1;
        model.scale.setScalar(scale);

        // Recompute bounds to ground feet squarely on pedestal (y = 0)
        const scaledBox = new THREE.Box3().setFromObject(model);
        const center = new THREE.Vector3();
        scaledBox.getCenter(center);
        model.position.x -= center.x;
        model.position.z -= center.z;
        model.position.y -= scaledBox.min.y;
        model.updateMatrixWorld(true);

        const cfg = FINISH_CONFIG[latestFinishRef.current];
        const cached: CachedGlbMesh[] = [];
        const tmpVec = new THREE.Vector3();

        model.traverse((node) => {
          if (node instanceof THREE.Mesh) {
            if (!node.geometry.attributes.normal) {
              node.geometry.computeVertexNormals();
            }
            const posAttr = node.geometry.getAttribute("position");
            const normPositions = new Float32Array(posAttr.count * 3);
            for (let i = 0; i < posAttr.count; i++) {
              tmpVec
                .fromBufferAttribute(posAttr, i)
                .applyMatrix4(node.matrixWorld);
              normPositions[i * 3] = tmpVec.x;
              normPositions[i * 3 + 1] = tmpVec.y;
              normPositions[i * 3 + 2] = tmpVec.z;
            }

            const mat = new THREE.MeshPhysicalMaterial({
              color: 0xffffff,
              vertexColors: true,
              roughness: cfg.roughness,
              metalness: cfg.metalness,
              clearcoat: cfg.clearcoat,
              clearcoatRoughness: 0.52,
              envMapIntensity: 0.85,
            });
            node.material = mat;
            node.castShadow = true;
            node.receiveShadow = true;
            cached.push({ mesh: node, material: mat, normPositions });
          }
        });

        clearSlot();
        glbMeshesRef.current = cached;
        applyZoneVertexColors(
          cached,
          latestColorsRef.current,
          latestFinishRef.current
        );
        figureSlot.add(model);
        setStatus("glb");
      },
      undefined,
      () => {
        if (disposed) return;
        // Fallback ONLY if GLB fails to load
        clearSlot();
        figureSlot.add(buildTemporaryShowroomMannequin(latestColorsRef.current));
        setStatus("temporary");
      }
    );

    const onResize = () => {
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w > 0 && h > 0) {
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const goal = lerpGoalRef.current;
      if (goal) {
        camera.position.lerp(goal.pos, 0.12);
        controls.target.lerp(goal.target, 0.12);
        if (
          camera.position.distanceTo(goal.pos) < 0.01 &&
          controls.target.distanceTo(goal.target) < 0.01
        ) {
          camera.position.copy(goal.pos);
          controls.target.copy(goal.target);
          lerpGoalRef.current = null;
        }
      }
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      controls.dispose();
      envTarget.dispose();
      renderer.dispose();
      glbMeshesRef.current = [];
      controlsRef.current = null;
      cameraRef.current = null;
    };
  }, [modelUrl]);

  const applyPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    setAutoRotate(false);
    lerpGoalRef.current = {
      pos: new THREE.Vector3(...PRESET_VIEWS[preset].pos),
      target: new THREE.Vector3(...PRESET_VIEWS[preset].target),
    };
  };

  const handleReset = () => {
    applyPreset("front");
  };

  if (status === "nowebgl") {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-3xl border border-black/10 bg-[radial-gradient(ellipse_at_50%_38%,#F6F1EA_0%,#E4DDD2_68%,#D5CCC0_100%)] p-8 text-center ${className}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/ghost/hero-outfit.jpg"
          alt="Showroom mannequin preview fallback"
          className="h-[360px] w-auto rounded-2xl object-contain"
        />
        <p className="mt-4 text-xs text-warmgray">
          WebGL is unavailable on this browser. Showing the 2D showroom fallback.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`overflow-hidden rounded-3xl border border-black/10 bg-[radial-gradient(ellipse_at_50%_38%,#F6F1EA_0%,#E4DDD2_68%,#D5CCC0_100%)] shadow-sm ${className}`}
    >
      <div className="relative h-[460px] w-full sm:h-[540px]">
        {/* Top Status Badge */}
        <div className="pointer-events-none absolute left-4 top-4 z-20 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-obsidian backdrop-blur-sm">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status === "glb"
                  ? "bg-emerald-500"
                  : status === "temporary"
                    ? "bg-amber-500"
                    : "bg-warmgray"
              }`}
            />
            {status === "glb"
              ? "3D Showroom Model"
              : status === "temporary"
                ? "Temporary Sculpted Preview"
                : "Loading 3D Showroom…"}
          </span>
        </div>

        {/* Loading Overlay */}
        {status === "loading" && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="rounded-full bg-white/85 px-4 py-2 text-xs font-medium text-obsidian shadow-sm">
              Loading showroom mannequin…
            </div>
          </div>
        )}

        {/* Three.js Canvas Host */}
        <div
          ref={hostRef}
          className="h-full w-full cursor-grab active:cursor-grabbing"
          aria-label="Interactive 3D Fashion Mannequin. Drag to rotate 360 degrees and scroll to zoom."
        />

        {/* Camera Controls Bar */}
        <div className="absolute bottom-4 left-1/2 z-20 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1 rounded-full border border-black/10 bg-obsidian/90 p-1.5 text-[11px] text-white shadow-xl backdrop-blur-md">
          {(["front", "threeQuarter", "side", "back"] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => applyPreset(preset)}
              className={`whitespace-nowrap rounded-full px-3 py-1 font-semibold transition-colors ${
                activePreset === preset
                  ? "bg-white text-obsidian"
                  : "text-white/80 hover:bg-white/15"
              }`}
            >
              {PRESET_VIEWS[preset].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() =>
              setFinishMode((m) => (m === "porcelain" ? "chrome" : "porcelain"))
            }
            className={`whitespace-nowrap rounded-full px-3 py-1 font-semibold transition-colors ${
              finishMode === "chrome"
                ? "bg-[#DCE0E6] text-obsidian"
                : "text-white/80 hover:bg-white/15"
            }`}
            title="Toggle Matte Porcelain / Satin Chrome finish"
          >
            {finishMode === "porcelain" ? "Chrome" : "Matte"}
          </button>
          <button
            type="button"
            onClick={() => setAutoRotate((v) => !v)}
            className={`whitespace-nowrap rounded-full px-3 py-1 font-semibold transition-colors ${
              autoRotate
                ? "bg-myntra text-white"
                : "text-white/80 hover:bg-white/15"
            }`}
          >
            {autoRotate ? "Pause" : "Auto-Rotate"}
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="whitespace-nowrap rounded-full px-2.5 py-1 text-white/80 transition-colors hover:bg-white/15"
            title="Reset camera"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Honest 2D Garment Strip + Asset Status Note */}
      <div className="border-t border-black/10 bg-white/80 px-4 py-3 backdrop-blur-sm sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-warmgray">
          <span>
            Color-mapped 3D preview · 2D garment reference
          </span>
          <span className="text-[10px] font-medium text-obsidian/70">
            Drag to rotate 360° · Scroll/pinch to zoom
          </span>
        </div>

        {equippedItems.length > 0 && (
          <div className="mt-3 flex gap-2.5 overflow-x-auto pb-1">
            {equippedItems.map((item) => (
              <div
                key={`${item.slot}-${item.title}`}
                className="flex shrink-0 items-center gap-2 rounded-2xl border border-black/10 bg-stonebg/80 p-1.5 pr-3"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="h-10 w-8 rounded-xl object-cover"
                />
                <div className="leading-tight">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-warmgray">
                    {item.slot} (2D)
                  </p>
                  <p className="max-w-[130px] truncate text-[11px] font-medium text-obsidian">
                    {item.title}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
