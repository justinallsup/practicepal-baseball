import React, { useState } from "react";
import { Share, Text } from "react-native";
import { router } from "expo-router";
import ParentGate from "../components/ParentGate";
import { Button, Card, Field, Heading, Screen, S } from "../components/ui";
import { cancelAllPracticeReminders } from "../lib/notifications";
import { useStore } from "../lib/store";
export default function FamilyData() { return <ParentGate><Controls /></ParentGate>; }
function Controls() {
  const state = useStore();
  const [confirmation, setConfirmation] = useState("");
  const [message, setMessage] = useState("");
  async function exportRecords() {
    try {
      await Share.share({ message: JSON.stringify({
        format: "PracticePal export", version: 1, exportedAt: new Date().toISOString(),
        child: state.child, logs: state.logs, practiceSessions: state.practiceSessions,
        benchmarks: state.benchmarks, reward: state.reward, rewards: state.redemptionRequests,
        rewardGoal: { name: state.rewardGoalName, requestId: state.rewardGoalRequestId },
        practiceSettings: state.practiceSettings, points: state.totalPoints,
        pointsHistory: state.pointsHistory, goals: state.improvementGoals
      }, null, 2) });
    } catch { setMessage("Could not export. Please try again."); }
  }
  async function deleteRecords() {
    if (confirmation !== "DELETE") return;
    try { await cancelAllPracticeReminders(); state.reset(); router.replace("/onboarding"); }
    catch { setMessage("Could not delete records. Please try again."); }
  }
  return <Screen>
    <Heading eyebrow="YOUR FAMILY'S DATA" title="Your records, your choice." detail="Export or delete your local data even when a subscription is inactive." />
    <Card>
      <Text style={S.body}>Export a copy to your device’s share sheet or erase this player and their local practice history. Deleting records does not cancel an Apple subscription.</Text>
      <Button title="Export practice records" secondary onPress={() => void exportRecords()} />
      <Field label="Type DELETE to confirm" value={confirmation} onChangeText={setConfirmation} />
      <Button title="Delete all local data" disabled={confirmation !== "DELETE"} onPress={() => void deleteRecords()} />
      {message ? <Text role="status" style={S.body}>{message}</Text> : null}
      <Button title="Back" secondary onPress={() => router.replace("/")} />
    </Card>
  </Screen>;
}
