import { Server as SocketServer, Socket } from "socket.io";
import { gameManager } from "./gameManager";

export function setupSocketHandlers(io: SocketServer) {
  io.on("connection", (socket: Socket) => {
    console.log(`Player connected: ${socket.id}`);
    
    let currentPlayerId: string | null = null;
    let currentRoomCode: string | null = null;

    socket.on("joinRoom", ({ roomCode, playerName }) => {
      const result = gameManager.joinRoom(roomCode, playerName, socket.id);
      
      if (result.success) {
        currentPlayerId = result.player!.id;
        currentRoomCode = result.roomCode!;
        
        socket.join(currentRoomCode);
        
        // Send to the joining player
        socket.emit("playerJoined", {
          player: result.player,
          players: result.players,
          roomCode: currentRoomCode
        });
        
        // Update all players in the room
        io.to(currentRoomCode).emit("playersUpdate", result.players);
      } else {
        socket.emit("joinError", { error: result.error });
      }
    });

    socket.on("startGame", () => {
      if (!currentPlayerId || !currentRoomCode) return;
      
      const result = gameManager.startGame(currentRoomCode, currentPlayerId);
      
      if (result.success) {
        io.to(currentRoomCode).emit("gameStarted", {
          players: result.players
        });
        
        // Update game state store on clients
        io.to(currentRoomCode).emit("gameStateUpdate", {
          phase: "playing",
          timer: 300,
          generators: gameManager.getRoom(currentRoomCode)?.generators
        });
      }
    });

    socket.on("updatePosition", ({ x, y, z }) => {
      if (!currentPlayerId || !currentRoomCode) return;
      
      if (gameManager.updatePlayerPosition(currentRoomCode, currentPlayerId, x, y, z)) {
        const room = gameManager.getRoom(currentRoomCode);
        if (room) {
          const player = room.players.get(currentPlayerId);
          if (player) {
            socket.to(currentRoomCode).emit("playerUpdate", {
              id: currentPlayerId,
              x, y, z
            });
          }
        }
      }
    });

    socket.on("updateStats", (stats) => {
      if (!currentPlayerId || !currentRoomCode) return;
      
      if (gameManager.updatePlayerStats(currentRoomCode, currentPlayerId, stats)) {
        const room = gameManager.getRoom(currentRoomCode);
        if (room) {
          const player = room.players.get(currentPlayerId);
          if (player) {
            io.to(currentRoomCode).emit("playerUpdate", {
              id: currentPlayerId,
              ...stats
            });
          }
        }
      }
    });

    socket.on("repairGenerator", ({ generatorId }) => {
      if (!currentPlayerId || !currentRoomCode) return;
      
      if (gameManager.repairGenerator(currentRoomCode, currentPlayerId, generatorId)) {
        const room = gameManager.getRoom(currentRoomCode);
        if (room) {
          io.to(currentRoomCode).emit("generatorUpdate", {
            generators: room.generators
          });
        }
      }
    });

    socket.on("attack", ({ targetId }) => {
      if (!currentPlayerId || !currentRoomCode) return;
      
      const room = gameManager.getRoom(currentRoomCode);
      if (!room) return;
      
      const attacker = room.players.get(currentPlayerId);
      const target = room.players.get(targetId);
      
      if (!attacker || !target || attacker.role !== 'killer') return;
      
      // Calculate distance
      const distance = Math.sqrt(
        Math.pow(attacker.x - target.x, 2) + 
        Math.pow(attacker.z - target.z, 2)
      );
      
      if (distance <= 2) { // Attack range
        target.health = Math.max(0, target.health - 50);
        
        io.to(currentRoomCode).emit("playerUpdate", {
          id: targetId,
          health: target.health
        });
        
        // Check if all survivors are eliminated
        const survivorsAlive = Array.from(room.players.values()).filter(
          p => p.role === 'survivor' && p.health > 0
        ).length;
        
        if (survivorsAlive === 0) {
          gameManager.endGame(currentRoomCode, 'killer_wins');
          io.to(currentRoomCode).emit("gameStateUpdate", {
            phase: "ended"
          });
        }
      }
    });

    socket.on("disconnect", () => {
      console.log(`Player disconnected: ${socket.id}`);
      
      if (currentPlayerId) {
        gameManager.removePlayer(currentPlayerId);
        
        if (currentRoomCode) {
          const room = gameManager.getRoom(currentRoomCode);
          if (room) {
            io.to(currentRoomCode).emit("playersUpdate", Array.from(room.players.values()));
          }
        }
      }
    });
  });

  // Broadcast game timer updates
  setInterval(() => {
    for (const [roomCode, room] of Array.from(gameManager['rooms'].entries())) {
      if (room.gameState === 'playing') {
        io.to(roomCode).emit("timerUpdate", { timer: room.gameTimer });
      }
    }
  }, 1000);
}
