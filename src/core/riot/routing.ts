import type { RiotPlatform, RiotRegionalRouting } from "../types/riot";

export const PLATFORM_TO_REGION: Record<RiotPlatform, RiotRegionalRouting> = {
  BR1: "AMERICAS",
  EUN1: "EUROPE",
  EUW1: "EUROPE",
  JP1: "ASIA",
  KR: "ASIA",
  LA1: "AMERICAS",
  LA2: "AMERICAS",
  NA1: "AMERICAS",
  OC1: "ASIA",
  PH2: "ASIA",
  RU: "EUROPE",
  SG2: "ASIA",
  TH2: "ASIA",
  TR1: "EUROPE",
  TW2: "ASIA",
  VN2: "ASIA"
};

export const PLATFORM_HOSTS: Record<RiotPlatform, string> = {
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

export const REGIONAL_HOSTS: Record<RiotRegionalRouting, string> = {
  AMERICAS: "americas.api.riotgames.com",
  ASIA: "asia.api.riotgames.com",
  EUROPE: "europe.api.riotgames.com"
};

export const platformOptions: Array<{ value: RiotPlatform; label: string }> = [
  { value: "NA1", label: "North America" },
  { value: "EUW1", label: "Europe West" },
  { value: "EUN1", label: "Europe Nordic & East" },
  { value: "BR1", label: "Brazil" },
  { value: "LA1", label: "Latin America North" },
  { value: "LA2", label: "Latin America South" },
  { value: "KR", label: "Korea" },
  { value: "JP1", label: "Japan" },
  { value: "OC1", label: "Oceania" },
  { value: "RU", label: "Russia" },
  { value: "TR1", label: "Turkey" },
  { value: "PH2", label: "Philippines" },
  { value: "SG2", label: "Singapore" },
  { value: "TH2", label: "Thailand" },
  { value: "TW2", label: "Taiwan" },
  { value: "VN2", label: "Vietnam" }
];

export const getRegionalRouting = (platform: RiotPlatform): RiotRegionalRouting =>
  PLATFORM_TO_REGION[platform];

export const getPlatformHost = (platform: RiotPlatform) => PLATFORM_HOSTS[platform];

export const getRegionalHost = (routing: RiotRegionalRouting) => REGIONAL_HOSTS[routing];

export const formatRiotId = (gameName: string, tagLine: string) =>
  gameName && tagLine ? `${gameName}#${tagLine}` : gameName || "";
