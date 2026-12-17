Public edition for https://www.hansglz.com/gr86/ventus
The reviewed PDF digests are retained. Duplicate IDs now point to one
matching public document. Four links go to manufacturer download sections.
The fetch script resolves those buttons when run. Use --all for one file
per original document ID. No manufacturer PDFs are bundled.

GR86 ZN8    /    Ventus 1, 2 and 3    /    pressure-load study
Hans's GR86 Aero Lab • 16 December 2026

START HERE
The manufacturer curves and the independent OpenFOAM model answer different
questions. For package performance use results/verus.csv, digitized from p.3
of the 29 September 2025 report (Verus document 329417). Values are approximate
increments over OEM at 100 mph. The bands show adjustment range, not error.
Both charts have a 20 mph origin. The high-speed edges of the original chart
were normalized by (100 / speed)^2 and combined using the median. Extra decimal
places are calculation aids only. Round to about 1 or 5 lbf for interpretation.
No raw manufacturer forces or on-track validation were available.

The independent cases are research surrogates. Do not use them as performance
specifications, mounting instructions, structural loads or templates. The case
names describe an approximate geometry, not manufacturer CAD. A change of
underbody, mesh, turbulent closure, incidence or gap can change even the sign
of a comparison. No yaw, roll, steering, braking, wind gusts or aeroelasticity.

SOURCES
The 14 official listings, manuals, listed packets and install videos are in
sources/products.json. All 29 PDF URLs were fetched. The SHA-256 manifest
identifies 15 distinct documents, 222 pages. Run python3 sources/download.py
to retrieve one copy of each directly from Verus, or append --all for all
document IDs. Requires curl. Original files are linked, not republished. See both
manual variations for the street side splitter. The 2022 package names and
the FT86 report on the tunnel-cover listing do not define this study.

REPRODUCING A CASE
Use Linux, OpenCFD OpenFOAM v1912 (64-bit scalar, 32-bit label), Python 3
with numpy. Source your OpenFOAM environment. From the study directory:
  bash run.sh premium
  python3 checkIntegration.py premium
  python3 wallfield.py premium
Use one new case name per run. run.sh refuses to overwrite a run directory.
STL coordinates are in metres. Use prep.py to rebuild inputs from template
if changed. The supplied geometry is ready to run. Optional surface builders
shell.py then parts.py need trimesh, scipy, shapely, manifold3d, mapbox-earcut.
Original, wheel, duck and ADRO surfaces come from the earlier Aero Lab study.
See sources/geometry.txt for original car, ADRO and lip provenance.

GEOMETRY
The study uses a smoothed scan preview with a 2.575 m axle span, a reconstructed
lip and two assumed underbody cavities. Remaining underfloor detail and vehicle
internals are simplified. The tunnel and rear pockets include central blocks.
They serve to test covering an opening. They are not scans of the GR86 floor.
Thin plates and supports are deliberately thickened. Wing airfoils are cambered
analytic approximations, not reverse-engineered profiles. HE 1.43 m span and
187 mm chord, UCW 1.61 m span and 269 mm chord are modeling assumptions. The
nominal chord slope corresponds to about 6 degrees for these Verus surrogates.
The two-piece splitter uses the assembled one-piece envelope. Seams, flexible
seals, fastener heads and carbon endplate vent details are not resolved.
The primary comparisons have a sealed nose and hood. The fineclosed and
finevented pair alone uses a simplified inlet, plenum and underbody exit.
Four angled slots represent an extraction path. No core losses, fan, engine
heat or Jackson Racing cooler. Exterior louver fins are for display only.
The two supplementary coarse hood inputs (closed, vented) are not used for
performance. One coarse passage was obstructed.

METHOD
Steady simpleFoam with k-omega SST, bounded first-order upwind transport, no
prism layers. Symmetric half-car, moving ground and rotating cylinders at
44.704 m/s, density 1.225 kg/m^3. Base mesh 320 mm, surfaces generally 20 mm,
small elements and local vent refinement 10 mm. potentialFoam initialization,
240 SIMPLE iterations, then 240 with adjusted relaxation. The last 6 fields
at 380, 400, 420, 440, 460 and 480 are averaged. The window is for numerical
sensitivity only. It is not independent sampling of physical time or proof
of convergence. No grid independence is claimed. See the input files for all
boundary conditions. Re-meshing may affect small differences.

