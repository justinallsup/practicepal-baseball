import React, { useCallback, useEffect, useRef, useState } from "react";
import { Linking, Text, View } from "react-native";
import { router } from "expo-router";
import { Check, ShieldCheck } from "lucide-react-native";
import ParentGate from "../components/ParentGate";
import { Brand, Button, Card, C, Heading, S, Screen } from "../components/ui";
import { IOS_MEMBERSHIP_REQUIRED, useMembership, type StoreProduct } from "../lib/ios-membership";

export default function Membership() {
  return <ParentGate><MembershipContent /></ParentGate>;
}

function MembershipContent() {
  const { status, product, purchase, restore, refresh } = useMembership();
  const [offer, setOffer] = useState<StoreProduct | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const alive = useRef(true);
  const loadOffer = useCallback(async () => {
    setLoading(true); setError(""); setOffer(null);
    try { const result = await product(); if (alive.current) setOffer(result); }
    catch { if (alive.current) setError("The App Store subscription is not available yet. Please try again."); }
    finally { if (alive.current) setLoading(false); }
  }, [product]);
  useEffect(() => {
    alive.current = true;
    if (IOS_MEMBERSHIP_REQUIRED && status !== "active") void loadOffer();
    return () => { alive.current = false; };
  }, [loadOffer, status === "active"]);
  async function action(kind: "buy" | "restore") {
    if (busy || (kind === "buy" && !offer)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      if (kind === "buy") {
        const result = await purchase();
        if (result === "active") router.replace("/(home)");
        else if (result === "pending") setMessage("Apple is still processing your purchase. Access unlocks when it is verified.");
        else setMessage("Purchase canceled. Nothing was charged by PracticePal.");
      } else {
        if (await restore()) router.replace("/(home)");
        else setMessage("No active PracticePal subscription was found for this Apple Account.");
      }
    } catch {
      setError("We couldn’t complete that App Store request. Try again or restore purchases.");
    } finally { setBusy(false); }
  }
  async function verifyMembership() {
    if (busy) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const verified = await refresh();
      setMessage(verified ? "Apple confirmed an active subscription." : "No active Apple subscription could be verified. Access stays locked until verified.");
      if (!verified) void loadOffer();
    } catch { setError("Unable to verify Apple membership. Please retry."); }
    finally { setBusy(false); }
  }
  async function external(url: string) {
    try { await Linking.openURL(url); } catch { setError("This link could not be opened. Please try again."); }
  }
  const active = status === "active";
  return <Screen>
    <Brand />
    <Heading eyebrow="PARENT MEMBERSHIP" title={active ? "You’re in the club." : "Practice with purpose."}
      detail={active ? "Your PracticePal membership is active." : "Build confidence one practice at a time, with the whole family in their corner."} />
    {!IOS_MEMBERSHIP_REQUIRED ? <Card><Text style={S.body}>PracticePal is free on this platform.</Text><Button title="Back to practice" onPress={() => router.replace("/(home)")} /></Card> :
      <>
        {active ? <Card>
          <Text style={S.h2}>PracticePal Plus</Text>
          <Text style={S.body}>Your Apple subscription is verified. Your family has access; another purchase is not required. Manage billing or cancel through Apple.</Text>
          <Button gold title="Continue to PracticePal" disabled={busy} onPress={() => router.replace("/(home)")} />
          <Button secondary title="Manage Apple subscription" disabled={busy} onPress={() => void external("https://apps.apple.com/account/subscriptions")} />
          <Button secondary title="Refresh membership status" disabled={busy} onPress={() => void verifyMembership()} />
          <Button secondary title="Restore purchases" disabled={busy} onPress={() => void action("restore")} />
          <Text style={S.small}>If Apple settings do not open, use iPhone Settings → Apple Account → Subscriptions.</Text>
        </Card> : <>
          <Card style={{ backgroundColor: C.navy, borderColor: C.navy }}>
            <Text style={[S.eyebrow, { color: C.lime }]}>PRACTICEPAL PLUS</Text>
            <Text style={[S.h2, S.white]}>{offer?.weeklyTrialEligible ? "7 days free" : "Monthly membership"}</Text>
            {["Personalized weekly practice plans", "Guided baseball drills and timers", "Practice history and personal milestones", "Parent-managed rewards and benchmarks"].map(feature =>
              <View key={feature} style={[S.row, { flexWrap: "nowrap" }]}><Check size={18} color={C.lime} /><Text style={[S.body, S.light, { flex: 1 }]}>{feature}</Text></View>
            )}
          </Card>
          <Card>
            <Text style={S.h2}>{offer ? offer.displayPrice + " / month" : "App Store pricing"}</Text>
            <Text style={S.body}>{offer?.weeklyTrialEligible ? "First 7 days free for eligible new subscribers, then " + offer.displayPrice + " per month." : offer ? offer.displayPrice + " per month. No permanent free tier in the iOS app." : "Loading price and trial eligibility directly from Apple."}</Text>
            <Button gold title={busy ? "Waiting for Apple…" : loading ? "Checking App Store…" : offer?.weeklyTrialEligible ? "Start my 7-day free trial" : "Subscribe monthly"}
              disabled={!offer || loading || busy || status === "checking"} onPress={() => void action("buy")} />
            <Text style={S.small}>Payment is charged by Apple at confirmation or when an eligible trial ends. The monthly subscription automatically renews unless canceled at least 24 hours before the current period ends. Manage or cancel in Apple Account subscriptions.</Text>
            <Button secondary title="Restore purchases" disabled={busy} onPress={() => void action("restore")} />
            {(!offer || status === "unavailable") && !loading ? <Button secondary title="Retry App Store connection" disabled={busy} onPress={() => { void refresh(); void loadOffer(); }} /> : null}
            {status === "unavailable" && <Text style={S.small}>Subscription access could not be verified. Check your App Store connection and retry.</Text>}
          </Card>
        </>}
        {message ? <Text role="status" style={S.body}>{message}</Text> : null}
        {error ? <Text role="alert" style={S.error}>{error}</Text> : null}
        <Card>
          <View style={S.row}><ShieldCheck color={C.green} size={18} /><Text style={S.h3}>For parents and guardians</Text></View>
          <Text style={S.small}>Your player’s records remain on this device. Access to data export and deletion does not require a subscription.</Text>
          <Button secondary title="Privacy & data" onPress={() => router.push("/privacy")} />
          <Button secondary title="Manage local records" onPress={() => router.push("/family-data")} />
          <Button secondary title="Terms of use" onPress={() => void external("https://www.apple.com/legal/internet-services/itunes/dev/stdeula/")} />
        </Card>
      </>}
  </Screen>;
}
