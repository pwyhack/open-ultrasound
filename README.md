# U 28 — Open-Hardware 1 MHz LIPUS

**U 28** (*Ultraschall*, 28 mm aperture) is an open-hardware, battery-powered, low-intensity pulsed ultrasound (LIPUS) research wand: a 1 MHz thickness-mode PZT-4 disc behind a λ/2 6061-T6 aluminum faceplate, driven by a Class-E MOSFET stage, for **$26.50 in parts** at a build of ten ($15.45 at a build of one hundred). **Rev B** adds a clickable knurled thumbwheel that programs the burst PRF and a 0.42″ micro-OLED in the top cap.

> **Research use only.** For bench and phantom work. It has no established clinical safety or efficacy and is not a medical device. Verify acoustic output with a radiation-force balance or hydrophone before any use.

## Key figures

| | |
|---|---|
| Carrier | 1.00 MHz, PZT-4 Ø25 × 2.0 mm, thickness mode (fixed) |
| Faceplate | 6061-T6, 3.16 mm = λ/2 at 1 MHz (c_L ≈ 6320 m/s) |
| Burst | 10–1000 Hz PRF, programmable (presets 10 · 40 · 100 · 250 · 500 · 1000), 20 % default duty (10–50 % range) |
| Interface | EVQWGD001-class edge-drive clickable thumbwheel, Ø12 × 3.0 mm at θ = 0° (roll = PRF, click = STBY ⇄ TX) |
| Display | 0.42″ 72×40 SSD1306 OLED behind a flush 12 × 8 × 1.0 mm smoked PMMA window, top cap at z = 66 mm |
| Intensity | 30–300 mW/cm² SATA (design target, pending measurement) |
| Drive | Class-E MOSFET + FT37-43 ferrite match, 40–80 Vpp at the loaded disc |
| Safety | coupling detection · 41 °C faceplate NTC cutoff · USB-C hardware fire interlock |
| Form | 66 mm stamp wand, Ø46 head, Ø28 grip, MJF PA12 shell, ~75 g |
| Cell | 18350 Li-ion (~900 mAh), protected |
| Parts | $26.50 @ qty 10 · $15.45 @ qty 100 (Rev B: + top micro-OLED $1.40 / $0.85, + PRF jog dial $1.10 / $0.60) |

## “Frequency recipes”

The **carrier** (how fast the ceramic vibrates) is fixed by disc thickness, faceplate and acoustic load. The **pulse repetition frequency** (how often bursts repeat) and **duty cycle** are firmware timer settings. A preset that changes only PRF and duty changes two timer registers; a narrowband 1 MHz disc cannot efficiently sweep 200 kHz–2 MHz carriers. On U 28 the PRF is a thumbwheel with six detents, 10 → 1000 Hz, and the carrier stays at 1.00 MHz.

## Calibration

Radiation force balance on a ~$20, 1 mg jewelry scale with a degassed water bath and absorbing target:

```
P_acoustic ≈ c · g · |Δm|        (1 mg ≈ 14.5 mW in room-temperature water)
```

SATA = acoustic power ÷ measured effective radiating area (hydrophone scan, which also gives the beam non-uniformity ratio, BNR). Keep the head moving during contact-mode phantom trials.

## This website

A static two-page site styled like a technical datasheet. There are no frameworks and no build step.

```
index.html     OVERVIEW: interactive wand model, sections 01–05
pcb.html       PCB: interactive Rev B board viewer, schematics, manifest, test points
styles.css     Lab Grey / Signal Orange datasheet styles (shared)
app.js         overview controls, telemetry, fallback
ascii3d.js     U 28 wand renderer, ASCII and shaded 3D (separate module)
pcb-app.js     PCB page controller: inspector, net filter, tables from data
pcb-data.js    U28-MAIN-REVB dataset: spec, nets, 103 parts, traces, vias, keep-outs, TPs
pcb-viewer.js  interactive SVG board viewer (separate module)
```

Run it locally. ES modules need HTTP, so `file://` will not work:

```sh
cd oss-ultrasound
python3 -m http.server 8000
# open http://localhost:8000
```

