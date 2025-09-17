import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Text, useTexture } from "@react-three/drei";
import { useMultiplayer } from "@/lib/stores/useMultiplayer";
import { useGameState } from "@/lib/stores/useGameState";
import * as THREE from "three";

interface GeneratorProps {
  generator: {
    id: string;
    x: number;
    y: number;
    z: number;
    isRepaired: boolean;
    repairProgress: number;
  };
}

export default function Generator({ generator }: GeneratorProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { currentPlayer } = useMultiplayer();
  const { repairGenerator } = useGameState();
  const [isNearby, setIsNearby] = useState(false);

  const metalTexture = useTexture("/textures/asphalt.png");

  useFrame(() => {
    if (!meshRef.current || !currentPlayer) return;

    const distance = new THREE.Vector3(
      currentPlayer.x || 0,
      currentPlayer.y || 0.5,
      currentPlayer.z || 0
    ).distanceTo(new THREE.Vector3(generator.x, generator.y, generator.z));

    const nearby = distance < 2;
    setIsNearby(nearby);

    // Rotate if being repaired
    if (generator.repairProgress > 0 && !generator.isRepaired) {
      meshRef.current.rotation.y += 0.05;
    }
  });

  const handleInteract = () => {
    if (isNearby && currentPlayer?.role === 'survivor' && !generator.isRepaired) {
      repairGenerator(generator.id);
    }
  };

  return (
    <group onClick={handleInteract}>
      {/* Generator base */}
      <mesh
        ref={meshRef}
        position={[generator.x, generator.y, generator.z]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1.5, 2, 1.5]} />
        <meshLambertMaterial 
          map={metalTexture}
          color={generator.isRepaired ? '#44ff44' : '#666666'}
        />
      </mesh>

      {/* Generator top */}
      <mesh position={[generator.x, generator.y + 1.2, generator.z]}>
        <cylinderGeometry args={[0.3, 0.3, 0.4]} />
        <meshLambertMaterial 
          color={generator.isRepaired ? '#44ff44' : '#888888'}
          emissive={generator.isRepaired ? '#004400' : '#000000'}
        />
      </mesh>

      {/* Progress indicator */}
      {generator.repairProgress > 0 && !generator.isRepaired && (
        <Text
          position={[generator.x, generator.y + 2.5, generator.z]}
          fontSize={0.3}
          color="yellow"
          anchorX="center"
          anchorY="middle"
        >
          {Math.round(generator.repairProgress)}%
        </Text>
      )}

      {/* Status text */}
      <Text
        position={[generator.x, generator.y + 3, generator.z]}
        fontSize={0.25}
        color={generator.isRepaired ? "green" : "white"}
        anchorX="center"
        anchorY="middle"
      >
        {generator.isRepaired ? "REPAIRED" : "GENERATOR"}
      </Text>

      {/* Interaction prompt */}
      {isNearby && currentPlayer?.role === 'survivor' && !generator.isRepaired && (
        <Text
          position={[generator.x, generator.y - 1, generator.z]}
          fontSize={0.2}
          color="yellow"
          anchorX="center"
          anchorY="middle"
        >
          Press E to repair
        </Text>
      )}

      {/* Light effect when repaired */}
      {generator.isRepaired && (
        <pointLight
          position={[generator.x, generator.y + 1, generator.z]}
          color="#44ff44"
          intensity={1}
          distance={5}
        />
      )}
    </group>
  );
}
