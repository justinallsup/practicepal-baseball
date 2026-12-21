import { TRAINING_DRILLS, buildWeeklyPlan, type TrainingDrill } from "./training-plan";

export const AGE_BANDS = ["6–8", "9–12", "13+"] as const;
export const EXPERIENCE = ["Getting started", "Some experience", "Confident"] as const;
export const FOCUS = ["All-around", "Hitting", "Fielding", "Throwing", "Footwork"] as const;
export const GEAR = ["Tee & bat", "Soft toss setup", "Glove & soft ball", "Throwing target", "Cones"] as const;
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;
export interface TrainingProfile {
  ageBand: typeof AGE_BANDS[number];
  experience: typeof EXPERIENCE[number];
  focus: typeof FOCUS[number];
  gear: (typeof GEAR[number])[];
  gameDays: number[];
}
export const DEFAULT_PROFILE: TrainingProfile = {
  ageBand: "9–12", experience: "Getting started", focus: "All-around",
  gear: [...GEAR], gameDays: [],
};
const gearFor: Record<string, typeof GEAR[number]> = {
  "tee-contact": "Tee & bat", "soft-toss": "Soft toss setup",
  "ground-ball": "Glove & soft ball", catching: "Glove & soft ball",
  "target-throws": "Throwing target", footwork: "Cones",
};
const focusSkill: Record<string, TrainingDrill["skill"]> = {
  Hitting: "Hitting", Fielding: "Fielding", Throwing: "Pitching", Footwork: "Speed",
};
export function normalizeProfile(p?: Partial<TrainingProfile> | null): TrainingProfile {
  return {
    ageBand: AGE_BANDS.find(v => v === p?.ageBand) ?? DEFAULT_PROFILE.ageBand,
    experience: EXPERIENCE.find(v => v === p?.experience) ?? DEFAULT_PROFILE.experience,
    focus: FOCUS.find(v => v === p?.focus) ?? DEFAULT_PROFILE.focus,
    gear: Array.isArray(p?.gear) ? GEAR.filter(v => p?.gear?.includes(v)) : [...GEAR],
    gameDays: Array.isArray(p?.gameDays) ? WEEKDAYS.map((_, i) => i).filter(i => p?.gameDays?.includes(i)) : [],
  };
}
export function personalizedWeek(goals: string[], days: number, input?: TrainingProfile, weekKey = "") {
  const profile = normalizeProfile(input);
  const count = Number.isFinite(days) ? Math.max(1, Math.min(7, Math.floor(days))) : 3;
  const available = WEEKDAYS.map((_, i) => i).filter(i => !profile.gameDays.includes(i));
  if (!input) return buildWeeklyPlan(goals, count).map((drills, i) => ({ day: Math.floor(i * 7 / count), drills }));
  const limit = Math.min(count, available.length);
  const preferred = focusSkill[profile.focus] ?? buildWeeklyPlan(goals, 1)[0][0].skill;
  const compatible = TRAINING_DRILLS.filter(d => !gearFor[d.id] || profile.gear.includes(gearFor[d.id]));
  const pool = compatible.length ? compatible : TRAINING_DRILLS.filter(d => d.id === "ready-stance");
  const ordered = [...pool.filter(d => d.skill === preferred), ...pool.filter(d => d.skill !== preferred)];
  const rotation = [...weekKey].reduce((n, c) => n + c.charCodeAt(0), 0);
  return Array.from({ length: limit }, (_, i) => {
    const day = available[Math.floor(i * available.length / limit)];
    const first = ordered[i % ordered.length];
    const others = ordered.filter(d => d.id !== first.id);
    // Younger/new players get one focused drill. Rest breaks are always encouraged.
    const single = profile.ageBand === "6–8" || profile.experience === "Getting started";
    const drills = single || !others.length ? [first] : [first, others[(i + rotation) % others.length]];
    return { day, drills };
  });
}
export function practiceExperience(logs: {date:string; childId:string; types:string[]}[], childId?: string) {
  const mine = logs.filter(l => l.childId === childId);
  const days = new Set(mine.map(l => l.date)).size;
  const xp = days * 20, rank = Math.floor(xp / 100) + 1;
  const skillDays = ["Hitting", "Fielding", "Pitching"].map(skill => ({
    skill, days: new Set(mine.filter(l => l.types.includes(skill)).map(l => l.date)).size,
  }));
  return { days, xp, rank, towardNext: xp % 100, skillDays };
}
export function drillSegment(drills: TrainingDrill[], durationSeconds: number, elapsed: number) {
  if (!drills.length || durationSeconds <= 0 || elapsed >= durationSeconds) return null;
  const total = drills.reduce((sum, d) => sum + d.minutes, 0);
  let weighted = 0;
  for (let i = 0; i < drills.length; i++) {
    weighted += drills[i].minutes;
    const end = Math.round(durationSeconds * weighted / total);
    if (elapsed < end) return { drill: drills[i], index: i, secondsLeft: Math.max(0, end - elapsed), next: drills[i+1] };
  }
  return null;
}