**Viewer controls:**

- **`ASCII` | `3D`** switches between the terminal ASCII rendering and the full-resolution shaded view. Both views share one camera: orbit, inertia, mode and WAVE emission carry over. The view layers sit in the same box, so switching does not move the page.
- **ASSEMBLED / EXPLODED / CUTAWAY**, **SPIN** and **RESET**.
- **Bench deck:** the OLED cell mirrors the top-cap display (`STBY` / `TX` pill, PRF, `1.00 MHz · 20%`, `31.4°C`). On the knurled PRF thumbwheel, the left half steps PRF down, the right half steps it up, and the centre click toggles TX through `viewer.clickDial()`. You can also click a detent (10 · 40 · 100 · 250 · 500 · 1000 Hz) or scroll over the wheel. The range is clamped with no wrap. **TX / WAVE** stays in sync with the wheel click and with the 3D dial. In §02, a burst-train visualizer follows PRF and TX live. The telemetry cell holds YAW, PITCH, SPIN and RESET.
- Drag anywhere on the stage to orbit, and double-click to reset.
- With the stage focused (click it or tab to it), the keys are `1` `2` `3` for the modes, `V` for ASCII ↔ 3D, `←` `→` or `[` `]` (or `-` `+`) for PRF, `Space` or `W` for TX, `S` for spin and `R` for reset.

**PCB page (`pcb.html`):** this is the U28-MAIN-REVB board: Ø36.0 mm, 2 layers, 1.6 mm FR-4, 1 oz Cu, ENIG, 0.15 / 0.15 mm rules, 103 parts, 321 traces, 156 vias, 0 DRC violations.

- **`BOTH` / `FRONT` / `BACK`** pick the layers, **`SILK`** and **`KEEPOUTS`** toggle the overlays, and **`−` / `+` / `FIT`** zoom.
- Scroll to zoom and drag to pan. Clicking a part, pad, trace or test point fills the inspector with ref or net, MPN, value, package, (X, Y), connected nets and notes.
- **KEY NETS** chips highlight a whole net. Net names in the schematic diagrams are clickable too.
- Clicking a row in the component manifest (filters ALL / FRONT / BACK / IC/ACTIVE) or in the test-point table selects that item on the board.
- With the board focused, the keys are `1` `2` `3` for the views, `+` `-` for zoom, `F` to fit, `S` for silk, `K` for keep-outs and `Esc` to clear.
- F.CU is drawn in copper `#C89B54` and B.CU in slate `#5D8AA8`; the selection is orange.

**Typography:** `'Berkeley Mono', 'BerkeleyMono', 'TX-02', 'IBM Plex Mono', ui-monospace, …`. Berkeley Mono and TX-02 are used only if they are installed locally. IBM Plex Mono loads from Google Fonts as the fallback.

**Palette:** ground `#F2F1EE`, panels `#E7E5E0` / `#D9D7D2`, hairline `#B9BBBD`, ink `#1A1A1A` / `#6E6C67` / `#8E8C87`, a single accent `#E8500A`, and the ASCII well `#1A1B1D` with `#ECEBE7` phosphor.

## Notes

- The hardware spec's BOM cites an example 20 mm 1 MHz disc. The U 28 stack-up specifies Ø25 × 2.0 mm inside the Ø28 faceplate, and this page follows the stack-up. Both are nominal 1 MHz thickness-mode parts at a similar cost.
- Intensity figures are design targets. Measure before trusting them.

## Sources

- Example 1 MHz PZT-4 disc: https://www.szpiezo.com/product/20x2mm-1mhz-piezo-ceramic-disc/
- Portable unit pricing: https://www.usmedrehab.com/collections/portable-ultrasound-devices
- Clinical console pricing: https://www.eraymedical.com/shop-by-category/eray-medical-map-items.html
- Absorbing-target radiation force balance: https://doi.org/10.1016/S0301-5629(03)01036-6
- IEC 61689: https://webstore.iec.ch/en/publication/66989
- Contraindications and precautions: https://pmc.ncbi.nlm.nih.gov/articles/PMC3031347/
