export type MembershipStatus = "checking" | "active" | "locked" | "unavailable";
export type MembershipAccess = "allow" | "checking" | "paywall";
export function membershipAccess(required: boolean, status: MembershipStatus): MembershipAccess {
  if (!required || status === "active") return "allow";
  if (status === "checking") return "checking";
  return "paywall";
}
