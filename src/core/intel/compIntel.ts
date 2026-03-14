import {
  findChampionByName,
  getAugments,
  getGameplayItems,
  getPlayableChampions,
  normalizeTftName
} from "../catalog/tftCatalogQueries";
import type {
  CompBoardPlan,
  CompIntel,
  CompPositioningTip,
  CompProjectedStats,
  CompTransitionStep,
  DirectionProfile
} from "../types/game";

const FRONTLINE_TRAITS = new Set(["Bruiser", "Defender", "Juggernaut", "Warden"]);

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const round = (value: number, digits = 1) => {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
};

const unique = <T>(values: T[]) => [...new Set(values)];

const cache = new Map<string, CompIntel>();

export function getCompIntelForProfile(modeId: string, profile: DirectionProfile): CompIntel {
  const cacheKey = `${modeId}:${profile.id}`;
  const cached = cache.get(cacheKey);

  if (cached) {
    return cached;
  }

  const champions = getPlayableChampions(modeId);
  const items = getGameplayItems(modeId);
  const augments = getAugments(modeId);
  const carryChampion = findChampionByName(profile.coreCarry, modeId);
  const frontlineChampion = profile.frontlineAnchor ? findChampionByName(profile.frontlineAnchor, modeId) : null;
  const supportingChampions = profile.supportingUnits
    .map((unitName) => findChampionByName(unitName, modeId))
    .filter((champion): champion is NonNullable<typeof carryChampion> => Boolean(champion));

  const rankedItems = rankItems(profile, items);
  const rankedAugments = rankAugments(profile, augments);
  const rankedChampions = rankChampions(profile, champions);

  const projectedStats = buildProjectedStats(profile, carryChampion, frontlineChampion, supportingChampions);
  const boards = buildBoardPlan(profile, rankedChampions);
  const transitions = buildTransitions(profile, boards);
  const positioning = buildPositioning(profile, carryChampion, frontlineChampion, supportingChampions);

  const intel: CompIntel = {
    profileId: profile.id,
    projectedStats,
    quickStart: buildQuickStart(rankedChampions),
    boards,
    itemPriority: {
      core: rankedItems.core.map((item) => item.name).slice(0, 4),
      flex: rankedItems.flex.map((item) => item.name).slice(0, 4),
      utility: rankedItems.utility.map((item) => item.name).slice(0, 4)
    },
    augmentPriority: {
      priority: rankedAugments.priority.map((augment) => augment.name).slice(0, 4),
      situational: rankedAugments.situational.map((augment) => augment.name).slice(0, 4)
    },
    unitPriority: rankedChampions.map((champion) => champion.name).slice(0, 8),
    transitions,
    positioning,
    strengths: buildStrengths(profile, projectedStats),
    weaknesses: buildWeaknesses(profile, projectedStats),
    riskNotes: buildRiskNotes(profile, projectedStats)
  };

  cache.set(cacheKey, intel);
  return intel;
}

