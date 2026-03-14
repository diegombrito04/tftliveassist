import {
  findAugmentByName,
  getModeSetContext,
  normalizeTftName
} from "../catalog/tftCatalogQueries";
import { buildLiveDirectionProfiles } from "./liveDirectionProfiles";
import { deriveSignals } from "./deriveSignals";
import type { DecisionSnapshot, DirectionProfile, GameState, ScoredDirection } from "../types/game";

const FRONTLINE_TRAITS = new Set(["Bruiser", "Defender", "Juggernaut", "Warden"]);

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const sumTraitCounts = (traits: string[], counts: Array<{ name: string; count: number }>) =>
  traits.reduce((total, trait) => {
    const match = counts.find((entry) => normalizeTftName(entry.name) === normalizeTftName(trait));
    return total + (match?.count ?? 0);
  }, 0);

const scoreItemFit = (profile: DirectionProfile, itemDirection: string, signals: DecisionSnapshot["signals"]) => {
  const baseFit =
    profile.itemBias === "flex"
      ? 16
      : profile.itemBias === itemDirection
        ? 25
        : profile.itemBias === "tank" && signals.tankItemCount >= 2
          ? 20
          : itemDirection === "mixed"
            ? 11
            : 5;

  const carryUnitCount = signals.unitFrequency[normalizeTftName(profile.coreCarry)] ?? 0;
  return clamp(baseFit + Math.min(carryUnitCount * 2, 4), 0, 25);
};

const scoreEconomyFit = (profile: DirectionProfile, state: GameState, boardStrength: number) => {
  if (profile.tempo === "fast-8") {
    return clamp(
      (state.gold >= 50 ? 11 : state.gold >= 30 ? 7 : 2) +
        (state.hp >= 55 ? 5 : state.hp >= 40 ? 2 : 0) +
        (boardStrength >= 58 ? 4 : 1),
      0,
      20
    );
  }

  if (profile.tempo === "reroll") {
    return clamp(
      (state.gold >= 30 && state.gold <= 60 ? 10 : 5) +
        (state.level <= 6 ? 6 : 2) +
        (state.hp >= 35 ? 4 : 1),
      0,
      20
    );
  }

  return clamp(
    (state.gold >= 40 ? 9 : state.gold >= 25 ? 6 : 3) +
      (state.hp >= 45 ? 4 : 1) +
      (boardStrength >= 52 ? 5 : 2),
    0,
    20
  );
};

const scoreLineMatch = (profile: DirectionProfile, signals: DecisionSnapshot["signals"]) => {
  const lineUnits = new Set(
    [profile.coreCarry, profile.frontlineAnchor, ...profile.supportingUnits]
      .filter((unitName): unitName is string => Boolean(unitName))
      .map((unitName) => normalizeTftName(unitName))
  );

  const boardMatches = signals.recognizedBoardUnits.filter((unitName) =>
    lineUnits.has(normalizeTftName(unitName))
  ).length;
  const benchMatches = signals.recognizedBenchUnits.filter((unitName) =>
    lineUnits.has(normalizeTftName(unitName))
  ).length;
  const shopMatches = signals.recognizedShopUnits.filter((unitName) =>
    lineUnits.has(normalizeTftName(unitName))
  ).length;
  const traitMatches = sumTraitCounts(profile.keyTraits, signals.boardTraitCounts);

  return {
    boardMatches,
    benchMatches,
    shopMatches,
    traitMatches
  };
};

const scorePairFit = (profile: DirectionProfile, signals: DecisionSnapshot["signals"]) => {
  const carryCopies = signals.unitFrequency[normalizeTftName(profile.coreCarry)] ?? 0;
  const frontlineCopies = profile.frontlineAnchor
    ? signals.unitFrequency[normalizeTftName(profile.frontlineAnchor)] ?? 0
    : 0;
  const carryInShop = signals.recognizedShopUnits.some(
    (unitName) => normalizeTftName(unitName) === normalizeTftName(profile.coreCarry)
  );

  return clamp(
    carryCopies * 6 +
      frontlineCopies * 3 +
      signals.duplicateCount * 2 +
      (carryInShop ? 4 : 0),
    0,
    20
  );
};

const scoreAugmentFit = (profile: DirectionProfile, augments: string[], modeId: string) => {
  const normalizedTraitLookup = new Set(profile.keyTraits.map((trait) => normalizeTftName(trait)));
  const normalizedCarry = normalizeTftName(profile.coreCarry);

  const fit = augments.reduce((score, augmentName) => {
    const augment = findAugmentByName(augmentName, modeId);

    if (!augment) {
      return score;
    }

    const traitOverlap = augment.associatedTraits.filter((trait) =>
      normalizedTraitLookup.has(normalizeTftName(trait))
    ).length;
    const textBlob = `${augment.name} ${augment.description}`.toLowerCase();
    const mentionsCarry = textBlob.includes(normalizedCarry);
    const keywordHits = profile.keyTraits.filter((trait) =>
      textBlob.includes(normalizeTftName(trait))
    ).length;

    return score + traitOverlap * 5 + keywordHits * 2 + (mentionsCarry ? 3 : 0);
  }, 0);

  return clamp(fit, 0, 18);
};