Loads include pressure only, without viscous traction. Doubling the half-car
force gives F = 2 rho sum(p_kinematic * S_out_of_fluid). Positive downforce
is -Fz. Drag is +Fx. The equivalent rear axle increment sums
(z Fx - (x - 0.855) Fz)/2.575 over the pressure forces and the front is
downforce minus rear. The moment includes drag applied above the road.
These are aerodynamic increments, not total tire loads. Forces on a physical
part and the whole-car change when adding it are different quantities.
1 lbf = 4.4482216152605 N. early.csv contains rounded first-pass readings
recovered after a workspace reset. It lacks the original iteration histories.

RESULTS AND AUDIT
results/cases.json keeps the main unrounded results in lbf. For each row
in comparisons.csv subtract the before case from the after case. The extrema
are the lowest and highest differences across all 36 pairings of the final
six saves. They are a drift check, not a confidence interval. Interactions
use all 1,296 combinations of the same six final records per model.
interaction.csv uses the V3-equivalent body with a sealed hood. Both, wing
only, lip only and neither are full pressure loads before differencing.
Zonal divisions apply only to the shell. Use either the whole shell or
its zones, never both. For all wall and iteration CSV files read the units
in the header. The pressure fields use a symmetric half-car. Double the
integrated wall forces to recover a full vehicle.

The archived study/fields PNGs show the ratio of in-plane speed to
freestream on cell faces along the symmetry plane (mean velocity from
adjacent cells). Black is solid. The trunk detail spans x = 3.36–4.68 m
and z = 0.76–1.40 m. The vertical measuring station is x = 4.196896 m.
The gap speed is a length-weighted line average from lip crest to the wing
underside at y=0. This is only one cut through a three-dimensional field.
Any apparent sharp steps in the contours reflect cell size. fields.py
requires Pillow in addition to numpy. The separate hood experiment reads
a full-car volumetric rate by doubling the net internal face flux on
an approximate closed control volume surrounding the model plenum.

The optional chart re-read is sources/audit_chart.py after the Verus PDF
retrieval script. It requires numpy, Pillow and Poppler's pdfimages.
chart_check.csv contains the alternate medians and stroke scatter. These
statistics are about reading the graphic, not uncertainty in Verus's CFD.

The .vtp files in study/walls are the actual OpenFOAM surface meshes,
one directory per solved case, with mean Cp, mean pressure in Pa and
per-face pressure drag and downforce in N for the modeled half. Open them
in ParaView. The files are mean surfaces only. They are not full restart
fields. To rebuild a field run the named case as instructed above, then
use python3 fields.py premium and python3 balance.py premium (substitute
the case name). Results use pressure changes, not purchase recommendations.

The two examples below use the V3 hardware with the hood sealed.
For the UCW test read swan, nospoiler, bare and nolip.
For the ADRO test read adrothree, adrothreenolip, bare and nolip.
The original smooth-floor ADRO comparison uses a different baseline.
Do not combine those forces with this series.

Public source context
Verus product and PDF links are indexed in sources/products.json.
The UCW hardware comparison is on p. 15 of Verus document 329417.
Verus engineering notes on wing choices
https://www.verus-engineering.com/blog/informative-8/verus-unveils-new-rear-wings-for-86-platform-189
Japanese guide drawing on the same manufacturer data
https://rk-online2020.net/pages/verus-ventus-aero-gr86-brz

Final checks
All 24 reported configurations were rerun through 480 iterations, with
checkMesh passing and six saved pressure fields re-integrated using
foamToVTK. All 17 retained first-pass means were reproduced to within
0.05 lbf of the one-decimal records. Use the final loads and comparisons
files for the reported differences. The VTK cross-check measures arithmetic
agreement only, not the physical accuracy of any result.
