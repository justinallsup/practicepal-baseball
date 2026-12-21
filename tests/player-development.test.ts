import { describe, expect, it } from "vitest";
import { DEFAULT_PROFILE, GEAR, normalizeProfile, personalizedWeek, practiceExperience, drillSegment } from "../lib/player-development";
import { TRAINING_DRILLS, buildWeeklyPlan } from "../lib/training-plan";
describe("player development", () => {
  it("keeps the existing combo plan when profile is absent", () => {
    expect(personalizedWeek(["Hitting"], 3).map(x => x.drills)).toEqual(buildWeeklyPlan(["Hitting"], 3));
  });
  it("excludes selected game/rest days and handles an entirely blocked week", () => {
    const p = {...DEFAULT_PROFILE, gameDays:[0,2,4,6]};
    const plan = personalizedWeek([],7,p);
    expect(plan.map(x=>x.day)).toEqual([1,3,5]);
    expect(personalizedWeek([],7,{...p,gameDays:[0,1,2,3,4,5,6]})).toEqual([]);
  });
  it("provides a safe no-equipment option and one drill for beginners", () => {
    const plan = personalizedWeek([],3,{...DEFAULT_PROFILE,gear:[]});
    expect(plan).toHaveLength(3);
    expect(plan.every(x=>x.drills.length===1 && x.drills[0].id==="ready-stance")).toBe(true);
  });
  it("prioritizes parent-selected focus and uses different drills in a combo", () => {
    const plan = personalizedWeek([],3,{...DEFAULT_PROFILE,focus:"Fielding",experience:"Confident",gear:[...GEAR]});
    expect(plan[0].drills[0].skill).toBe("Fielding");
    expect(plan.every(x=>new Set(x.drills.map(d=>d.id)).size===x.drills.length)).toBe(true);
  });
  it("normalizes repeated and invalid game days", () => {
    expect(normalizeProfile({...DEFAULT_PROFILE,gameDays:[2,2,10,-1]}).gameDays).toEqual([2]);
  });
  it("counts XP once per practice date, for the correct child", () => {
    const logs=[{childId:"a",date:"2026-12-15",types:["Hitting"]},{childId:"a",date:"2026-12-15",types:["Hitting","Pitching"]},{childId:"b",date:"2026-12-16",types:["Fielding"]}];
    expect(practiceExperience(logs,"a")).toMatchObject({days:1,xp:20,rank:1,towardNext:20});
    expect(practiceExperience(logs,"a").skillDays[0].days).toBe(1);
  });
  it("advances drill segments at weighted boundaries without crediting completion", () => {
    const drills = TRAINING_DRILLS.filter(d=>["tee-contact","catching"].includes(d.id));
    expect(drillSegment(drills, 180, 99)?.index).toBe(0);
    expect(drillSegment(drills, 180, 100)?.index).toBe(1);
    expect(drillSegment(drills, 180, 180)).toBeNull();
  });
});