const scoreBoardFit = (
  profile: DirectionProfile,
  state: GameState,
  signals: DecisionSnapshot["signals"],
  lineMatch: ReturnType<typeof scoreLineMatch>
) => {
  const frontlineTraitCount = signals.boardTraitCounts.filter((trait) =>
    FRONTLINE_TRAITS.has(trait.name)
  ).length;

  const score =
    lineMatch.boardMatches * 3 +
    lineMatch.traitMatches * 2 +
    (profile.frontlineAnchor &&
    signals.recognizedBoardUnits.some(
      (unitName) => normalizeTftName(unitName) === normalizeTftName(profile.frontlineAnchor ?? "")
    )
      ? 4
      : 0) +
    Math.min(frontlineTraitCount * 2, 4) +
    (state.level >= profile.targetLevel - 1 ? 3 : 0);

  return clamp(score, 0, 18);
};

const scorePivotFit = (
  profile: DirectionProfile,
  itemDirection: DecisionSnapshot["signals"]["itemDirection"],
  lineMatch: ReturnType<typeof scoreLineMatch>
) => {
  const basePivot =
    profile.itemBias === "flex"
      ? 8
      : profile.itemBias === itemDirection
        ? 9
        : itemDirection === "mixed"
          ? 6
          : 3;

  return clamp(basePivot + lineMatch.benchMatches * 2 + lineMatch.shopMatches * 2, 0, 12);
};

const scoreUrgencyFit = (
  profile: DirectionProfile,
  state: GameState,
  riskLevel: DecisionSnapshot["signals"]["riskLevel"]
) => {
  if (riskLevel === "critical") {
    return profile.tempo === "reroll" || profile.targetLevel <= 7 ? 8 : 2;
  }

  if (riskLevel === "high") {
    return profile.targetLevel <= 7 ? 8 : 4;
  }

  if (state.hp >= 65 && profile.tempo === "fast-8") {
    return 8;
  }

  return profile.tempo === "standard" ? 7 : 5;
};

const getPivotCost = (pivotScore: number): ScoredDirection["pivotCost"] => {
  if (pivotScore >= 9) {
    return "low";
  }

  if (pivotScore >= 6) {
    return "medium";
  }

  return "high";
};

const getContestRisk = (profile: DirectionProfile): ScoredDirection["contestRisk"] => {
  if (profile.tempo === "reroll") {
    return "high";
  }

  if (profile.tempo === "fast-8") {
    return "medium";
  }

  return "low";
};

const buildReasons = (
  profile: DirectionProfile,
  state: GameState,
  signals: DecisionSnapshot["signals"],
  breakdown: ScoredDirection["breakdown"],
  lineMatch: ReturnType<typeof scoreLineMatch>
) => {
  const reasons: string[] = [];

  reasons.push(`Core carry is ${profile.coreCarry}${profile.frontlineAnchor ? ` with ${profile.frontlineAnchor} frontline` : ""}.`);

  if (lineMatch.traitMatches >= 2) {
    reasons.push(`Your board already leans into ${profile.keyTraits.join(" / ")}.`);
  }

  if (breakdown.items >= 20) {
    reasons.push(`Current items match a ${signals.itemDirection.toUpperCase()} plan for ${profile.coreCarry}.`);
  }

  if (lineMatch.shopMatches > 0 || breakdown.pairs >= 12) {
    reasons.push("Shop hits and existing copies make this pivot cheaper right now.");
  }

  if (state.hp <= 40 && profile.targetLevel <= 7) {
    reasons.push("Low HP increases the value of a line that stabilizes before a greedy cap pivot.");
  }

  if (breakdown.augment >= 10) {
    reasons.push("Your augment package overlaps well with this shell.");
  }

  return reasons.slice(0, 3);
};

export const createDecisionSnapshot = (state: GameState): DecisionSnapshot => {
  const modeSetContext = getModeSetContext(state.modeId);
  const signals = deriveSignals(state);

  if (!modeSetContext) {
    return {
      generatedAt: new Date().toISOString(),
      context: {
        modeId: state.modeId,
        modeName: "TFT",
        setMutator: "",
        setDisplayName: "Unknown"
      },
      signals,
      rankedDirections: []
    };
  }

  const directionProfiles = buildLiveDirectionProfiles(state.modeId);

  const rankedDirections = directionProfiles
    .map((profile) => {
      const lineMatch = scoreLineMatch(profile, signals);

      const breakdown = {
        items: scoreItemFit(profile, signals.itemDirection, signals),
        economy: scoreEconomyFit(profile, state, signals.boardStrength),
        pairs: scorePairFit(profile, signals),
        augment: scoreAugmentFit(profile, state.augments, state.modeId),
        board: scoreBoardFit(profile, state, signals, lineMatch),
        pivot: scorePivotFit(profile, signals.itemDirection, lineMatch),
        urgency: scoreUrgencyFit(profile, state, signals.riskLevel)
      };

      const totalScore = Object.values(breakdown).reduce((sum, score) => sum + score, 0);
      const confidence = clamp(
        Math.round(totalScore * 0.94 + lineMatch.boardMatches * 3 + lineMatch.shopMatches * 2),
        35,
        96
      );

      return {
        profile,
        totalScore,
        confidence,
        pivotCost: getPivotCost(breakdown.pivot),
        contestRisk: getContestRisk(profile),
        reasons: buildReasons(profile, state, signals, breakdown, lineMatch),
        breakdown
      } satisfies ScoredDirection;
    })
    .sort((left, right) => right.totalScore - left.totalScore);

  return {
    generatedAt: new Date().toISOString(),
    context: {
      modeId: state.modeId,
      modeName: modeSetContext.mode.name,
      setMutator: modeSetContext.set.mutator,
      setDisplayName: modeSetContext.mode.setDisplayName
    },
    signals,
    rankedDirections
  };
};
