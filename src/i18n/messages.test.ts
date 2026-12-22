import { describe, expect, it } from "vitest";
import en from "../../messages/en.json";
import itMessages from "../../messages/it.json";

/** Every key, as "a.b.c", of a messages file. */
function keys(messages: object, prefix = ""): string[] {
  return Object.entries(messages).flatMap(([key, value]) =>
    typeof value === "object" && value !== null ? keys(value, `${prefix}${key}.`) : [`${prefix}${key}`],
  );
}

/** The {placeholders} and <tags> a message uses, so a translation can't drop or rename one. */
function slots(text: string): string[] {
  // A plural or select branch ("one {episodio}") is text, not a placeholder.
  const names = [...text.matchAll(/(?<!(?:zero|one|two|few|many|other|=\d+)\s*)\{\s*(\w+)\s*[,}]|<(\w+)>/g)].map((match) => match[1] ?? `<${match[2]}>`);
  return [...new Set(names)].sort();
}

describe("messages", () => {
  // ADR-0006: every string is in both languages.
  it("have the same keys in Italian and English", () => {
    expect(keys(en).sort()).toEqual(keys(itMessages).sort());
  });

  it("use the same placeholders and tags in both languages", () => {
    const value = (messages: object, key: string) =>
      key.split(".").reduce<unknown>((node, part) => (node as Record<string, unknown>)[part], messages) as string;
    for (const key of keys(itMessages)) {
      expect(slots(value(en, key)), key).toEqual(slots(value(itMessages, key)));
    }
  });
});
