export type PrRow = {
  exercise_name: string;
  weight: number;
  reps: number;
  estimated_1rm: number;
};

export type BattleLine = {
  exercise: string;
  you: { weight: number; reps: number } | null;
  bro: { weight: number; reps: number } | null;
  winner: "you" | "bro" | "tie";
};

/** Head-to-head comparison per exercise using estimated 1RM. */
export function buildBattle(mine: PrRow[], theirs: PrRow[]): BattleLine[] {
  const names = new Set([...mine, ...theirs].map((r) => r.exercise_name));
  const byName = (rows: PrRow[], name: string) =>
    rows.find((r) => r.exercise_name === name) ?? null;

  return [...names]
    .map((exercise) => {
      const a = byName(mine, exercise);
      const b = byName(theirs, exercise);
      const scoreA = a?.estimated_1rm ?? 0;
      const scoreB = b?.estimated_1rm ?? 0;
      const winner: BattleLine["winner"] =
        Math.abs(scoreA - scoreB) < 0.05 ? "tie" : scoreA > scoreB ? "you" : "bro";
      return {
        exercise,
        you: a ? { weight: a.weight, reps: a.reps } : null,
        bro: b ? { weight: b.weight, reps: b.reps } : null,
        winner,
      };
    })
    .sort((x, y) => x.exercise.localeCompare(y.exercise, "es"));
}

/** Victoria = 3 puntos, empate = 1, derrota = 0. */
export function battleScore(lines: BattleLine[]) {
  let you = 0;
  let bro = 0;
  for (const line of lines) {
    if (!line.you || !line.bro) continue;
    if (line.winner === "you") you += 3;
    else if (line.winner === "bro") bro += 3;
    else {
      you += 1;
      bro += 1;
    }
  }
  return { you, bro };
}
