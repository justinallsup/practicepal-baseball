import React, { useState } from "react";
import { View, Text, Keyboard } from "react-native";
import { useFocusEffect } from "expo-router";
import { Screen, Heading, Card, Field, Button, C, S } from "./ui";
import { Medal } from "./ClubVisuals";
export default function ParentGate({ children }: React.PropsWithChildren) {
  const [open, setOpen] = useState(false),
    [answer, setAnswer] = useState(""),
    [error, setError] = useState(false);
  const [numbers, setNumbers] = useState([7, 8]);
  useFocusEffect(
    React.useCallback(() => {
      setOpen(false);
      setAnswer("");
      setError(false);
      setNumbers([
        6 + Math.floor(Math.random() * 7),
        6 + Math.floor(Math.random() * 7),
      ]);
      // Never carry an unlocked parent screen through a navigation blur.
      return () => { setOpen(false); setAnswer(""); setError(false); };
    }, []),
  );
  function verifyAnswer() {
    if (answer.trim() !== "" && Number(answer) === numbers[0] * numbers[1]) {
      Keyboard.dismiss();
      setError(false);
      setOpen(true);
    } else {
      setError(true);
    }
  }
  if (open) return <>{children}</>;
  return (
    <Screen>
      <Heading
        eyebrow="PARENT SPACE"
        title="For the grown-ups."
        detail="Manage goals, approve rewards, and look after your family’s records."
      />
      <Card style={{ maxWidth: 520, width: "100%", alignSelf: "center" }}>
        <View style={{ alignItems: "center", paddingVertical: 10 }}>
          <Medal index={5} size={98} />
        </View>
        <Text style={S.h2}>A quick grown-up check</Text>
        <Text style={S.body}>Ask a parent or guardian to continue.</Text>
        <Field
          label={`What is ${numbers[0]} × ${numbers[1]}?`}
          value={answer}
          onChangeText={(value) => { setAnswer(value); setError(false); }}
          keyboardType="number-pad"
          returnKeyType="done"
          onSubmitEditing={verifyAnswer}
        />
        {error && (
          <Text style={S.error} role="alert">
            Please try that answer again.
          </Text>
        )}
        <Button
          title="Open parent space"
          onPress={verifyAnswer}
        />
        <Text style={S.small}>
          This check discourages accidental changes. It is not a password or
          secure account lock.
        </Text>
      </Card>
    </Screen>
  );
}
