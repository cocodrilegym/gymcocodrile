import { describe, expect, it } from "vitest";
import { estimate1RM, levelFor, fmtVolume, fmtDuration, startOfWeek, relativeDay } from "./gym";

describe("estimate1RM", () => {
  it("devuelve el peso si las repeticiones son 1", () => {
    expect(estimate1RM(100, 1)).toBe(100);
  });

  it("aplica la fórmula de Epley para más de 1 repetición", () => {
    expect(estimate1RM(100, 5)).toBe(116.7);
  });

  it("devuelve 0 si falta peso o repeticiones", () => {
    expect(estimate1RM(0, 5)).toBe(0);
    expect(estimate1RM(100, 0)).toBe(0);
  });
});

describe("levelFor", () => {
  it("nivel 1 con 0 XP", () => {
    expect(levelFor(0)).toMatchObject({ level: 1, name: "Novato" });
  });

  it("avanza de nivel al superar el umbral", () => {
    expect(levelFor(500)).toMatchObject({ level: 2, name: "Aspirante" });
    expect(levelFor(20000)).toMatchObject({ level: 7, name: "Élite" });
  });

  it("devuelve progreso entre 0 y 1", () => {
    const l = levelFor(750);
    expect(l.progress).toBeGreaterThanOrEqual(0);
    expect(l.progress).toBeLessThanOrEqual(1);
  });
});

describe("fmtVolume", () => {
  it("formatea volumen bajo en kg", () => {
    expect(fmtVolume(500)).toBe("500 kg");
  });

  it("formatea volumen alto en toneladas", () => {
    expect(fmtVolume(1500)).toBe("1,5t");
  });
});

describe("fmtDuration", () => {
  it("formatea segundos sin horas", () => {
    expect(fmtDuration(90)).toBe("01:30");
  });

  it("formatea segundos con horas", () => {
    expect(fmtDuration(3661)).toBe("1:01:01");
  });
});

describe("startOfWeek", () => {
  it("devuelve el lunes de la semana", () => {
    const d = new Date(2026, 11, 9); // miércoles 9 de diciembre de 2026
    const monday = startOfWeek(d);
    expect(monday.getDay()).toBe(1);
    expect(monday.toISOString().slice(0, 10)).toBe("2026-12-07");
  });
});

describe("relativeDay", () => {
  it("devuelve Hoy para hoy", () => {
    const today = new Date().toISOString().slice(0, 10);
    expect(relativeDay(today)).toBe("Hoy");
  });

  it("devuelve Ayer para ayer", () => {
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    expect(relativeDay(yesterday)).toBe("Ayer");
  });
});
