import { describe, expect, it } from "vitest";
import { localePath, parsePath } from "./paths";

describe("localePath", () => {
  it("keeps Italian addresses as they always were", () => {
    expect(localePath("it", "/lista?voto=8")).toBe("/lista?voto=8");
  });

  it("puts English under /en, with English addresses", () => {
    expect(localePath("en", "/")).toBe("/en");
    expect(localePath("en", "/?x=1")).toBe("/en?x=1");
    expect(localePath("en", "/lista?voto=8")).toBe("/en/my-list?voto=8");
    expect(localePath("en", "/persona/601")).toBe("/en/person/601");
    expect(localePath("en", "/anime/1")).toBe("/en/anime/1");
    expect(localePath("en", "/accesso?da=%2Flista")).toBe("/en/login?da=%2Flista");
  });

  it("leaves APIs and other sites alone", () => {
    expect(localePath("en", "/api/auth/login")).toBe("/api/auth/login");
    expect(localePath("en", "https://anilist.co")).toBe("https://anilist.co");
    expect(localePath("en", "//evil.example")).toBe("//evil.example");
  });
});

describe("parsePath", () => {
  it("reverses localePath", () => {
    for (const path of ["/", "/lista?voto=8", "/persona/601", "/ricerca?q=hoshi", "/anime/1"]) {
      expect(parsePath(localePath("en", path))).toEqual({ locale: "en", internal: path });
      expect(parsePath(path)).toEqual({ locale: "it", internal: path });
    }
  });

  it("only /en itself is English, not /english", () => {
    expect(parsePath("/english").locale).toBe("it");
  });
});
