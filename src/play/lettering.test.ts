import { expect, test } from "vite-plus/test";
import { SPECIES } from "../creatures/species";
import { canWrite, isName, measure, write } from "./lettering";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const DIGITS = "0123456789";
const MARKS = ".,:;!?’‘“”-–…()/%&+×#¤♀♂";
const ALL = (LETTERS + DIGITS + MARKS).split("");

function drawn(char: string) {
  const dots: string[] = [];
  const pen = { fillStyle: "", fillRect: (x: number, y: number) => void dots.push(`${x},${y}`) };
  write(pen, char, 0, 0, "");
  return dots.join(" ");
}

test("every character the game needs can be written", () => {
  for (const char of ALL) expect(canWrite(char), char).toBe(true);
  expect(canWrite("Orchardrake ♀ ¤1,250")).toBe(true);
  expect(canWrite("é")).toBe(false);
});

test("no two characters look the same", () => {
  const seen = new Map<string, string>();
  for (const char of ALL) {
    const dots = drawn(char);
    expect(seen.get(dots), char).toBeUndefined();
    seen.set(dots, char);
  }
});

test("digits share a width, and a 14-letter name is at most 83 wide", () => {
  for (const digit of DIGITS.split("")) expect(measure(digit), digit).toBe(4);
  for (const letter of LETTERS.split(""))
    expect(measure(letter.repeat(14)), letter).toBeLessThanOrEqual(83);
});

test("a name can be as wide as the widest species name, and no wider", () => {
  expect(Math.max(...Object.values(SPECIES).map(({ name }) => measure(name)))).toBe(52);
  expect(["MMMMMMMMa", "MMMMMMMMM"].map(measure)).toEqual([52, 53]);
  for (const name of ["Moss", "a", "Tess 2", "7", "J-P’s", "Mossy Tess", "MMMMMMMMa"])
    expect(isName(name), name).toBe(true);
});

test.each<[string, unknown]>([
  ["nothing", undefined],
  ["null", null],
  ["a number", 5],
  ["a list", ["Moss"]],
  ["empty", ""],
  ["blank", "  "],
  ["a space in front", " Moss"],
  ["a space behind", "Moss "],
  ["a letter the font lacks", "Zoé"],
  ["a tab", "Mo\tss"],
  ["eleven letters", "iiiiiiiiiii"],
  ["too wide", "MMMMMMMMM"],
])("%s is no name", (_, text) => {
  expect(isName(text)).toBe(false);
});
