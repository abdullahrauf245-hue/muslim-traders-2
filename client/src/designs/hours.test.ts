import { expect, test } from "vitest";
import { openNow } from "./hours";

test("opening hours follow the clock in Chakwal", () => {
  const at = (s: string) => openNow(new Date(`${s}+05:00`));
  expect(at("2026-12-28T07:29:00")).toBe(false); // Monday
  expect(at("2026-12-28T07:30:00")).toBe(true);
  expect(at("2026-12-28T19:30:00")).toBe(false);
  expect(at("2027-01-01T12:00:00")).toBe(false); // Friday
  expect(at("2027-01-02T19:00:00")).toBe(true); // Saturday
  expect(at("2027-01-03T07:30:00")).toBe(true); // Sunday
  expect(at("2027-01-03T19:30:00")).toBe(false);
});
