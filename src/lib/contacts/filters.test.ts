import { describe, expect, it } from "vitest";
import { contactsUrl, parseContactFilters } from "./filters";

describe("parseContactFilters", () => {
  it("reads valid filters", () => {
    expect(parseContactFilters({ q: " ana ", tag: "Board", archived: "1", page: "3" })).toEqual({
      query: "ana",
      tag: "Board",
      includeArchived: true,
      page: 3,
    });
  });

  it("falls back to defaults for missing or invalid values", () => {
    expect(parseContactFilters({ page: "-2", archived: "yes", q: ["", "x"] })).toEqual({
      query: undefined,
      tag: undefined,
      includeArchived: false,
      page: 1,
    });
  });
});

describe("contactsUrl", () => {
  it("only includes filters that are set", () => {
    expect(contactsUrl({})).toBe("/contacts");
    expect(contactsUrl({ query: "a b", page: 2 })).toBe("/contacts?q=a+b&page=2");
    expect(contactsUrl({ tag: "Board", page: 1 })).toBe("/contacts?tag=Board");
  });
});
