import { Float } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

import { BUTLR_BOWTIE } from "../../packages/shared/src/butlrBrand.ts";

const CENTER = 50;

/** The flat mark's polygons (wings and knot), as three.js shapes centered on the origin. */
function markShapes(): Array<THREE.Shape> {
  return BUTLR_BOWTIE.path
    .split("Z")
    .map((part) => part.replace(/^M/u, "").trim())
    .filter(Boolean)
    .map((part) => {
      const points = part.split("L").map((pair) => {
        const [x, y] = pair.trim().split(/\s+/u).map(Number) as [number, number];
        return new THREE.Vector2(x - CENTER, CENTER - y);
      });
      return new THREE.Shape(points);
    });
}

/** A rounded rectangle in the mark's coordinates (y down), centered on the origin. */
function roundedRect(x: number, y: number, width: number, height: number, radius: number) {
  const shape = new THREE.Shape();
  const left = x - CENTER;
  const top = CENTER - y;
  const right = left + width;
  const bottom = top - height;
  shape.moveTo(left + radius, top);
  shape.lineTo(right - radius, top);
  shape.quadraticCurveTo(right, top, right, top - radius);
  shape.lineTo(right, bottom + radius);
  shape.quadraticCurveTo(right, bottom, right - radius, bottom);
  shape.lineTo(left + radius, bottom);
  shape.quadraticCurveTo(left, bottom, left, bottom + radius);
  shape.lineTo(left, top - radius);
  shape.quadraticCurveTo(left, top, left + radius, top);
  return shape;
}

/** A studio-lit matcap drawn in code, so the lacquer looks glossy on every GPU without an HDR. */
function matcap(base: string, mid: string, highlight: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d")!;
  const body = context.createRadialGradient(
    size * 0.5,
    size * 0.5,
    0,
    size * 0.5,
    size * 0.5,
    size * 0.5,
  );
  body.addColorStop(0, mid);
  body.addColorStop(0.75, base);
  body.addColorStop(1, mid);
  context.fillStyle = body;
  context.fillRect(0, 0, size, size);
  const shine = context.createRadialGradient(
    size * 0.34,
    size * 0.28,
    0,
    size * 0.34,
    size * 0.28,
    size * 0.3,
  );
  shine.addColorStop(0, highlight);
  shine.addColorStop(1, "rgba(255,255,255,0)");
  context.fillStyle = shine;
  context.fillRect(0, 0, size, size);
  const rim = context.createLinearGradient(0, size * 0.78, 0, size);
  rim.addColorStop(0, "rgba(255,255,255,0)");
  rim.addColorStop(1, "rgba(255,255,255,0.35)");
  context.fillStyle = rim;
  context.fillRect(0, 0, size, size);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const EXTRUDE: THREE.ExtrudeGeometryOptions = {
  depth: 5,
  bevelEnabled: true,
  bevelThickness: 1.1,
  bevelSize: 0.7,
  bevelSegments: 8,
  curveSegments: 24,
};

function Tie({ speaking }: { readonly speaking: boolean }) {
  const group = useRef<THREE.Group>(null);
  const geometries = useMemo(() => {
    const [leftWing, rightWing, knot] = markShapes();
    // The white band of the logo: the gap around the knot, filled in pearl.
    const band = roundedRect(43.6, 35.2, 12.8, 29.6, 4.4);
    band.holes.push(roundedRect(45.4, 37, 9.2, 26, 2.6));
    return {
      wings: [leftWing, rightWing].map((shape) => new THREE.ExtrudeGeometry(shape!, EXTRUDE)),
      knot: new THREE.ExtrudeGeometry(knot!, { ...EXTRUDE, depth: 6.4 }),
      band: new THREE.ExtrudeGeometry(band, { ...EXTRUDE, depth: 5.6, bevelSize: 0.4 }),
    };
  }, []);

  useFrame((state, delta) => {
    const node = group.current;
    if (!node) return;
    // Lean toward the pointer, and bob softly while Butlr speaks.
    const targetY = -0.32 + state.pointer.x * 0.5;
    const targetX = 0.18 - state.pointer.y * 0.3;
    node.rotation.y = THREE.MathUtils.damp(node.rotation.y, targetY, 3, delta);
    node.rotation.x = THREE.MathUtils.damp(node.rotation.x, targetX, 3, delta);
    const pulse = speaking ? 1 + Math.sin(state.clock.elapsedTime * 11) * 0.035 : 1;
    node.scale.setScalar(THREE.MathUtils.damp(node.scale.x, 0.046 * pulse, 10, delta));
  });

  const textures = useMemo(
    () => ({
      lacquer: matcap("#030304", "#1d1d21", "rgba(255,255,255,0.9)"),
      pearl: matcap("#d9d9dc", "#ffffff", "rgba(255,255,255,1)"),
    }),
    [],
  );
  const lacquer = <meshMatcapMaterial matcap={textures.lacquer} />;
  return (
    <group ref={group} scale={0.046} rotation={[0.18, -0.32, 0]}>
      <group position={[0, 0, -3]}>
        {geometries.wings.map((geometry, index) => (
          <mesh key={index} geometry={geometry} castShadow>
            {lacquer}
          </mesh>
        ))}
        <mesh geometry={geometries.band} position={[0, 0, -0.2]}>
          <meshMatcapMaterial matcap={textures.pearl} />
        </mesh>
        <mesh geometry={geometries.knot} position={[0, 0, -0.4]}>
          {lacquer}
        </mesh>
      </group>
    </group>
  );
}

/** Butlr's bow tie in 3D: glossy lacquer that leans toward the pointer and bobs while it talks. */
export default function BowTie({
  speaking,
  active,
}: {
  readonly speaking: boolean;
  /** False when off screen or when motion is reduced: the scene then renders once and stops. */
  readonly active: boolean;
}) {
  return (
    <Canvas
      frameloop={active ? "always" : "demand"}
      dpr={[1, 2]}
      camera={{ position: [0, 0, 6], fov: 32 }}
      gl={{ antialias: true, alpha: true }}
    >
      <Float speed={active ? 1.6 : 0} rotationIntensity={0.25} floatIntensity={0.5}>
        <Tie speaking={speaking} />
      </Float>
    </Canvas>
  );
}
