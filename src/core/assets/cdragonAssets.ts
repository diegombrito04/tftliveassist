const RAW_CDRAGON_BASE = "https://raw.communitydragon.org/latest";

const dedupe = (values: string[]) => [...new Set(values.filter(Boolean))];

const normalizeAssetPath = (value: string) =>
  value
    .trim()
    .replace(/\\/g, "/")
    .replace(/^\/+/, "")
    .toLowerCase();

const withPngExtension = (value: string) => value.replace(/\.(tex|dds|troybin)$/i, ".png");

const expandCatalogPath = (value: string) => {
  if (value.startsWith("plugins/") || value.startsWith("game/")) {
    return [value];
  }

  return [`plugins/rcp-be-lol-game-data/global/default/${value}`, `game/${value}`];
};

export function getCdragonAssetCandidates(assetPath: string | null | undefined) {
  if (!assetPath) {
    return [];
  }

  if (/^https?:\/\//i.test(assetPath)) {
    return [assetPath];
  }

  const normalized = normalizeAssetPath(assetPath);
  const pngVersion = withPngExtension(normalized);
  const originalPaths = normalized !== pngVersion ? expandCatalogPath(normalized) : [];

  const basePaths = dedupe([
    ...expandCatalogPath(pngVersion),
    ...originalPaths
  ]);

  return dedupe(basePaths.map((path) => `${RAW_CDRAGON_BASE}/${path}`));
}

export function getPrimaryCdragonAssetUrl(assetPath: string | null | undefined) {
  return getCdragonAssetCandidates(assetPath)[0] ?? null;
}
