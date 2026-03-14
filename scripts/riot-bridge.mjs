import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { URL } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.RIOT_BRIDGE_PORT || 47831);
const RIOT_API_KEY = process.env.RIOT_API_KEY;
const SAMPLE_CACHE_TTL_MS = 1000 * 60 * 20;

const runtimeCatalog = JSON.parse(
  await readFile(join(__dirname, "../src/core/data/generated/tftRuntimeCatalog.json"), "utf8")
);

const platformHosts = {
  BR1: "br1.api.riotgames.com",
  EUN1: "eun1.api.riotgames.com",
  EUW1: "euw1.api.riotgames.com",
  JP1: "jp1.api.riotgames.com",
  KR: "kr.api.riotgames.com",
  LA1: "la1.api.riotgames.com",
  LA2: "la2.api.riotgames.com",
  NA1: "na1.api.riotgames.com",
  OC1: "oc1.api.riotgames.com",
  PH2: "ph2.api.riotgames.com",
  RU: "ru.api.riotgames.com",
  SG2: "sg2.api.riotgames.com",
  TH2: "th2.api.riotgames.com",
  TR1: "tr1.api.riotgames.com",
  TW2: "tw2.api.riotgames.com",
  VN2: "vn2.api.riotgames.com"
};

const regionalHosts = {
  AMERICAS: "americas.api.riotgames.com",
  ASIA: "asia.api.riotgames.com",
  EUROPE: "europe.api.riotgames.com"
};

const normalizeToken = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const modeById = new Map(runtimeCatalog.liveModes.map((mode) => [mode.id, mode]));
const setByMutator = new Map(runtimeCatalog.sets.map((setData) => [setData.mutator, setData]));
const sampleCache = new Map();

const sendJson = (response, statusCode, payload) => {
  response.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type"
  });
  response.end(JSON.stringify(payload));
};

const riotFetch = async (url) => {
  const response = await fetch(url, {
    headers: {
      "X-Riot-Token": RIOT_API_KEY
    }
  });

  if (response.status === 404) {
    return {
      ok: false,
      status: 404,
      payload: null
    };
  }

  if (!response.ok) {
    const text = await response.text().catch(() => "");
    throw new Error(`Riot API error ${response.status}: ${text || response.statusText}`);
  }

  return {
    ok: true,
    status: response.status,
    payload: await response.json()
  };
};

const resolveAccountByRiotId = async ({ gameName, tagLine, region }) => {
  const host = regionalHosts[region];
  const url = `https://${host}/riot/account/v1/accounts/by-riot-id/${encodeURIComponent(gameName)}/${encodeURIComponent(tagLine)}`;
  return riotFetch(url);
};

const getCurrentTftGameByPuuid = async ({ platform, puuid }) => {
  const host = platformHosts[platform];
  const url = `https://${host}/tft/spectator/v5/active-games/by-puuid/${encodeURIComponent(puuid)}`;
  return riotFetch(url);
};

const getMatchIdsByPuuid = async ({ region, puuid, start = 0, count = 20 }) => {
  const host = regionalHosts[region];
  const url = `https://${host}/tft/match/v1/matches/by-puuid/${encodeURIComponent(puuid)}/ids?start=${start}&count=${count}`;
  return riotFetch(url);
};

const getMatchById = async ({ region, matchId }) => {
  const host = regionalHosts[region];
  const url = `https://${host}/tft/match/v1/matches/${encodeURIComponent(matchId)}`;
  return riotFetch(url);
};

const getLeagueEntries = async ({ platform, tier, queue = "RANKED_TFT" }) => {
  const host = platformHosts[platform];
  const url = `https://${host}/tft/league/v1/${tier}?queue=${encodeURIComponent(queue)}`;
  return riotFetch(url);
};

const getSummonerById = async ({ platform, summonerId }) => {
  const host = platformHosts[platform];
  const url = `https://${host}/tft/summoner/v1/summoners/${encodeURIComponent(summonerId)}`;
  return riotFetch(url);
};

const buildGameSummary = (platform, payload) => ({
  gameId: payload?.gameId ? String(payload.gameId) : null,
  queueId: Number.isFinite(payload?.gameQueueConfigId) ? payload.gameQueueConfigId : null,
  gameLengthSeconds: Number.isFinite(payload?.gameLength) ? payload.gameLength : null,
  gameStartTime: Number.isFinite(payload?.gameStartTime) ? payload.gameStartTime : null,
  participantCount: Array.isArray(payload?.participants) ? payload.participants.length : 0,
  platform
});

