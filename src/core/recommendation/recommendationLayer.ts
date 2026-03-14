import { findChampionByName, getChampionTraitOverlap, normalizeTftName } from "../catalog/tftCatalogQueries";
import type {
  DecisionSnapshot,
  GameState,
  ImmediatePlan,
  RecommendationViewModel
} from "../types/game";

const unique = (values: string[]) => {
  const seen = new Set<string>();

  return values.filter((value) => {
    const key = normalizeTftName(value);

    if (!key || seen.has(key)) {
      return false;
    }

    seen.add(key);
    return true;
  });
};

const championFitsProfile = (
  championName: string,
  profile: RecommendationViewModel["hero"]["profile"],
  modeId: string
) => {
  if (
    normalizeTftName(championName) === normalizeTftName(profile.coreCarry) ||
    normalizeTftName(championName) === normalizeTftName(profile.frontlineAnchor ?? "")
  ) {
    return true;
  }

  if (profile.supportingUnits.some((unit) => normalizeTftName(unit) === normalizeTftName(championName))) {
    return true;
  }

  return getChampionTraitOverlap(championName, profile.keyTraits, modeId).length > 0;
};

const buildImmediatePlan = (state: GameState, snapshot: DecisionSnapshot): ImmediatePlan => {
  const hero = snapshot.rankedDirections[0];

  if (!hero) {
    return {
      buy: [],
      hold: [],
      sell: [],
      ignore: []
    };
  }

  const counts = new Map<string, number>();

  [...state.board, ...state.bench].forEach((unit) => {
    const key = normalizeTftName(unit);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  });

  const buy = unique(
    state.shop
      .filter((unit) => championFitsProfile(unit, hero.profile, state.modeId))
      .sort((left, right) => {
        const leftIsCarry = normalizeTftName(left) === normalizeTftName(hero.profile.coreCarry) ? 1 : 0;
        const rightIsCarry = normalizeTftName(right) === normalizeTftName(hero.profile.coreCarry) ? 1 : 0;

        if (leftIsCarry !== rightIsCarry) {
          return rightIsCarry - leftIsCarry;
        }

        const leftCopies = counts.get(normalizeTftName(left)) ?? 0;
        const rightCopies = counts.get(normalizeTftName(right)) ?? 0;
        return rightCopies - leftCopies;
      })
  );

  const hold = unique(
    state.bench.filter((unit) => {
      const count = counts.get(normalizeTftName(unit)) ?? 0;
      return championFitsProfile(unit, hero.profile, state.modeId) || count >= 2;
    })
  );

  const shouldTrimBench =
    snapshot.signals.riskLevel === "critical" ||
    snapshot.signals.riskLevel === "high" ||
    state.gold < 20;

  const sell = shouldTrimBench
    ? unique(
        state.bench.filter((unit) => {
          const normalized = normalizeTftName(unit);
          const count = counts.get(normalized) ?? 0;
          return count === 1 && !championFitsProfile(unit, hero.profile, state.modeId);
        })
      ).slice(0, 4)
    : [];

  const ignore = unique(
    state.shop.filter((unit) => !buy.some((buyUnit) => normalizeTftName(buyUnit) === normalizeTftName(unit)))
  );

  return {
    buy,
    hold,
    sell,
    ignore
  };
};

const buildNextAction = (state: GameState, snapshot: DecisionSnapshot) => {
  const hero = snapshot.rankedDirections[0];

  if (!hero) {
    return {
      label: "Gather more signal",
      detail: "No live line scored yet. Add a mode and units from the current set to unlock recommendations."
    };
  }

  if (snapshot.signals.riskLevel === "critical" || (state.hp <= 40 && snapshot.signals.boardStrength < 58)) {
    return {
      label: "Roll to stabilize",
      detail: `Protect HP now and prioritize immediate upgrades around ${hero.profile.frontlineAnchor ?? hero.profile.coreCarry}.`
    };
  }

  if (hero.profile.tempo === "reroll" && state.gold >= 30) {
    return {
      label: `Hold level ${hero.profile.targetLevel} and roll`,
      detail: `${hero.profile.coreCarry} lines gain the most value by converting current copies before pushing levels.`
    };
  }

  if (state.gold >= 50 && state.level < hero.profile.targetLevel && snapshot.signals.boardStrength >= 55) {
    return {
      label: "Econ and level",
      detail: `Your board can afford a path toward level ${hero.profile.targetLevel} to unlock the full ${hero.profile.coreCarry} shell.`
    };
  }

  if (state.gold >= 32 && snapshot.signals.boardStrength >= 50) {
    return {
      label: "Level on curve",
      detail: `Preserve tempo while adding stronger trait support for ${hero.profile.keyTraits.join(" / ")}.`
    };
  }

  return {
    label: "Hold flexibility",
    detail: `Keep buying line-compatible units and wait for a cleaner commit into ${hero.profile.coreCarry}.`
  };
};

const buildContextHighlights = (state: GameState, snapshot: DecisionSnapshot) => {
  const hero = snapshot.rankedDirections[0];
  const highlights: string[] = [];

  if (!hero) {
    return ["The current snapshot does not map cleanly to a live set line yet."];
  }

  if (snapshot.signals.itemDirection === "ap") {
    highlights.push(`Your items already pull toward an AP carry shell like ${hero.profile.coreCarry}.`);
  }

  if (snapshot.signals.itemDirection === "ad") {
    highlights.push(`Your current components support an AD route that can slot into ${hero.profile.coreCarry}.`);
  }

  if (snapshot.signals.duplicateCount >= 2) {
    highlights.push("Multiple pairs are reducing the pivot cost of your current best line.");
  }

  if (hero.profile.keyTraits.length > 0) {
    highlights.push(`The engine is prioritizing ${hero.profile.keyTraits.join(" / ")} as your best trait shell right now.`);
  }

  if (state.gold >= 50) {
    highlights.push("Economy is healthy enough to keep a higher-cap version of the line open.");
  }

  if (state.hp <= 40) {
    highlights.push("Current HP suggests you should stabilize before reaching for a greedier cap.");
  }

  if (highlights.length === 0) {
    highlights.push("The current state is mixed, so line-compatible flexibility is still more valuable than a hard commit.");
  }

  return highlights.slice(0, 4);
};

export const buildRecommendationViewModel = (
  state: GameState,
  snapshot: DecisionSnapshot
): RecommendationViewModel => {
  const hero = snapshot.rankedDirections[0];

  return {
    context: snapshot.context,
    hero,
    alternatives: snapshot.rankedDirections.slice(1, 3),
    immediatePlan: buildImmediatePlan(state, snapshot),
    nextAction: buildNextAction(state, snapshot),
    contextHighlights: buildContextHighlights(state, snapshot),
    diagnostic: {
      boardStrength: snapshot.signals.boardStrength,
      pairCount: snapshot.signals.pairUnits.length,
      itemDirection: snapshot.signals.itemDirection,
      economyState: snapshot.signals.economyState,
      riskLevel: snapshot.signals.riskLevel
    }
  };
};
