export type TftLiveStatus = "confirmed-live" | "inferred-live" | "client-active" | "historical";

export type TftSetVariantKind =
  | "standard"
  | "double-up"
  | "event"
  | "pve"
  | "turbo"
  | "tutorial"
  | "experimental";

export type TftCatalogEntryKind =
  | "augment"
  | "artifact"
  | "completed"
  | "component"
  | "consumable"
  | "emblem"
  | "encounter-reward"
  | "other"
  | "quest"
  | "support"
  | "system"
  | "unit-grant";

export interface TftSourceReference {
  label: string;
  url: string;
}

export interface TftLiveWindow {
  startsAt?: string;
  endsAt?: string;
}

export interface TftQueueCatalogEntry {
  id: number;
  name: string;
  shortName: string;
  description: string;
  detailedDescription: string;
  group: string;
  category: string;
  isLikelyPublic: boolean;
}

export interface TftCatalogEntrySummary {
  apiName: string;
  name: string;
  kind: TftCatalogEntryKind;
  description: string;
  icon: string | null;
  associatedTraits: string[];
  composition: string[];
  tags: string[];
  unique: boolean;
  isGameplayRelevant: boolean;
}

export interface TftChampionSummary {
  apiName: string;
  name: string;
  cost: number;
  traits: string[];
  role: string | null;
  icon: string | null;
  squareIcon: string | null;
  ability: {
    name: string;
    description: string;
  } | null;
  stats: {
    hp: number | null;
    damage: number | null;
    armor: number | null;
    magicResist: number | null;
    attackSpeed: number | null;
    mana: number | null;
    initialMana: number | null;
    range: number | null;
  };
}

export interface TftTraitSummary {
  apiName: string;
  name: string;
  description: string;
  icon: string | null;
  breakpoints: Array<{
    minUnits: number;
    maxUnits: number;
    style: number;
    variables: Record<string, number>;
  }>;
}

export interface TftSetCounts {
  champions: number;
  traits: number;
  augments: number;
  rawItemEntries: number;
  gameplayItems: number;
  itemsByKind: Record<string, number>;
}

export interface TftSetSummary {
  setNumber: number;
  mutator: string;
  baseName: string;
  displayName: string;
  variantKind: TftSetVariantKind;
  status: TftLiveStatus;
  activeInClient: boolean;
  liveModeIds: string[];
  counts: TftSetCounts;
}

export interface TftSetCatalog extends TftSetSummary {
  champions: TftChampionSummary[];
  traits: TftTraitSummary[];
  augments: TftCatalogEntrySummary[];
  items: TftCatalogEntrySummary[];
}

export interface TftLiveModeSummary {
  id: string;
  name: string;
  description: string;
  status: Extract<TftLiveStatus, "confirmed-live" | "inferred-live">;
  variantKind: TftSetVariantKind;
  primaryMutator: string;
  mutatorConfidence: "confirmed" | "inferred";
  setDisplayName: string;
  queueIds: number[];
  queueLabels: string[];
  availability: TftLiveWindow | null;
  notes: string;
  sourceUrls: string[];
}

export interface TftCatalogSummary {
  generatedAt: string;
  currentDate: string;
  sources: TftSourceReference[];
  clientActiveSets: Array<{
    mutator: string;
    displayName: string;
    plannerDisplayName: string | null;
  }>;
  liveModes: TftLiveModeSummary[];
  featuredSets: TftSetSummary[];
  queueCatalogSize: number;
}

export interface TftCatalogSnapshot extends TftCatalogSummary {
  queues: TftQueueCatalogEntry[];
  sets: TftSetCatalog[];
}

export interface TftRuntimeCatalog {
  generatedAt: string;
  currentDate: string;
  liveModes: TftLiveModeSummary[];
  sets: TftSetCatalog[];
}