const getSetContextForMode = (modeId) => {
  const mode = modeById.get(modeId);

  if (!mode) {
    return null;
  }

  const setData = setByMutator.get(mode.primaryMutator);

  if (!setData) {
    return null;
  }

  const championMap = new Map();
  const traitMap = new Map();
  const augmentMap = new Map();
  const itemMap = new Map();

  setData.champions.forEach((champion) => {
    championMap.set(normalizeToken(champion.apiName), champion.name);
    championMap.set(normalizeToken(champion.name), champion.name);
    championMap.set(normalizeToken(champion.apiName.replace(/^TFT\d+_/, "")), champion.name);
  });

  setData.traits.forEach((trait) => {
    traitMap.set(normalizeToken(trait.apiName), trait.name);
    traitMap.set(normalizeToken(trait.name), trait.name);
    traitMap.set(normalizeToken(trait.apiName.replace(/^TFT\d+_/, "")), trait.name);
  });

  setData.augments.forEach((augment) => {
    augmentMap.set(normalizeToken(augment.apiName), augment.name);
    augmentMap.set(normalizeToken(augment.name), augment.name);
  });

  setData.items.forEach((item) => {
    itemMap.set(normalizeToken(item.apiName), item.name);
    itemMap.set(normalizeToken(item.name), item.name);
  });

  return {
    mode,
    championMap,
    traitMap,
    augmentMap,
    itemMap
  };
};

const normalizeChampionName = (context, rawValue) =>
  context.championMap.get(normalizeToken(rawValue)) ?? String(rawValue || "").replace(/^TFT\d+_/, "").replace(/_/g, " ").trim();

const normalizeTraitName = (context, rawValue) =>
  context.traitMap.get(normalizeToken(rawValue)) ?? String(rawValue || "").replace(/^TFT\d+_/, "").replace(/_/g, " ").trim();

const normalizeAugmentName = (context, rawValue) =>
  context.augmentMap.get(normalizeToken(rawValue)) ?? String(rawValue || "").replace(/^TFT\d+_/, "").replace(/_/g, " ").trim();

const normalizeItemName = (context, rawValue) =>
  context.itemMap.get(normalizeToken(rawValue)) ?? String(rawValue || "").replace(/^TFT\d+_/, "").replace(/_/g, " ").trim();

const normalizeParticipant = (context, participant) => ({
  puuid: participant?.puuid || "",
  placement: Number.isFinite(participant?.placement) ? participant.placement : 8,
  level: Number.isFinite(participant?.level) ? participant.level : 0,
  augments: Array.isArray(participant?.augments)
    ? participant.augments.map((augment) => normalizeAugmentName(context, augment)).filter(Boolean)
    : [],
  traits: Array.isArray(participant?.traits)
    ? participant.traits
        .filter((trait) => Number(trait?.style ?? 0) > 0 || Number(trait?.num_units ?? 0) > 0)
        .map((trait) => normalizeTraitName(context, trait?.name))
        .filter(Boolean)
    : [],
  units: Array.isArray(participant?.units)
    ? participant.units
        .map((unit) => normalizeChampionName(context, unit?.character_id || unit?.name))
        .filter(Boolean)
    : [],
  items: Array.isArray(participant?.units)
    ? participant.units
        .flatMap((unit) =>
          Array.isArray(unit?.itemNames)
            ? unit.itemNames
            : Array.isArray(unit?.items)
              ? unit.items
              : []
        )
        .map((item) => normalizeItemName(context, item))
        .filter(Boolean)
    : []
});

const normalizeMatchPayload = (context, payload) => ({
  matchId: payload?.metadata?.match_id || "",
  queueId: Number.isFinite(payload?.info?.queue_id) ? payload.info.queue_id : null,
  gameVersion: typeof payload?.info?.game_version === "string" ? payload.info.game_version : null,
  participants: Array.isArray(payload?.info?.participants)
    ? payload.info.participants.map((participant) => normalizeParticipant(context, participant)).filter((participant) => participant.units.length > 0)
    : []
});

const readCachedSample = (cacheKey) => {
  const cachedEntry = sampleCache.get(cacheKey);

  if (!cachedEntry) {
    return null;
  }

  if (Date.now() - cachedEntry.cachedAt > SAMPLE_CACHE_TTL_MS) {
    sampleCache.delete(cacheKey);
    return null;
  }

  return cachedEntry.payload;
};

const writeCachedSample = (cacheKey, payload) => {
  sampleCache.set(cacheKey, {
    cachedAt: Date.now(),
    payload
  });
};