function buildProjectedStats(
  profile: DirectionProfile,
  carryChampion: ReturnType<typeof findChampionByName>,
  frontlineChampion: ReturnType<typeof findChampionByName>,
  supportingChampions: ReturnType<typeof getPlayableChampions>
): CompProjectedStats {
  const carryCost = carryChampion?.cost ?? 3;
  const frontlineCost = frontlineChampion?.cost ?? 2;
  const supportCostAverage =
    supportingChampions.length > 0
      ? supportingChampions.reduce((total, champion) => total + champion.cost, 0) / supportingChampions.length
      : 2.5;
  const range = carryChampion?.stats.range ?? 3;
  const traitDepth = profile.keyTraits.length;
  const supportDepth = profile.supportingUnits.length;

  const capScore =
    carryCost * 9 +
    frontlineCost * 4 +
    supportCostAverage * 5 +
    traitDepth * 4 +
    (profile.tempo === "fast-8" ? 8 : profile.tempo === "standard" ? 5 : 3);
  const stabilityScore =
    (frontlineChampion ? 18 : 10) +
    supportDepth * 4 +
    (profile.targetLevel <= 7 ? 8 : 2) +
    (FRONTLINE_TRAITS.has(profile.keyTraits[0] ?? "") ? 4 : 0);
  const contestScore =
    (profile.tempo === "reroll" ? 78 : 0) +
    (carryCost >= 4 ? 18 : 0) +
    (range >= 4 ? 8 : 4);

  const top4Rate = clamp(42 + capScore * 0.36 + stabilityScore * 0.38 - contestScore * 0.15, 41, 69);
  const winRate = clamp(7 + capScore * 0.16 + (profile.tempo === "fast-8" ? 1.8 : 0.7) - contestScore * 0.04, 7, 18.5);
  const playRate = clamp(
    1 +
      carryCost * 0.24 +
      traitDepth * 0.18 +
      (profile.tempo === "reroll" ? 1.1 : profile.tempo === "fast-8" ? 0.7 : 0.45),
    0.8,
    4.9
  );
  const avgPlacement = clamp(5.58 - top4Rate * 0.024 - winRate * 0.031 + contestScore * 0.0038, 3.95, 4.95);

  const tier =
    avgPlacement <= 4.18 ? "S" : avgPlacement <= 4.38 ? "A" : avgPlacement <= 4.6 ? "B" : "C";
  const difficulty =
    profile.targetLevel >= 8 || carryCost >= 4 ? "High" : profile.tempo === "reroll" ? "Medium" : "Low";
  const stability = stabilityScore >= 34 ? "High" : stabilityScore >= 25 ? "Medium" : "Low";
  const contest = contestScore >= 74 ? "High" : contestScore >= 48 ? "Medium" : "Low";

  return {
    tier,
    avgPlacement: round(avgPlacement, 2),
    top4Rate: round(top4Rate, 1),
    winRate: round(winRate, 1),
    playRate: round(playRate, 1),
    difficulty,
    stability,
    contest
  };
}

function buildBoardPlan(profile: DirectionProfile, rankedChampions: Array<{ name: string; cost: number }>): CompBoardPlan[] {
  const orderedUnits = unique([
    profile.frontlineAnchor,
    ...rankedChampions.map((champion) => champion.name),
    profile.coreCarry,
    ...profile.supportingUnits
  ].filter((value): value is string => Boolean(value)));

  return [
    {
      label: "Level 6 board",
      units: orderedUnits.slice(0, Math.min(6, orderedUnits.length)),
      note: "Use this shell to preserve HP while holding the first item holder and frontline core."
    },
    {
      label: "Level 7 stabilize",
      units: orderedUnits.slice(0, Math.min(7, orderedUnits.length)),
      note:
        profile.tempo === "reroll"
          ? "This is your main stabilization breakpoint. Finish key pairs before committing extra economy."
          : "Patch the second frontline slot and strongest support breakpoint here before pushing the final cap."
    },
    {
      label: profile.targetLevel >= 8 ? "Level 8 cap board" : "Cap board",
      units: orderedUnits.slice(0, Math.min(8, orderedUnits.length)),
      note:
        profile.targetLevel >= 8
          ? "Complete the final carry shell at level 8, then use surplus gold to sharpen utility slots."
          : "This board should already represent your stable endgame version with only small flex swaps left."
    }
  ];
}

function buildTransitions(profile: DirectionProfile, boards: CompBoardPlan[]): CompTransitionStep[] {
  return [
    {
      label: "Quick start",
      units: boards[0]?.units.slice(0, 4) ?? [],
      note: `Open with cheap units that keep ${profile.coreCarry} items slam-able without locking you out of later pivots.`
    },
    {
      label: "Midgame bridge",
      units: boards[1]?.units.slice(0, 6) ?? [],
      note:
        profile.tempo === "fast-8"
          ? "Use this bridge to maintain tempo while preserving enough economy to reach the cap cleanly."
          : "Use this shell to stabilize and buy time until your main carry and frontline anchors are fully online."
    },
    {
      label: "Roll window",
      units: [profile.coreCarry, profile.frontlineAnchor ?? "Flexible frontline"],
      note:
        profile.tempo === "reroll"
          ? `Stay on level ${profile.targetLevel} and roll around ${profile.coreCarry} spikes before leveling further.`
          : profile.targetLevel >= 8
            ? "Push levels first when possible, then roll to complete the capped board in one decisive turn."
            : "Roll once your HP or board quality demands it, but keep enough flexibility to pivot side slots."
    }
  ];
}

