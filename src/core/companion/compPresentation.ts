import {
  findAugmentByName,
  findChampionByName,
  findItemByName,
  findTraitByName,
  normalizeTftName
} from "../catalog/tftCatalogQueries";
import {
  getRankedChampionEntriesForProfile,
  getRankedItemEntriesForProfile,
  type RankedDirectionEntry
} from "../explorer/companionExplorer";
import type { TftCatalogEntrySummary, TftChampionSummary } from "../types/catalog";
import type { UiTone } from "../types/game";

export interface CompVisualUnit {
  name: string;
  champion: TftChampionSummary | null;
  role: "carry" | "frontline" | "support" | "core";
}

export interface CompTraitVisual {
  name: string;
  icon: string | null;
  count: number;
  style: number;
  isPrimary: boolean;
}

export interface CompLoadoutVisual {
  label: string;
  champion: CompVisualUnit;
  items: TftCatalogEntrySummary[];
}

export interface CompBoardVisual {
  label: string;
  note: string;
  units: CompVisualUnit[];
}

export interface CompPositioningVisual {
  label: string;
  note: string;
  tone: UiTone;
  units: CompVisualUnit[];
}

export interface CompPresentation {
  lineup: CompVisualUnit[];
  carry: CompVisualUnit;
  frontline: CompVisualUnit | null;
  flexUnit: CompVisualUnit | null;
  traitHighlights: CompTraitVisual[];
  identityTags: string[];
  stateTags: string[];
  carryLoadout: CompLoadoutVisual | null;
  frontlineLoadout: CompLoadoutVisual | null;
  flexLoadout: CompLoadoutVisual | null;
  boards: CompBoardVisual[];
  transitions: CompBoardVisual[];
  positioning: CompPositioningVisual[];
  quickStart: CompVisualUnit[];
  unitPriority: CompVisualUnit[];
  flexItems: TftCatalogEntrySummary[];
  utilityItems: TftCatalogEntrySummary[];
  priorityAugments: TftCatalogEntrySummary[];
  situationalAugments: TftCatalogEntrySummary[];
  contextualNotes: string[];
}

const cache = new Map<string, CompPresentation>();

const FRONTLINE_ITEM_PATTERN = /(health|shield|armor|resist|durability|tank|frontline|ward|bulwark)/i;
const AP_ITEM_PATTERN = /(mana|spell|magic|ability|cast|ap)/i;
const AD_ITEM_PATTERN = /(attack|critical|crit|physical|strike|ad)/i;
const FLEX_ITEM_PATTERN = /(mana|attack|ability|crit|damage|speed|utility)/i;

const unique = <T>(values: T[]) => [...new Set(values)];

const compactLabel = (value: string) =>
  value
    .split(" ")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");

const formatTempoLabel = (tempo: RankedDirectionEntry["profile"]["tempo"]) => {
  if (tempo === "fast-8") {
    return "Fast 8";
  }

  if (tempo === "reroll") {
    return "Reroll";
  }

  if (tempo === "stabilize") {
    return "Stabilize";
  }

  return "Standard";
};

const getCarryPattern = (itemBias: RankedDirectionEntry["profile"]["itemBias"]) => {
  if (itemBias === "ap") {
    return AP_ITEM_PATTERN;
  }

  if (itemBias === "ad") {
    return AD_ITEM_PATTERN;
  }

  if (itemBias === "tank") {
    return FRONTLINE_ITEM_PATTERN;
  }

  return FLEX_ITEM_PATTERN;
};

const itemText = (item: TftCatalogEntrySummary) =>
  `${item.name} ${item.description} ${item.tags.join(" ")} ${item.associatedTraits.join(" ")}`.toLowerCase();

function resolveUnit(modeId: string, name: string, role: CompVisualUnit["role"]): CompVisualUnit {
  return {
    name,
    champion: findChampionByName(name, modeId),
    role
  };
}