const collectPersonalRecentSample = async ({
  account,
  region,
  modeContext,
  matchCount
}) => {
  const idsResult = await getMatchIdsByPuuid({
    region,
    puuid: account.puuid,
    count: Math.max(matchCount * 2, matchCount)
  });

  if (!idsResult.ok || !Array.isArray(idsResult.payload)) {
    return [];
  }

  const matches = [];

  for (const matchId of idsResult.payload) {
    if (matches.length >= matchCount) {
      break;
    }

    const matchResult = await getMatchById({
      region,
      matchId
    });

    if (!matchResult.ok || !matchResult.payload) {
      continue;
    }

    const normalizedMatch = normalizeMatchPayload(modeContext, matchResult.payload);

    if (
      normalizedMatch.queueId !== null &&
      modeContext.mode.queueIds.length > 0 &&
      !modeContext.mode.queueIds.includes(normalizedMatch.queueId)
    ) {
      continue;
    }

    matches.push(normalizedMatch);
  }

  return matches;
};

const collectLadderSample = async ({
  platform,
  region,
  modeId,
  modeContext,
  playerLimit,
  matchesPerPlayer
}) => {
  if (modeId !== "standard-ranked") {
    return [];
  }

  const tiers = ["challenger", "grandmaster", "master"];
  const playerPool = [];

  for (const tier of tiers) {
    const leagueResult = await getLeagueEntries({
      platform,
      tier
    });

    if (!leagueResult.ok || !leagueResult.payload) {
      continue;
    }

    const entries = Array.isArray(leagueResult.payload.entries) ? leagueResult.payload.entries : [];

    for (const entry of entries) {
      if (playerPool.length >= playerLimit) {
        break;
      }

      if (entry.puuid) {
        playerPool.push(entry.puuid);
        continue;
      }

      if (entry.summonerId) {
        const summonerResult = await getSummonerById({
          platform,
          summonerId: entry.summonerId
        });

        if (summonerResult.ok && summonerResult.payload?.puuid) {
          playerPool.push(summonerResult.payload.puuid);
        }
      }
    }

    if (playerPool.length >= playerLimit) {
      break;
    }
  }

  const uniquePlayers = [...new Set(playerPool)].slice(0, playerLimit);
  const uniqueMatchIds = new Set();

  for (const puuid of uniquePlayers) {
    const idsResult = await getMatchIdsByPuuid({
      region,
      puuid,
      count: Math.max(matchesPerPlayer * 2, matchesPerPlayer)
    });

    if (!idsResult.ok || !Array.isArray(idsResult.payload)) {
      continue;
    }

    idsResult.payload.slice(0, matchesPerPlayer * 2).forEach((matchId) => {
      uniqueMatchIds.add(matchId);
    });
  }

  const matches = [];

  for (const matchId of uniqueMatchIds) {
    const matchResult = await getMatchById({
      region,
      matchId
    });

    if (!matchResult.ok || !matchResult.payload) {
      continue;
    }

    const normalizedMatch = normalizeMatchPayload(modeContext, matchResult.payload);

    if (
      normalizedMatch.queueId !== null &&
      modeContext.mode.queueIds.length > 0 &&
      !modeContext.mode.queueIds.includes(normalizedMatch.queueId)
    ) {
      continue;
    }

    matches.push(normalizedMatch);
  }

  return matches;
};

const buildStatsSampleResponse = ({ modeId, source, matches }) => ({
  generatedAt: new Date().toISOString(),
  modeId,
  source,
  sampleMatches: matches.length,
  samplePlayers: matches.reduce((total, match) => total + match.participants.length, 0),
  matches
});

