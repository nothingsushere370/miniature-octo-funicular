import { useEffect } from "react";
import { useMultiplayer } from "@/lib/stores/useMultiplayer";
import { useGameState } from "@/lib/stores/useGameState";
import Map from "./Map";
import Player from "./Player";
import Generator from "./Generator";
import GameUI from "./GameUI";

export default function Game() {
  const { players, currentPlayer } = useMultiplayer();
  const { generators, gameTimer } = useGameState();

  useEffect(() => {
    console.log("Game component mounted");
  }, []);

  return (
    <>
      {/* Map */}
      <Map />

      {/* Generators */}
      {generators.map((generator) => (
        <Generator
          key={generator.id}
          generator={generator}
        />
      ))}

      {/* Players */}
      {players.map((player) => (
        <Player
          key={player.id}
          player={player}
          isCurrentPlayer={player.id === currentPlayer?.id}
        />
      ))}

      {/* Game UI */}
      <GameUI />
    </>
  );
}
