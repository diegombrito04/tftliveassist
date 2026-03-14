import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

const CANONICAL_SOURCE_URLS = {
  communityDragon: "https://raw.communitydragon.org/latest/cdragon/tft/en_us.json",
  tftSets:
    "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/tftsets.json",
  queues:
    "https://raw.communitydragon.org/latest/plugins/rcp-be-lol-game-data/global/default/v1/queues.json"
};

const SOURCE_INPUTS = {
  communityDragon: process.env.TFT_CDRAGON_SOURCE ?? CANONICAL_SOURCE_URLS.communityDragon,
  tftSets: process.env.TFT_SETS_SOURCE ?? CANONICAL_SOURCE_URLS.tftSets,
  queues: process.env.TFT_QUEUES_SOURCE ?? CANONICAL_SOURCE_URLS.queues
};

const LIVE_MODE_SEEDS_PATH = path.join(repoRoot, "src/core/data/liveModeSeeds.json");
const FULL_OUTPUT_PATH = path.join(repoRoot, "data/tft-catalog.json");
const SUMMARY_OUTPUT_PATH = path.join(
  repoRoot,
  "src/core/data/generated/tftCatalogSummary.json"
);
const RUNTIME_OUTPUT_PATH = path.join(
  repoRoot,
  "src/core/data/generated/tftRuntimeCatalog.json"
);

const STATUS_ORDER = {
  "confirmed-live": 0,
  "inferred-live": 1,
  "client-active": 2,
  historical: 3
};

const ENTRY_KIND_PRIORITY = [
  "component",
  "completed",
  "artifact",
  "support",
  "emblem",
  "consumable"
];

const EQUIPPABLE_NAME_HINTS = [
  "armor",
  "blade",
  "bloodthirster",
  "bow",
  "buff",
  "cape",
  "crownguard",
  "edge",
  "gauntlet",
  "gloves",
  "guardbreaker",
  "heart",
  "hand of justice",
  "helm",
  "infinity",
  "jewel",
  "lance",
  "morello",
  "mystic",
  "nashor",
  "protector",
  "quicksilver",
  "rabadon",
  "rageblade",
  "rod",
  "shiv",
  "shroud",
  "spear",
  "sunfire",
  "thief",
  "vow",
  "warmog",
  "whisper"
];

const PUBLIC_QUEUE_EXCLUSIONS =
  /(1v0|2v0|3v0|4v0|1v7|bots|simulation|tutorial|custom|asset viewer|set queue)/i;

