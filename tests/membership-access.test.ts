import { describe, expect, it } from "vitest";
import { membershipAccess, type MembershipStatus } from "../lib/membership-access";
describe("PracticePal iOS subscription access", () => {
  it("keeps the non-iOS experience free", () => {
    for (const status of ["active", "checking", "locked", "unavailable"] as MembershipStatus[]) {
      expect(membershipAccess(false, status)).toBe("allow");
    }
  });
  it("requires verified access in the iOS app", () => {
    expect(membershipAccess(true, "active")).toBe("allow");
    expect(membershipAccess(true, "checking")).toBe("checking");
    expect(membershipAccess(true, "locked")).toBe("paywall");
    expect(membershipAccess(true, "unavailable")).toBe("paywall");
  });
});
