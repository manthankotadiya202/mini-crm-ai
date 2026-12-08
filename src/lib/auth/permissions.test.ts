import { describe, expect, it } from "vitest";
import { PERMISSIONS, can, type Permission } from "./permissions";

describe("can", () => {
  it("lets admins do everything", () => {
    for (const permission of Object.keys(PERMISSIONS) as Permission[]) {
      expect(can("ADMIN", permission)).toBe(true);
    }
  });

  it("lets viewers read and generate insights", () => {
    expect(can("VIEWER", "contacts:read")).toBe(true);
    expect(can("VIEWER", "insights:generate")).toBe(true);
  });

  it.each<Permission>(["contacts:write", "donations:write", "notes:write", "tags:write"])(
    "blocks viewers from %s",
    (permission) => {
      expect(can("VIEWER", permission)).toBe(false);
    },
  );
});