const cleanText = (value) =>
  String(value ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const normalizeIconPath = (value) => (value ? String(value).trim() : null);

const loadJson = async (source) => {
  if (/^https?:\/\//i.test(source)) {
    const response = await fetch(source);

    if (!response.ok) {
      throw new Error(`Failed to fetch ${source}: ${response.status} ${response.statusText}`);
    }

    return response.json();
  }

  const resolvedPath =
    source.startsWith("file://") ? fileURLToPath(source) : path.resolve(repoRoot, source);
  const fileContent = await readFile(resolvedPath, "utf8");
  return JSON.parse(fileContent);
};

const loadLiveModeSeeds = async () => {
  const fileContent = await readFile(LIVE_MODE_SEEDS_PATH, "utf8");
  return JSON.parse(fileContent);
};

const detectVariantKind = (mutator) => {
  if (mutator === "TFTSetTutorial") {
    return "tutorial";
  }

  if (mutator.includes("_PAIRS")) {
    return "double-up";
  }

  if (mutator.includes("_PVEMODE")) {
    return "pve";
  }

  if (mutator.includes("_TURBO")) {
    return "turbo";
  }

  if (mutator.includes("Event") || mutator.includes("Carousel")) {
    return "event";
  }

  if (mutator.includes("MacaoMode")) {
    return "experimental";
  }

  return "standard";
};

const buildDisplayName = (baseName, variantKind) => {
  if (variantKind === "standard" || variantKind === "tutorial") {
    return baseName;
  }

  if (variantKind === "double-up") {
    return `${baseName} Double Up`;
  }

  if (variantKind === "pve") {
    return `${baseName} PvE`;
  }

  if (variantKind === "turbo") {
    return `${baseName} Turbo`;
  }

  if (variantKind === "event") {
    return `${baseName} Event`;
  }

  return `${baseName} Experimental`;
};

const classifyEntry = (entry, hint) => {
  const apiName = String(entry.apiName ?? "");
  const apiNameLower = apiName.toLowerCase();
  const name = cleanText(entry.name);
  const nameLower = name.toLowerCase();
  const iconLower = String(entry.icon ?? "").toLowerCase();
  const descLower = cleanText(entry.desc).toLowerCase();
  const tags = (entry.tags ?? []).map((tag) => String(tag));
  const tagsLower = tags.map((tag) => tag.toLowerCase());
  const associatedTraits = (entry.associatedTraits ?? []).map((trait) => String(trait));

  if (hint === "augment" || apiNameLower.includes("augment") || iconLower.includes("/augments/")) {
    return { kind: "augment", isGameplayRelevant: true };
  }

  if (apiNameLower.includes("quest") || nameLower.includes(" quest")) {
    return { kind: "quest", isGameplayRelevant: false };
  }

  if (
    apiNameLower.includes("championitem") ||
    /^([123])-star /.test(nameLower) ||
    /^([123]) star /.test(nameLower)
  ) {
    return { kind: "unit-grant", isGameplayRelevant: false };
  }

  if (
    apiNameLower.includes("encounter") ||
    apiNameLower.includes("armoryitem") ||
    nameLower.includes("radiant items")
  ) {
    return { kind: "encounter-reward", isGameplayRelevant: false };
  }

  if (
    apiNameLower.includes("consumable") ||
    tagsLower.includes("consumable") ||
    /(anvil|tome|chest|scissors)/i.test(name)
  ) {
    return { kind: "consumable", isGameplayRelevant: true };
  }

  if (tagsLower.includes("component")) {
    return { kind: "component", isGameplayRelevant: true };
  }

  if (
    associatedTraits.length > 0 ||
    nameLower.includes(" emblem") ||
    descLower.includes("gain an emblem")
  ) {
    return { kind: "emblem", isGameplayRelevant: true };
  }

  if (
    nameLower.includes("support") ||
    apiNameLower.includes("support") ||
    descLower.includes("support item")
  ) {
    return { kind: "support", isGameplayRelevant: true };
  }

  if (
    nameLower.includes("artifact") ||
    apiNameLower.includes("ornn") ||
    descLower.includes("artifact item")
  ) {
    return { kind: "artifact", isGameplayRelevant: true };
  }

  if (
    (Array.isArray(entry.composition) && entry.composition.length >= 2) ||
    EQUIPPABLE_NAME_HINTS.some((token) => nameLower.includes(token))
  ) {
    return { kind: "completed", isGameplayRelevant: true };
  }

  if (apiNameLower.includes("item")) {
    return { kind: "system", isGameplayRelevant: false };
  }

  return { kind: "other", isGameplayRelevant: false };
};

const normalizeChampion = (champion) => ({
  apiName: champion.apiName,
  name: cleanText(champion.name),
  cost: Number(champion.cost ?? 0),
  traits: (champion.traits ?? []).map((trait) => cleanText(trait)),
  role: champion.role ?? null,
  icon: normalizeIconPath(champion.icon),
  squareIcon: normalizeIconPath(champion.squareIcon),
  ability: champion.ability
    ? {
        name: cleanText(champion.ability.name),
        description: cleanText(champion.ability.desc)
      }
    : null,
  stats: {
    hp: champion.stats?.hp ?? null,
    damage: champion.stats?.damage ?? null,
    armor: champion.stats?.armor ?? null,
    magicResist: champion.stats?.magicResist ?? null,
    attackSpeed: champion.stats?.attackSpeed ?? null,
    mana: champion.stats?.mana ?? null,
    initialMana: champion.stats?.initialMana ?? null,
    range: champion.stats?.range ?? null
  }
});

const normalizeTrait = (trait) => ({
  apiName: trait.apiName,
  name: cleanText(trait.name),
  description: cleanText(trait.desc),
  icon: normalizeIconPath(trait.icon),
  breakpoints: (trait.effects ?? []).map((effect) => ({
    minUnits: Number(effect.minUnits ?? 0),
    maxUnits: Number(effect.maxUnits ?? 0),
    style: Number(effect.style ?? 0),
    variables: Object.fromEntries(
      Object.entries(effect.variables ?? {}).map(([key, value]) => [key, Number(value)])
    )
  }))
});

const normalizeCatalogEntry = (entry, hint) => {
  const classification = classifyEntry(entry, hint);

  return {
    apiName: entry.apiName,
    name: cleanText(entry.name),
    kind: classification.kind,
    description: cleanText(entry.desc),
    icon: normalizeIconPath(entry.icon),
    associatedTraits: (entry.associatedTraits ?? []).map((trait) => cleanText(trait)),
    composition: (entry.composition ?? []).map((part) => String(part)),
    tags: (entry.tags ?? []).map((tag) => String(tag)),
    unique: Boolean(entry.unique),
    isGameplayRelevant: classification.isGameplayRelevant
  };
};

const normalizeQueue = (queue) => {
  const normalizedName = cleanText(queue.name);
  const category = /double up/i.test(normalizedName)
    ? "double-up"
    : /ranked/i.test(normalizedName)
      ? "ranked"
      : /revival|festival of beasts|choncc|fortune|soul brawl|party/i.test(normalizedName)
        ? "event"
        : /hyper roll/i.test(normalizedName)
          ? "hyper-roll"
          : "standard";

  return {
    id: Number(queue.id),
    name: normalizedName,
    shortName: cleanText(queue.shortName),
    description: cleanText(queue.description),
    detailedDescription: cleanText(queue.detailedDescription),
    group: cleanText(queue.gameSelectModeGroup),
    category,
    isLikelyPublic: !PUBLIC_QUEUE_EXCLUSIONS.test(normalizedName)
  };
};

const pickPreferredKind = (entries) => {
  for (const preferredKind of ENTRY_KIND_PRIORITY) {
    const preferredEntry = entries.find((entry) => entry.kind === preferredKind);

    if (preferredEntry) {
      return preferredEntry;
    }
  }

  return entries[0];
};

const dedupeEntriesByName = (entries) => {
  const grouped = new Map();

  entries.forEach((entry) => {
    const key = entry.name.toLowerCase();
    const currentGroup = grouped.get(key) ?? [];
    currentGroup.push(entry);
    grouped.set(key, currentGroup);
  });

  return [...grouped.values()].map(pickPreferredKind);
};

const buildItemCounts = (entries) => {
  const counts = {};

  entries.forEach((entry) => {
    counts[entry.kind] = (counts[entry.kind] ?? 0) + 1;
  });

  return counts;
};

const resolveSetDisplayName = (setDataEntry, activeSetMetaByName) => {
  const exactMatch = activeSetMetaByName.get(setDataEntry.mutator);

  if (exactMatch?.plannerDisplayName) {
    return exactMatch.plannerDisplayName;
  }

  if (exactMatch?.displayName) {
    return exactMatch.displayName;
  }

  const sameNumberEntry = [...activeSetMetaByName.values()].find(
    (entry) => entry.setNumber === setDataEntry.number
  );

  return sameNumberEntry?.plannerDisplayName ?? sameNumberEntry?.displayName ?? cleanText(setDataEntry.name);
};

const resolveSetNumber = (mutator) => {
  const match = String(mutator).match(/TFTSet(\d+)/i);
  return match ? Number(match[1]) : null;
};

const normalizeActiveSetMeta = (setMeta) => ({
  mutator: String(setMeta.SetName),
  displayName: cleanText(setMeta.SetDisplayName),
  plannerDisplayName: setMeta.SetTeamPlannerData?.TranslatedSetHeaderName
    ? cleanText(setMeta.SetTeamPlannerData.TranslatedSetHeaderName)
    : null,
  setNumber: resolveSetNumber(setMeta.SetName)
});

const buildSetCatalog = (rawCatalog, activeSetMetaByName, selectedMutators) => {
  const itemIndex = new Map(
    (rawCatalog.items ?? []).filter(Boolean).map((item) => [String(item.apiName), item])
  );

  return (rawCatalog.setData ?? [])
    .filter((setDataEntry) => selectedMutators.has(setDataEntry.mutator))
    .map((setDataEntry) => {
      const variantKind = detectVariantKind(setDataEntry.mutator);
      const baseName = resolveSetDisplayName(setDataEntry, activeSetMetaByName);
      const items = dedupeEntriesByName(
        (setDataEntry.items ?? [])
          .map((entryId) => itemIndex.get(String(entryId)))
          .filter(Boolean)
          .map((entry) => normalizeCatalogEntry(entry, "item"))
      );

      const augments = dedupeEntriesByName(
        (setDataEntry.augments ?? [])
          .map((entryId) => itemIndex.get(String(entryId)))
          .filter(Boolean)
          .map((entry) => normalizeCatalogEntry(entry, "augment"))
      );

      const gameplayItems = items.filter((entry) => entry.isGameplayRelevant);

      return {
        setNumber: Number(setDataEntry.number ?? 0),
        mutator: String(setDataEntry.mutator),
        baseName,
        displayName: buildDisplayName(baseName, variantKind),
        variantKind,
        status: activeSetMetaByName.has(setDataEntry.mutator) ? "client-active" : "historical",
        activeInClient: activeSetMetaByName.has(setDataEntry.mutator),
        liveModeIds: [],
        counts: {
          champions: (setDataEntry.champions ?? []).filter(
            (champion) => champion && Number(champion.cost ?? 99) <= 5
          ).length,
          traits: (setDataEntry.traits ?? []).length,
          augments: augments.length,
          rawItemEntries: items.length,
          gameplayItems: gameplayItems.length,
          itemsByKind: buildItemCounts(items)
        },
        champions: (setDataEntry.champions ?? [])
          .filter((champion) => champion && Number(champion.cost ?? 99) <= 5)
          .map(normalizeChampion),
        traits: (setDataEntry.traits ?? []).map(normalizeTrait),
        augments,
        items
      };
    })
    .sort((left, right) => {
      if (left.setNumber !== right.setNumber) {
        return right.setNumber - left.setNumber;
      }

      return left.displayName.localeCompare(right.displayName);
    });
};

const main = async () => {
  const [rawCatalog, rawSetMeta, rawQueues, liveModeSeeds] = await Promise.all([
    loadJson(SOURCE_INPUTS.communityDragon),
    loadJson(SOURCE_INPUTS.tftSets),
    loadJson(SOURCE_INPUTS.queues),
    loadLiveModeSeeds()
  ]);

  const activeSetMeta = (rawSetMeta?.LCTFTModeData?.mActiveSets ?? []).map(normalizeActiveSetMeta);
  const activeSetMetaByName = new Map(activeSetMeta.map((entry) => [entry.mutator, entry]));
  const selectedMutators = new Set([
    ...activeSetMeta.map((entry) => entry.mutator),
    ...liveModeSeeds.map((entry) => entry.primaryMutator)
  ]);

  const queues = rawQueues
    .filter(
      (queue) =>
        queue.gameSelectModeGroup === "kTeamfightTactics" ||
        /teamfight tactics|tft/i.test(
          `${queue.name ?? ""} ${queue.shortName ?? ""} ${queue.description ?? ""}`
        )
    )
    .map(normalizeQueue)
    .sort((left, right) => left.id - right.id);

  const queueIndex = new Map(queues.map((queue) => [queue.id, queue]));
  const sets = buildSetCatalog(rawCatalog, activeSetMetaByName, selectedMutators);
  const setIndex = new Map(sets.map((setDataEntry) => [setDataEntry.mutator, setDataEntry]));

  const liveModes = liveModeSeeds.map((seed) => {
    const linkedSet = setIndex.get(seed.primaryMutator);
    const queueLabels = [...new Set(
      (seed.queueIds ?? [])
      .map((queueId) => queueIndex.get(queueId))
      .filter(Boolean)
      .map((queue) => queue.name)
    )];

    return {
      ...seed,
      queueLabels,
      setDisplayName: linkedSet?.baseName ?? seed.setDisplayName
    };
  });

  liveModes.forEach((mode) => {
    const linkedSet = setIndex.get(mode.primaryMutator);

    if (!linkedSet) {
      return;
    }

    linkedSet.liveModeIds.push(mode.id);
    linkedSet.status =
      mode.mutatorConfidence === "confirmed" ? "confirmed-live" : "inferred-live";

    if (linkedSet.variantKind === "standard" && mode.variantKind !== "standard") {
      linkedSet.variantKind = mode.variantKind;
      linkedSet.displayName = buildDisplayName(linkedSet.baseName, mode.variantKind);
    }
  });

  const featuredSets = sets
    .filter((setDataEntry) => setDataEntry.activeInClient || setDataEntry.liveModeIds.length > 0)
    .sort((left, right) => {
      if (left.status !== right.status) {
        return STATUS_ORDER[left.status] - STATUS_ORDER[right.status];
      }

      return right.setNumber - left.setNumber;
    });

  const sources = [
    {
      label: "CommunityDragon gameplay catalog",
      url: CANONICAL_SOURCE_URLS.communityDragon
    },
    {
      label: "CommunityDragon active TFT sets",
      url: CANONICAL_SOURCE_URLS.tftSets
    },
    {
      label: "CommunityDragon queue catalog",
      url: CANONICAL_SOURCE_URLS.queues
    }
  ];

  const summary = {
    generatedAt: new Date().toISOString(),
    currentDate: new Date().toISOString().slice(0, 10),
    sources,
    clientActiveSets: activeSetMeta.map((entry) => ({
      mutator: entry.mutator,
      displayName: entry.displayName,
      plannerDisplayName: entry.plannerDisplayName
    })),
    liveModes,
    featuredSets: featuredSets.map((setDataEntry) => ({
      setNumber: setDataEntry.setNumber,
      mutator: setDataEntry.mutator,
      baseName: setDataEntry.baseName,
      displayName: setDataEntry.displayName,
      variantKind: setDataEntry.variantKind,
      status: setDataEntry.status,
      activeInClient: setDataEntry.activeInClient,
      liveModeIds: [...setDataEntry.liveModeIds],
      counts: setDataEntry.counts
    })),
    queueCatalogSize: queues.length
  };

  const snapshot = {
    ...summary,
    queues,
    sets
  };

  const runtimeMutators = new Set(liveModes.map((mode) => mode.primaryMutator));

  const runtimeCatalog = {
    generatedAt: summary.generatedAt,
    currentDate: summary.currentDate,
    liveModes,
    sets: featuredSets.filter((setDataEntry) => runtimeMutators.has(setDataEntry.mutator)).map((setDataEntry) => ({
      setNumber: setDataEntry.setNumber,
      mutator: setDataEntry.mutator,
      baseName: setDataEntry.baseName,
      displayName: setDataEntry.displayName,
      variantKind: setDataEntry.variantKind,
      status: setDataEntry.status,
      activeInClient: setDataEntry.activeInClient,
      liveModeIds: setDataEntry.liveModeIds,
      counts: setDataEntry.counts,
      champions: setDataEntry.champions.map((champion) => ({
        apiName: champion.apiName,
        name: champion.name,
        cost: champion.cost,
        traits: champion.traits,
        role: champion.role,
        icon: champion.icon,
        squareIcon: champion.squareIcon,
        ability: null,
        stats: {
          hp: null,
          damage: null,
          armor: null,
          magicResist: null,
          attackSpeed: null,
          mana: null,
          initialMana: null,
          range: null
        }
      })),
      traits: setDataEntry.traits.map((trait) => ({
        apiName: trait.apiName,
        name: trait.name,
        description: "",
        icon: trait.icon,
        breakpoints: []
      })),
      items: setDataEntry.items
        .filter((entry) => entry.isGameplayRelevant)
        .map((entry) => ({
          apiName: entry.apiName,
          name: entry.name,
          kind: entry.kind,
          description: entry.description,
          icon: entry.icon,
          associatedTraits: entry.associatedTraits,
          composition: entry.composition,
          tags: entry.tags,
          unique: entry.unique,
          isGameplayRelevant: entry.isGameplayRelevant
        })),
      augments: setDataEntry.augments.map((entry) => ({
        apiName: entry.apiName,
        name: entry.name,
        kind: entry.kind,
        description: entry.description,
        icon: entry.icon,
        associatedTraits: entry.associatedTraits,
        composition: entry.composition,
        tags: entry.tags,
        unique: entry.unique,
        isGameplayRelevant: entry.isGameplayRelevant
      }))
    }))
  };

  await mkdir(path.dirname(FULL_OUTPUT_PATH), { recursive: true });
  await mkdir(path.dirname(SUMMARY_OUTPUT_PATH), { recursive: true });
  await mkdir(path.dirname(RUNTIME_OUTPUT_PATH), { recursive: true });
  await writeFile(FULL_OUTPUT_PATH, JSON.stringify(snapshot, null, 2), "utf8");
  await writeFile(SUMMARY_OUTPUT_PATH, JSON.stringify(summary, null, 2), "utf8");
  await writeFile(RUNTIME_OUTPUT_PATH, JSON.stringify(runtimeCatalog, null, 2), "utf8");

  console.log(
    JSON.stringify(
      {
        output: FULL_OUTPUT_PATH,
        summary: SUMMARY_OUTPUT_PATH,
        runtime: RUNTIME_OUTPUT_PATH,
        liveModes: liveModes.length,
        featuredSets: featuredSets.length,
        queues: queues.length
      },
      null,
      2
    )
  );
};

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
