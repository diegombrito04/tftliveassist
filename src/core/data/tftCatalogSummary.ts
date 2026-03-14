import rawSummary from "./generated/tftCatalogSummary.json";
import type { TftCatalogSummary } from "../types/catalog";

export const tftCatalogSummary = rawSummary as TftCatalogSummary;

export const liveModeSummaries = tftCatalogSummary.liveModes;

export const featuredSetSummaries = tftCatalogSummary.featuredSets;
