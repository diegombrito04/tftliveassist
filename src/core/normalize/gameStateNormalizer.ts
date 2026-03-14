import type {
  NormalizedCapturedGameState,
  NormalizedGameStateField,
  RawCapturedGameState
} from "../types/capture";

const normalizeText = (value: string) =>
  value
    .trim()
    .replace(/\s+/g, " ");

const toNumberField = (
  value: string | undefined,
  confidence: number | undefined
): NormalizedGameStateField<number> | undefined => {
  if (!value) {
    return undefined;
  }

  const numericValue = Number.parseInt(value.replace(/[^\d-]/g, ""), 10);

  if (Number.isNaN(numericValue)) {
    return undefined;
  }

  return {
    value: numericValue,
    confidence: confidence ?? 0,
    source: "ocr"
  };
};

const toTextField = (
  value: string | undefined,
  confidence: number | undefined
): NormalizedGameStateField<string> | undefined => {
  if (!value) {
    return undefined;
  }

  return {
    value: normalizeText(value),
    confidence: confidence ?? 0,
    source: "ocr"
  };
};

const normalizeTextList = (
  fields: Array<{ value: string; confidence: number }>
): Array<NormalizedGameStateField<string>> =>
  fields
    .map((field) => ({
      value: normalizeText(field.value),
      confidence: field.confidence,
      source: "ocr" as const
    }))
    .filter((field) => field.value.length > 0);

export const normalizeCapturedGameState = (
  rawCapture: RawCapturedGameState
): NormalizedCapturedGameState => {
  return {
    capturedAt: rawCapture.capturedAt,
    fields: {
      stage: toTextField(rawCapture.fields.stage?.value, rawCapture.fields.stage?.confidence),
      round: toTextField(rawCapture.fields.round?.value, rawCapture.fields.round?.confidence),
      gold: toNumberField(rawCapture.fields.gold?.value, rawCapture.fields.gold?.confidence),
      hp: toNumberField(rawCapture.fields.hp?.value, rawCapture.fields.hp?.confidence),
      level: toNumberField(rawCapture.fields.level?.value, rawCapture.fields.level?.confidence),
      streak: toNumberField(rawCapture.fields.streak?.value, rawCapture.fields.streak?.confidence)
    },
    board: normalizeTextList(rawCapture.boardUnits),
    bench: normalizeTextList(rawCapture.benchUnits),
    shop: normalizeTextList(rawCapture.shopUnits),
    itemComponents: normalizeTextList(rawCapture.itemComponents),
    completedItems: normalizeTextList(rawCapture.completedItems),
    augments: normalizeTextList(rawCapture.augments)
  };
};
