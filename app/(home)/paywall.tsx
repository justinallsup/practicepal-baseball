import { Text } from "react-native";
import { Redirect, router } from "expo-router";
import { IOS_MEMBERSHIP_REQUIRED } from "../../lib/ios-membership";
import { Screen, Heading, Card, Button, S } from "../../components/ui";
export default function Billing() {
  if (IOS_MEMBERSHIP_REQUIRED) return <Redirect href="/membership" />;
  return (
    <Screen>
      <Heading eyebrow="KEEP BUILDING" title="PracticePal is free to use." />
      <Card>
        <Text style={S.body}>Practice tracking, training plans, rewards, and benchmarks are available now. No card or subscription is required. Payments are not enabled in this release.</Text>
        <Button title="Back to practice" onPress={() => router.replace("/(home)")} />
      </Card>
    </Screen>
  );
}