const server = createServer(async (request, response) => {
  if (request.method === "OPTIONS") {
    response.writeHead(204, {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET,OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    });
    response.end();
    return;
  }

  const url = new URL(request.url || "/", `http://127.0.0.1:${PORT}`);

  if (url.pathname === "/health") {
    sendJson(response, 200, {
      ok: true,
      configured: Boolean(RIOT_API_KEY),
      timestamp: new Date().toISOString()
    });
    return;
  }

  if (!RIOT_API_KEY) {
    sendJson(response, 500, {
      error:
        "RIOT_API_KEY is missing. Export your Riot API key before starting the local bridge."
    });
    return;
  }

  if (url.pathname === "/api/tft/live-status" && request.method === "GET") {
    const gameName = url.searchParams.get("gameName")?.trim();
    const tagLine = url.searchParams.get("tagLine")?.trim();
    const platform = url.searchParams.get("platform")?.trim();
    const region = url.searchParams.get("region")?.trim();

    if (!gameName || !tagLine || !platform || !region) {
      sendJson(response, 400, {
        error: "gameName, tagLine, platform, and region are required."
      });
      return;
    }

    try {
      const accountResult = await resolveAccountByRiotId({
        gameName,
        tagLine,
        platform,
        region
      });

      if (!accountResult.ok || !accountResult.payload?.puuid) {
        sendJson(response, 404, {
          error: "Could not resolve Riot account from the supplied Riot ID."
        });
        return;
      }

      const account = {
        puuid: accountResult.payload.puuid,
        gameName: accountResult.payload.gameName || gameName,
        tagLine: accountResult.payload.tagLine || tagLine,
        platform,
        regionalRouting: region,
        resolvedAt: new Date().toISOString()
      };

      const spectatorResult = await getCurrentTftGameByPuuid({
        platform,
        puuid: account.puuid
      });

      if (!spectatorResult.ok) {
        sendJson(response, 200, {
          checkedAt: new Date().toISOString(),
          status: "not-in-game",
          account,
          game: null
        });
        return;
      }

      sendJson(response, 200, {
        checkedAt: new Date().toISOString(),
        status: "in-game",
        account,
        game: buildGameSummary(platform, spectatorResult.payload)
      });
      return;
    } catch (error) {
      sendJson(response, 500, {
        error: error instanceof Error ? error.message : "Unexpected bridge error."
      });
      return;
    }
  }

  if (url.pathname === "/api/tft/stats/sample" && request.method === "GET") {
    const gameName = url.searchParams.get("gameName")?.trim();
    const tagLine = url.searchParams.get("tagLine")?.trim();
    const platform = url.searchParams.get("platform")?.trim();
    const region = url.searchParams.get("region")?.trim();
    const modeId = url.searchParams.get("modeId")?.trim();
    const strategy = url.searchParams.get("strategy")?.trim() || "riot-personal";
    const matchCount = Math.min(Math.max(Number(url.searchParams.get("matchCount") || 24), 4), 40);
    const playerLimit = Math.min(Math.max(Number(url.searchParams.get("playerLimit") || 10), 4), 16);
    const matchesPerPlayer = Math.min(Math.max(Number(url.searchParams.get("matchesPerPlayer") || 3), 1), 6);

    if (!gameName || !tagLine || !platform || !region || !modeId) {
      sendJson(response, 400, {
        error: "gameName, tagLine, platform, region and modeId are required."
      });
      return;
    }

    const modeContext = getSetContextForMode(modeId);

    if (!modeContext) {
      sendJson(response, 400, {
        error: "Unknown TFT mode."
      });
      return;
    }

    const cacheKey = [
      strategy,
      platform,
      region,
      modeId,
      gameName.toLowerCase(),
      tagLine.toLowerCase(),
      matchCount,
      playerLimit,
      matchesPerPlayer
    ].join(":");
    const cachedSample = readCachedSample(cacheKey);

    if (cachedSample) {
      sendJson(response, 200, cachedSample);
      return;
    }

    try {
      const accountResult = await resolveAccountByRiotId({
        gameName,
        tagLine,
        region
      });

      if (!accountResult.ok || !accountResult.payload?.puuid) {
        sendJson(response, 404, {
          error: "Could not resolve Riot account from the supplied Riot ID."
        });
        return;
      }

      const account = {
        puuid: accountResult.payload.puuid,
        gameName: accountResult.payload.gameName || gameName,
        tagLine: accountResult.payload.tagLine || tagLine,
        platform,
        regionalRouting: region,
        resolvedAt: new Date().toISOString()
      };

      const matches =
        strategy === "riot-ladder-sample"
          ? await collectLadderSample({
              platform,
              region,
              modeId,
              modeContext,
              playerLimit,
              matchesPerPlayer
            })
          : await collectPersonalRecentSample({
              account,
              region,
              modeContext,
              matchCount
            });

      const payload = buildStatsSampleResponse({
        modeId,
        source: strategy === "riot-ladder-sample" ? "riot-ladder-sample" : "riot-personal",
        matches
      });

      writeCachedSample(cacheKey, payload);
      sendJson(response, 200, payload);
      return;
    } catch (error) {
      sendJson(response, 500, {
        error: error instanceof Error ? error.message : "Unexpected stats bridge error."
      });
      return;
    }
  }

  sendJson(response, 404, {
    error: "Not found"
  });
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`Riot bridge listening on http://127.0.0.1:${PORT}`);
});
