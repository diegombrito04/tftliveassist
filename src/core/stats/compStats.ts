import { buildLiveDirectionProfiles } from "../decision/liveDirectionProfiles";
import { getCompIntelForProfile } from "../intel/compIntel";
import type { DirectionProfile } from "../types/game";
import type { CompStatsEntry, CompStatsSnapshot, TftStatsSampleParticipant, TftStatsSampleResponse } from "../types/stats";

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const round = (value: number, digits = 1) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

export function buildCompStatsSnapshot(modeId: string, sample: TftStatsSampleResponse): CompStatsSnapshot {
  const profiles = buildLiveDirectionProfiles(modeId);
  const profileIntel = new Map(profiles.map((profile) => [profile.id, getCompIntelForProfile(modeId, profile)]));
  const buckets = new Map<
    string,
    {
      placements: number[];
    }
  >();

  let totalMatchedParticipants = 0;

  sample.matches.forEach((match) => {
    match.participants.forEach((participant) => {
      const bestProfile = resolveBestProfile(participant, profiles, profileIntel);

      if (!bestProfile) {
        return;
      }

      totalMatchedParticipants += 1;

      const current = buckets.get(bestProfile.id) ?? { placements: [] };
      current.placements.push(participant.placement);
      buckets.set(bestProfile.id, current);
    });
  });

  const profileStats = Object.fromEntries(
    profiles.flatMap((profile) => {
      const bucket = buckets.get(profile.id);

      if (!bucket || bucket.placements.length === 0 || totalMatchedParticipants === 0) {
        return [];
      }

      const samples = bucket.placements.length;
      const avgPlacement = round(bucket.placements.reduce((sum, placement) => sum + placement, 0) / samples, 2);
      const top4Rate = round((bucket.placements.filter((placement) => placement <= 4).length / samples) * 100, 1);
      const winRate = round((bucket.placements.filter((placement) => placement === 1).length / samples) * 100, 1);
      const playRate = round((samples / totalMatchedParticipants) * 100, 1);
      const tier = getTier(avgPlacement);

      const entry: CompStatsEntry = {
        profileId: profile.id,
        samples,
        avgPlacement,
        top4Rate,
        winRate,
        playRate,
        tier
      };

      return [[profile.id, entry]];
    })
  ) as Record<string, CompStatsEntry>;

  return {
    generatedAt: sample.generatedAt,
    modeId,
    source: sample.source,
    sampleMatches: sample.sampleMatches,
    samplePlayers: sample.samplePlayers,
    profileStats
  };
}

export function getCompStatsForProfile(statsSnapshot: CompStatsSnapshot | null, profileId: string) {
  return statsSnapshot?.profileStats[profileId] ?? null;
}

function resolveBestProfile(
  participant: TftStatsSampleParticipant,
  profiles: DirectionProfile[],
  profileIntel: Map<string, ReturnType<typeof getCompIntelForProfile>>
): DirectionProfile | null {
  let bestProfile: DirectionProfile | null = null;
  let bestScore = 0;

  profiles.forEach((profile) => {
    const score = scoreParticipantForProfile(participant, profile, profileIntel.get(profile.id));

    if (score > bestScore) {
      bestScore = score;
      bestProfile = profile;
    }
  });

  return bestScore >= 42 ? bestProfile : null;
}

function scoreParticipantForProfile(
  participant: TftStatsSampleParticipant,
  profile: DirectionProfile,
  intel: ReturnType<typeof getCompIntelForProfile> | undefined
) {
  const unitLookup = new Set(participant.units.map(normalizeText));
  const traitLookup = new Set(participant.traits.map(normalizeText));
  const augmentLookup = new Set(participant.augments.map(normalizeText));
  const itemLookup = new Set(participant.items.map(normalizeText));

  const carryHit = unitLookup.has(normalizeText(profile.coreCarry)) ? 90 : 0;
  const frontlineHit = profile.frontlineAnchor && unitLookup.has(normalizeText(profile.frontlineAnchor)) ? 34 : 0;
  const supportHits = profile.supportingUnits.filter((unit) => unitLookup.has(normalizeText(unit))).length * 9;
  const traitHits = profile.keyTraits.filter((trait) => traitLookup.has(normalizeText(trait))).length * 14;
  const augmentHits =
    profile.augmentKeywords.filter((keyword) => augmentLookup.has(normalizeText(keyword))).length * 5;
  const itemHits = intel
    ? [
        ...intel.itemPriority.core,
        ...intel.itemPriority.flex,
        ...intel.itemPriority.utility
      ].filter((itemName) => itemLookup.has(normalizeText(itemName))).length * 6
    : 0;
  const levelFit =
    participant.level >= profile.targetLevel
      ? 8
      : participant.level >= profile.targetLevel - 1
        ? 5
        : participant.level >= profile.targetLevel - 2
          ? 2
          : 0;

  return clamp(carryHit + frontlineHit + supportHits + traitHits + augmentHits + itemHits + levelFit, 0, 240);
}

function getTier(avgPlacement: number): "S" | "A" | "B" | "C" {
  if (avgPlacement <= 4.18) {
    return "S";
  }

  if (avgPlacement <= 4.38) {
    return "A";
  }

  if (avgPlacement <= 4.6) {
    return "B";
  }

  return "C";
}

function normalizeText(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
