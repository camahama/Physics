export type HeightView = { min: number; max: number };
const TOP = 85, BOTTOM = 490;
export const pixelsPerMetre = (view: HeightView) => (BOTTOM - TOP) / (view.max - view.min);
export const heightToY = (height: number, view: HeightView) => BOTTOM - (height - view.min) * pixelsPerMetre(view);
export const yToHeight = (y: number, view: HeightView) => view.min + (BOTTOM - y) / pixelsPerMetre(view);
export function fitHeights(heights: number[]): HeightView {
  const min = Math.min(...heights), max = Math.max(...heights);
  const span = Math.max(max - min, .5);
  return { min: min - span * .15, max: max + span * .15 };
}
export function heightTicks(view: HeightView): number[] {
  const raw = (view.max - view.min) / 8;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 5, 10].find(n => n * power >= raw)! * power;
  const result: number[] = [];
  for (let i = Math.ceil(view.min / step); i * step <= view.max; i++) result.push(Number((i * step).toPrecision(10)));
  return result;
}

/** Magnifies only the difference between piezometer levels, not the physics. */
export function venturiColumnLayout(heights: number[], fullScale: number, magnify: boolean, maximumScale = Infinity) {
  const high = Math.max(...heights), low = Math.min(...heights), difference = high - low;
  const enlarged = magnify && low >= 0 && difference > 1e-10;
  const scale = Math.min(enlarged ? 160 / difference : fullScale, maximumScale);
  return { enlarged, scale, levels: heights.map(h => enlarged ? 200 - (h - (high + low) / 2) * scale : 425 - h * scale) };
}
