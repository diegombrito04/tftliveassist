import type { GameState } from "../../core/types/game";

export const defaultGameState: GameState = {
  modeId: "standard-ranked",
  stage: "4",
  round: "2",
  level: 7,
  gold: 46,
  hp: 58,
  streak: 2,
  board: ["Tristana", "Lulu", "Teemo", "Rumble", "Neeko", "Vi", "Jinx"],
  bench: ["Tristana", "Teemo", "Jarvan IV", "Twisted Fate", "Illaoi"],
  shop: ["Tristana", "Gangplank", "Miss Fortune", "Rumble", "Vi"],
  itemComponents: ["Recurve Bow", "B.F. Sword", "Needlessly Large Rod", "Giant's Belt"],
  completedItems: ["Guinsoo's Rageblade", "Infinity Edge"],
  augments: ["Little Buddies"],
  notes: "Yordle and Gunslinger opener with Tristana pairs, decent AD tempo, and a stable stage 4 board."
};
