import { useTexture } from "@react-three/drei";
import * as THREE from "three";

export default function Map() {
  const grassTexture = useTexture("/textures/grass.png");
  const asphaltTexture = useTexture("/textures/asphalt.png");
  const woodTexture = useTexture("/textures/wood.jpg");

  // Configure texture repeating
  grassTexture.wrapS = grassTexture.wrapT = THREE.RepeatWrapping;
  grassTexture.repeat.set(10, 10);

  asphaltTexture.wrapS = asphaltTexture.wrapT = THREE.RepeatWrapping;
  asphaltTexture.repeat.set(5, 5);

  return (
    <group>
      {/* Ground */}
      <mesh 
        position={[0, 0, 0]} 
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[50, 50]} />
        <meshLambertMaterial map={grassTexture} />
      </mesh>

      {/* Boundaries */}
      {/* North wall */}
      <mesh position={[0, 2, -25]} castShadow receiveShadow>
        <boxGeometry args={[50, 4, 1]} />
        <meshLambertMaterial map={woodTexture} />
      </mesh>

      {/* South wall */}
      <mesh position={[0, 2, 25]} castShadow receiveShadow>
        <boxGeometry args={[50, 4, 1]} />
        <meshLambertMaterial map={woodTexture} />
      </mesh>

      {/* East wall */}
      <mesh position={[25, 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[1, 4, 50]} />
        <meshLambertMaterial map={woodTexture} />
      </mesh>

      {/* West wall */}
      <mesh position={[-25, 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[1, 4, 50]} />
        <meshLambertMaterial map={woodTexture} />
      </mesh>

      {/* Obstacles for hiding */}
      <mesh position={[8, 1, 8]} castShadow receiveShadow>
        <boxGeometry args={[3, 2, 3]} />
        <meshLambertMaterial map={asphaltTexture} />
      </mesh>

      <mesh position={[-8, 1, -8]} castShadow receiveShadow>
        <boxGeometry args={[3, 2, 3]} />
        <meshLambertMaterial map={asphaltTexture} />
      </mesh>

      <mesh position={[12, 1, -12]} castShadow receiveShadow>
        <boxGeometry args={[4, 2, 2]} />
        <meshLambertMaterial map={woodTexture} />
      </mesh>

      <mesh position={[-12, 1, 12]} castShadow receiveShadow>
        <boxGeometry args={[2, 2, 4]} />
        <meshLambertMaterial map={woodTexture} />
      </mesh>

      {/* Central structure */}
      <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[6, 3, 6]} />
        <meshLambertMaterial map={asphaltTexture} />
      </mesh>

      {/* Exit gate (will be activated when generators are repaired) */}
      <mesh position={[0, 2, -24]} castShadow receiveShadow>
        <boxGeometry args={[8, 4, 0.5]} />
        <meshLambertMaterial color="#ff4444" />
      </mesh>
    </group>
  );
}
