export type HeightView = { min: number; max: number };
const top = (canvasHeight: number) => Math.max(55, canvasHeight * 85 / 610);
const bottom = (canvasHeight: number) => canvasHeight * 490 / 610;
export const pixelsPerMetre = (view: HeightView, canvasHeight = 610) => (bottom(canvasHeight) - top(canvasHeight)) / (view.max - view.min);
export const heightToY = (height: number, view: HeightView, canvasHeight = 610) => bottom(canvasHeight) - (height - view.min) * pixelsPerMetre(view, canvasHeight);
export const yToHeight = (y: number, view: HeightView, canvasHeight = 610) => view.min + (bottom(canvasHeight) - y) / pixelsPerMetre(view, canvasHeight);
export function tankCanvasHeight(width: number, screenHeight: number, simulationTop: number, resultsHeight: number) {
  const available = Math.max(300, Math.min(screenHeight * .58, screenHeight - simulationTop - Math.min(resultsHeight, 80) - 60));
  return Math.max(260, Math.min(610, available * 900 / Math.max(width, 1)));
}
export function fitHeights(heights: number[]): HeightView {
  const min = Math.min(...heights), max = Math.max(...heights);
  const span = Math.max(max - min, .001);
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

export const heightEditStep = (view: HeightView) => 10 ** Math.floor(Math.log10((view.max - view.min) / 100));
export const formatHeight = (height: number) => String(Number(height.toPrecision(5)));
export const formatFlowLitres = (flow: number) => flow === 0 ? '0.000' : flow * 1000 < .01 ? String(Number((flow * 1000).toPrecision(3))) : (flow * 1000).toFixed(3);

/** The camera must never become a physical limit on editable point heights. */
export function extendHeightView(view: HeightView, height: number): HeightView {
  const padding = (view.max - view.min) * .1;
  return { min: height < view.min ? height - padding : view.min, max: height > view.max ? height + padding : view.max };
}

/** A requested zoom may tighten empty space, but must contain the apparatus. */
export function containHeights(view: HeightView, heights: number[]): HeightView {
  const required = fitHeights(heights);
  return { min: Math.min(view.min, required.min), max: Math.max(view.max, required.max) };
}
