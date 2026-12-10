export interface ComboboxOptionItem {
  id: string;
  name: string;
}

export function filterComboboxOptions<T extends ComboboxOptionItem>(
  options: T[],
  query: string,
): { filtered: T[]; hasExactMatch: boolean } {
  const normalizedQuery = query.trim().toLowerCase();

  if (normalizedQuery.length === 0) {
    return { filtered: options, hasExactMatch: false };
  }

  const matched = options.filter((option) =>
    option.name.toLowerCase().includes(normalizedQuery),
  );

  const rank = (name: string): number => {
    const lower = name.toLowerCase();
    if (lower === normalizedQuery) return 0;
    if (lower.startsWith(normalizedQuery)) return 1;
    return 2;
  };

  const filtered = matched.toSorted((a, b) => rank(a.name) - rank(b.name));
  const hasExactMatch =
    filtered.length > 0 && filtered[0].name.toLowerCase() === normalizedQuery;

  return { filtered, hasExactMatch };
}
