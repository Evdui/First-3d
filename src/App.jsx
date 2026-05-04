import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useGLTF, useAnimations, Grid } from "@react-three/drei";
import { useRef, useEffect } from "react";
import "./App.css";
import { EffectComposer, Bloom } from "@react-three/postprocessing";

function Robot() {
  const group = useRef();
  const mouse = useRef({ x: 0, y: 0 });

  const { scene, animations } = useGLTF("/robot.glb");

  const leftHand = useRef(null);
  const rightHand = useRef(null);

  const extraHands = useRef([]);   // right ring
  const extraHands2 = useRef([]);  // left ring

  const eyes = useRef(null);
  const eyesInitial = useRef(null);

  const { actions } = useAnimations(animations, group);

  // 🔍 setup
  useEffect(() => {
    leftHand.current = scene.getObjectByName("Hand_origin");
    rightHand.current = scene.getObjectByName("Hand_origin002");
    eyes.current = scene.getObjectByName("Eyes");

    if (eyes.current) {
      eyesInitial.current = eyes.current.position.clone();
    }

    if (
      leftHand.current &&
      rightHand.current &&
      extraHands.current.length === 0
    ) {
      const clones1 = [];
      const clones2 = [];

      const outerCount = 30; // 🔥 increase this
      const innerCount = 6;  // keep same

      for (let i = 0; i < outerCount; i++) {
        const source = i % 2 === 0 ? leftHand.current : rightHand.current;

        const clone = source.clone();
        source.parent.add(clone);

        clones1.push(clone);
      }

      for (let i = 0; i < innerCount; i++) {
        const source = i % 2 === 0 ? leftHand.current : rightHand.current;

        const clone = source.clone();
        source.parent.add(clone);

        clones2.push(clone);
      }

      extraHands.current = clones1;
      extraHands2.current = clones2;
    }
  }, [scene]);

  // ▶️ play animations
  useEffect(() => {
    if (actions) {
      Object.values(actions).forEach((a) => a.play());
    }
  }, [actions]);

  // 🖱️ mouse tracking
  useEffect(() => {
    const move = (e) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener("mousemove", move);
    return () => window.removeEventListener("mousemove", move);
  }, []);

  // 🎬 animation loop
  useFrame((state) => {
    const t = state.clock.elapsedTime;

    // 🤖 robot motion
    if (group.current) {
      group.current.rotation.y = mouse.current.x * 0.00001;
      group.current.rotation.x = mouse.current.y * 0.0001;
      group.current.position.y = Math.sin(t * 1.2) * 0.5;
    }

    // 🟣 RIGHT ring
    extraHands.current.forEach((hand, i) => {
      const angle = t + (i * Math.PI * 2) / extraHands.current.length;

      const radius = 20;

      const x = Math.cos(angle) * radius + 2.5;
      const z = Math.sin(angle) * radius + 3;
      const y = 0;

      hand.scale.set(1, 1, 10);
      hand.position.set(x-2.5, y-5, z-4);

      hand.lookAt(group.current.position);
    });

    // 🔵 LEFT ring (opposite spin)
    extraHands2.current.forEach((hand, i) => {
      const angle = -t + (i * Math.PI * 2) / extraHands2.current.length;

      const radius = 10;

      const x = Math.cos(angle) * radius - 2.5;
      const z = Math.sin(angle) * radius + 3;
      const y = 1;

      hand.scale.set(1, 1, 10);
      hand.position.set(x +2, y, z);

      hand.lookAt(group.current.position);
    });

    // 👀 eyes tracking
    if (eyes.current && eyesInitial.current) {
      const x = mouse.current.x * 0.08;

      eyes.current.position.x =
        eyesInitial.current.x + Math.max(-0.08, Math.min(0.08, x));

      eyes.current.position.y = eyesInitial.current.y;
    }
  });

  return (
    <group ref={group} scale={6} position={[0, 0, -50]}>
      <primitive object={scene} />
    </group>
  );
}

/* 🌐 Moving Grid */
function MovingGrid() {
  const gridRef = useRef();

  useFrame((state) => {
    if (gridRef.current) {
      gridRef.current.position.z = -(state.clock.elapsedTime * 0.5);
    }
  });

  return (
    <Grid
      ref={gridRef}
      position={[0, -1.5, 0]}
      args={[60, 60]}
      cellSize={0.5}
      cellThickness={0.3}
      cellColor="#6f8f5f"
      sectionSize={3}
      sectionThickness={0.6}
      sectionColor="#a8cfa0"
      fadeDistance={30}
      fadeStrength={1}
      infiniteGrid
    />
  );
}

function CameraController() {
  const { camera } = useThree();
  const mouse = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useFrame(() => {
    camera.position.x += (mouse.current.x * 1.5 - camera.position.x) * 0.05;
    camera.position.y += (-mouse.current.y * 0.8  - camera.position.y) * 0.05;
    camera.lookAt(0, 0, 0);
  });

  return null;
}

function Particles() {
  const points = useRef();
  const count = 500;
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 30;
    positions[i * 3 + 1] = Math.random() * 10;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
  }

  useFrame(() => {
    if (points.current) {
      const pos = points.current.geometry.attributes.position.array;

      for (let i = 0; i < count; i++) {
        pos[i * 3 + 2] -= 0.1;
        if (pos[i * 3 + 2] < -30) {
          pos[i * 3 + 2] = 30;
        }
      }

      points.current.geometry.attributes.position.needsUpdate = true;
    }
  });

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={4}
        />
      </bufferGeometry>

      <pointsMaterial
        size={0.05}
        color="#8ecfff"
        sizeAttenuation
        transparent
        opacity={2.09}
      />
    </points>
  );
}

/* 🚀 App */
export default function App() {
  return (
    <div className="container">
      <Canvas className="canvas" camera={{ position: [0, 30, 10] }}>
        <MovingGrid />

        <ambientLight intensity={1.6} />
        <directionalLight position={[3, 5, 2]} intensity={1.8} color="#ffd27f" />
        <pointLight position={[0, 2, 2]} intensity={1.5} color="#8ecfff" />

        <Robot />

        <EffectComposer>
          <Bloom intensity={0.2} luminanceThreshold={0.1} luminanceSmoothing={0.9} />
        </EffectComposer>

        <CameraController />
        <Particles />
      </Canvas>

      <div className="content"></div>
    </div>
  );
}