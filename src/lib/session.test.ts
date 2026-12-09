import { describe, expect, it, beforeEach, afterEach, vi } from "vitest";
import { makeSet, sessionVolume, readSession, writeSession } from "./session";
import { newId } from "./offline";

const mockStorage: Record<string, string> = {};

beforeEach(() => {
  Object.keys(mockStorage).forEach((k) => delete mockStorage[k]);
  vi.spyOn(Storage.prototype, "getItem").mockImplementation((key) => mockStorage[key] ?? null);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation((key, value) => {
    mockStorage[key] = String(value);
  });
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation((key) => {
    delete mockStorage[key];
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("makeSet", () => {
  it("crea una serie con valores por defecto", () => {
    const set = makeSet(1);
    expect(set.set_index).toBe(1);
    expect(set.weight).toBe(0);
    expect(set.reps).toBe(0);
    expect(set.completed).toBe(false);
    expect(typeof set.id).toBe("string");
    expect(typeof set.performed_at).toBe("string");
  });

  it("hereda peso y repeticiones de la serie anterior", () => {
    const previous = makeSet(1, { weight: 100, reps: 8 } as never);
    const next = makeSet(2, previous);
    expect(next.weight).toBe(100);
    expect(next.reps).toBe(8);
    expect(next.set_index).toBe(2);
  });
});

describe("sessionVolume", () => {
  it("suma solo las series completadas", () => {
    const session = {
      id: "s1",
      name: "Test",
      routine_id: null,
      started_at: new Date().toISOString(),
      exercises: [
        {
          key: "e1",
          exercise_id: null,
          exercise_name: "Sentadilla",
          muscle: "Piernas",
          target_sets: 3,
          target_reps: "8-12",
          target_weight: null,
          rest_seconds: 120,
          sets: [
            {
              id: "a",
              set_index: 1,
              weight: 100,
              reps: 5,
              rir: 2,
              rpe: 8,
              to_failure: false,
              rest_seconds: 120,
              notes: null,
              completed: true,
              performed_at: new Date().toISOString(),
            },
            {
              id: "b",
              set_index: 2,
              weight: 100,
              reps: 5,
              rir: 2,
              rpe: 8,
              to_failure: false,
              rest_seconds: 120,
              notes: null,
              completed: false,
              performed_at: new Date().toISOString(),
            },
          ],
        },
      ],
    } as never;
    expect(sessionVolume(session)).toBe(500);
  });
});

describe("newId", () => {
  it("genera identificadores únicos", () => {
    const a = newId();
    const b = newId();
    expect(a).not.toBe(b);
    expect(typeof a).toBe("string");
  });
});

describe("readSession / writeSession", () => {
  it("guarda y lee una sesión de localStorage", () => {
    const session = {
      id: "s1",
      name: "Test",
      routine_id: null,
      started_at: new Date().toISOString(),
      exercises: [],
    } as never;
    writeSession(session);
    expect(readSession()).toEqual(session);
  });

  it("devuelve null si no hay sesión", () => {
    expect(readSession()).toBeNull();
  });

  it("borra la sesión al pasar null", () => {
    writeSession({
      id: "s1",
      name: "Test",
      routine_id: null,
      started_at: new Date().toISOString(),
      exercises: [],
    } as never);
    writeSession(null);
    expect(readSession()).toBeNull();
  });
});
