import { create } from "zustand";
import { io, Socket } from "socket.io-client";

interface Player {
  id: string;
  name: string;
  x: number;
  y: number;
  z: number;
  health: number;
  stamina: number;
  role: 'survivor' | 'killer' | null;
  isHost: boolean;
  nearbyInteractable?: string;
}

interface MultiplayerState {
  socket: Socket | null;
  isConnected: boolean;
  currentPlayer: Player | null;
  players: Player[];
  roomCode: string;

  // Actions
  connectToServer: () => void;
  joinRoom: (roomCode: string, playerName: string) => void;
  startGame: () => void;
  updatePlayerPosition: (x: number, y: number, z: number) => void;
  updatePlayerStats: (stats: Partial<Player>) => void;
}

export const useMultiplayer = create<MultiplayerState>((set, get) => ({
  socket: null,
  isConnected: false,
  currentPlayer: null,
  players: [],
  roomCode: "",

  connectToServer: () => {
    const socket = io("http://localhost:5000", {
      transports: ["websocket", "polling"]
    });

    socket.on("connect", () => {
      console.log("Connected to server");
      set({ socket, isConnected: true });
    });

    socket.on("disconnect", () => {
      console.log("Disconnected from server");
      set({ isConnected: false });
    });

    socket.on("playerJoined", (data) => {
      console.log("Player joined:", data);
      set({ 
        currentPlayer: data.player,
        players: data.players,
        roomCode: data.roomCode 
      });
    });

    socket.on("playersUpdate", (players) => {
      set({ players });
    });

    socket.on("gameStarted", (data) => {
      console.log("Game started:", data);
      set({ 
        players: data.players,
        currentPlayer: data.players.find((p: Player) => p.id === get().currentPlayer?.id) || null
      });
    });

    socket.on("playerUpdate", (updatedPlayer) => {
      set(state => ({
        players: state.players.map((p: Player) => 
          p.id === updatedPlayer.id ? { ...p, ...updatedPlayer } : p
        ),
        currentPlayer: state.currentPlayer?.id === updatedPlayer.id 
          ? { ...state.currentPlayer, ...updatedPlayer }
          : state.currentPlayer
      }));
    });

    set({ socket });
  },

  joinRoom: (roomCode: string, playerName: string) => {
    const { socket } = get();
    if (socket) {
      socket.emit("joinRoom", { roomCode: roomCode || undefined, playerName });
    }
  },

  startGame: () => {
    const { socket } = get();
    if (socket) {
      socket.emit("startGame");
    }
  },

  updatePlayerPosition: (x: number, y: number, z: number) => {
    const { socket } = get();
    if (socket) {
      socket.emit("updatePosition", { x, y, z });
    }
  },

  updatePlayerStats: (stats: Partial<Player>) => {
    const { socket } = get();
    if (socket) {
      socket.emit("updateStats", stats);
    }
  }
}));
