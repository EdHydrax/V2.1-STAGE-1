export const RED_NUMBERS = new Set([
  1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36,
]);

export const VALID_BETS = new Set([
  "number",
  "red",
  "black",
  "odd",
  "even",
  "low",
  "high",
  "dozen1",
  "dozen2",
  "dozen3",
  "col1",
  "col2",
  "col3",
]);

export function rouletteColour(n: number): "green" | "red" | "black" {
  if (n === 0) return "green";
  return RED_NUMBERS.has(n) ? "red" : "black";
}

export function isRouletteWin(betType: string, num: number | null, result: number): boolean {
  if (result === 0) return betType === "number" && num === 0;
  if (betType === "number") return num === result;
  if (betType === "red") return RED_NUMBERS.has(result);
  if (betType === "black") return !RED_NUMBERS.has(result);
  if (betType === "odd") return result % 2 === 1;
  if (betType === "even") return result % 2 === 0;
  if (betType === "low") return result >= 1 && result <= 18;
  if (betType === "high") return result >= 19 && result <= 36;
  if (betType === "dozen1") return result >= 1 && result <= 12;
  if (betType === "dozen2") return result >= 13 && result <= 24;
  if (betType === "dozen3") return result >= 25 && result <= 36;
  if (betType === "col1") return result % 3 === 1;
  if (betType === "col2") return result % 3 === 2;
  if (betType === "col3") return result % 3 === 0;
  return false;
}

export function rouletteMultiplier(betType: string): number {
  if (betType === "number") return 35;
  if (betType.startsWith("dozen") || betType.startsWith("col")) return 2;
  return 1;
}

export function betKeyOf(betType: string, num: number | null): string {
  return betType === "number" ? `number:${num}` : betType;
}
