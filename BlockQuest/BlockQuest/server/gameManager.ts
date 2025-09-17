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
  socketId: string;
}

interface Generator {
  id: string;
  x: number;
  y: number;
  z: number;
  isRepaired: boolean;
  repairProgress: number;
}

interface GameRoom {
  code: string;
  players: Map<string, Player>;
  host: string | null;
  gameState: 'lobby' | 'playing' | 'ended';
  generators: Generator[];
  gameTimer: number;
  timerInterval?: NodeJS.Timeout;
}

export class GameManager {
  private rooms: Map<string, GameRoom> = new Map();

  generateRoomCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  createRoom(): string {
    let roomCode: string;
    do {
      roomCode = this.generateRoomCode();
    } while (this.rooms.has(roomCode));

    const room: GameRoom = {
      code: roomCode,
      players: new Map(),
      host: null,
      gameState: 'lobby',
      generators: [
        { id: "gen1", x: -15, y: 0, z: -15, isRepaired: false, repairProgress: 0 },
        { id: "gen2", x: 15, y: 0, z: -15, isRepaired: false, repairProgress: 0 },
        { id: "gen3", x: -15, y: 0, z: 15, isRepaired: false, repairProgress: 0 },
        { id: "gen4", x: 15, y: 0, z: 15, isRepaired: false, repairProgress: 0 },
        { id: "gen5", x: 0, y: 0, z: -20, isRepaired: false, repairProgress: 0 },
      ],
      gameTimer: 300
    };

    this.rooms.set(roomCode, room);
    return roomCode;
  }

  joinRoom(roomCode: string | undefined, playerName: string, socketId: string): { success: boolean; roomCode?: string; player?: Player; players?: Player[]; error?: string } {
    let targetRoomCode = roomCode;
    
    if (!targetRoomCode) {
      // Find an available room or create new one
      const availableRoom = Array.from(this.rooms.values()).find(room => 
        room.players.size < 10 && room.gameState === 'lobby'
      );
      
      if (availableRoom) {
        targetRoomCode = availableRoom.code;
      } else {
        targetRoomCode = this.createRoom();
      }
    }

    const room = this.rooms.get(targetRoomCode);
    if (!room) {
      return { success: false, error: "Room not found" };
    }

    if (room.players.size >= 10) {
      return { success: false, error: "Room is full" };
    }

    if (room.gameState !== 'lobby') {
      return { success: false, error: "Game already in progress" };
    }

    const playerId = `player_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const isHost = room.players.size === 0;
    
    const player: Player = {
      id: playerId,
      name: playerName,
      x: Math.random() * 10 - 5,
      y: 0.5,
      z: Math.random() * 10 - 5,
      health: 100,
      stamina: 100,
      role: null,
      isHost,
      socketId
    };

    room.players.set(playerId, player);
    
    if (isHost) {
      room.host = playerId;
    }

    return {
      success: true,
      roomCode: targetRoomCode,
      player,
      players: Array.from(room.players.values())
    };
  }

  startGame(roomCode: string, hostId: string): { success: boolean; players?: Player[]; error?: string } {
    const room = this.rooms.get(roomCode);
    if (!room) {
      return { success: false, error: "Room not found" };
    }

    if (room.host !== hostId) {
      return { success: false, error: "Only host can start the game" };
    }

    if (room.players.size < 2) {
      return { success: false, error: "Need at least 2 players" };
    }

    // Assign roles
    const playersArray = Array.from(room.players.values());
    const killerIndex = Math.floor(Math.random() * playersArray.length);
    
    playersArray.forEach((player, index) => {
      player.role = index === killerIndex ? 'killer' : 'survivor';
      player.health = 100;
      player.stamina = 100;
      // Reset positions
      player.x = Math.random() * 20 - 10;
      player.y = 0.5;
      player.z = Math.random() * 20 - 10;
    });

    room.gameState = 'playing';
    room.gameTimer = 300; // 5 minutes

    // Start game timer
    if (room.timerInterval) {
      clearInterval(room.timerInterval);
    }
    
    room.timerInterval = setInterval(() => {
      room.gameTimer--;
      if (room.gameTimer <= 0) {
        this.endGame(roomCode, 'timeout');
      }
    }, 1000);

    return {
      success: true,
      players: playersArray
    };
  }

  updatePlayerPosition(roomCode: string, playerId: string, x: number, y: number, z: number): boolean {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    const player = room.players.get(playerId);
    if (!player) return false;

    player.x = x;
    player.y = y;
    player.z = z;

    return true;
  }

  updatePlayerStats(roomCode: string, playerId: string, stats: Partial<Player>): boolean {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    const player = room.players.get(playerId);
    if (!player) return false;

    Object.assign(player, stats);

    return true;
  }

  repairGenerator(roomCode: string, playerId: string, generatorId: string): boolean {
    const room = this.rooms.get(roomCode);
    if (!room) return false;

    const player = room.players.get(playerId);
    if (!player || player.role !== 'survivor') return false;

    const generator = room.generators.find(g => g.id === generatorId);
    if (!generator || generator.isRepaired) return false;

    generator.repairProgress += 20;
    if (generator.repairProgress >= 100) {
      generator.isRepaired = true;
      generator.repairProgress = 100;
    }

    // Check win condition
    const repairedCount = room.generators.filter(g => g.isRepaired).length;
    const requiredCount = Math.ceil(room.generators.length * 0.6); // 60% of generators
    
    if (repairedCount >= requiredCount) {
      this.endGame(roomCode, 'survivors_win');
    }

    return true;
  }

  endGame(roomCode: string, reason: string): void {
    const room = this.rooms.get(roomCode);
    if (!room) return;

    room.gameState = 'ended';
    
    if (room.timerInterval) {
      clearInterval(room.timerInterval);
      room.timerInterval = undefined;
    }

    // Reset to lobby after 10 seconds
    setTimeout(() => {
      if (this.rooms.has(roomCode)) {
        room.gameState = 'lobby';
        room.gameTimer = 300;
        
        // Reset generators
        room.generators.forEach(gen => {
          gen.isRepaired = false;
          gen.repairProgress = 0;
        });

        // Reset player roles and positions
        room.players.forEach(player => {
          player.role = null;
          player.health = 100;
          player.stamina = 100;
          player.x = Math.random() * 10 - 5;
          player.y = 0.5;
          player.z = Math.random() * 10 - 5;
        });
      }
    }, 10000);
  }

  getRoom(roomCode: string): GameRoom | undefined {
    return this.rooms.get(roomCode);
  }

  getRoomByPlayer(playerId: string): GameRoom | undefined {
    for (const room of Array.from(this.rooms.values())) {
      if (room.players.has(playerId)) {
        return room;
      }
    }
    return undefined;
  }

  removePlayer(playerId: string): void {
    for (const [roomCode, room] of Array.from(this.rooms.entries())) {
      if (room.players.has(playerId)) {
        room.players.delete(playerId);
        
        // If host left, assign new host
        if (room.host === playerId && room.players.size > 0) {
          const newHost: Player = Array.from(room.players.values())[0];
          newHost.isHost = true;
          room.host = newHost.id;
        }
        
        // Remove empty rooms
        if (room.players.size === 0) {
          if (room.timerInterval) {
            clearInterval(room.timerInterval);
          }
          this.rooms.delete(roomCode);
        }
        
        break;
      }
    }
  }
}

export const gameManager = new GameManager();
