import { useState, useEffect } from "react";
import { useMultiplayer } from "@/lib/stores/useMultiplayer";
import { useGameState } from "@/lib/stores/useGameState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Users, Crown, Skull } from "lucide-react";

export default function Lobby() {
  const { 
    players, 
    currentPlayer, 
    isConnected, 
    joinRoom, 
    startGame,
    roomCode 
  } = useMultiplayer();
  const { phase: gamePhase } = useGameState();
  const [inputRoomCode, setInputRoomCode] = useState("");
  const [playerName, setPlayerName] = useState("");

  const isHost = currentPlayer?.isHost || false;
  const canStart = players.length >= 2 && isHost;

  const handleJoinRoom = () => {
    if (playerName.trim() && inputRoomCode.trim()) {
      joinRoom(inputRoomCode, playerName.trim());
    }
  };

  const handleStartGame = () => {
    if (canStart) {
      startGame();
    }
  };

  if (!isConnected) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-black text-white">
        <Card className="w-96 bg-gray-800 border-gray-700">
          <CardContent className="pt-6">
            <div className="text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto mb-4"></div>
              <p className="text-gray-300">Connecting to server...</p>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!currentPlayer) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-black text-white">
        <Card className="w-96 bg-gray-800 border-gray-700">
          <CardHeader>
            <CardTitle className="text-center text-red-500 flex items-center justify-center gap-2">
              <Skull className="h-6 w-6" />
              FORSAKEN
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Player Name
              </label>
              <Input
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Enter your name"
                className="bg-gray-700 border-gray-600 text-white"
                maxLength={16}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Room Code
              </label>
              <Input
                type="text"
                value={inputRoomCode}
                onChange={(e) => setInputRoomCode(e.target.value.toUpperCase())}
                placeholder="Enter room code or leave blank"
                className="bg-gray-700 border-gray-600 text-white"
                maxLength={6}
              />
            </div>
            <Button 
              onClick={handleJoinRoom}
              disabled={!playerName.trim()}
              className="w-full bg-red-600 hover:bg-red-700"
            >
              Join Game
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-black text-white p-4">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-red-500 mb-2 flex items-center justify-center gap-3">
            <Skull className="h-8 w-8" />
            FORSAKEN
          </h1>
          <p className="text-gray-300">Asymmetrical Survival Horror</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Room Info */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Room: {roomCode}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-sm text-gray-300">
                  Players: {players.length}/10
                </p>
                <p className="text-sm text-gray-300">
                  Need at least 2 players to start
                </p>
                {isHost && (
                  <Button 
                    onClick={handleStartGame}
                    disabled={!canStart}
                    className="w-full bg-red-600 hover:bg-red-700 disabled:bg-gray-600"
                  >
                    {canStart ? "Start Game" : `Need ${Math.max(0, 2 - players.length)} more players`}
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Players List */}
          <Card className="bg-gray-800 border-gray-700">
            <CardHeader>
              <CardTitle>Players</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {players.map((player) => (
                  <div 
                    key={player.id} 
                    className="flex items-center justify-between p-2 bg-gray-700 rounded"
                  >
                    <span className="font-medium">{player.name}</span>
                    <div className="flex items-center gap-2">
                      {player.isHost && (
                        <Badge variant="outline" className="border-yellow-500 text-yellow-500">
                          <Crown className="h-3 w-3 mr-1" />
                          Host
                        </Badge>
                      )}
                      {player.role && (
                        <Badge 
                          variant="outline" 
                          className={player.role === 'killer' ? 'border-red-500 text-red-500' : 'border-blue-500 text-blue-500'}
                        >
                          {player.role === 'killer' ? 'Killer' : 'Survivor'}
                        </Badge>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Game Rules */}
        <Card className="bg-gray-800 border-gray-700 mt-6">
          <CardHeader>
            <CardTitle>How to Play</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <h4 className="font-semibold text-blue-400 mb-2">Survivors</h4>
                <ul className="space-y-1 text-gray-300">
                  <li>• Repair generators to power the exit</li>
                  <li>• Work together and stay hidden</li>
                  <li>• Use WASD to move, E to interact</li>
                  <li>• Escape before time runs out</li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-red-400 mb-2">Killer</h4>
                <ul className="space-y-1 text-gray-300">
                  <li>• Hunt down all survivors</li>
                  <li>• Use SPACE to attack</li>
                  <li>• Track survivors by sound and sight</li>
                  <li>• Prevent generators from being repaired</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