function buildPositioning(
  profile: DirectionProfile,
  carryChampion: ReturnType<typeof findChampionByName>,
  frontlineChampion: ReturnType<typeof findChampionByName>,
  supportingChampions: ReturnType<typeof getPlayableChampions>
): CompPositioningTip[] {
  const range = carryChampion?.stats.range ?? 3;
  const frontline = frontlineChampion?.name ?? "Flexible frontline";
  const utilityUnits = supportingChampions.slice(0, 2).map((champion) => champion.name);

  return [
    {
      label: "Front arc",
      note: `Anchor ${frontline} on the main contact side so the backline gets a clean first cast window.`,
      units: [frontline],
      tone: "gold"
    },
    {
      label: range >= 4 ? "Backline pocket" : "Midline pressure",
      note:
        range >= 4
          ? `Keep ${profile.coreCarry} one lane off the heaviest scout threat and shift every round instead of hard-cornering by default.`
          : `Position ${profile.coreCarry} where it reaches the first target quickly without taking the full front-to-back aggro path.`,
      units: [profile.coreCarry],
      tone: "aqua"
    },
    {
      label: "Utility spacing",
      note:
        utilityUnits.length > 0
          ? "Use support slots to bait opposite-side pressure, mirror assassins and create a safer carry pocket."
          : "Leave the final slots flexible for scouting adjustments and anti-splash spacing.",
      units: utilityUnits,
      tone: "slate"
    }
  ];
}

function buildQuickStart(rankedChampions: Array<{ name: string; cost: number }>) {
  return rankedChampions
    .slice()
    .sort((left, right) => left.cost - right.cost)
    .slice(0, 4)
    .map((champion) => champion.name);
}

function buildStrengths(profile: DirectionProfile, stats: CompProjectedStats) {
  return unique([
    stats.stability === "High" && "Stable frontline shell that preserves HP while the carry comes online.",
    profile.tempo === "fast-8" && "High endgame cap gives the line room to outscale weaker tempo boards.",
    profile.tempo === "reroll" && "Strong reroll identity converts pairs and shop hits into immediate combat strength.",
    profile.itemBias === "flex" && "Flexible item access reduces the cost of staying open through stage 3.",
    `Core trait package of ${profile.keyTraits.join(" / ")} gives the line a clear midgame identity.`
  ].filter((value): value is string => Boolean(value)));
}

function buildWeaknesses(profile: DirectionProfile, stats: CompProjectedStats) {
  return unique([
    stats.contest === "High" && "This line is likely to get more expensive when multiple players touch the same carry package.",
    profile.targetLevel >= 8 && "Needs healthy economy and timing discipline to reach the final cap without bleeding too much HP.",
    profile.frontlineAnchor === null && "Without a natural frontline anchor, the board can feel fragile before the full shell is assembled.",
    profile.itemBias !== "flex" && `Item quality matters more here because the line leans heavily on a ${profile.itemBias.toUpperCase()} setup.`
  ].filter((value): value is string => Boolean(value))).slice(0, 3);
}

function buildRiskNotes(profile: DirectionProfile, stats: CompProjectedStats) {
  return unique([
    stats.tier === "S" ? "Projected to cap cleanly, but still requires disciplined scouting in contested lobbies." : null,
    stats.contest === "High" ? "Scout every PvP round and be ready to pivot side slots if another player mirrors your carry." : null,
    profile.tempo === "reroll" ? `Do not level early unless your copies dry up and the reroll window stops making sense for ${profile.coreCarry}.` : null,
    profile.tempo === "fast-8" ? "Avoid panic rolling too early or the comp loses the economic edge that makes the cap worth it." : null
  ].filter((value): value is string => Boolean(value)));
}

