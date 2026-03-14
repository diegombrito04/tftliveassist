import runtimeCatalogJson from "../data/generated/tftRuntimeCatalog.json";
import type {
  TftCatalogEntryKind,
  TftCatalogEntrySummary,
  TftChampionSummary,
  TftLiveModeSummary,
  TftRuntimeCatalog,
  TftSetCatalog,
  TftTraitSummary
} from "../types/catalog";

const normalizeLookupToken = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const runtimeCatalog = runtimeCatalogJson as TftRuntimeCatalog;

const defaultMode =
  runtimeCatalog.liveModes.find((mode) => mode.id === "standard-ranked") ??
  runtimeCatalog.liveModes[0] ??
  null;

const setByMutator = new Map(runtimeCatalog.sets.map((setData) => [setData.mutator, setData]));
const modeById = new Map(runtimeCatalog.liveModes.map((mode) => [mode.id, mode]));
const modeByQueueId = new Map<number, TftLiveModeSummary>();

const championIndex = new Map<string, Map<string, TftChampionSummary>>();
const itemIndex = new Map<string, Map<string, TftCatalogEntrySummary>>();
const augmentIndex = new Map<string, Map<string, TftCatalogEntrySummary>>();
const traitIndex = new Map<string, Map<string, TftTraitSummary>>();

runtimeCatalog.sets.forEach((setData) => {
  championIndex.set(
    setData.mutator,
    new Map(setData.champions.map((champion) => [normalizeLookupToken(champion.name), champion]))
  );
  itemIndex.set(
    setData.mutator,
    new Map(setData.items.map((item) => [normalizeLookupToken(item.name), item]))
  );
  augmentIndex.set(
    setData.mutator,
    new Map(setData.augments.map((augment) => [normalizeLookupToken(augment.name), augment]))
  );
  traitIndex.set(
    setData.mutator,
    new Map(setData.traits.map((trait) => [normalizeLookupToken(trait.name), trait]))
  );
});

runtimeCatalog.liveModes.forEach((mode) => {
  mode.queueIds.forEach((queueId) => {
    modeByQueueId.set(queueId, mode);
  });
});

export const tftRuntimeCatalog = runtimeCatalog;

export const getDefaultModeId = () => defaultMode?.id ?? "";

export const getLiveModes = () => runtimeCatalog.liveModes;

export const getModeById = (modeId: string) => modeById.get(modeId) ?? defaultMode;

export const getLiveModeByQueueId = (queueId: number) => modeByQueueId.get(queueId) ?? null;

export const getModeOptions = () =>
  getLiveModes().map((mode) => ({
    id: mode.id,
    label: mode.name,
    setDisplayName: mode.setDisplayName
  }));

export const getSetByMutator = (mutator: string) => setByMutator.get(mutator) ?? null;

export const getSetForMode = (modeId: string) => {
  const mode = getModeById(modeId);

  if (!mode) {
    return null;
  }

  return getSetByMutator(mode.primaryMutator);
};

export const getModeSetContext = (modeId: string) => {
  const mode = getModeById(modeId);
  const setData = getSetForMode(modeId);

  if (!mode || !setData) {
    return null;
  }

  return {
    mode,
    set: setData
  };
};

export const getPlayableChampions = (modeId: string) =>
  getSetForMode(modeId)?.champions ?? [];

export const getSetTraits = (modeId: string) => getSetForMode(modeId)?.traits ?? [];

export const getGameplayItems = (modeId: string) => getSetForMode(modeId)?.items ?? [];

export const getItemsByKind = (modeId: string, kinds: TftCatalogEntryKind[]) =>
  getGameplayItems(modeId).filter((item) => kinds.includes(item.kind));

export const getAugments = (modeId: string) => getSetForMode(modeId)?.augments ?? [];

export const findChampionByName = (name: string, modeId: string) => {
  const setData = getSetForMode(modeId);

  if (!setData) {
    return null;
  }

  return championIndex.get(setData.mutator)?.get(normalizeLookupToken(name)) ?? null;
};

export const findItemByName = (name: string, modeId: string) => {
  const setData = getSetForMode(modeId);

  if (!setData) {
    return null;
  }

  return itemIndex.get(setData.mutator)?.get(normalizeLookupToken(name)) ?? null;
};

export const findAugmentByName = (name: string, modeId: string) => {
  const setData = getSetForMode(modeId);

  if (!setData) {
    return null;
  }

  return augmentIndex.get(setData.mutator)?.get(normalizeLookupToken(name)) ?? null;
};

export const findTraitByName = (name: string, modeId: string) => {
  const setData = getSetForMode(modeId);

  if (!setData) {
    return null;
  }

  return traitIndex.get(setData.mutator)?.get(normalizeLookupToken(name)) ?? null;
};

export const getChampionSuggestions = (modeId: string) =>
  getPlayableChampions(modeId).map((champion) => champion.name);

export const getComponentSuggestions = (modeId: string) =>
  getItemsByKind(modeId, ["component"]).map((item) => item.name);

export const getCompletedItemSuggestions = (modeId: string) =>
  getItemsByKind(modeId, ["completed", "artifact", "support", "emblem"]).map((item) => item.name);

export const getAugmentSuggestions = (modeId: string) => getAugments(modeId).map((augment) => augment.name);

export const getChampionTraitOverlap = (championName: string, traits: string[], modeId: string) => {
  const champion = findChampionByName(championName, modeId);

  if (!champion) {
    return [];
  }

  const traitLookup = new Set(traits.map(normalizeLookupToken));
  return champion.traits.filter((trait) => traitLookup.has(normalizeLookupToken(trait)));
};

export const normalizeTftName = normalizeLookupToken;

export const getModeQueueLabel = (modeId: string) => getModeById(modeId)?.name ?? "TFT";

export const getCatalogGenerationDate = () => runtimeCatalog.generatedAt;

export const getSetDisplayName = (modeId: string) => getModeById(modeId)?.setDisplayName ?? "TFT";

export const getPrimaryAugmentTraits = (augmentName: string, modeId: string) =>
  findAugmentByName(augmentName, modeId)?.associatedTraits ?? [];

export const getChampionTraitMap = (modeId: string) =>
  new Map(getPlayableChampions(modeId).map((champion) => [champion.name, champion.traits]));

export const resolveModeOrDefault = (modeId: string): TftLiveModeSummary | null =>
  getModeById(modeId) ?? null;
