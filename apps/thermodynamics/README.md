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
provides local static pressure. The absolute-pressure setting applies to gauges, the energy table, pressure
bars and their summed pressure. A prominent reference label and table headers
identify the selected mode. Unreachable outlets and dry
inlets suppress energy results. Cavitation does not cut off the ideal flow. An advisory warning appears when
calculated absolute pressure falls below 2.34 kPa (water at approximately 20 °C),
using standard atmospheric pressure of 101.325 kPa. Results and animations remain visible. The siphon preset has a submerged inlet, a crest above
the water surface, and an outlet below the raised vessel. Its inlet and ascending leg are inside the open vessel, and the pipe crosses
above the rim before descending outside. The siphon has no sealed-vessel option;
one draggable crest controls the top of a continuous inverted U-bend. The rim
follows the water surface, with clearance above the water, and follows below the crest when possible, while remaining above the liquid surface. Lowering it also bounds the water surface and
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
ρgz. Their sum is constant along an ideal streamline. Static pressure and the sum in the
energy tables follow the selected gauge/absolute reference;
potential pressure is referenced to z = 0. Venturi controls use upstream static
pressure in kPa; column height differences illustrate Δp = ρgΔh. The internal
solver may retain equivalent height-based quantities for computation.

The Pressurized vessel uses a general water reservoir setup and displays flow
in l/s. Diameter controls span 5–120 mm and gas pressure spans 0–500 kPa (about 5 atm gauge), with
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

### Tank area and draining

Open tank, Pressurized vessel and Siphon provide an input-only tank bottom area
(default 1 m²) and a Lower liquid level checkbox. Quasisteady drainage integrates
dh/dt = −Q/A analytically using the current outlet diameter and imposed pressure.
The level stops at the inlet, bottom, or hydrostatic equilibrium. Closing the
valve pauses outflow. Disabling level lowering pauses the level; re-enabling
resumes it. Vessel walls and lid remain fixed during drainage. Manual geometry
edits allow the vessel outline to follow its handles again. Preset changes reset
the area and pause drainage; leaving the module stops its update loop.

The pressurized vessel uses a maintained pressure boundary condition during
drainage, not a sealed-gas expansion simulation. Surface velocity remains
neglected, so tank area should be large compared with pipe area. Drainage runs
in real time, independently of slowed flow-marker motion; hidden tabs pause it.
All point tables include elevation in metres (zero on the Venturi tube axis),
including tank cases where a dry inlet prevents valid flow results.

All four setups have a liquid-density slider (0.5–2 kg/dm³, default
1 kg/dm³), with double-click unit input. Tank pressures, gas-pressure driving
terms and drainage use the selected density. Surface handles are labelled
Surface / Yta. The cavitation advisory continues to use the explicitly stated
water-at-20 °C vapour-pressure reference; density alone does not identify a fluid.

Density values outside the slider interval can be entered by double-clicking;
any finite positive density is accepted, with automatic unit conversion.

The results table is directly below the apparatus in the right column; the
left controls remain alongside both. The layout uses compact spacing and a
viewport-relative diagram height for 4:3 screens. Longer assumptions, pressure
comparison bars and secondary Venturi equations are expandable. The entire page scrolls together; the controls have no separate scrolling or
sticky positioning. Narrow screens use a single column.

Tank diagrams adapt their SVG drawing height to the viewport and the measured
results area, reserving room for the table and framed Bernoulli equation. The
vertical coordinate mapping, pointer conversion, flow markers and ballistic jet
all use that drawing height; the SVG is not stretched and physical inputs are
unchanged. The full-width page and single page scrolling are retained.

### Adjustable outlet

Tank and siphon outlets have a 0–100% open-area slider in place of the binary
valve switch. Zero closes the outlet. This is an ideal variable-area nozzle,
without an empirical valve loss coefficient: at fixed driving pressure, opening
changes Q and pipe speed while jet speed is set by Bernoulli. Effective jet
diameter is pipe diameter times sqrt(open fraction). Drainage uses the same
open area. The drawing shows exit speed separately from pipe velocities, and
the table includes a Jet (after valve) row with atmospheric static pressure.
The jet animation uses exit velocity and effective opening diameter.

The siphon crest has a Top bend height value: double-click to enter any finite
height, including units such as m or cm and values outside the displayed range.
The view fits automatically after entry. Crest edits no longer enforce fixed
clearances above the inlet/outlet or alter the liquid level and bottom. Curves
adapt to low crest positions without negative drawing radii.

Small apparatus: Rescale fits centimetre and millimetre geometry without the
former half-metre scale floor. Smaller height range zooms in; drag rounding and
keyboard steps follow the visible height span. The liquid depth may fall below
20 cm, vessel freeboard scales with depth, and tubing accepts 0.5–120 mm.
Height labels and very small l/s readings retain extra precision. A regression
test covers draining a 25 cm-deep, 0.12 m² aquarium through a 4 mm siphon.

All tank drawing updates constrain the requested height view to contain every
pipe point, the surface, bottom and vessel top, with padding. Smaller height
range therefore stops zooming before it would hide geometry; it never moves
physical points. This guard also applies after direct height entry and resizing.

Pressure and velocity annotations use measured SVG text bounds and greedy
collision-aware placement. Surface/bottom handles, fixed text, point markers,
and sampled pipe/vessel outlines are reserved first. Labels try nearby positions
in priority order, with a coarse fallback search and plot-boundary constraints.
Moved annotations receive leader lines to their measurement locations. Placement
is deterministic and best-effort when the apparatus is exceptionally crowded.
