import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";
import { requireNativeModule } from "expo";

export const IOS_MEMBERSHIP_REQUIRED = Platform.OS === "ios";
export const MONTHLY_PRODUCT_ID = "com.practicepal.baseball.monthly";
import type { MembershipStatus } from "./membership-access";
export type StoreProduct = { displayPrice: string; weeklyTrialEligible: boolean };
type StoreKit = {
  getEntitlement(): Promise<boolean>;
  getProduct(): Promise<StoreProduct>;
  purchase(): Promise<"active" | "pending" | "cancelled">;
  restore(): Promise<boolean>;
  addListener(event: "onEntitlementsChanged", callback: () => void): { remove(): void };
};
function nativeStore(): StoreKit | null {
  if (!IOS_MEMBERSHIP_REQUIRED) return null;
  try { return requireNativeModule<StoreKit>("PracticePalStoreKit"); } catch { return null; }
}
const store = nativeStore();
// StoreKit can take a long time to answer on a fresh device, while offline, or
// when the App Store is unavailable. Fail closed and show the retryable paywall
// instead of leaving families on an indefinite membership loading screen.
function withStoreDeadline<T>(promise: Promise<T>, timeoutMs = 12000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("App Store request timed out.")), timeoutMs);
    promise.then(
      (value) => { clearTimeout(timer); resolve(value); },
      (error) => { clearTimeout(timer); reject(error); },
    );
  });
}

type Membership = {
  status: MembershipStatus;
  refresh: () => Promise<boolean>;
  product: () => Promise<StoreProduct>;
  purchase: () => Promise<"active" | "pending" | "cancelled">;
  restore: () => Promise<boolean>;
};
const Context = createContext<Membership | null>(null);

export function MembershipProvider({ children }: React.PropsWithChildren) {
  const [status, setStatus] = useState<MembershipStatus>(IOS_MEMBERSHIP_REQUIRED ? "checking" : "active");
  const revision = useRef(0);
  const mounted = useRef(true);
  const refresh = useCallback(async () => {
    if (!IOS_MEMBERSHIP_REQUIRED) return true;
    const id = ++revision.current;
    if (!store) { if (mounted.current) setStatus("unavailable"); return false; }
    try {
      const active = await withStoreDeadline(store.getEntitlement());
      if (mounted.current && id === revision.current) setStatus(active ? "active" : "locked");
      return active;
    } catch {
      if (mounted.current && id === revision.current) setStatus("unavailable");
      return false;
    }
  }, []);
  useEffect(() => {
    mounted.current = true;
    if (!IOS_MEMBERSHIP_REQUIRED) return () => { mounted.current = false; };
    void refresh();
    const updates = store?.addListener("onEntitlementsChanged", () => { void refresh(); });
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    const timer = setInterval(() => { if (AppState.currentState === "active") void refresh(); }, 30000);
    return () => { mounted.current = false; revision.current++; updates?.remove(); app.remove(); clearInterval(timer); };
  }, [refresh]);
  const product = useCallback(async () => {
    if (!store) throw new Error("App Store billing is unavailable in this build.");
    return withStoreDeadline(store.getProduct());
  }, []);
  const purchase = useCallback(async () => {
    if (!store) throw new Error("App Store billing is unavailable in this build.");
    const result = await store.purchase();
    if (result === "active") {
      // Native code only returns active for Apple's verified, unexpired
      // subscription. Invalidate an older refresh; don't wait for another lookup.
      revision.current++;
      if (mounted.current) setStatus("active");
      return "active";
    }
    if (result === "cancelled") return "cancelled";
    return (await refresh()) ? "active" : "pending";
  }, [refresh]);
  const restore = useCallback(async () => {
    if (!store) throw new Error("App Store billing is unavailable in this build.");
    const active = await store.restore();
    // Native restoration already checks the verified StoreKit entitlement.
    revision.current++;
    if (mounted.current) setStatus(active ? "active" : "locked");
    return active;
  }, []);
  return <Context.Provider value={{ status, refresh, product, purchase, restore }}>{children}</Context.Provider>;
}

export function useMembership() {
  const value = useContext(Context);
  if (!value) throw new Error("MembershipProvider is required");
  return value;
}