function resolveItems(modeId: string, names: string[]) {
  return unique(names)
    .map((name) => findItemByName(name, modeId))
    .filter((item): item is TftCatalogEntrySummary => Boolean(item));
}

function resolveAugments(modeId: string, names: string[]) {
  return unique(names)
    .map((name) => findAugmentByName(name, modeId))
    .filter((augment): augment is TftCatalogEntrySummary => Boolean(augment));
}

function getLineupNames(entry: RankedDirectionEntry) {
  const finalBoard = entry.intel.boards[entry.intel.boards.length - 1]?.units ?? [];

  return unique(
    [
      entry.profile.coreCarry,
      entry.profile.frontlineAnchor,
      ...entry.profile.supportingUnits,
      ...finalBoard,
      ...entry.intel.unitPriority
    ].filter((value): value is string => Boolean(value))
  ).slice(0, 8);
}

function getTraitHighlights(modeId: string, entry: RankedDirectionEntry, lineup: CompVisualUnit[]) {
  const counts = new Map<string, { name: string; count: number }>();

  lineup.forEach((unit) => {
    unit.champion?.traits.forEach((trait) => {
      const key = normalizeTftName(trait);
      const existing = counts.get(key);
      counts.set(key, {
        name: existing?.name ?? trait,
        count: (existing?.count ?? 0) + 1
      });
    });
  });

  const orderedTraitNames = unique([
    ...entry.profile.keyTraits,
    ...Array.from(counts.values())
      .sort((left, right) => right.count - left.count || left.name.localeCompare(right.name))
      .map((trait) => trait.name)
  ]).slice(0, 5);

  return orderedTraitNames
    .map((traitName) => {
      const key = normalizeTftName(traitName);
      const count = counts.get(key)?.count ?? 0;
      const trait = findTraitByName(traitName, modeId);
      const activeBreakpoint =
        trait?.breakpoints
          .slice()
          .sort((left, right) => right.minUnits - left.minUnits)
          .find((breakpoint) => count >= breakpoint.minUnits) ?? null;

      return {
        name: trait?.name ?? counts.get(key)?.name ?? compactLabel(traitName),
        icon: trait?.icon ?? null,
        count,
        style: activeBreakpoint?.style ?? 0,
        isPrimary: entry.profile.keyTraits.some((profileTrait) => normalizeTftName(profileTrait) === key)
      } satisfies CompTraitVisual;
    })
    .filter((trait) => trait.count > 0);
}

