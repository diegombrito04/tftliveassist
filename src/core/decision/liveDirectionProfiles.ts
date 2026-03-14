import {
  getPlayableChampions,
  getSetDisplayName,
  getSetForMode
} from "../catalog/tftCatalogQueries";
import type { DirectionProfile } from "../types/game";

const FRONTLINE_TRAITS = new Set(["Bruiser", "Defender", "Juggernaut", "Warden"]);

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const unique = <T>(values: T[]) => [...new Set(values)];

const normalizeId = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const isFrontliner = (role: string | null, traits: string[]) =>
  Boolean(role?.includes("Tank")) || traits.some((trait) => FRONTLINE_TRAITS.has(trait));

const isCarryCandidate = (role: string | null) =>
  role !== null && !role.includes("Tank") && !role.startsWith("H");

const getTempoForCost = (cost: number): DirectionProfile["tempo"] => {
  if (cost <= 2) {
    return "reroll";
  }

  if (cost >= 4) {
    return "fast-8";
  }

  return "standard";
};

const getTargetLevelForTempo = (tempo: DirectionProfile["tempo"]) => {
  if (tempo === "reroll") {
    return 6;
  }

  if (tempo === "fast-8") {
    return 8;
  }

  if (tempo === "stabilize") {
    return 7;
  }

  return 7;
};

const getItemBiasFromRole = (role: string | null): DirectionProfile["itemBias"] => {
  if (!role) {
    return "flex";
  }

  if (role.startsWith("AP")) {
    return role.includes("Tank") ? "tank" : "ap";
  }

  if (role.startsWith("AD")) {
    return role.includes("Tank") ? "tank" : "ad";
  }

  return "flex";
};

const choosePrimaryTrait = (
  championTraits: string[],
  sameShellChampions: Array<{ traits: string[] }>
) => {
  return (
    championTraits
      .map((trait) => ({
        trait,
        overlap: sameShellChampions.filter((champion) => champion.traits.includes(trait)).length
      }))
      .sort((left, right) => right.overlap - left.overlap)[0]?.trait ?? championTraits[0]
  );
};

const chooseFrontlineAnchor = (
  carryName: string,
  carryTraits: string[],
  champions: ReturnType<typeof getPlayableChampions>
) => {
  const sharedFrontline = champions
    .filter((champion) => champion.name !== carryName && isFrontliner(champion.role, champion.traits))
    .map((champion) => ({
      champion,
      overlap: champion.traits.filter((trait) => carryTraits.includes(trait)).length
    }))
    .sort((left, right) => {
      if (right.overlap !== left.overlap) {
        return right.overlap - left.overlap;
      }

      return right.champion.cost - left.champion.cost;
    });

  return sharedFrontline[0]?.champion ?? null;
};

const buildSupportingUnits = (
  carryName: string,
  carryTraits: string[],
  frontlineName: string | null,
  champions: ReturnType<typeof getPlayableChampions>
) => {
  return champions
    .filter((champion) => champion.name !== carryName && champion.name !== frontlineName)
    .map((champion) => ({
      champion,
      overlap: champion.traits.filter((trait) => carryTraits.includes(trait)).length
    }))
    .filter((entry) => entry.overlap > 0)
    .sort((left, right) => {
      if (right.overlap !== left.overlap) {
        return right.overlap - left.overlap;
      }

      return right.champion.cost - left.champion.cost;
    })
    .slice(0, 4)
    .map((entry) => entry.champion.name);
};

const buildSummary = (carry: string, frontline: string | null, keyTraits: string[]) => {
  const shell = keyTraits.join(" / ");
  const frontlineText = frontline ? `${frontline} anchoring the frontline` : "a flexible frontline shell";
  return `Play around ${carry} with ${frontlineText} and ${shell} as the core trait package.`;
};

export const buildLiveDirectionProfiles = (modeId: string): DirectionProfile[] => {
  const setData = getSetForMode(modeId);
  const champions = getPlayableChampions(modeId);

  if (!setData) {
    return [];
  }

  const carryCandidates = champions
    .filter((champion) => isCarryCandidate(champion.role))
    .filter((champion) => champion.cost >= 1 && champion.cost <= 5);

  return carryCandidates
    .map((carry) => {
      const shellChampions = champions.filter(
        (champion) =>
          champion.name !== carry.name &&
          champion.traits.some((trait) => carry.traits.includes(trait))
      );

      const primaryTrait = choosePrimaryTrait(carry.traits, shellChampions);
      const frontline = chooseFrontlineAnchor(carry.name, carry.traits, champions);
      const supportingUnits = buildSupportingUnits(carry.name, carry.traits, frontline?.name ?? null, champions);
      const keyTraits = unique(
        [primaryTrait, ...carry.traits, ...(frontline?.traits ?? [])].filter(Boolean)
      ).slice(0, 3);
      const tempo = getTempoForCost(carry.cost);
      const targetLevel = getTargetLevelForTempo(tempo);
      const itemBias = getItemBiasFromRole(carry.role);

      return {
        id: normalizeId(`${setData.mutator}-${carry.name}-${keyTraits[0] ?? "flex"}`),
        name: keyTraits[0] ? `${keyTraits[0]} ${carry.name}` : carry.name,
        summary: buildSummary(carry.name, frontline?.name ?? null, keyTraits),
        modeId,
        setMutator: setData.mutator,
        setDisplayName: getSetDisplayName(modeId),
        tempo,
        targetLevel,
        itemBias,
        coreCarry: carry.name,
        frontlineAnchor: frontline?.name ?? null,
        keyTraits,
        supportingUnits,
        augmentKeywords: keyTraits.map((trait) => trait.toLowerCase()).concat(carry.name.toLowerCase()),
        notes: [
          `Core carry: ${carry.name}`,
          frontline ? `Frontline anchor: ${frontline.name}` : "Frontline anchor: flexible",
          `Trait shell: ${keyTraits.join(", ")}`
        ]
      } satisfies DirectionProfile;
    })
    .sort((left, right) => {
      const scoreLeft =
        (left.tempo === "fast-8" ? 3 : left.tempo === "standard" ? 2 : 1) +
        clamp(left.supportingUnits.length, 0, 4);
      const scoreRight =
        (right.tempo === "fast-8" ? 3 : right.tempo === "standard" ? 2 : 1) +
        clamp(right.supportingUnits.length, 0, 4);
      return scoreRight - scoreLeft;
    });
};
