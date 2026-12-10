export const MAX_ITEM_NAME_LENGTH = 256;

export type ValidationResult<T> =
  { ok: true; value: T } | { ok: false; error: string };

export function parseItemName(value: unknown): ValidationResult<string> {
  if (typeof value !== "string") {
    return { ok: false, error: "Item name must be provided" };
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { ok: false, error: "Item name cannot be empty" };
  }

  if (trimmed.length > MAX_ITEM_NAME_LENGTH) {
    return {
      ok: false,
      error: `Item name must be at most ${MAX_ITEM_NAME_LENGTH} characters`,
    };
  }

  return { ok: true, value: trimmed };
}

export function parseItemId(value: unknown): ValidationResult<string> {
  if (typeof value !== "string" || value.trim().length === 0) {
    return { ok: false, error: "Invalid item ID" };
  }

  return { ok: true, value: value.trim() };
}

export function parseItemIds(value: unknown): ValidationResult<string[]> {
  if (!Array.isArray(value)) {
    return { ok: false, error: "Invalid item IDs" };
  }

  const ids: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string" || entry.trim().length === 0) {
      return { ok: false, error: "Invalid item ID in list" };
    }
    ids.push(entry.trim());
  }

  return { ok: true, value: ids };
}

export function isUniqueConstraintError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }

  const record = error as { code?: unknown; cause?: unknown };
  if (record.code === "23505") {
    return true;
  }

  if (typeof record.cause === "object" && record.cause !== null) {
    return (record.cause as { code?: unknown }).code === "23505";
  }

  return false;
}
