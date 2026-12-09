import { describe, expect, it } from "vitest";
import { buildBattle, battleScore, type BattleLine } from "./battle";

describe("buildBattle", () => {
  it("empareja PRs por ejercicio y declara ganador", () => {
    const mine = [
      { exercise_name: "Sentadilla", weight: 100, reps: 5, estimated_1rm: 116.7 },
      { exercise_name: "Press banca", weight: 60, reps: 8, estimated_1rm: 76 },
    ];
    const theirs = [
      { exercise_name: "Sentadilla", weight: 90, reps: 5, estimated_1rm: 105 },
      { exercise_name: "Peso muerto", weight: 120, reps: 3, estimated_1rm: 132 },
    ];

    const lines = buildBattle(mine, theirs);
    const sentadilla = lines.find((l) => l.exercise === "Sentadilla")!;
    expect(sentadilla.winner).toBe("you");
    expect(sentadilla.you).toEqual({ weight: 100, reps: 5 });
    expect(sentadilla.bro).toEqual({ weight: 90, reps: 5 });

    const pesoMuerto = lines.find((l) => l.exercise === "Peso muerto")!;
    expect(pesoMuerto.winner).toBe("bro");
    expect(pesoMuerto.you).toBeNull();
    expect(pesoMuerto.bro).toEqual({ weight: 120, reps: 3 });
  });

  it("declara empate cuando la diferencia de 1RM es menor a 0.05", () => {
    const mine = [{ exercise_name: "Sentadilla", weight: 100, reps: 5, estimated_1rm: 116.7 }];
    const theirs = [{ exercise_name: "Sentadilla", weight: 100, reps: 5, estimated_1rm: 116.74 }];
    const lines = buildBattle(mine, theirs);
    expect(lines[0]!.winner).toBe("tie");
  });
});

describe("battleScore", () => {
  it("suma 3 por victoria, 1 por empate y 0 por derrota", () => {
    const lines: BattleLine[] = [
      { exercise: "A", winner: "you", you: { weight: 100, reps: 5 }, bro: { weight: 90, reps: 5 } },
      { exercise: "B", winner: "bro", you: { weight: 60, reps: 8 }, bro: { weight: 70, reps: 6 } },
      {
        exercise: "C",
        winner: "tie",
        you: { weight: 50, reps: 10 },
        bro: { weight: 50, reps: 10 },
      },
    ];
    expect(battleScore(lines)).toEqual({ you: 4, bro: 4 });
  });

  it("ignora líneas sin ambos lados", () => {
    const lines: BattleLine[] = [{ exercise: "A", winner: "you", you: null, bro: null }];
    expect(battleScore(lines)).toEqual({ you: 0, bro: 0 });
  });
});
