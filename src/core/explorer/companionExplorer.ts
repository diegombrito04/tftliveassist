import {
  getAugments,
  getGameplayItems,
  getPlayableChampions,
  normalizeTftName
} from "../catalog/tftCatalogQueries";
import { buildLiveDirectionProfiles } from "../decision/liveDirectionProfiles";
import { getCompIntelForProfile } from "../intel/compIntel";
import type { CompIntel, DirectionProfile, RecommendationViewModel } from "../types/game";
import type { TftCatalogEntrySummary, TftChampionSummary } from "../types/catalog";

export interface RankedDirectionEntry {
  profile: DirectionProfile;
  intel: CompIntel;
  score: number;
  tags: string[];
}

export interface RankedCatalogEntry {
  entry: TftCatalogEntrySummary;
  score: number;
  tags: string[];
}

export interface RankedChampionEntry {
  champion: TftChampionSummary;
  score: number;
  tags: string[];
}

const normalizeText = (value: string) => normalizeTftName(value);

const countTraitOverlap = (left: string[], right: string[]) => {
  const lookup = new Set(right.map(normalizeText));
  return left.filter((trait) => lookup.has(normalizeText(trait))).length;
};

const textIncludesAny = (text: string, values: string[]) => {
  const normalizedText = normalizeText(text);
  return values.some((value) => normalizedText.includes(normalizeText(value)));
};

const dedupeTags = (values: Array<string | false | null | undefined>) =>
  [...new Set(values.filter((value): value is string => Boolean(value)))];

const getRankedAugmentEntriesForAnchor = (
  modeId: string,
  anchor: DirectionProfile
): RankedCatalogEntry[] => {
  const keywords = [anchor.coreCarry, ...(anchor.frontlineAnchor ? [anchor.frontlineAnchor] : []), ...anchor.keyTraits];

  return getAugments(modeId)
    .filter((augment) => augment.isGameplayRelevant)
    .map((augment) => {
      const traitOverlap = countTraitOverlap(augment.associatedTraits, anchor.keyTraits);
      const descriptionHit = textIncludesAny(augment.description, keywords);
      const nameHit = textIncludesAny(augment.name, keywords);
      const score = traitOverlap * 12 + (descriptionHit ? 8 : 0) + (nameHit ? 6 : 0);

      return {
        entry: augment,
        score,
        tags: dedupeTags([
          traitOverlap > 0 && `${traitOverlap} trait fit`,
          descriptionHit && "Description hit",
          nameHit && "Name hit"
        ])
      } satisfies RankedCatalogEntry;
    })
    .sort((left, right) => right.score - left.score || left.entry.name.localeCompare(right.entry.name));
};

const getRankedItemEntriesForAnchor = (
  modeId: string,
  anchor: DirectionProfile
): RankedCatalogEntry[] => {
  const keywords = [anchor.coreCarry, ...(anchor.frontlineAnchor ? [anchor.frontlineAnchor] : []), ...anchor.keyTraits];

  return getGameplayItems(modeId)
    .filter((item) =>
      ["component", "completed", "artifact", "support", "emblem"].includes(item.kind)
    )
    .filter((item) => item.isGameplayRelevant)
    .map((item) => {
      const traitOverlap = countTraitOverlap(item.associatedTraits, anchor.keyTraits);
      const descriptionHit = textIncludesAny(item.description, keywords);
      const kindWeight =
        item.kind === "completed" ? 8 : item.kind === "component" ? 6 : item.kind === "emblem" ? 7 : 4;
      const score = traitOverlap * 10 + (descriptionHit ? 6 : 0) + kindWeight;

      return {
        entry: item,
        score,
        tags: dedupeTags([
          item.kind,
          traitOverlap > 0 && `${traitOverlap} trait fit`,
          descriptionHit && "Text fit"
        ])
      } satisfies RankedCatalogEntry;
    })
    .sort((left, right) => right.score - left.score || left.entry.name.localeCompare(right.entry.name));
};

