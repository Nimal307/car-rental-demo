// Country list built from the browser's own Intl data, so we don't ship a huge hardcoded list.

export interface Country {
  code: string; // ISO 3166-1 alpha-2, e.g. "SC"
  name: string;
}

// Codes Intl knows that are not real countries.
const NOT_COUNTRIES = new Set(["EU", "EZ", "UN", "QO", "XA", "XB", "ZZ", "AA"]);

let cache: Country[] | null = null;

export function getCountries(locale = "en"): Country[] {
  if (cache) return cache;
  const names = new Intl.DisplayNames([locale], { type: "region" });
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const list: Country[] = [];

  for (const a of letters) {
    for (const b of letters) {
      const code = a + b;
      if (NOT_COUNTRIES.has(code)) continue;
      let name: string | undefined;
      try {
        name = names.of(code);
      } catch {
        continue;
      }
      if (name && name !== code && !/unknown/i.test(name)) list.push({ code, name });
    }
  }

  cache = list.sort((x, y) => x.name.localeCompare(y.name));
  return cache;
}
