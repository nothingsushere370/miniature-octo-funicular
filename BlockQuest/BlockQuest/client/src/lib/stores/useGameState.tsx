import { create } from "zustand";
import { useMultiplayer } from "./useMultiplayer";

export type GamePhase = "lobby" | "playing" | "ended";

interface Generator {
  id: string;
  x: number;
  y: number;
  z: number;
  isRepaired: boolean;
  repairProgress: number;
}

interface GameState {
  phase: GamePhase;
  gameTimer: number;
  generators: Generator[];
  
  // Actions
  setPhase: (phase: GamePhase) => void;
  setTimer: (time: number) => void;
  setGenerators: (generators: Generator[]) => void;
  repairGenerator: (id: string) => void;
}

export const useGameState = create<GameState>((set, get) => ({
  phase: "lobby",
  gameTimer: 300, // 5 minutes
  generators: [
    { id: "gen1", x: -15, y: 0, z: -15, isRepaired: false, repairProgress: 0 },
    { id: "gen2", x: 15, y: 0, z: -15, isRepaired: false, repairProgress: 0 },
    { id: "gen3", x: -15, y: 0, z: 15, isRepaired: false, repairProgress: 0 },
    { id: "gen4", x: 15, y: 0, z: 15, isRepaired: false, repairProgress: 0 },
    { id: "gen5", x: 0, y: 0, z: -20, isRepaired: false, repairProgress: 0 },
  ],

  setPhase: (phase) => set({ phase }),
  
  setTimer: (time) => set({ gameTimer: time }),
  
  setGenerators: (generators) => set({ generators }),
  
  repairGenerator: (id) => {
    set(state => ({
      generators: state.generators.map(gen => 
        gen.id === id && !gen.isRepaired
          ? { 
              ...gen, 
              repairProgress: Math.min(100, gen.repairProgress + 20),
              isRepaired: gen.repairProgress + 20 >= 100
            }
          : gen
      )
    }));
    
    // Emit to server
    const socket = useMultiplayer.getState().socket;
    if (socket) {
      socket.emit("repairGenerator", { generatorId: id });
    }
  }
}));