export function getCompPresentation(modeId: string, entry: RankedDirectionEntry) {
  const cacheKey = `${modeId}:${entry.profile.id}`;
  const cached = cache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const lineup = getLineupNames(entry).map((name) => {
    if (normalizeTftName(name) === normalizeTftName(entry.profile.coreCarry)) {
      return resolveUnit(modeId, name, "carry");
    }

    if (normalizeTftName(name) === normalizeTftName(entry.profile.frontlineAnchor ?? "")) {
      return resolveUnit(modeId, name, "frontline");
    }

    if (entry.profile.supportingUnits.some((unitName) => normalizeTftName(unitName) === normalizeTftName(name))) {
      return resolveUnit(modeId, name, "support");
    }

    return resolveUnit(modeId, name, "core");
  });

  const carry = lineup.find((unit) => unit.role === "carry") ?? resolveUnit(modeId, entry.profile.coreCarry, "carry");
  const frontline =
    lineup.find((unit) => unit.role === "frontline") ??
    (entry.profile.frontlineAnchor ? resolveUnit(modeId, entry.profile.frontlineAnchor, "frontline") : null);
  const firstSupportName =
    lineup.find((unit) => unit.role === "support")?.name ?? entry.profile.supportingUnits[0] ?? null;
  const flexUnit = firstSupportName ? resolveUnit(modeId, firstSupportName, "support") : null;

  const rankedItems = getRankedItemEntriesForProfile(modeId, entry.profile).map((itemEntry) => itemEntry.entry);
  const carryPattern = getCarryPattern(entry.profile.itemBias);
  const carryItems = resolveItems(modeId, [
    ...entry.intel.itemPriority.core,
    ...rankedItems.filter((item) => carryPattern.test(itemText(item))).map((item) => item.name)
  ]).slice(0, 3);

  const frontlineItems = resolveItems(modeId, [
    ...rankedItems.filter((item) => FRONTLINE_ITEM_PATTERN.test(itemText(item))).map((item) => item.name),
    ...entry.intel.itemPriority.utility,
    ...entry.intel.itemPriority.core
  ]).slice(0, 3);

  const flexItems = resolveItems(modeId, [
    ...entry.intel.itemPriority.flex,
    ...entry.intel.itemPriority.utility,
    ...rankedItems.filter((item) => FLEX_ITEM_PATTERN.test(itemText(item))).map((item) => item.name)
  ]).slice(0, 3);

  const utilityItems = resolveItems(modeId, entry.intel.itemPriority.utility).slice(0, 3);
  const priorityAugments = resolveAugments(modeId, entry.intel.augmentPriority.priority);
  const situationalAugments = resolveAugments(modeId, entry.intel.augmentPriority.situational);
  const traitHighlights = getTraitHighlights(modeId, entry, lineup);

  const championPriorityLookup = new Map(
    getRankedChampionEntriesForProfile(modeId, entry.profile)
      .slice(0, 8)
      .map((championEntry) => [normalizeTftName(championEntry.champion.name), championEntry.champion.name])
  );

  const boards = entry.intel.boards.map((board) => ({
    label: board.label,
    note: board.note,
    units: board.units.map((name) => resolveUnit(modeId, championPriorityLookup.get(normalizeTftName(name)) ?? name, "core"))
  }));

  const transitions = entry.intel.transitions.map((phase) => ({
    label: phase.label,
    note: phase.note,
    units: phase.units.map((name) => resolveUnit(modeId, championPriorityLookup.get(normalizeTftName(name)) ?? name, "core"))
  }));

  const positioning = entry.intel.positioning.map((tip) => ({
    label: tip.label,
    note: tip.note,
    tone: tip.tone,
    units: tip.units.map((name) => resolveUnit(modeId, championPriorityLookup.get(normalizeTftName(name)) ?? name, "core"))
  }));

  const presentation: CompPresentation = {
    lineup,
    carry,
    frontline,
    flexUnit,
    traitHighlights,
    identityTags: unique([
      formatTempoLabel(entry.profile.tempo),
      entry.intel.projectedStats.difficulty,
      entry.profile.targetLevel >= 8 ? `Lvl ${entry.profile.targetLevel}` : "Tempo line"
    ]),
    stateTags: unique([
      entry.profile.itemBias.toUpperCase(),
      entry.intel.projectedStats.stability,
      entry.intel.projectedStats.contest,
      ...entry.tags
    ]).slice(0, 4),
    carryLoadout: carry
      ? {
          label: "Primary carry",
          champion: carry,
          items: carryItems
        }
      : null,
    frontlineLoadout: frontline
      ? {
          label: "Frontline anchor",
          champion: frontline,
          items: frontlineItems
        }
      : null,
    flexLoadout: flexUnit
      ? {
          label: "Flex slot",
          champion: flexUnit,
          items: flexItems
        }
      : null,
    boards,
    transitions,
    positioning,
    quickStart: entry.intel.quickStart.map((name) => resolveUnit(modeId, name, "core")),
    unitPriority: entry.intel.unitPriority.map((name) => resolveUnit(modeId, name, "core")),
    flexItems,
    utilityItems,
    priorityAugments,
    situationalAugments,
    contextualNotes: unique([...entry.profile.notes, ...entry.intel.riskNotes]).slice(0, 4)
  };

  cache.set(cacheKey, presentation);
  return presentation;
}
