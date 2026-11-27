import { describe, expect, it } from "vitest";
import { compareUrl, filters, price, selection } from "../../lib/shared/catalog";
import { shoes } from "../../db/catalog";

describe("catalog contracts", () => {
  it("formats rupees without cents for whole amounts and preserves fractional prices", () => {
    expect(price(249900)).toBe("₹2,499");
    expect(price(249901)).toBe("₹2,499.01");
  });

  it("preserves order while cleaning invalid and duplicate comparison slugs", () => {
    expect(selection("Alder,alder-court,../x,alder-court,vector-low,regent-derby,sterling-oxford"))
      .toEqual(["alder-court", "vector-low", "regent-derby"]);
    expect(compareUrl([])).toBe("/compare?shoes=");
  });

  it("validates catalog size, sort, pagination and query keys", () => {
    expect(filters.parse({ q: "  mesh ", size: "8", page: "2" })).toEqual({ q: "mesh", size: 8, page: 2 });
    for (const invalid of [{ size: "12" }, { sort: "latest" }, { page: "0" }, { debug: "1" }]) {
      expect(filters.safeParse(invalid).success).toBe(false);
    }
  });

  it("defines two original products per category and six unique paths", () => {
    expect(new Set(shoes.map(shoe => shoe.slug)).size).toBe(6);
    for (const category of ["casuals", "sneakers", "formal"]) {
      expect(shoes.filter(shoe => shoe.categorySlug === category)).toHaveLength(2);
    }
  });
});
