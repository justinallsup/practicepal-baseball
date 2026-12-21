import React, { useState } from "react";
import { View, Text } from "react-native";
import { useStore } from "../lib/store";
import { AGE_BANDS, EXPERIENCE, FOCUS, GEAR, WEEKDAYS, normalizeProfile, practiceExperience } from "../lib/player-development";
import { Card, Chip, Button, C, S } from "./ui";

export function TrainingProfileEditor() {
  const child = useStore(s => s.child);
  const update = useStore(s => s.updateChild);
  const [draft, setDraft] = useState(() => normalizeProfile(child?.trainingProfile));
  const [saved, setSaved] = useState(false);
  function change(p: Partial<typeof draft>) {
    setDraft(prev => ({ ...prev, ...p }));
    setSaved(false);
  }
  return <Card>
    <Text style={S.h2}>Player training plan</Text>
    <Text style={S.body}>Choose what fits your player. Game days are kept out of the suggested schedule. You can always rest or choose a different drill.</Text>
    <Text style={S.h3}>Age range</Text>
    <View style={S.row}>{AGE_BANDS.map(v => <Chip key={v} title={v} selected={draft.ageBand === v} onPress={() => change({ageBand:v})} />)}</View>
    <Text style={S.h3}>Experience</Text>
    <View style={S.row}>{EXPERIENCE.map(v => <Chip key={v} title={v} selected={draft.experience === v} onPress={() => change({experience:v})} />)}</View>
    <Text style={S.h3}>Skill focus</Text>
    <View style={S.row}>{FOCUS.map(v => <Chip key={v} title={v} selected={draft.focus === v} onPress={() => change({focus:v})} />)}</View>
    <Text style={S.h3}>Equipment available</Text>
    <View style={S.row}>{GEAR.map(v => <Chip key={v} title={v} selected={draft.gear.includes(v)} onPress={() => change({gear: draft.gear.includes(v) ? draft.gear.filter(x => x !== v) : [...draft.gear, v]})} />)}</View>
    <Text style={S.h3}>Game days / rest days</Text>
    <View style={S.row}>{WEEKDAYS.map((v,i) => <Chip key={v} title={v} selected={draft.gameDays.includes(i)} onPress={() => change({gameDays: draft.gameDays.includes(i) ? draft.gameDays.filter(x => x !== i) : [...draft.gameDays,i]})} />)}</View>
    <Text style={S.small}>These preferences stay on this device. No birthday or location is needed.</Text>
    <Button title="Save training plan" onPress={() => { update({trainingProfile:draft}); setSaved(true); }} />
    {saved ? <Text role="status" style={[S.small, {color:C.green}]}>Training plan updated.</Text> : null}
  </Card>;
}
export function PlayerExperience({ detailed = false }: {detailed?:boolean}) {
  const child = useStore(s => s.child), logs = useStore(s => s.logs);
  const result = practiceExperience(logs, child?.id);
  return <Card>
    <View style={S.between}><Text style={S.h3}>Player journey · Level {result.rank}</Text><Text style={[S.h3,{color:C.green}]}>{result.xp} XP</Text></View>
    <View accessible accessibilityLabel={result.towardNext + " of 100 XP toward the next level"} style={{height:12,borderRadius:8,backgroundColor:C.pale,overflow:"hidden"}}>
      <View style={{height:12,width:`${result.towardNext}%`,backgroundColor:C.green,borderRadius:8}} />
    </View>
    <Text style={S.small}>{100-result.towardNext} XP to next level. 20 XP per recorded practice day, separate from reward points. Rest days never take XP away.</Text>
    {detailed ? <><Text style={S.h3}>Skills you’ve practiced</Text>{result.skillDays.map(({skill,days}) => <View key={skill} style={S.between}><Text style={S.body}>{skill === "Pitching" ? "Throwing" : skill}</Text><Text style={S.h3}>{days} {days === 1 ? "day" : "days"}</Text></View>)}</> : null}
  </Card>;
}
