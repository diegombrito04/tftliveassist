export type RiotPlatform =
  | "BR1"
  | "EUN1"
  | "EUW1"
  | "JP1"
  | "KR"
  | "LA1"
  | "LA2"
  | "NA1"
  | "OC1"
  | "PH2"
  | "RU"
  | "SG2"
  | "TH2"
  | "TR1"
  | "TW2"
  | "VN2";

export type RiotRegionalRouting = "AMERICAS" | "ASIA" | "EUROPE";

export type RiotAccessMode = "local-profile" | "rso-future";

export interface RiotProfileConnection {
  isConnected: boolean;
  accessMode: RiotAccessMode;
  gameName: string;
  tagLine: string;
  platform: RiotPlatform;
  regionalRouting: RiotRegionalRouting;
  puuid: string | null;
  lastResolvedAt: string | null;
}