function rankItems(profile: DirectionProfile, items: ReturnType<typeof getGameplayItems>) {
  const keywords = [profile.coreCarry, ...(profile.frontlineAnchor ? [profile.frontlineAnchor] : []), ...profile.keyTraits].map(
    normalizeTftName
  );
  const scoreEntry = (name: string, description: string, associatedTraits: string[], kind: string) => {
    const text = `${name} ${description}`.toLowerCase();
    const keywordHits = keywords.filter((keyword) => text.includes(keyword)).length;
    const traitHits = associatedTraits.filter((trait) =>
      profile.keyTraits.some((profileTrait) => normalizeTftName(profileTrait) === normalizeTftName(trait))
    ).length;
    const carryFit =
      profile.itemBias === "ap"
        ? /(mana|spell|magic|ability|ability power|cast)/.test(text)
        : profile.itemBias === "ad"
          ? /(attack|critical|physical|strike|damage)/.test(text)
          : profile.itemBias === "tank"
            ? /(health|armor|resist|shield|durability)/.test(text)
            : /(mana|attack|health|shield|ability)/.test(text);

    return keywordHits * 6 + traitHits * 8 + (carryFit ? 10 : 0) + (kind === "completed" ? 4 : kind === "component" ? 2 : 3);
  };

  const ranked = items
    .filter((item) => item.isGameplayRelevant)
    .map((item) => ({
      ...item,
      score: scoreEntry(item.name, item.description, item.associatedTraits, item.kind)
    }))
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name));

  return {
    core: ranked.filter((item) => item.kind === "completed" || item.kind === "artifact"),
    flex: ranked.filter((item) => item.kind === "component"),
    utility: ranked.filter((item) => item.kind === "support" || item.kind === "emblem")
  };
}

function rankAugments(profile: DirectionProfile, augments: ReturnType<typeof getAugments>) {
  const keywords = [profile.coreCarry, ...profile.keyTraits, ...(profile.frontlineAnchor ? [profile.frontlineAnchor] : [])].map(
    normalizeTftName
  );

  const ranked = augments
    .filter((augment) => augment.isGameplayRelevant)
    .map((augment) => {
      const text = `${augment.name} ${augment.description}`.toLowerCase();
      const keywordHits = keywords.filter((keyword) => text.includes(keyword)).length;
      const traitHits = augment.associatedTraits.filter((trait) =>
        profile.keyTraits.some((profileTrait) => normalizeTftName(profileTrait) === normalizeTftName(trait))
      ).length;
      return {
        ...augment,
        score: keywordHits * 6 + traitHits * 10
      };
    })
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name));

  return {
    priority: ranked.slice(0, 4),
    situational: ranked.slice(4, 8)
  };
}

function rankChampions(profile: DirectionProfile, champions: ReturnType<typeof getPlayableChampions>) {
  const supportLookup = new Set(profile.supportingUnits.map(normalizeTftName));
  return champions
    .map((champion) => {
      const name = normalizeTftName(champion.name);
      const traitOverlap = champion.traits.filter((trait) =>
        profile.keyTraits.some((profileTrait) => normalizeTftName(profileTrait) === normalizeTftName(trait))
      ).length;
      const isCarry = name === normalizeTftName(profile.coreCarry);
      const isFrontline = name === normalizeTftName(profile.frontlineAnchor ?? "");
      const isSupport = supportLookup.has(name);
      return {
        name: champion.name,
        cost: champion.cost,
        score: (isCarry ? 100 : 0) + (isFrontline ? 65 : 0) + (isSupport ? 28 : 0) + traitOverlap * 10 + champion.cost * 2
      };
    })
    .sort((left, right) => right.score - left.score || left.name.localeCompare(right.name));
}
