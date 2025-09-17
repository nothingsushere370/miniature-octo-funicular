import { useMultiplayer } from "@/lib/stores/useMultiplayer";
import { useGameState } from "@/lib/stores/useGameState";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Heart, Zap, Wrench, Clock, Users } from "lucide-react";

export default function GameUI() {
  const { currentPlayer, players } = useMultiplayer();
  const { gameTimer, generators, phase: gamePhase } = useGameState();

  if (!currentPlayer) return null;

  const survivorsAlive = players.filter(p => p.role === 'survivor' && p.health > 0).length;
  const generatorsCompleted = generators.filter(g => g.isRepaired).length;
  const totalGenerators = generators.length;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 pointer-events-none z-50">
      {/* Top Bar */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-start pointer-events-auto">
        {/* Player Stats */}
        <Card className="bg-black/80 border-gray-700 p-3">
          <div className="flex items-center gap-4 text-white">
            <div className="flex items-center gap-1">
              <Heart className="h-4 w-4 text-red-500" />
              <span className="text-sm">{Math.round(currentPlayer.health)}</span>
            </div>
            <div className="flex items-center gap-1">
              <Zap className="h-4 w-4 text-yellow-500" />
              <span className="text-sm">{Math.round(currentPlayer.stamina)}</span>
            </div>
            <Badge 
              variant="outline" 
              className={currentPlayer.role === 'killer' ? 'border-red-500 text-red-500' : 'border-blue-500 text-blue-500'}
            >
              {currentPlayer.role === 'killer' ? 'Killer' : 'Survivor'}
            </Badge>
          </div>
        </Card>

        {/* Game Timer */}
        <Card className="bg-black/80 border-gray-700 p-3">
          <div className="flex items-center gap-2 text-white">
            <Clock className="h-4 w-4" />
            <span className="text-lg font-mono">{formatTime(gameTimer)}</span>
          </div>
        </Card>

        {/* Game Stats */}
        <Card className="bg-black/80 border-gray-700 p-3">
          <div className="flex items-center gap-4 text-white">
            <div className="flex items-center gap-1">
              <Wrench className="h-4 w-4 text-green-500" />
              <span className="text-sm">{generatorsCompleted}/{totalGenerators}</span>
            </div>
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4 text-blue-500" />
              <span className="text-sm">{survivorsAlive}</span>
            </div>
          </div>
        </Card>
      </div>

      {/* Health/Stamina Bars (Bottom Left) */}
      <div className="absolute bottom-4 left-4 space-y-2 pointer-events-auto">
        <Card className="bg-black/80 border-gray-700 p-3 w-64">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-white text-sm">
              <span>Health</span>
              <span>{Math.round(currentPlayer.health)}/100</span>
            </div>
            <Progress 
              value={currentPlayer.health} 
              className="h-2"
              style={{ 
                '--progress-background': 'rgb(239 68 68)',
                '--progress-foreground': 'rgb(220 38 38)'
              } as any}
            />
            
            <div className="flex items-center justify-between text-white text-sm">
              <span>Stamina</span>
              <span>{Math.round(currentPlayer.stamina)}/100</span>
            </div>
            <Progress 
              value={currentPlayer.stamina} 
              className="h-2"
              style={{ 
                '--progress-background': 'rgb(234 179 8)',
                '--progress-foreground': 'rgb(202 138 4)'
              } as any}
            />
          </div>
        </Card>
      </div>

      {/* Objectives (Bottom Right) */}
      {currentPlayer.role === 'survivor' && (
        <div className="absolute bottom-4 right-4 pointer-events-auto">
          <Card className="bg-black/80 border-gray-700 p-3 w-64">
            <div className="text-white">
              <h3 className="font-semibold mb-2">Objectives</h3>
              <div className="space-y-1 text-sm">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${generatorsCompleted >= Math.ceil(totalGenerators * 0.6) ? 'bg-green-500' : 'bg-gray-500'}`} />
                  <span>Repair {Math.ceil(totalGenerators * 0.6)} generators ({generatorsCompleted}/{Math.ceil(totalGenerators * 0.6)})</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${generatorsCompleted >= Math.ceil(totalGenerators * 0.6) ? 'bg-yellow-500' : 'bg-gray-500'}`} />
                  <span>Escape through the exit</span>
                </div>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Interaction Prompt */}
      <div className="absolute bottom-1/2 left-1/2 transform -translate-x-1/2 translate-y-8 pointer-events-auto">
        {currentPlayer.nearbyInteractable && (
          <Card className="bg-black/90 border-gray-700 p-2">
            <div className="text-white text-center">
              <kbd className="px-2 py-1 bg-gray-700 rounded text-sm">E</kbd>
              <span className="ml-2 text-sm">{currentPlayer.nearbyInteractable}</span>
            </div>
          </Card>
        )}
      </div>

      {/* Game End Screen */}
      {gamePhase === 'ended' && (
        <div className="absolute inset-0 bg-black/80 flex items-center justify-center pointer-events-auto">
          <Card className="bg-gray-800 border-gray-700 p-8 text-center">
            <div className="text-white">
              <h2 className="text-3xl font-bold mb-4">
                {currentPlayer.role === 'killer' 
                  ? (survivorsAlive === 0 ? 'VICTORY!' : 'DEFEAT!') 
                  : (survivorsAlive > 0 && generatorsCompleted >= Math.ceil(totalGenerators * 0.6) ? 'ESCAPED!' : 'ELIMINATED!')
                }
              </h2>
              <p className="text-gray-300 mb-4">
                {currentPlayer.role === 'killer' 
                  ? `${players.filter(p => p.role === 'survivor').length - survivorsAlive} survivors eliminated`
                  : `${generatorsCompleted} generators repaired`
                }
              </p>
              <div className="text-sm text-gray-400">
                Game will return to lobby in a few seconds...
              </div>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
