import {
  findChampionByName,
  findTraitByName,
  normalizeTftName
} from "../catalog/tftCatalogQueries";
import type { DerivedSignals, GameState, TraitCount } from "../types/game";

const AP_ITEM_TOKENS = [
  "rod",
  "tear",
  "blue buff",
  "jeweled gauntlet",
  "archangel",
  "rabadon",
  "nashor",
  "gunblade",
  "statikk"
];

const AD_ITEM_TOKENS = [
  "bow",
  "sword",
  "infinity edge",
  "last whisper",
  "deathblade",
  "guinsoo",
  "giant slayer",
  "red buff"
];

const TANK_ITEM_TOKENS = [
  "belt",
  "cloak",
  "chain",
  "vest",
  "warmog",
  "sunfire",
  "gargoyle",
  "dragon",
  "bramble"
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const countMatches = (values: string[], tokens: string[]) =>
  values.reduce((count, value) => {
    const normalized = normalizeTftName(value);
    return count + (tokens.some((token) => normalized.includes(token)) ? 1 : 0);
  }, 0);

const buildFrequencyMap = (values: string[]) => {
  const frequency = new Map<string, number>();

  values.forEach((value) => {
    const normalized = normalizeTftName(value);

    if (!normalized) {
      return;
    }

    frequency.set(normalized, (frequency.get(normalized) ?? 0) + 1);
  });

  return frequency;
};

const getDirectionFromItems = (apItemCount: number, adItemCount: number, tankItemCount: number) => {
  if (apItemCount >= adItemCount + 1 && apItemCount >= tankItemCount) {
    return "ap" as const;
  }

  if (adItemCount >= apItemCount + 1 && adItemCount >= tankItemCount) {
    return "ad" as const;
  }

  if (tankItemCount >= apItemCount + 1 && tankItemCount >= adItemCount) {
    return "tank" as const;
  }

  return "mixed" as const;
};

const buildTraitCounts = (unitNames: string[], modeId: string): TraitCount[] => {
  const counts = new Map<string, number>();

  unitNames.forEach((unitName) => {
    const champion = findChampionByName(unitName, modeId);

    champion?.traits.forEach((traitName) => {
      const trait = findTraitByName(traitName, modeId);
      const canonicalName = trait?.name ?? traitName;
      counts.set(canonicalName, (counts.get(canonicalName) ?? 0) + 1);
    });
  });

  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name));
};

export const deriveSignals = (state: GameState): DerivedSignals => {
  const unitPool = [...state.board, ...state.bench];
  const frequency = buildFrequencyMap(unitPool);
  const apItemCount = countMatches([...state.itemComponents, ...state.completedItems], AP_ITEM_TOKENS);
  const adItemCount = countMatches([...state.itemComponents, ...state.completedItems], AD_ITEM_TOKENS);
  const tankItemCount = countMatches([...state.itemComponents, ...state.completedItems], TANK_ITEM_TOKENS);

  const pairUnits = [...frequency.entries()]
    .filter(([, count]) => count >= 2)
    .map(([name]) => name);

  const upgradeReadyUnits = [...frequency.entries()]
    .filter(([, count]) => count >= 3)
    .map(([name]) => name);

  const shopPairTargets = state.shop
    .filter((shopUnit) => (frequency.get(normalizeTftName(shopUnit)) ?? 0) >= 1)
    .map((shopUnit) => shopUnit.trim());

  const recognizedBoardUnits = state.board
    .map((unitName) => findChampionByName(unitName, state.modeId)?.name ?? null)
    .filter((value): value is string => Boolean(value));

  const recognizedBenchUnits = state.bench
    .map((unitName) => findChampionByName(unitName, state.modeId)?.name ?? null)
    .filter((value): value is string => Boolean(value));

  const recognizedShopUnits = state.shop
    .map((unitName) => findChampionByName(unitName, state.modeId)?.name ?? null)
    .filter((value): value is string => Boolean(value));

  const boardTraitCounts = buildTraitCounts(recognizedBoardUnits, state.modeId);
  const benchTraitCounts = buildTraitCounts(recognizedBenchUnits, state.modeId);

  const frontlineTraits = boardTraitCounts.filter((trait) =>
    ["Bruiser", "Defender", "Juggernaut", "Warden"].includes(trait.name)
  ).length;

  const boardStrength = clamp(
    recognizedBoardUnits.length * 6 +
      upgradeReadyUnits.length * 14 +
      pairUnits.length * 8 +
      state.completedItems.length * 9 +
      Math.max(state.streak, 0) * 3 +
      state.level * 2 +
      frontlineTraits * 4,
    0,
    100
  );

  const economyState =
    state.gold >= 50 ? "rich" : state.gold >= 30 ? "healthy" : "thin";

  const riskLevel =
    state.hp <= 25
      ? "critical"
      : state.hp <= 40
        ? "high"
        : state.hp <= 60
          ? "medium"
          : "low";

  return {
    boardStrength,
    economyState,
    riskLevel,
    pairUnits,
    upgradeReadyUnits,
    shopPairTargets,
    itemDirection: getDirectionFromItems(apItemCount, adItemCount, tankItemCount),
    apItemCount,
    adItemCount,
    tankItemCount,
    duplicateCount: pairUnits.length,
    recognizedBoardUnits,
    recognizedBenchUnits,
    recognizedShopUnits,
    boardTraitCounts,
    benchTraitCounts,
    unitFrequency: Object.fromEntries(frequency.entries())
  };
};
