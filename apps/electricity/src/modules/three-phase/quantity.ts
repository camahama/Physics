/** Shared diagram limit: 5 A steps through 30 A, then 10 A steps. Includes neutral current. */
export function currentScale(maxCurrent: number): number {
  const step = maxCurrent > 30 ? 10 : 5;
  return Math.max(5, Math.ceil(maxCurrent / step) * step);
}

/** Bare numbers are watts; resistance uses the RMS voltage across the load. */
export function parseLoadPower(text: string, voltageRms: number): number | null {
  const match = text.trim().match(/^([+]?(?:\d+(?:[.,]\d*)?|[.,]\d+))\s*(w|kw|ohm|ohms|ω|Ω|kohm|kohms|kω|kΩ)?$/i);
  if (!match) return null;
  const amount = Number(match[1].replace(",", "."));
  const unit = (match[2] ?? "w").toLowerCase();
  const resistance = unit !== "w" && unit !== "kw";
  if (resistance && amount === 0) return null;
  const power = resistance
    ? voltageRms ** 2 / (amount * (unit.startsWith("k") ? 1000 : 1))
    : amount * (unit === "kw" ? 1000 : 1);
  return Number.isFinite(power) && power >= 0 ? power : null;
}
