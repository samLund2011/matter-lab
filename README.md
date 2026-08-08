# Matter Lab

A dependency-free browser physics sandbox for visually exploring how liquids and solid objects react to gravity, wind, temperature, viscosity, density, buoyancy, collisions, and container tilt.

## Features

- Continuous liquid, vapor, ice, and molten-metal rendering
- Reversible melting, freezing, boiling, condensation, and solidification
- Adjustable gravity, wind, temperature, viscosity, density, tilt, and simulation speed
- One-click water-cycle, buoyancy, freezing, and metal-casting experiments
- Live phase, flow, pressure, temperature, and energy analysis
- PNG snapshots with no server, account, tracking, or dependencies
- Thirteen test materials, including mercury, ethanol, aluminum, paraffin, coal, graphite, and granular sand
- Adjustable chamber pressure shifts boiling thresholds and changes gas expansion
- Every environment control is coupled to the model: force vectors, thermal expansion, phase thresholds, compressibility, flow drag, buoyancy, and simulation time
- Toggleable field overlay visualizes gravity, wind, pressure direction, thermal level, and amplified size response
- Continuous gas-density plumes use material-tinted contours and pressure-dependent expansion without exposing particle markers
- Live material specification card reports composition, density, current phase, and pressure-adjusted transition data
- Keyboard shortcuts: Space pauses, C clears, and 1–0 select the first ten materials

## Run

Open `index.html` in a modern browser, or serve the folder locally:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

This is an educational simulation. Its simplified physics are designed for intuitive visualization rather than engineering calculations.
