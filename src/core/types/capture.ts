import type { GameState } from "./game";

export interface CaptureRegion {
  id: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CapturedTextField {
  value: string;
  confidence: number;
  regionId: string;
}

export interface RawCapturedGameState {
  capturedAt: string;
  modeHint?: string;
  fields: Partial<Record<keyof Pick<GameState, "stage" | "round" | "gold" | "hp" | "level" | "streak" | "notes">, CapturedTextField>>;
  boardUnits: Array<CapturedTextField>;
  benchUnits: Array<CapturedTextField>;
  shopUnits: Array<CapturedTextField>;
  itemComponents: Array<CapturedTextField>;
  completedItems: Array<CapturedTextField>;
  augments: Array<CapturedTextField>;
}

export interface NormalizedGameStateField<T> {
  value: T;
  confidence: number;
  source: "manual" | "ocr" | "vision" | "hybrid";
}

export interface NormalizedCapturedGameState {
  capturedAt: string;
  fields: {
    stage?: NormalizedGameStateField<string>;
    round?: NormalizedGameStateField<string>;
    gold?: NormalizedGameStateField<number>;
    hp?: NormalizedGameStateField<number>;
    level?: NormalizedGameStateField<number>;
    streak?: NormalizedGameStateField<number>;
  };
  board: Array<NormalizedGameStateField<string>>;
  bench: Array<NormalizedGameStateField<string>>;
  shop: Array<NormalizedGameStateField<string>>;
  itemComponents: Array<NormalizedGameStateField<string>>;
  completedItems: Array<NormalizedGameStateField<string>>;
  augments: Array<NormalizedGameStateField<string>>;
}

export interface CaptureAdapter {
  id: string;
  name: string;
  regions: CaptureRegion[];
  collect(): Promise<RawCapturedGameState>;
}
