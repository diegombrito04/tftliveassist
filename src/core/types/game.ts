export interface GameState {
  modeId: string;
  stage: string;
  round: string;
  level: number;
  gold: number;
  hp: number;
  streak: number;
  board: string[];
  bench: string[];
  shop: string[];
  itemComponents: string[];
  completedItems: string[];
  augments: string[];
  notes: string;
}

export interface DirectionProfile {
  id: string;
  name: string;
  summary: string;
  modeId: string;
  setMutator: string;
  setDisplayName: string;
  tempo: "fast-8" | "standard" | "reroll" | "stabilize";
  targetLevel: number;
  itemBias: "ap" | "ad" | "tank" | "flex";
  coreCarry: string;
  frontlineAnchor: string | null;
  keyTraits: string[];
  supportingUnits: string[];
  augmentKeywords: string[];
  notes: string[];
}

export type UiTone = "aqua" | "gold" | "ember" | "slate";

export interface CompProjectedStats {
  tier: "S" | "A" | "B" | "C";
  avgPlacement: number;
  top4Rate: number;
  winRate: number;
  playRate: number;
  difficulty: "Low" | "Medium" | "High";
  stability: "Low" | "Medium" | "High";
  contest: "Low" | "Medium" | "High";
}

export interface CompBoardPlan {
  label: string;
  units: string[];
  note: string;
}

export interface CompTransitionStep {
  label: string;
  units: string[];
  note: string;
}

export interface CompPositioningTip {
  label: string;
  note: string;
  units: string[];
  tone: UiTone;
}

export interface CompIntel {
  profileId: string;
  projectedStats: CompProjectedStats;
  quickStart: string[];
  boards: CompBoardPlan[];
  itemPriority: {
    core: string[];
    flex: string[];
    utility: string[];
  };
  augmentPriority: {
    priority: string[];
    situational: string[];
  };
  unitPriority: string[];
  transitions: CompTransitionStep[];
  positioning: CompPositioningTip[];
  strengths: string[];
  weaknesses: string[];
  riskNotes: string[];
}

export interface TraitCount {
  name: string;
  count: number;
}

export interface DerivedSignals {
  boardStrength: number;
  economyState: "thin" | "healthy" | "rich";
  riskLevel: "low" | "medium" | "high" | "critical";
  pairUnits: string[];
  upgradeReadyUnits: string[];
  shopPairTargets: string[];
  itemDirection: "ap" | "ad" | "tank" | "mixed";
  apItemCount: number;
  adItemCount: number;
  tankItemCount: number;
  duplicateCount: number;
  recognizedBoardUnits: string[];
  recognizedBenchUnits: string[];
  recognizedShopUnits: string[];
  boardTraitCounts: TraitCount[];
  benchTraitCounts: TraitCount[];
  unitFrequency: Record<string, number>;
}

export interface ScoredDirection {
  profile: DirectionProfile;
  totalScore: number;
  confidence: number;
  pivotCost: "low" | "medium" | "high";
  contestRisk: "low" | "medium" | "high";
  reasons: string[];
  breakdown: {
    items: number;
    economy: number;
    pairs: number;
    augment: number;
    board: number;
    pivot: number;
    urgency: number;
  };
}

export interface DecisionSnapshot {
  generatedAt: string;
  context: {
    modeId: string;
    modeName: string;
    setMutator: string;
    setDisplayName: string;
  };
  signals: DerivedSignals;
  rankedDirections: ScoredDirection[];
}

export interface ImmediatePlan {
  buy: string[];
  hold: string[];
  sell: string[];
  ignore: string[];
}

export interface RecommendationViewModel {
  context: DecisionSnapshot["context"];
  hero: ScoredDirection;
  alternatives: ScoredDirection[];
  immediatePlan: ImmediatePlan;
  nextAction: {
    label: string;
    detail: string;
  };
  contextHighlights: string[];
  diagnostic: {
    boardStrength: number;
    pairCount: number;
    itemDirection: DerivedSignals["itemDirection"];
    economyState: DerivedSignals["economyState"];
    riskLevel: DerivedSignals["riskLevel"];
  };
}
