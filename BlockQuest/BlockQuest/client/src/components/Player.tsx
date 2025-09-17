import { useRef, useEffect, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { useKeyboardControls } from "@react-three/drei";
import { Text } from "@react-three/drei";
import { useMultiplayer } from "@/lib/stores/useMultiplayer";
import { useGameState } from "@/lib/stores/useGameState";
import { Controls } from "../App";
import * as THREE from "three";

interface PlayerProps {
  player: any;
  isCurrentPlayer: boolean;
}

export default function Player({ player, isCurrentPlayer }: PlayerProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const { updatePlayerPosition, updatePlayerStats } = useMultiplayer();
  const { generators, repairGenerator } = useGameState();
  const [subscribe, getKeys] = useKeyboardControls<Controls>();
  const [nearbyGenerator, setNearbyGenerator] = useState<string | null>(null);

  // Movement state
  const velocity = useRef(new THREE.Vector3());
  const direction = useRef(new THREE.Vector3());
  const previousInteractState = useRef(false);

  useFrame((state, delta) => {
    if (!meshRef.current || !isCurrentPlayer) return;

    const controls = getKeys();
    const mesh = meshRef.current;

    // Calculate movement direction
    direction.current.set(0, 0, 0);
    
    if (controls.forward) direction.current.z -= 1;
    if (controls.backward) direction.current.z += 1;
    if (controls.leftward) direction.current.x -= 1;
    if (controls.rightward) direction.current.x += 1;

    // Normalize direction
    if (direction.current.length() > 0) {
      direction.current.normalize();
    }

    // Calculate speed based on role and stamina
    const baseSpeed = player.role === 'killer' ? 8 : 6;
    const sprintMultiplier = controls.sprint && player.stamina > 0 ? 1.5 : 1;
    const healthMultiplier = player.health <= 50 ? 0.7 : 1; // Limping when low health
    const speed = baseSpeed * sprintMultiplier * healthMultiplier;

    // Update velocity
    velocity.current.copy(direction.current).multiplyScalar(speed);

    // Apply movement
    mesh.position.add(velocity.current.clone().multiplyScalar(delta));

    // Update stamina
    let newStamina = player.stamina;
    if (controls.sprint && direction.current.length() > 0 && player.stamina > 0) {
      newStamina = Math.max(0, player.stamina - 40 * delta); // Drain stamina when sprinting
    } else {
      newStamina = Math.min(100, player.stamina + 25 * delta); // Regenerate stamina
    }

    // Keep player within bounds
    mesh.position.x = THREE.MathUtils.clamp(mesh.position.x, -25, 25);
    mesh.position.z = THREE.MathUtils.clamp(mesh.position.z, -25, 25);
    mesh.position.y = 0.5; // Keep above ground

    // Check for nearby generators
    const playerPos = new THREE.Vector3(mesh.position.x, mesh.position.y, mesh.position.z);
    let closestGenerator: string | null = null;
    let closestDistance = Infinity;

    generators.forEach(generator => {
      const generatorPos = new THREE.Vector3(generator.x, generator.y, generator.z);
      const distance = playerPos.distanceTo(generatorPos);
      
      if (distance < 2 && distance < closestDistance && !generator.isRepaired && player.role === 'survivor') {
        closestGenerator = generator.id;
        closestDistance = distance;
      }
    });

    setNearbyGenerator(closestGenerator);

    // Handle interaction key press
    const isInteracting = controls.interact;
    if (isInteracting && !previousInteractState.current && closestGenerator) {
      console.log("Interacting with generator:", closestGenerator);
      repairGenerator(closestGenerator);
    }
    previousInteractState.current = isInteracting;

    // Update server with new position and stats
    updatePlayerPosition(mesh.position.x, mesh.position.y, mesh.position.z);
    updatePlayerStats({ 
      stamina: newStamina,
      nearbyInteractable: closestGenerator ? "Repair Generator" : undefined
    });
  });

  // Update position for other players
  useEffect(() => {
    if (!isCurrentPlayer && meshRef.current) {
      meshRef.current.position.set(player.x || 0, player.y || 0.5, player.z || 0);
    }
  }, [player.x, player.y, player.z, isCurrentPlayer]);

  const playerColor = player.role === 'killer' ? '#ff4444' : '#4488ff';
  const isLowHealth = player.health <= 50;

  return (
    <group>
      {/* Player mesh */}
      <mesh
        ref={meshRef}
        position={[player.x || 0, player.y || 0.5, player.z || 0]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[0.8, 1.6, 0.8]} />
        <meshLambertMaterial 
          color={playerColor} 
          transparent 
          opacity={player.health <= 0 ? 0.3 : 1}
        />
      </mesh>

      {/* Player name */}
      <Text
        position={[player.x || 0, (player.y || 0.5) + 2.5, player.z || 0]}
        fontSize={0.3}
        color="white"
        anchorX="center"
        anchorY="middle"
      >
        {player.name}
      </Text>

      {/* Health indicator */}
      {isLowHealth && player.health > 0 && (
        <Text
          position={[player.x || 0, (player.y || 0.5) + 2, player.z || 0]}
          fontSize={0.2}
          color="red"
          anchorX="center"
          anchorY="middle"
        >
          INJURED
        </Text>
      )}

      {/* Death indicator */}
      {player.health <= 0 && (
        <Text
          position={[player.x || 0, (player.y || 0.5) + 2, player.z || 0]}
          fontSize={0.25}
          color="gray"
          anchorX="center"
          anchorY="middle"
        >
          ELIMINATED
        </Text>
      )}
    </group>
  );
}
