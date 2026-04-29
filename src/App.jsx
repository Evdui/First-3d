import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations, Grid } from "@react-three/drei";
import { useRef, useEffect } from "react";
import "./App.css";
import { EffectComposer, Bloom } from "@react-three/postprocessing";
import { useThree } from "@react-three/fiber";

function Robot() {
  const group = useRef();
  const mouse = useRef({ x: 0, y: 0 });

  const { scene, animations } = useGLTF("/robot.glb");

  const leftHand = useRef(null);
  const rightHand = useRef(null);

  // 🔍 log model (optional)
  useEffect(() => {
    scene.traverse((child) => {
      console.log(child.name, child.type);
    });

    // ✅ assign hands once
    leftHand.current = scene.getObjectByName("hANDS");
    rightHand.current = scene.getObjectByName("hANDS002");
  }, [scene]);

  const { actions } = useAnimations(animations, group);

  useEffect(() => {
    if (actions) {
      Object.values(actions).forEach((action) => action.play());
    }
  }, [actions]);

  // 🎯 mouse tracking
  useEffect(() => {
    const handleMouseMove = (e) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // 🎬 animation loop
  useFrame((state) => {
    const t = state.clock.elapsedTime;

    if (group.current) {
      group.current.rotation.y = mouse.current.x * 0.6;
      group.current.rotation.x = mouse.current.y * 0.3;
    }

    // 👋 hand animation
    if (leftHand.current) {
      leftHand.current.rotation.x = Math.sin(t) * 0.5;
    }

    if (rightHand.current) {
      rightHand.current.rotation.x = -Math.sin(t) * 0.5;
    }
  });

  return (
    <group ref={group} scale={6} position={[0, -3, 0]}>
      <primitive object={scene} />
    </group>
  );
}
/* 🌐 Moving Grid */
function MovingGrid() {
  const gridRef = useRef();

  useFrame((state) => {
    if (gridRef.current) {
      // ✅ continuous movement (NO RESET)
      gridRef.current.position.z = -(state.clock.elapsedTime * 0.5);
    }
  });

  return (
    <Grid
      ref={gridRef}
      position={[0, -1.5, 0]}

      args={[60, 60]} // 🔽 reduce size (not too huge)

      cellSize={0.5}
      cellThickness={0.3}
      cellColor="#6f8f5f"

      sectionSize={3}
      sectionThickness={0.6}
      sectionColor="#a8cfa0"

      fadeDistance={30} // 🔽 fade earlier
      fadeStrength={1}

      infiniteGrid
    />
  );
}

function CameraController() {
  const { camera } = useThree();
  const mouse = useRef({ x: 0, y: 0 });

  // track mouse
  useEffect(() => {
    const handleMouseMove = (e) => {
      mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      mouse.current.y = (e.clientY / window.innerHeight) * 2 - 1;
    };

    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  useFrame(() => {
    // smooth parallax
    camera.position.x += (mouse.current.x * 1.5 - camera.position.x) * 0.05;
    camera.position.y += (-mouse.current.y * 0.8 + 2.5 - camera.position.y) * 0.05;

    camera.lookAt(0, 0, 0);
  });

  return null;
}

function Particles() {
  const points = useRef();

  const count = 500; // 🔽 reduced (was too many)
  const positions = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 30;
    positions[i * 3 + 1] = Math.random() * 10;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 30;
  }

  useFrame(() => {
  if (points.current) {
    const positions = points.current.geometry.attributes.position.array;

    for (let i = 0; i < count; i++) {
      // move each particle backward
      positions[i * 3 + 2] -= 0.1;

      // reset individually when too far
      if (positions[i * 3 + 2] < -30) {
        positions[i * 3 + 2] = 30;
      }
    }

    // tell Three.js to update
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
          itemSize={3}
        />
      </bufferGeometry>

      <pointsMaterial
        size={0.05} // slightly bigger
        color="#8ecfff"
        sizeAttenuation
        transparent
        opacity={0.7}
      />
    </points>
  );
}

/* 🚀 App */
export default function App() {
  return (
    <div className="container">
      
      {/* 3D SCENE */}
      <Canvas className="canvas" camera={{ position: [0, 2.5, 10] }}>
        <MovingGrid />

        <ambientLight intensity={0.6} />
        <directionalLight 
          position={[3, 5, 2]} 
          intensity={0.8} 
          color="#ffd27f" // warm light
        />
        <pointLight 
          position={[0, 2, 2]} 
          intensity={1.5} 
          color="#8ecfff" // soft blue glow
        />

        <Robot />
        <EffectComposer>
          <Bloom
            intensity={0.2}       // brightness of glow
            luminanceThreshold={0.1} // what glows
            luminanceSmoothing={0.9}
          />
        </EffectComposer>
        <CameraController />

        <fog attach="fog" args={["#0b0f1a", 6, 25]} />

        <Particles />
      </Canvas>

      {/* UI */}
      <div className="content">
      </div>

    </div>
  );
}