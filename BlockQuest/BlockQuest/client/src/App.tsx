import { Canvas } from "@react-three/fiber";
import { Suspense, useEffect, useState } from "react";
import { KeyboardControls } from "@react-three/drei";
import { useMultiplayer } from "./lib/stores/useMultiplayer";
import { useGameState } from "./lib/stores/useGameState";
import { useAudio } from "./lib/stores/useAudio";
import "@fontsource/inter";

// Import game components
import Lobby from "./components/Lobby";
import Game from "./components/Game";
import SoundManager from "./components/SoundManager";

// Define control keys for the game
export enum Controls {
  forward = 'forward',
  backward = 'backward',
  leftward = 'leftward',
  rightward = 'rightward',
  interact = 'interact',
  attack = 'attack',
  sprint = 'sprint',
}

const controls = [
  { name: Controls.forward, keys: ["KeyW", "ArrowUp"] },
  { name: Controls.backward, keys: ["KeyS", "ArrowDown"] },
  { name: Controls.leftward, keys: ["KeyA", "ArrowLeft"] },
  { name: Controls.rightward, keys: ["KeyD", "ArrowRight"] },
  { name: Controls.interact, keys: ["KeyE"] },
  { name: Controls.attack, keys: ["Space"] },
  { name: Controls.sprint, keys: ["ShiftLeft"] },
];

function App() {
  const { phase: gamePhase } = useGameState();
  const { connectToServer } = useMultiplayer();
  const [showCanvas, setShowCanvas] = useState(false);

  // Connect to server on mount
  useEffect(() => {
    connectToServer();
    setShowCanvas(true);
  }, [connectToServer]);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative', overflow: 'hidden' }}>
      {showCanvas && (
        <KeyboardControls map={controls}>
          {gamePhase === 'lobby' && <Lobby />}

          {(gamePhase === 'playing' || gamePhase === 'ended') && (
            <Canvas
              shadows
              camera={{
                position: [0, 15, 20],
                fov: 60,
                near: 0.1,
                far: 1000
              }}
              gl={{
                antialias: true,
                powerPreference: "default"
              }}
            >
              <color attach="background" args={["#1a1a1a"]} />
              
              {/* Lighting */}
              <ambientLight intensity={0.3} />
              <directionalLight
                position={[10, 10, 5]}
                intensity={1}
                castShadow
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
              />

              <Suspense fallback={null}>
                <Game />
              </Suspense>
            </Canvas>
          )}

          <SoundManager />
        </KeyboardControls>
      )}
    </div>
  );
}

export default App;
