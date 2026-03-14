export const parseCommaSeparatedList = (value: string) =>
  value
    .split(/[\n,]+/)
    .map((entry) => entry.trim())
    .filter(Boolean);

export const toTextareaValue = (values: string[]) => values.join(", ");
