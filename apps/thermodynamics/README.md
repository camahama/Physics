# Thermodynamics

Interactive thermodynamics modules for browser-based teaching and self-study.

The app follows the same Vite/TypeScript structure as `apps/electricity`:

- hash-routed modules are registered in `src/config/modules.ts`
- bilingual copy lives in `src/i18n/locales`
- each illustration module owns its own folder under `src/modules`

## Fluid Lab · Bernoulli

Open `#/bernoulli` from the module menu. Four presets illustrate tank discharge,
a Venturi constriction, a pressurised vessel, and a primed siphon. Select or vertically drag numbered
pipe points; drag the water surface or vessel bottom to change their elevations. Controls change
gas pressure and diameter by pipe section (Vessel–1, 1–2, etc.). Point heights
are adjusted by dragging. Vessel handles also support Up/Down keys.
The initial height view spans −3 to 6 m; Rescale fits the current apparatus,
and Wider height range doubles the displayed interval for larger drag edits; the inlet must remain between the
bottom and the surface.
The Add pipe section control inserts sections up to a total of four, including
the vessel–1 inlet section. Velocity is displayed at the middle of every pipe section and beside its diameter control; pressure readings remain at numbered points. The final point is an
atmospheric outlet with an on/off valve. Gauges read upstream of the valve.

This first version supports a single filled, primed pipe path from a large,
fixed-level reservoir. It assumes steady inviscid incompressible water flow.
Horizontal spacing is schematic. The outlet speed follows Torricelli's law with
an additional gas-pressure head; continuity determines local speed and Bernoulli
provides local static pressure. The energy table always uses static gauge pressure,
including when instruments display absolute pressure. Unreachable outlets and dry
inlets suppress energy results. Cavitation does not cut off the ideal flow. An advisory warning appears when
calculated absolute pressure falls below 2.34 kPa (water at approximately 20 °C),
using standard atmospheric pressure of 101.325 kPa. Results and animations remain visible. The siphon preset has a submerged inlet, a crest above
the water surface, and an outlet below the raised vessel. Its inlet and ascending leg are inside the open vessel, and the pipe crosses
above the rim before descending outside. The siphon has no sealed-vessel option;
one draggable crest controls the top of a continuous inverted U-bend. The rim
follows the water surface, with clearance above the water, and stays at least
0.7 m below the crest. Lowering it also bounds the water surface and
bottom inside the vessel. One diameter control applies to the whole siphon;
the descending leg ends with a rounded 90° turn to the right for the free jet. It assumes a primed
pipe; changing crest height changes pressure but not discharge at a fixed outlet. There is no draining, friction, branching,
receiver vessel or pump model yet.

Pipe markers move at the local calculated speed, using the current vertical display scale
and a common 0.35× clock. Outlet droplets use the same clock and follow a
horizontal ballistic trajectory under gravity. Droplet density increases with
volume flow (bounded for rendering); droplet size follows outlet diameter.
Animations stop for zero flow and respect reduced-motion settings.

Validation: `node --test apps/thermodynamics/src/modules/bernoulli/model.test.mjs`
(from the repository root).

### Separate Venturi apparatus

The Venturi button opens its own horizontal converging/diverging tube, rather
than modifying the reservoir builder. Three open piezometers show upstream,
throat and downstream static pressures, with a Δp comparison. Adjust supplied
flow rate, equal inlet/outlet diameters, throat diameter and upstream pressure
in kPa. Animated tracers accelerate through the throat. An ideal frictionless
solver uses continuity and Bernoulli; equal inlet/outlet diameters recover the
upstream pressure. Below-atmospheric throat pressure prompts an advisory that
open taps would admit air; cavitation remains advisory as well. Controls and
copy support both English and Swedish.

Vessel type is fixed by the selected setup: Tank & jet and Siphon are open;
Pressurized vessel is sealed and exposes the gas-pressure control. There is no
sealed-vessel toggle.

All energy displays use pressures in kPa: static p, dynamic ½ρv² and potential
ρgz. Their sum is constant along an ideal streamline. Static pressure in the
energy tables is gauge pressure, even when instrument readings are absolute;
potential pressure is referenced to z = 0. Venturi controls use upstream static
pressure in kPa; column height differences illustrate Δp = ρgΔh. The internal
solver may retain equivalent height-based quantities for computation.

The Pressurized vessel uses a general water reservoir setup and displays flow
in l/s. Diameter controls span 5–120 mm and gas pressure spans 0–100 kPa, with
double-click editing of the displayed value and unit. This also accommodates exercise 7.13 (10 mm outlet,
1 m rise, 0.025 l/s at approximately 9.860661 kPa gauge pressure), without
problem-specific glass filling controls. The flow meter resolves 0.001 l/s.

Rescale changes only presentation: it fits the vessel and pipe elevations with
padding, chooses readable height ticks, and scales the drawn pipe diameters.
Pipe motion and ballistic jet geometry use the resulting pixels-per-metre scale.
Physical pressures, flow rates, diameters and elevations are unchanged. Venturi
has a separate rescale action fitting its static-pressure columns to the view.

Venturi accepts entries such as `50 l/min` by double-clicking its flow value,
while retaining l/s readings. Rescale
selects a magnified level-difference view when a full-column scale would hide
the difference; Magnify level difference / Show full columns toggles this view.
Scale breaks explicitly distinguish the magnified levels from full absolute
column heights. Physical results are unchanged. The olive-oil exercise is tested
at 50 l/min, 50/30 mm diameters and 910 kg/m³: Δp ≈ 550 Pa and Δh ≈ 0.0617 m.

All slider values support double-click editing with units (Enter commits,
Escape cancels; keyboard Enter on a value opens editing). Compatible units
are converted automatically, including l/min, cm, Pa, bar and kg/dm³. Decimal
commas are accepted. Invalid units and values outside the control range show
an inline error. Duplicate exact-pressure and per-minute fields are removed.

Venturi pipe diameters, the 10 mm measuring-tube bores, and measured vertical
differences now share one length scale. The magnified-column view applies the
same zoom to diameters, retaining explicit breaks for omitted column heights.
Zoom is capped to keep the widest pipe inside the drawing; particle travel times
use this shared scale as well. Upstream pressure can be set down to 0.1 kPa.
