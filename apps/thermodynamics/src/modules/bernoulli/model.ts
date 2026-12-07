export const G = 9.81;
export const RHO = 1000;
export type Station = { x: number; z: number; diameter: number };
export type FluidScene = { level: number; bottom: number; pressure: number; closed: boolean; valve: boolean; stations: Station[] };
/** Large fixed-level reservoir, water, steady inviscid flow, atmospheric free jet.
 * Pressure is gauge pressure in kPa; all geometry is in metres. */
export function solve(scene: FluidScene) {
  const head = scene.level + (scene.closed ? scene.pressure * 1000 / (RHO * G) : 0);
  const outlet = scene.stations.at(-1)!;
  const dry = scene.stations[0].z >= scene.level || scene.stations[0].z < scene.bottom;
  const blocked = !scene.valve || dry || head <= outlet.z;
  const area = (d: number) => Math.PI * d * d / 4;
  const flow = blocked ? 0 : area(outlet.diameter) * Math.sqrt(2 * G * (head - outlet.z));
  const points = scene.stations.map(s => {
    const speed = flow / area(s.diameter);
    const kinetic = speed * speed / (2 * G);
    const pressureHead = head - s.z - kinetic;
    return { ...s, speed, kinetic, pressureHead, pressure: pressureHead * RHO * G / 1000 };
  });
  // Approximate water vapour pressure at 20 °C, with standard atmospheric pressure.
  const cavitation = !dry && !blocked && points.some(p => p.pressure + 101.325 <= 2.34);
  return { head, flow, points, blocked, dry, cavitation };
}

/** Horizontal free jet, with cross-section contracting as gravity increases speed. */
export function jetAtTime(outletSpeed: number, outletDiameter: number, time: number) {
  const speed = Math.hypot(outletSpeed, G * time);
  return {
    x: outletSpeed * time,
    fall: G * time * time / 2,
    speed,
    diameter: outletDiameter * Math.sqrt(outletSpeed / speed),
  };
}

/** A horizontal Venturi supplied by an external circuit: Q and upstream head
 * are boundary conditions. Open columns read p/(rho g), relative to tube axis. */
export function solveVenturi(flow: number, diameter: number, throat: number, inletHead: number, density = RHO) {
  const speed = (d: number) => flow / (Math.PI * d * d / 4);
  const inletSpeed = speed(diameter);
  const head = inletHead + inletSpeed ** 2 / (2 * G);
  const points = [diameter, throat, diameter].map(d => {
    const velocity = speed(d);
    const kinetic = velocity ** 2 / (2 * G);
    const pressureHead = head - kinetic;
    return { diameter: d, speed: velocity, kinetic, pressureHead, pressure: pressureHead * density * G / 1000 };
  });
  return { points, head, deltaHead: inletHead - points[1].pressureHead,
    suction: points.some(p => p.pressureHead < 0),
    cavitation: points.some(p => p.pressure + 101.325 <= 2.34) };
}