const getRankedChampionEntriesForAnchor = (
  modeId: string,
  anchor: DirectionProfile
): RankedChampionEntry[] => {
  const supportingLookup = new Set(anchor.supportingUnits.map(normalizeText));

  return getPlayableChampions(modeId)
    .map((champion) => {
      const normalizedName = normalizeText(champion.name);
      const isCarry = normalizedName === normalizeText(anchor.coreCarry);
      const isFrontline = normalizedName === normalizeText(anchor.frontlineAnchor ?? "");
      const isSupport = supportingLookup.has(normalizedName);
      const traitOverlap = countTraitOverlap(champion.traits, anchor.keyTraits);
      const score =
        (isCarry ? 100 : 0) +
        (isFrontline ? 55 : 0) +
        (isSupport ? 24 : 0) +
        traitOverlap * 10 +
        champion.cost * 2;

      return {
        champion,
        score,
        tags: dedupeTags([
          isCarry && "Core carry",
          isFrontline && "Frontline anchor",
          isSupport && "Supporting unit",
          champion.cost > 0 && `${champion.cost}-cost`
        ])
      } satisfies RankedChampionEntry;
    })
    .sort((left, right) => right.score - left.score || left.champion.name.localeCompare(right.champion.name));
};

export function getRankedDirectionEntries(
  modeId: string,
  recommendation: RecommendationViewModel
): RankedDirectionEntry[] {
  const anchor = recommendation.hero.profile;

  return buildLiveDirectionProfiles(modeId)
    .map((profile) => {
      const sameCarry = normalizeText(profile.coreCarry) === normalizeText(anchor.coreCarry);
      const sameFrontline =
        normalizeText(profile.frontlineAnchor ?? "") === normalizeText(anchor.frontlineAnchor ?? "");
      const traitOverlap = countTraitOverlap(profile.keyTraits, anchor.keyTraits);
      const score =
        (sameCarry ? 100 : 0) +
        (sameFrontline ? 20 : 0) +
        traitOverlap * 16 +
        (profile.tempo === "fast-8" ? 10 : profile.tempo === "standard" ? 8 : 6) +
        Math.min(profile.supportingUnits.length * 2, 8);

      return {
        profile,
        intel: getCompIntelForProfile(modeId, profile),
        score,
        tags: dedupeTags([
          sameCarry && "Current carry",
          sameFrontline && "Current frontline",
          profile.keyTraits[0] && `${profile.keyTraits[0]} shell`,
          `${profile.tempo} tempo`
        ])
      } satisfies RankedDirectionEntry;
    })
    .sort((left, right) => right.score - left.score);
}

export function getRankedAugmentEntries(
  modeId: string,
  recommendation: RecommendationViewModel
): RankedCatalogEntry[] {
  return getRankedAugmentEntriesForAnchor(modeId, recommendation.hero.profile);
}

export function getRankedItemEntries(
  modeId: string,
  recommendation: RecommendationViewModel
): RankedCatalogEntry[] {
  return getRankedItemEntriesForAnchor(modeId, recommendation.hero.profile);
}

export function getRankedChampionEntries(
  modeId: string,
  recommendation: RecommendationViewModel
): RankedChampionEntry[] {
  return getRankedChampionEntriesForAnchor(modeId, recommendation.hero.profile);
}

export function getRankedAugmentEntriesForProfile(
  modeId: string,
  profile: DirectionProfile
): RankedCatalogEntry[] {
  return getRankedAugmentEntriesForAnchor(modeId, profile);
}

export function getRankedItemEntriesForProfile(
  modeId: string,
  profile: DirectionProfile
): RankedCatalogEntry[] {
  return getRankedItemEntriesForAnchor(modeId, profile);
}

export function getRankedChampionEntriesForProfile(
  modeId: string,
  profile: DirectionProfile
): RankedChampionEntry[] {
  return getRankedChampionEntriesForAnchor(modeId, profile);
}
