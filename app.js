const canvas = document.querySelector('#simulation');
const ctx = canvas.getContext('2d');
const fluidCanvas = document.createElement('canvas');
const fluidCtx = fluidCanvas.getContext('2d');
const ui = Object.fromEntries([
  'gravity','wind','temperature','pressure','viscosity','density','tilt','gravityValue','windValue',
  'temperatureValue','pressureValue','viscosityValue','densityValue','tiltValue','simulationSpeed','speedValue','particleCount','fpsValue',
  'phaseBadge','emptyState','observation','phaseMetric','speedMetric','pressureMetric',
  'energyMetric','pauseButton','clearButton','resetButton','statusText'
  ,'chamberTempMetric','targetTempMetric','gravityMetric','densityMetric','boilingMetric','volumeMetric','regimeMetric','targetInput','elementSearch','periodicTable','assemblyTray',
  'combineButton','combineMessage','recipePanel','clearTrayButton','elementDetail',
  'substanceMetric','formulaMetric','molarMassMetric','compoundOptions','scenarioSelect','snapshotButton','visualizeButton','materialCard'
].map(id => [id, document.querySelector(`#${id}`)]));

const MATERIALS = {
  water:  { kind: 'liquid', density: 1.0, color: [61,148,255], radius: 5.2 },
  oil:    { kind: 'liquid', density: 0.78, color: [231,181,55], radius: 5.6 },
  metal:  { kind: 'solid', density: 7.8, color: [177,190,203], radius: 18, shape: 'ingot', bounce: .22 },
  rubber: { kind: 'solid', density: 1.08, color: [220,91,133], radius: 18, shape: 'rubber', bounce: .76 },
  ice:    { kind: 'solid', density: 0.92, color: [173,234,255], radius: 19, shape: 'hex', bounce: .16 },
  mercury:{ kind: 'scientific', density: 13.53, color: [125,142,153], radius: 5.3, shape: 'crystal', melting: -38.8, boiling: 356.7, bounce: .1 },
  ethanol:{ kind: 'scientific', density: 0.789, color: [118,190,230], radius: 5.1, shape: 'crystal', melting: -114.1, boiling: 78.4, bounce: .1 },
  aluminum:{ kind: 'scientific', density: 2.70, color: [190,199,206], radius: 17, shape: 'ingot', melting: 660.3, boiling: 2519, bounce: .2 },
  paraffin:{ kind: 'scientific', density: 0.90, color: [235,225,185], radius: 16, shape: 'crystal', melting: 47, boiling: 370, bounce: .12, viscosity: .82 },
  stone:  { kind: 'solid', density: 2.65, color: [111,116,119], radius: 19, shape: 'rock', bounce: .12 },
  sand:   { kind: 'solid', density: 1.60, color: [214,185,116], radius: 5, shape: 'grain', bounce: .08 },
  coal:   { kind: 'solid', density: 1.35, color: [43,42,40], radius: 18, shape: 'rock', bounce: .14 },
  graphite:{ kind: 'solid', density: 2.26, color: [74,79,82], radius: 17, shape: 'graphite', bounce: .1 }
};
const MATERIAL_INFO = {
  water:['H₂O',0,100], oil:['hydrocarbon mixture',null,125], metal:['Cu model',1085,2562],
  rubber:['elastomer polymer',null,null], ice:['H₂O',0,100], mercury:['Hg',-38.8,356.7],
  ethanol:['C₂H₆O',-114.1,78.4], aluminum:['Al',660.3,2519],
  paraffin:['CₙH₂ₙ₊₂',47,370], stone:['mineral mixture',null,null],
  sand:['primarily SiO₂',null,null], coal:['carbon-rich mixture',null,null], graphite:['C',null,null]
};

const SYMBOLS = ("H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn "
  + "Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm "
  + "Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu "
  + "Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og").split(" ");
const ELEMENT_NAMES = {
  H:'Hydrogen', He:'Helium', Li:'Lithium', Be:'Beryllium', B:'Boron', C:'Carbon', N:'Nitrogen', O:'Oxygen',
  F:'Fluorine', Ne:'Neon', Na:'Sodium', Mg:'Magnesium', Al:'Aluminum', Si:'Silicon', P:'Phosphorus', S:'Sulfur',
  Cl:'Chlorine', Ar:'Argon', K:'Potassium', Ca:'Calcium', Fe:'Iron', Co:'Cobalt', Ni:'Nickel', Cu:'Copper',
  Zn:'Zinc', Br:'Bromine', Ag:'Silver', Sn:'Tin', I:'Iodine', Xe:'Xenon', W:'Tungsten', Pt:'Platinum',
  Au:'Gold', Hg:'Mercury', Pb:'Lead', U:'Uranium', Pu:'Plutonium', Og:'Oganesson'
};
const ATOMIC_MASS = {
  H:1.008, He:4.003, Li:6.94, Be:9.012, B:10.81, C:12.011, N:14.007, O:15.999, F:18.998,
  Ne:20.180, Na:22.990, Mg:24.305, Al:26.982, Si:28.085, P:30.974, S:32.06, Cl:35.45,
  Ar:39.948, K:39.098, Ca:40.078, Fe:55.845, Co:58.933, Ni:58.693, Cu:63.546, Zn:65.38,
  Br:79.904, Ag:107.868, Sn:118.710, I:126.904, Xe:131.293, W:183.84, Pt:195.084,
  Au:196.967, Hg:200.592, Pb:207.2, U:238.029, Pu:244, Og:294
};
const ELEMENTS = SYMBOLS.map((symbol, index) => ({
  symbol,
  number: index + 1,
  name: ELEMENT_NAMES[symbol] || `Element ${symbol}`,
  mass: ATOMIC_MASS[symbol] || Math.round((index + 1) * 2.45)
}));

const COMPOUNDS = [
  {name:'Water', formula:'H2O', density:1.00, melting:0, boiling:100, color:[55,145,255]},
  {name:'Carbon dioxide', formula:'CO2', density:.002, melting:-78.5, boiling:-56.6, color:[210,225,235]},
  {name:'Methane', formula:'CH4', density:.00066, melting:-182.5, boiling:-161.5, color:[180,220,245]},
  {name:'Ammonia', formula:'NH3', density:.00073, melting:-77.7, boiling:-33.3, color:[130,190,255]},
  {name:'Sodium chloride', formula:'NaCl', density:2.16, melting:801, boiling:1465, color:[238,242,247]},
  {name:'Silicon dioxide', formula:'SiO2', density:2.65, melting:1710, boiling:2230, color:[215,203,180]},
  {name:'Iron oxide', formula:'Fe2O3', density:5.24, melting:1565, boiling:2500, color:[168,63,31]},
  {name:'Ethanol', formula:'C2H6O', density:.789, melting:-114.1, boiling:78.4, color:[155,202,244]},
  {name:'Sulfuric acid', formula:'H2SO4', density:1.84, melting:10.3, boiling:337, color:[232,222,148]},
  {name:'Aluminum oxide', formula:'Al2O3', density:3.95, melting:2072, boiling:2977, color:[225,229,234]},
  {name:'Calcium carbonate', formula:'CaCO3', density:2.71, melting:825, boiling:900, color:[232,228,213]},
  {name:'Copper sulfate', formula:'CuSO4', density:3.60, melting:110, boiling:650, color:[45,133,220]}
];

let particles = [];
let selectedTool = 'water';
let running = true;
let pointerDown = false;
let lastSpawn = 0;
let lastTime = performance.now();
let fpsAverage = 60;
let analysisClock = 0;
let chamberTemperature = 22;
let physicsAccumulator = 0;
let targetSubstance = null;
let assembly = {};
let showFields = true;

function resize() {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  fluidCanvas.width = Math.max(1, Math.round(rect.width));
  fluidCanvas.height = Math.max(1, Math.round(rect.height));
}
new ResizeObserver(resize).observe(canvas);

function conditions() {
  return {
    gravity: +ui.gravity.value,
    wind: +ui.wind.value,
    temperature: +ui.temperature.value,
    pressure: +ui.pressure.value,
    viscosity: +ui.viscosity.value,
    fluidDensity: +ui.density.value,
    tilt: +ui.tilt.value * Math.PI / 180,
    simulationSpeed: +ui.simulationSpeed.value
  };
}

function spawn(x, y, type = selectedTool) {
  const material = MATERIALS[type];
  if (!material) {
    ui.combineMessage.textContent = 'Build a substance before adding it to the chamber.';
    return;
  }
  const probe = { type, phase: 'solid', seed: Math.random() };
  const initialPhase = phaseFor(probe, chamberTemperature, conditions().pressure);
  const fluid = initialPhase === 'liquid' || initialPhase === 'molten' || initialPhase === 'gas';
  const amount = fluid ? 7 : 1;
  if (particles.length > 450) return;
  for (let i = 0; i < amount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const spread = fluid ? Math.random() * 17 : 0;
    particles.push({
      x: x + Math.cos(angle) * spread,
      y: y + Math.sin(angle) * spread,
      vx: (Math.random() - .5) * (fluid ? 1.5 : .4),
      vy: (Math.random() - .5) * .6,
      type,
      phase: initialPhase,
      previousPhase: initialPhase,
      transition: 1,
      phaseAge: 0,
      rotation: Math.random() * Math.PI,
      spin: (Math.random() - .5) * .025,
      age: 0,
      seed: Math.random()
    });
  }
  ui.emptyState.classList.add('hidden');
}

function pointerPosition(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: event.clientX - rect.left, y: event.clientY - rect.top };
}
canvas.addEventListener('pointerdown', event => {
  pointerDown = true;
  canvas.setPointerCapture(event.pointerId);
  const p = pointerPosition(event);
  spawn(p.x, p.y);
});
canvas.addEventListener('pointermove', event => {
  if (!pointerDown || performance.now() - lastSpawn < 42) return;
  lastSpawn = performance.now();
  const p = pointerPosition(event);
  spawn(p.x, p.y);
});
canvas.addEventListener('pointerup', () => pointerDown = false);
canvas.addEventListener('pointercancel', () => pointerDown = false);

function parseFormula(formula) {
  const composition = {};
  let consumed = '';
  for (const match of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
    if (!SYMBOLS.includes(match[1])) return null;
    composition[match[1]] = (composition[match[1]] || 0) + +(match[2] || 1);
    consumed += match[0];
  }
  return consumed === formula && consumed ? composition : null;
}

function molarMass(composition) {
  return Object.entries(composition).reduce((sum, [symbol, count]) => {
    const element = ELEMENTS.find(item => item.symbol === symbol);
    return sum + (element?.mass || 0) * count;
  }, 0);
}

function resolveTarget(value) {
  const clean = value.trim();
  const compound = COMPOUNDS.find(item => item.formula.toLowerCase() === clean.toLowerCase()
    || item.name.toLowerCase() === clean.toLowerCase());
  if (compound) return {...compound, composition: parseFormula(compound.formula), kind: 'compound'};
  const element = ELEMENTS.find(item => item.symbol.toLowerCase() === clean.toLowerCase()
    || item.name.toLowerCase() === clean.toLowerCase());
  if (element) return {
    name: element.name, formula: element.symbol, composition: {[element.symbol]: 1}, kind: 'element',
    density: 1 + element.number * .055, melting: 300 + element.number * 9, boiling: 900 + element.number * 17,
    color: [145 + element.number % 70, 160 + element.number % 55, 175 + element.number % 45]
  };
  const composition = parseFormula(clean);
  if (composition) return {
    name: `Custom ${clean}`, formula: clean, composition, kind: 'custom', density: 1.4,
    melting: 250, boiling: 900, color: [132,190,210]
  };
  return null;
}

function renderPeriodicTable(filter = '') {
  const query = filter.trim().toLowerCase();
  ui.periodicTable.innerHTML = '';
  for (const element of ELEMENTS) {
    if (query && !element.symbol.toLowerCase().includes(query) && !element.name.toLowerCase().includes(query)
        && `${element.number}` !== query) continue;
    const tile = document.createElement('button');
    tile.className = 'element-tile';
    if (targetSubstance?.composition[element.symbol]) tile.classList.add('required');
    if (assembly[element.symbol]) tile.classList.add('in-tray');
    tile.dataset.symbol = element.symbol;
    tile.innerHTML = `<small>${element.number}</small><b>${element.symbol}</b><span>${element.name}</span>`;
    tile.title = `${element.name} · atomic mass ${element.mass} u`;
    ui.periodicTable.append(tile);
  }
}

function renderAssembly() {
  const entries = Object.entries(assembly).filter(([, count]) => count > 0);
  ui.assemblyTray.innerHTML = entries.length ? '' : '<em>Click elements to add atoms</em>';
  for (const [symbol, count] of entries) {
    const chip = document.createElement('button');
    chip.className = 'atom-chip';
    chip.dataset.symbol = symbol;
    chip.innerHTML = `<b>${symbol}</b> × ${count}`;
    chip.title = 'Click to remove one atom';
    ui.assemblyTray.append(chip);
  }
  const recipe = targetSubstance?.composition || {};
  const exact = targetSubstance && Object.keys({...recipe, ...assembly}).every(symbol =>
    (assembly[symbol] || 0) === (recipe[symbol] || 0));
  ui.combineButton.disabled = !exact;
  if (!targetSubstance) ui.combineMessage.textContent = 'Choose a target substance first.';
  else if (exact) ui.combineMessage.textContent = 'Stoichiometry correct — ready to combine.';
  else ui.combineMessage.textContent = 'Assembly must exactly match the recipe.';
  renderPeriodicTable(ui.elementSearch.value);
}

function selectTarget() {
  targetSubstance = resolveTarget(ui.targetInput.value);
  if (!targetSubstance) {
    ui.recipePanel.textContent = 'Formula not recognized. Use valid element symbols, such as H2O or NaCl.';
  } else {
    const recipe = Object.entries(targetSubstance.composition)
      .map(([symbol, count]) => `${count} × ${symbol}`).join('  +  ');
    ui.recipePanel.innerHTML = `<b>${targetSubstance.name}</b> · ${targetSubstance.formula}<br>${recipe}`;
  }
  assembly = {};
  renderAssembly();
}

function inspectElement(symbol) {
  const element = ELEMENTS.find(item => item.symbol === symbol);
  const massSource = ATOMIC_MASS[symbol] ? 'standard atomic weight' : 'simulator estimate';
  ui.elementDetail.innerHTML = `<strong>${element.name} (${element.symbol})</strong><br>`
    + `Atomic number: ${element.number}<br>Atomic mass: ${element.mass} u (${massSource})<br>`
    + `Protons: ${element.number} · Electrons: ${element.number}`;
}

for (const compound of COMPOUNDS) {
  const option = document.createElement('option');
  option.value = compound.name;
  option.label = compound.formula;
  ui.compoundOptions.append(option);
}
ui.targetInput.addEventListener('change', selectTarget);
ui.targetInput.addEventListener('keydown', event => { if (event.key === 'Enter') selectTarget(); });
ui.elementSearch.addEventListener('input', () => renderPeriodicTable(ui.elementSearch.value));
ui.periodicTable.addEventListener('click', event => {
  const tile = event.target.closest('.element-tile');
  if (!tile) return;
  const symbol = tile.dataset.symbol;
  assembly[symbol] = (assembly[symbol] || 0) + 1;
  inspectElement(symbol);
  renderAssembly();
});
ui.assemblyTray.addEventListener('click', event => {
  const chip = event.target.closest('.atom-chip');
  if (!chip) return;
  assembly[chip.dataset.symbol]--;
  if (assembly[chip.dataset.symbol] <= 0) delete assembly[chip.dataset.symbol];
  renderAssembly();
});
ui.clearTrayButton.addEventListener('click', () => { assembly = {}; renderAssembly(); });
ui.combineButton.addEventListener('click', () => {
  if (!targetSubstance || ui.combineButton.disabled) return;
  const id = `made-${targetSubstance.formula.toLowerCase()}-${Date.now()}`;
  const mass = molarMass(targetSubstance.composition);
  MATERIALS[id] = {
    kind: 'scientific', scientific: true, name: targetSubstance.name,
    formula: targetSubstance.formula, composition: {...targetSubstance.composition},
    molarMass: mass, density: targetSubstance.density, melting: targetSubstance.melting,
    boiling: targetSubstance.boiling, color: targetSubstance.color,
    radius: 12, shape: targetSubstance.kind === 'element' ? 'ingot' : 'crystal', bounce: .18
  };
  selectedTool = id;
  const width = canvas.clientWidth, height = canvas.clientHeight;
  for (let i = 0; i < 9; i++) spawn(width * .5 + (Math.random() - .5) * 90, height * .25, id);
  assembly = {};
  renderAssembly();
  ui.combineMessage.textContent = `${targetSubstance.name} created. Click or drag in the chamber to add more.`;
  updateAnalysis();
});
renderPeriodicTable();

document.querySelector('#toolGrid').addEventListener('click', event => {
  const tool = event.target.closest('.tool');
  if (!tool) return;
  selectedTool = tool.dataset.material;
  document.querySelectorAll('.tool').forEach(button => button.classList.toggle('active', button === tool));
  updateMaterialCard();
});

function updateMaterialCard() {
  const mat = MATERIALS[selectedTool];
  const info = MATERIAL_INFO[selectedTool] || ['mixture', null, null];
  const phase = phaseFor({type:selectedTool, phase:'solid', seed:.5}, chamberTemperature, conditions().pressure);
  const melting = info[1] === null ? 'not modeled' : `${info[1]} °C`;
  const boiling = info[2] === null ? 'not modeled'
    : `${(info[2] + 30 * Math.log(Math.max(.2, conditions().pressure))).toFixed(1)} °C at ${conditions().pressure.toFixed(1)} atm`;
  ui.materialCard.innerHTML = `<strong>${selectedTool[0].toUpperCase() + selectedTool.slice(1)} · <code>${info[0]}</code></strong>`
    + `Density ${mat.density.toFixed(3)} g/cm³ · current phase ${phase}<br>`
    + `Melting: ${melting} · effective boiling: ${boiling}`;
}
updateMaterialCard();

function updateControls() {
  const c = conditions();
  ui.gravityValue.value = `${c.gravity.toFixed(1)} g`;
  ui.windValue.value = c.wind.toFixed(1);
  ui.temperatureValue.value = `${c.temperature} °C`;
  ui.pressureValue.value = `${c.pressure.toFixed(2)} atm`;
  ui.viscosityValue.value = c.viscosity < .25 ? 'Low' : c.viscosity < .66 ? 'Medium' : 'High';
  ui.densityValue.value = c.fluidDensity.toFixed(2);
  ui.tiltValue.value = `${ui.tilt.value}°`;
  ui.speedValue.value = `${c.simulationSpeed.toFixed(2).replace(/0$/, '')}×`;
  if (ui.materialCard) updateMaterialCard();
}
document.querySelectorAll('input[type="range"]').forEach(input => input.addEventListener('input', updateControls));
document.querySelector('#temperaturePresets').addEventListener('click', event => {
  const button = event.target.closest('button[data-temp]');
  if (!button) return;
  ui.temperature.value = button.dataset.temp;
  updateControls();
});
updateControls();

function phaseFor(p, temperature, pressure = 1) {
  const material = MATERIALS[p.type];
  const pressureShift = 30 * Math.log(Math.max(.2, pressure));
  if (material?.scientific) {
    const spread = p.seed * 3;
    if (p.phase === 'gas' && temperature > material.boiling - 4) return 'gas';
    if (temperature >= material.boiling + spread) return 'gas';
    if (p.phase === 'liquid' && temperature > material.melting - 4) return 'liquid';
    if (temperature >= material.melting + spread) return 'liquid';
    return 'solid';
  }
  if (p.type === 'water') {
    if (temperature <= 0) return 'frozen';
    const boiling = 100 + pressureShift;
    if (p.phase === 'gas' && temperature > boiling - 4) return 'gas';
    return temperature >= boiling + p.seed * 7 ? 'gas' : 'liquid';
  }
  if (p.type === 'oil') {
    const boiling = 125 + pressureShift;
    if (p.phase === 'gas' && temperature > boiling - 5) return 'gas';
    return temperature >= boiling + p.seed * 7 ? 'gas' : 'liquid';
  }
  if (p.type === 'metal') {
    if (p.phase === 'molten' && temperature > 1000) return 'molten';
    return temperature >= 1085 + p.seed * 35 ? 'molten' : 'solid';
  }
  if (p.type === 'ice') return temperature > 2 ? 'melting' : 'solid';
  if (Number.isFinite(material?.melting) && Number.isFinite(material?.boiling)) {
    const boiling = material.boiling + pressureShift;
    if (p.phase === 'gas' && temperature > boiling - 4) return 'gas';
    if (temperature >= boiling + p.seed * 3) return 'gas';
    if (p.phase === 'liquid' && temperature > material.melting - 3) return 'liquid';
    return temperature >= material.melting + p.seed * 2 ? 'liquid' : 'solid';
  }
  if (material?.kind === 'liquid') return 'liquid';
  return 'solid';
}

function simulate(dt) {
  const c = conditions();
  // The chamber approaches the selected temperature instead of changing
  // instantaneously, giving matter time to visibly transition between phases.
  chamberTemperature += (c.temperature - chamberTemperature) * Math.min(1, dt / 1300);
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const gx = Math.sin(c.tilt) * c.gravity * .34;
  const gy = Math.cos(c.tilt) * c.gravity * .34;

  for (const p of particles) {
    const mat = MATERIALS[p.type];
    const nextPhase = phaseFor(p, chamberTemperature, c.pressure);
    if (nextPhase !== p.phase) {
      p.previousPhase = p.phase;
      p.phase = nextPhase;
      p.transition = 0;
      p.phaseAge = 0;
    }
    p.transition = Math.min(1, p.transition + dt / (p.phase === 'gas' ? 1450 : 950));
    p.phaseAge += dt;
    p.age += dt;
    // Approximate volumetric response. Gas follows Boyle-like compression;
    // condensed phases use much smaller thermal/compressive coefficients.
    const thermalDelta = chamberTemperature - 22;
    if (p.phase === 'gas') {
      p.materialScale = 1 / Math.sqrt(Math.max(.2, c.pressure));
    } else if (p.phase === 'liquid' || p.phase === 'molten') {
      p.materialScale = Math.max(.78, Math.min(1.22,
        1 + thermalDelta * .00045 - (c.pressure - 1) * .008));
    } else {
      const expansion = p.type === 'rubber' ? .00018
        : ['metal','aluminum','mercury'].includes(p.type) ? .000024 : .00006;
      p.materialScale = Math.max(.88, Math.min(1.16,
        1 + thermalDelta * expansion - (c.pressure - 1) * .003));
    }
    let localGravity = gy;
    let drag = .998;

    if (p.phase === 'gas') {
      localGravity = (-.12 - Math.max(0, chamberTemperature - 95) * .0017) * p.transition;
      drag = Math.max(.93, Math.min(.993, .982 - Math.log(Math.max(.2, c.pressure)) * .012));
      p.vx += c.wind * .026 + Math.sin(p.age * .003 + p.seed * 8) * .018;
    } else if (p.phase === 'liquid') {
      const effectiveViscosity = Math.max(c.viscosity, mat.viscosity || 0);
      drag = .89 + (1 - effectiveViscosity) * .095;
      p.vx += c.wind * .008;
    } else if (p.phase === 'molten') {
      // Molten metal remains much more viscous than water and carries heat.
      drag = .955;
      localGravity *= .82;
      p.vx += c.wind * .001;
    } else if (p.phase === 'frozen') {
      drag = .82 + p.transition * .14;
      localGravity *= .45 + p.transition * .55;
    } else if (p.phase === 'melting') {
      drag = .94;
      p.vx += Math.sin(p.age * .002 + p.seed * 10) * .008 * p.transition;
    } else {
      p.vx += c.wind * .003 / mat.density;
    }

    if (p.phase === 'solid' || p.phase === 'frozen') {
      const nearbyLiquid = particles.filter(q => {
        if (q.phase !== 'liquid') return false;
        const dx = q.x - p.x, dy = q.y - p.y;
        return dx * dx + dy * dy < (mat.radius * 2.3) ** 2 && q.y > p.y - mat.radius;
      }).length;
      const submerged = Math.min(1, nearbyLiquid / 12);
      const buoyancy = submerged * c.fluidDensity / mat.density;
      localGravity *= 1 - Math.min(1.25, buoyancy);
      p.vx *= 1 - submerged * c.viscosity * .045;
      p.vy *= 1 - submerged * c.viscosity * .045;
      p.rotation += p.spin * (1 - submerged * .75);
    }

    p.vx += gx + c.wind * (p.phase === 'gas' ? .015 : 0);
    p.vy += localGravity;
    p.vx *= drag;
    p.vy *= drag;
    p.x += p.vx * dt * .0625;
    p.y += p.vy * dt * .0625;

    const radius = p.phase === 'gas' ? 3 : mat.radius * (p.materialScale || 1);
    if (p.x < radius) { p.x = radius; p.vx = Math.abs(p.vx) * (mat.bounce ?? .25); }
    if (p.x > width - radius) { p.x = width - radius; p.vx = -Math.abs(p.vx) * (mat.bounce ?? .25); }
    if (p.y > height - radius) {
      p.y = height - radius;
      p.vy = -Math.abs(p.vy) * (mat.bounce ?? .12);
      p.vx *= p.phase === 'liquid' || p.phase === 'molten' ? .97 : .82;
    }
    if (p.y < radius) { p.y = radius; p.vy = Math.abs(p.vy) * .25; }

    if (p.type === 'ice' && p.phase === 'melting' && p.transition >= 1) {
      p.type = 'water';
      p.previousPhase = 'melting';
      p.phase = 'liquid';
      p.transition = 0;
      p.phaseAge = 0;
    }
  }

  particles = particles.filter(p => !(p.phase === 'gas' && p.phaseAge > 16000));

  // Spatial hashing limits pressure calculations to nearby matter instead of
  // comparing every point with every other point.
  const activeMatter = particles.filter(p => ['liquid','frozen','molten'].includes(p.phase));
  const cellSize = 28;
  const grid = new Map();
  for (let i = 0; i < activeMatter.length; i++) {
    const p = activeMatter[i];
    const cx = Math.floor(p.x / cellSize), cy = Math.floor(p.y / cellSize);
    const key = `${cx},${cy}`;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(i);
  }
  for (let i = 0; i < activeMatter.length; i++) {
    const a = activeMatter[i];
    const cx = Math.floor(a.x / cellSize), cy = Math.floor(a.y / cellSize);
    for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
      const neighbors = grid.get(`${cx + ox},${cy + oy}`) || [];
      for (const j of neighbors) {
        if (j <= i) continue;
        const b = activeMatter[j];
      const dx = b.x - a.x, dy = b.y - a.y;
      const distanceSquared = dx * dx + dy * dy;
      let desired = (MATERIALS[a.type].radius + MATERIALS[b.type].radius) * .9;
      const bothFrozenWater = a.type === 'water' && b.type === 'water'
        && a.phase === 'frozen' && b.phase === 'frozen';
      // Water expands about nine percent by volume as an open ice lattice forms.
      if (bothFrozenWater) desired *= 1.09;
      if (distanceSquared <= .001) continue;
      const distance = Math.sqrt(distanceSquared);
      if (bothFrozenWater && distance > desired && distance < desired * 2.5) {
        const pull = (distance - desired) * .0045;
        const nx = dx / distance, ny = dy / distance;
        a.vx += nx * pull; a.vy += ny * pull;
        b.vx -= nx * pull; b.vy -= ny * pull;
        continue;
      }
      if (distance >= desired) continue;
      const push = (desired - distance) * (a.phase === 'frozen' || b.phase === 'frozen' ? .035 : a.phase === 'molten' || b.phase === 'molten' ? .026 : .018);
      const nx = dx / distance, ny = dy / distance;
      a.vx -= nx * push; a.vy -= ny * push;
      b.vx += nx * push; b.vy += ny * push;
      }
    }
  }

  // Resolve solid-to-solid collisions.
  const solids = particles.filter(p => p.phase === 'solid' || p.phase === 'frozen');
  for (let i = 0; i < solids.length; i++) for (let j = i + 1; j < solids.length; j++) {
    const a = solids[i], b = solids[j];
    const ra = MATERIALS[a.type].radius * (a.materialScale || 1);
    const rb = MATERIALS[b.type].radius * (b.materialScale || 1);
    const dx = b.x - a.x, dy = b.y - a.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d >= ra + rb) continue;
    const overlap = (ra + rb - d) / 2;
    const nx = dx / d, ny = dy / d;
    a.x -= nx * overlap; a.y -= ny * overlap;
    b.x += nx * overlap; b.y += ny * overlap;
    const impulse = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
    if (impulse < 0) continue;
    a.vx += nx * impulse * .55; a.vy += ny * impulse * .55;
    b.vx -= nx * impulse * .55; b.vy -= ny * impulse * .55;
  }
}

function drawShape(p, mat) {
  const [r,g,b] = mat.color;
  const gas = p.phase === 'gas';
  const frozen = p.phase === 'frozen';
  const melting = p.phase === 'melting';
  const speed = Math.hypot(p.vx, p.vy);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(p.materialScale || 1, p.materialScale || 1);
  ctx.rotate(mat.kind === 'liquid' && !frozen ? Math.atan2(p.vy, p.vx) : p.rotation);
  ctx.beginPath();
  if (gas) {
    const pressureScale = 1 / Math.sqrt(Math.max(.2, conditions().pressure));
    const expansion = (5 + p.transition * 14 + Math.sin(p.age * .003 + p.seed) * 1.4) * pressureScale;
    ctx.arc(0, 0, expansion, 0, Math.PI * 2);
  } else if (mat.kind === 'liquid' && !frozen) {
    const stretch = Math.min(1.8, 1 + speed * .035);
    ctx.ellipse(0, 0, mat.radius * stretch, mat.radius / Math.sqrt(stretch), 0, 0, Math.PI * 2);
  } else if (mat.shape === 'ingot') {
    ctx.moveTo(-mat.radius * .86, -mat.radius * .48);
    ctx.lineTo(-mat.radius * .62, -mat.radius * .75);
    ctx.lineTo(mat.radius * .62, -mat.radius * .75);
    ctx.lineTo(mat.radius * .86, -mat.radius * .48);
    ctx.lineTo(mat.radius, mat.radius * .62);
    ctx.lineTo(-mat.radius, mat.radius * .62);
    ctx.closePath();
  } else if (mat.shape === 'rubber') {
    ctx.roundRect(-mat.radius, -mat.radius * .72, mat.radius * 2, mat.radius * 1.44, 9);
  } else if (mat.shape === 'box') {
    ctx.roundRect(-mat.radius, -mat.radius * .72, mat.radius * 2, mat.radius * 1.44, 5);
  } else if (mat.shape === 'cork') {
    ctx.roundRect(-mat.radius, -mat.radius * .62, mat.radius * 2, mat.radius * 1.24, 7);
  } else if (mat.shape === 'rock') {
    ctx.moveTo(-mat.radius, mat.radius * .2); ctx.lineTo(-mat.radius * .65, -mat.radius * .72);
    ctx.lineTo(mat.radius * .15, -mat.radius); ctx.lineTo(mat.radius * .9, -mat.radius * .35);
    ctx.lineTo(mat.radius * .72, mat.radius * .72); ctx.lineTo(-mat.radius * .3, mat.radius); ctx.closePath();
  } else if (mat.shape === 'glass') {
    ctx.moveTo(-mat.radius * .75, mat.radius); ctx.lineTo(-mat.radius, -mat.radius * .7);
    ctx.lineTo(-mat.radius * .15, -mat.radius); ctx.lineTo(mat.radius, -mat.radius * .45);
    ctx.lineTo(mat.radius * .65, mat.radius * .85); ctx.closePath();
  } else if (mat.shape === 'grain') {
    ctx.moveTo(-mat.radius, mat.radius * .25); ctx.lineTo(-mat.radius * .35, -mat.radius);
    ctx.lineTo(mat.radius * .8, -mat.radius * .45); ctx.lineTo(mat.radius, mat.radius * .5);
    ctx.lineTo(0, mat.radius); ctx.closePath();
  } else if (mat.shape === 'graphite') {
    ctx.moveTo(-mat.radius, mat.radius * .55); ctx.lineTo(-mat.radius * .75, -mat.radius * .6);
    ctx.lineTo(mat.radius * .55, -mat.radius); ctx.lineTo(mat.radius, -mat.radius * .35);
    ctx.lineTo(mat.radius * .78, mat.radius * .72); ctx.lineTo(-mat.radius * .45, mat.radius); ctx.closePath();
  } else if (mat.shape === 'hex' || mat.shape === 'crystal' || frozen) {
    const crystalRadius = mat.radius * (frozen ? .72 + p.transition * .33 : 1);
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3;
      const x = Math.cos(a) * crystalRadius, y = Math.sin(a) * crystalRadius;
      i ? ctx.lineTo(x,y) : ctx.moveTo(x,y);
    }
    ctx.closePath();
  } else {
    ctx.arc(0, 0, mat.radius, 0, Math.PI * 2);
  }

  let alpha = mat.kind === 'liquid' ? .76 : .96;
  if (mat.shape === 'glass') alpha = .5;
  if (gas) alpha = Math.max(.04, .34 * (1 - p.phaseAge / 11000)) * p.transition;
  if (melting) alpha = .92 - p.transition * .22;
  const vr = gas ? 235 : r, vg = gas ? 245 : g, vb = gas ? 250 : b;
  let fill = ctx.createRadialGradient(-mat.radius * .3, -mat.radius * .35, 1, 0, 0, gas ? 22 : mat.radius * 1.25);
  const highlight = gas ? 255 : Math.min(255, r + 55);
  fill.addColorStop(0, `rgba(${highlight},${Math.min(255,vg+35)},${Math.min(255,vb+25)},${alpha})`);
  fill.addColorStop(.42, `rgba(${vr},${vg},${vb},${alpha})`);
  fill.addColorStop(1, `rgba(${Math.max(0,vr-25)},${Math.max(0,vg-25)},${Math.max(0,vb-18)},${alpha * .62})`);
  if (p.type === 'metal' && !gas) {
    fill = ctx.createLinearGradient(-mat.radius, -mat.radius, mat.radius, mat.radius);
    fill.addColorStop(0, '#56616b');
    fill.addColorStop(.28, '#dce4ea');
    fill.addColorStop(.46, '#7e8a94');
    fill.addColorStop(.7, '#eef3f6');
    fill.addColorStop(1, '#626d76');
  } else if (p.type === 'wood') {
    fill = ctx.createLinearGradient(0, -mat.radius, 0, mat.radius);
    fill.addColorStop(0, '#c78a4d');
    fill.addColorStop(.5, '#9b5d32');
    fill.addColorStop(1, '#60361f');
  } else if (p.type === 'rubber') {
    fill = ctx.createLinearGradient(0, -mat.radius, 0, mat.radius);
    fill.addColorStop(0, '#ef789f');
    fill.addColorStop(.55, '#c74270');
    fill.addColorStop(1, '#79243f');
  } else if (p.type === 'ice') {
    fill = ctx.createLinearGradient(-mat.radius, -mat.radius, mat.radius, mat.radius);
    fill.addColorStop(0, 'rgba(238,252,255,.92)');
    fill.addColorStop(.45, 'rgba(151,221,247,.62)');
    fill.addColorStop(1, 'rgba(84,161,208,.78)');
  }
  ctx.fillStyle = fill;
  ctx.shadowColor = `rgba(${r},${g},${b},${gas ? .5 : .2})`;
  ctx.shadowBlur = gas ? 18 : 7;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = `rgba(255,255,255,${gas ? .08 : mat.kind === 'solid' || frozen ? .38 : .16})`;
  ctx.lineWidth = 1;
  ctx.stroke();

  if (gas) {
    const cloudRadius = 5 + p.transition * 12;
    for (let i = 0; i < 4; i++) {
      const drift = p.age * .00055;
      const angle = i * 1.7 + p.seed * 5 + drift;
      ctx.beginPath();
      ctx.arc(
        Math.cos(angle) * cloudRadius * .52,
        Math.sin(angle) * cloudRadius * .34,
        cloudRadius * (.48 + i * .055),
        0,
        Math.PI * 2
      );
      ctx.fillStyle = `rgba(238,247,252,${alpha * .28})`;
      ctx.fill();
    }
  }

  // During boiling, retain a shrinking liquid core while a steam cloud grows.
  // During condensation, retain a fading cloud while the droplet reforms.
  if (gas && p.previousPhase === 'liquid' && p.transition < 1) {
    const core = mat.radius * (1 - p.transition);
    if (core > .4) {
      ctx.beginPath();
      ctx.arc(0, 0, core, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r},${g},${b},${.9 - p.transition * .4})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.45)';
      ctx.stroke();
    }
    for (let i = 0; i < 3; i++) {
      const angle = i * Math.PI * 2 / 3 + p.seed * 4;
      const spread = p.transition * 12;
      ctx.beginPath();
      ctx.arc(Math.cos(angle) * spread, Math.sin(angle) * spread,
        2 + p.transition * 5, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(238,247,255,${p.transition * .18})`;
      ctx.fill();
    }
  } else if (!gas && p.previousPhase === 'gas' && p.transition < 1) {
    const haze = 15 * (1 - p.transition);
    ctx.beginPath();
    ctx.arc(0, 0, haze, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(238,247,255,${(1 - p.transition) * .12})`;
    ctx.fill();
  } else if (p.phase === 'liquid' && p.previousPhase === 'frozen' && p.transition < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - p.transition;
    ctx.strokeStyle = 'rgba(220,247,255,.8)';
    ctx.beginPath();
    const size = mat.radius * (1 - p.transition * .45);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      i ? ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size)
        : ctx.moveTo(Math.cos(angle) * size, Math.sin(angle) * size);
    }
    ctx.closePath(); ctx.stroke(); ctx.restore();
  }

  if (frozen) {
    ctx.globalAlpha = p.transition * .62;
    ctx.strokeStyle = 'rgba(225,248,255,.82)';
    ctx.lineWidth = .7;
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.beginPath(); ctx.moveTo(-mat.radius * .6, 0); ctx.lineTo(mat.radius * .6, 0); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    if (p.previousPhase === 'liquid' && p.transition < 1) {
      ctx.beginPath();
      ctx.arc(0, 0, mat.radius * (1 - p.transition) * .72, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r},${g},${b},${.72 * (1 - p.transition)})`;
      ctx.fill();
    }
  } else if (melting) {
    ctx.beginPath();
    ctx.ellipse(0, mat.radius * .58, mat.radius * (.25 + p.transition * .65), 3 + p.transition * 3, 0, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(80,170,255,${.2 + p.transition * .5})`;
    ctx.fill();
  } else if (mat.kind === 'solid') {
    if (p.type === 'metal') {
      if (p.previousPhase === 'molten' && p.transition < 1) {
        ctx.shadowColor = '#ff5a12';
        ctx.shadowBlur = 22 * (1 - p.transition);
        ctx.strokeStyle = `rgba(255,106,30,${1 - p.transition})`;
        ctx.lineWidth = 3;
        ctx.strokeRect(-mat.radius * .7, -mat.radius * .42, mat.radius * 1.4, mat.radius * .84);
        ctx.shadowBlur = 0;
      }
      ctx.strokeStyle = 'rgba(30,38,44,.38)';
      ctx.lineWidth = .7;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(-mat.radius * .58, i * 4);
        ctx.lineTo(mat.radius * .62, i * 4 - 3);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,.3)';
      ctx.fillRect(-mat.radius * .45, -mat.radius * .48, mat.radius * .9, 2);
    } else if (p.type === 'wood') {
      ctx.strokeStyle = 'rgba(70,35,18,.48)';
      ctx.lineWidth = 1;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-mat.radius * .82, i * 4 + Math.sin(p.seed * 8 + i) * 2);
        ctx.bezierCurveTo(-5, i * 4 - 3, 6, i * 4 + 3, mat.radius * .82, i * 4);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.ellipse(mat.radius * .25, 0, 4, 2.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (p.type === 'rubber') {
      ctx.strokeStyle = 'rgba(255,255,255,.13)';
      ctx.lineWidth = 1;
      for (let i = -12; i < 13; i += 6) {
        ctx.beginPath(); ctx.moveTo(i, -9); ctx.lineTo(i + 8, 9); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,255,255,.16)';
      ctx.beginPath(); ctx.roundRect(-10, -8, 14, 3, 2); ctx.fill();
    } else if (p.type === 'ice') {
      ctx.strokeStyle = 'rgba(235,252,255,.65)';
      ctx.lineWidth = .8;
      ctx.beginPath();
      ctx.moveTo(-mat.radius * .4, -mat.radius * .5);
      ctx.lineTo(1, -2); ctx.lineTo(-3, mat.radius * .55);
      ctx.moveTo(1, -2); ctx.lineTo(mat.radius * .45, mat.radius * .28);
      ctx.stroke();
    }
  } else if (!gas) {
    ctx.beginPath();
    ctx.ellipse(-mat.radius * .22, -mat.radius * .3, mat.radius * .22, mat.radius * .12, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,.3)';
    ctx.fill();
    const boilPoint = p.type === 'water' ? 100 : 125;
    const heat = Math.max(0, (chamberTemperature - boilPoint + 18) / 18);
    if (heat > 0 && p.seed < heat * .55) {
      ctx.beginPath();
      ctx.arc(0, -mat.radius * (.2 + (p.age % 900) / 900), 1.2 + heat * 1.8, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(255,255,255,.48)';
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPhaseTransition(p, mat) {
  if (p.transition >= 1 || p.previousPhase === p.phase) return;
  const t = p.transition;
  const [r, g, b] = mat.color;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.lineCap = 'round';
  if ((p.phase === 'liquid' || p.phase === 'molten') && ['solid','frozen','melting'].includes(p.previousPhase)) {
    // The original structure remains briefly visible while liquid trails pull
    // away from it, making melting readable for every phase-aware material.
    ctx.globalAlpha = Math.max(.08, 1 - t);
    ctx.scale(1 - t * .28, 1 - t * .28);
    ctx.strokeStyle = `rgba(${r},${g},${b},.85)`;
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      const x = i * mat.radius * .38;
      ctx.beginPath(); ctx.moveTo(x, -mat.radius * .35);
      ctx.bezierCurveTo(x - 3, 0, x + 4, mat.radius * (.6 + t), x, mat.radius * (1 + t));
      ctx.stroke();
    }
  } else if (p.phase === 'gas' && ['liquid','molten'].includes(p.previousPhase)) {
    // Multiple open wisps avoid particle-like circles and clearly communicate
    // liquid expanding into gas.
    ctx.strokeStyle = `rgba(${Math.min(255,r+55)},${Math.min(255,g+55)},${Math.min(255,b+55)},${.25 + (1-t)*.65})`;
    ctx.lineWidth = 1.2 + (1 - t) * 2;
    for (let i = -1; i <= 1; i++) {
      const spread = (8 + t * 22) * i;
      ctx.beginPath(); ctx.moveTo(i * 3, 5);
      ctx.bezierCurveTo(spread * .2, -8, -spread * .25, -20 - t * 16, spread, -32 - t * 28);
      ctx.stroke();
    }
  } else if (p.phase === 'liquid' && p.previousPhase === 'gas') {
    ctx.strokeStyle = `rgba(${r},${g},${b},${.3 + t * .6})`;
    ctx.lineWidth = 1.5;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * (14 - t * 9), -25 + Math.abs(i) * 5);
      ctx.lineTo(i * 3, 3 + t * 9); ctx.stroke();
    }
  } else if ((p.phase === 'solid' || p.phase === 'frozen') && ['liquid','molten'].includes(p.previousPhase)) {
    ctx.strokeStyle = `rgba(${Math.min(255,r+45)},${Math.min(255,g+45)},${Math.min(255,b+45)},${.25 + t * .7})`;
    ctx.lineWidth = 1.2;
    const size = mat.radius * (.2 + t * .9);
    for (let arm = 0; arm < 6; arm++) {
      const a = arm * Math.PI / 3;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * size, Math.sin(a) * size); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawTransitionStatus(width) {
  const active = particles.filter(p => p.transition < 1 && p.previousPhase !== p.phase);
  if (!active.length) return;
  const sample = active[0];
  const changes = {
    gas: 'EVAPORATING', liquid: sample.previousPhase === 'gas' ? 'CONDENSING' : 'MELTING',
    molten: 'MELTING', solid: 'SOLIDIFYING', frozen: 'FREEZING'
  };
  const label = changes[sample.phase] || 'PHASE TRANSITION';
  const progress = active.reduce((sum, p) => sum + p.transition, 0) / active.length;
  ctx.save();
  ctx.fillStyle = 'rgba(250,249,244,.84)'; ctx.fillRect(width / 2 - 92, 10, 184, 25);
  ctx.strokeStyle = 'rgba(79,148,184,.35)'; ctx.strokeRect(width / 2 - 92, 10, 184, 25);
  ctx.fillStyle = '#4d5960'; ctx.font = '8px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(`${label}  ${Math.round(progress * 100)}%`, width / 2 - 82, 21);
  ctx.fillStyle = '#4f94b8'; ctx.fillRect(width / 2 - 82, 26, 164 * progress, 2);
  ctx.restore();
}

function renderFluidLayer(type, width, height) {
  const drops = particles.filter(p => p.type === type && (
    p.phase === 'liquid' || p.phase === 'molten'
    || (p.phase === 'gas' && p.previousPhase === 'liquid' && p.transition < 1)
  ));
  if (!drops.length) return;
  const mat = MATERIALS[type];
  const molten = type === 'metal';
  const [r, g, b] = molten ? [255, 92, 18] : mat.color;

  fluidCtx.clearRect(0, 0, width, height);
  fluidCtx.save();
  fluidCtx.filter = 'blur(4px)';
  fluidCtx.fillStyle = '#fff';
  fluidCtx.strokeStyle = '#fff';
  fluidCtx.lineCap = 'round';
  fluidCtx.lineJoin = 'round';

  // Join nearby simulation points before drawing the density field. The
  // points remain the physics model, but the viewer sees one continuous mass.
  const averageScale = drops.reduce((sum, p) => sum + (p.materialScale || 1), 0) / drops.length;
  fluidCtx.lineWidth = mat.radius * averageScale * (molten ? 1.75 : 2.5);
  for (let i = 0; i < drops.length; i++) {
    const a = drops[i];
    let closest = null;
    let closestDistance = 24;
    for (let j = Math.max(0, i - 16); j < Math.min(drops.length, i + 17); j++) {
      if (i === j) continue;
      const candidate = drops[j];
      const distance = Math.hypot(candidate.x - a.x, candidate.y - a.y);
      if (distance < closestDistance) {
        closest = candidate;
        closestDistance = distance;
      }
    }
    if (closest) {
      fluidCtx.beginPath();
      fluidCtx.moveTo(a.x, a.y);
      fluidCtx.lineTo(closest.x, closest.y);
      fluidCtx.stroke();
    }
    const speed = Math.hypot(a.vx, a.vy);
    fluidCtx.save();
    fluidCtx.translate(a.x, a.y);
    fluidCtx.rotate(Math.atan2(a.vy, a.vx));
    fluidCtx.beginPath();
    const phaseScale = a.phase === 'gas'
      ? Math.max(.05, 1 - a.transition)
      : a.previousPhase === 'gas' && a.transition < 1
        ? .2 + a.transition * .8
        : a.phase === 'molten' ? .42 + a.transition * .58 : 1;
    fluidCtx.ellipse(0, 0,
      mat.radius * (a.materialScale || 1) * (1.5 + Math.min(.7, speed * .025)) * phaseScale,
      mat.radius * (a.materialScale || 1) * 1.35 * phaseScale, 0, 0, Math.PI * 2);
    fluidCtx.fill();
    fluidCtx.restore();
  }
  fluidCtx.restore();

  fluidCtx.globalCompositeOperation = 'source-in';
  const body = fluidCtx.createLinearGradient(0, 0, 0, height);
  body.addColorStop(0, molten ? 'rgba(255,236,125,.96)' : `rgba(${Math.min(255,r+42)},${Math.min(255,g+48)},${Math.min(255,b+35)},.72)`);
  body.addColorStop(.55, `rgba(${r},${g},${b},.82)`);
  body.addColorStop(1, `rgba(${Math.max(0,r-35)},${Math.max(0,g-28)},${Math.max(0,b-18)},.92)`);
  fluidCtx.fillStyle = body;
  fluidCtx.fillRect(0, 0, width, height);
  fluidCtx.globalCompositeOperation = 'source-over';

  // Add a moving specular band across the continuous surface.
  fluidCtx.globalCompositeOperation = 'source-atop';
  const shine = fluidCtx.createLinearGradient(0, 0, width, height * .2);
  shine.addColorStop(0, 'rgba(255,255,255,.24)');
  shine.addColorStop(.22, 'rgba(255,255,255,.04)');
  shine.addColorStop(.55, 'rgba(255,255,255,0)');
  fluidCtx.fillStyle = shine;
  fluidCtx.fillRect(0, 0, width, height);
  fluidCtx.globalCompositeOperation = 'source-over';

  ctx.save();
  ctx.shadowColor = `rgba(${r},${g},${b},.2)`;
  ctx.shadowBlur = 8;
  ctx.drawImage(fluidCanvas, 0, 0, width, height);
  ctx.restore();
}

function renderFrozenWater(width, height) {
  const ice = particles.filter(p => p.type === 'water' && p.phase === 'frozen');
  if (!ice.length) return;

  fluidCtx.clearRect(0, 0, width, height);
  fluidCtx.save();
  fluidCtx.filter = 'blur(2px)';
  fluidCtx.fillStyle = '#fff';
  fluidCtx.strokeStyle = '#fff';
  fluidCtx.lineCap = 'round';
  fluidCtx.lineWidth = 12;
  for (let i = 0; i < ice.length; i++) {
    const a = ice[i];
    const growth = .55 + a.transition * .54;
    fluidCtx.beginPath();
    fluidCtx.arc(a.x, a.y, 8.2 * growth, 0, Math.PI * 2);
    fluidCtx.fill();
    for (let j = i + 1; j < Math.min(ice.length, i + 20); j++) {
      const b = ice[j];
      if (Math.hypot(b.x - a.x, b.y - a.y) > 19) continue;
      fluidCtx.beginPath(); fluidCtx.moveTo(a.x, a.y); fluidCtx.lineTo(b.x, b.y); fluidCtx.stroke();
    }
  }
  fluidCtx.restore();
  fluidCtx.globalCompositeOperation = 'source-in';
  const iceFill = fluidCtx.createLinearGradient(0, 0, width, height);
  iceFill.addColorStop(0, 'rgba(239,253,255,.91)');
  iceFill.addColorStop(.42, 'rgba(157,225,248,.76)');
  iceFill.addColorStop(1, 'rgba(72,148,195,.84)');
  fluidCtx.fillStyle = iceFill;
  fluidCtx.fillRect(0, 0, width, height);
  fluidCtx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.shadowColor = 'rgba(132,220,255,.32)';
  ctx.shadowBlur = 9;
  ctx.drawImage(fluidCanvas, 0, 0, width, height);
  ctx.restore();

  // Connected crystalline stress lines make the frozen mass read as ice,
  // while preserving the expanded lattice built by the physics simulation.
  ctx.save();
  ctx.strokeStyle = 'rgba(236,253,255,.48)';
  ctx.lineWidth = .7;
  for (let i = 0; i < ice.length; i += 4) {
    const p = ice[i];
    const length = 5 + p.seed * 8;
    ctx.beginPath();
    ctx.moveTo(p.x - length, p.y - length * .35);
    ctx.lineTo(p.x, p.y);
    ctx.lineTo(p.x + length * .5, p.y + length);
    ctx.moveTo(p.x, p.y);
    ctx.lineTo(p.x + length, p.y - length * .6);
    ctx.stroke();
  }
  ctx.restore();
}

function renderVapor(width, height) {
  const vapor = particles.filter(p => p.phase === 'gas'
    || (p.phase === 'liquid' && p.previousPhase === 'gas' && p.transition < 1));
  if (!vapor.length) return;
  fluidCtx.clearRect(0, 0, width, height);
  fluidCtx.save();
  fluidCtx.filter = 'blur(11px)';
  fluidCtx.strokeStyle = '#fff';
  fluidCtx.lineCap = 'round';
  const pressureScale = 1 / Math.sqrt(Math.max(.2, conditions().pressure));

  // Steam is painted as overlapping curved wisps and density trails. No
  // simulation point is rendered as an individual circle.
  for (const p of vapor) {
    const growth = p.phase === 'gas'
      ? .18 + p.transition * .82
      : Math.max(.05, 1 - p.transition);
    const fade = Math.max(.08, 1 - p.phaseAge / 16000);
    fluidCtx.globalAlpha = fade * growth;
    fluidCtx.lineWidth = (8 + growth * 18) * pressureScale;
    const sway = Math.sin(p.age * .0015 + p.seed * 9) * 14 * pressureScale;
    fluidCtx.beginPath();
    fluidCtx.moveTo(p.x, p.y + 10);
    fluidCtx.bezierCurveTo(
      p.x - sway * .4, p.y,
      p.x + sway, p.y - (22 + growth * 18) * pressureScale,
      p.x + sway * .35, p.y - (38 + growth * 25) * pressureScale
    );
    fluidCtx.stroke();
  }
  fluidCtx.restore();
  fluidCtx.globalCompositeOperation = 'source-in';
  const steam = fluidCtx.createLinearGradient(0, height, 0, 0);
  steam.addColorStop(0, 'rgba(72,126,150,.28)');
  steam.addColorStop(.5, 'rgba(104,158,178,.38)');
  steam.addColorStop(1, 'rgba(146,181,194,.12)');
  fluidCtx.fillStyle = steam;
  fluidCtx.fillRect(0, 0, width, height);
  fluidCtx.globalCompositeOperation = 'source-over';
  ctx.save();
  ctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(fluidCanvas, 0, 0, width, height);
  // Academic density contours make a continuous gas field legible against the
  // light chamber without exposing the hidden simulation points.
  ctx.setLineDash([4, 5]);
  for (const p of vapor) {
    if (p.phase !== 'gas') continue;
    const mat = MATERIALS[p.type];
    const [r, g, b] = mat.color;
    const scale = 1 / Math.sqrt(Math.max(.2, conditions().pressure));
    const sway = Math.sin(p.age * .0015 + p.seed * 9) * 13 * scale;
    ctx.strokeStyle = `rgba(${Math.max(55,r-30)},${Math.max(80,g-20)},${Math.max(95,b-10)},.32)`;
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(p.x, p.y + 7);
    ctx.bezierCurveTo(p.x - sway * .4, p.y - 8, p.x + sway, p.y - 28 * scale,
      p.x + sway * .3, p.y - 50 * scale);
    ctx.stroke();
  }
  ctx.setLineDash([]);
  const gasTypes = [...new Set(vapor.filter(p => p.phase === 'gas').map(p => p.type))];
  if (gasTypes.length) {
    ctx.fillStyle = 'rgba(47,91,110,.72)';
    ctx.font = '8px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`GAS FIELD · ${gasTypes.map(type => type.toUpperCase()).join(' + ')} · ${vapor.length} parcels`, 14, 47);
  }
  ctx.restore();
}

function drawFieldOverlay(width, height, c) {
  if (!showFields) return;
  const arrow = (x1, y1, x2, y2, color) => {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 1.25;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - Math.cos(angle - .55) * 6, y2 - Math.sin(angle - .55) * 6);
    ctx.lineTo(x2 - Math.cos(angle + .55) * 6, y2 - Math.sin(angle + .55) * 6);
    ctx.closePath(); ctx.fill();
  };
  ctx.save();
  ctx.font = '8px ui-monospace, SFMono-Regular, Menlo, monospace';
  const vectorColor = 'rgba(47,116,145,.62)';
  const angle = c.tilt;
  const gravityLength = 18 + Math.abs(c.gravity) * 16;
  arrow(35, 34, 35 + Math.sin(angle) * gravityLength * Math.sign(c.gravity || 1),
    34 + Math.cos(angle) * gravityLength * Math.sign(c.gravity || 1), vectorColor);
  ctx.fillStyle = vectorColor; ctx.fillText(`g ${c.gravity.toFixed(1)}×`, 17, 22);
  const windLength = c.wind * 18;
  if (Math.abs(windLength) > 1) arrow(width * .5, 25, width * .5 + windLength, 25, 'rgba(62,137,173,.5)');
  ctx.fillStyle = 'rgba(62,105,125,.55)'; ctx.fillText(`WIND ${c.wind.toFixed(1)}`, width * .5 - 24, 14);

  const pressureStrength = Math.min(28, 7 + Math.abs(c.pressure - 1) * 3);
  const pressureColor = c.pressure >= 1 ? 'rgba(187,91,60,.5)' : 'rgba(63,132,180,.5)';
  for (let x = 100; x < width - 70; x += 115) {
    const inward = c.pressure >= 1;
    arrow(x, inward ? 3 : pressureStrength, x, inward ? pressureStrength : 3, pressureColor);
    arrow(x, inward ? height - 3 : height - pressureStrength, x, inward ? height - pressureStrength : height - 3, pressureColor);
  }
  for (let y = 100; y < height - 60; y += 105) {
    const inward = c.pressure >= 1;
    arrow(inward ? 3 : pressureStrength, y, inward ? pressureStrength : 3, y, pressureColor);
    arrow(inward ? width - 3 : width - pressureStrength, y, inward ? width - pressureStrength : width - 3, y, pressureColor);
  }
  ctx.fillStyle = pressureColor; ctx.fillText(`P ${c.pressure.toFixed(2)} atm`, width - 77, height - 14);

  const thermal = Math.max(0, Math.min(1, (chamberTemperature + 50) / 1350));
  const bar = ctx.createLinearGradient(0, height - 40, 0, 70);
  bar.addColorStop(0, '#55a9dd'); bar.addColorStop(.35, '#e6c85e'); bar.addColorStop(1, '#e45e3e');
  ctx.fillStyle = 'rgba(75,78,76,.12)'; ctx.fillRect(width - 13, 70, 3, height - 110);
  ctx.fillStyle = bar; ctx.fillRect(width - 13, height - 40 - (height - 110) * thermal, 3, (height - 110) * thermal);
  ctx.fillStyle = 'rgba(70,74,72,.48)'; ctx.fillText(`${Math.round(chamberTemperature)}°C`, width - 47, 64);
  ctx.fillText('FIELD OVERLAY · SIZE RESPONSE AMPLIFIED', 12, height - 13);
  ctx.restore();
}

function drawLiquidSurfaceDetails(p) {
  const mat = MATERIALS[p.type];
  const speed = Math.hypot(p.vx, p.vy);
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(Math.atan2(p.vy, p.vx));
  ctx.beginPath();
  ctx.ellipse(-mat.radius * .18, -mat.radius * .45, mat.radius * (.22 + Math.min(.15, speed * .01)), 1.1, 0, 0, Math.PI * 2);
  ctx.fillStyle = p.phase === 'molten' ? 'rgba(255,246,171,.65)' : 'rgba(255,255,255,.25)';
  ctx.fill();
  if (p.phase === 'molten' && p.previousPhase === 'solid' && p.transition < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - p.transition;
    ctx.strokeStyle = '#dfe6eb';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(-mat.radius * .8, -mat.radius * .42);
    ctx.lineTo(-mat.radius * .58, -mat.radius * .68);
    ctx.lineTo(mat.radius * .58, -mat.radius * .68);
    ctx.lineTo(mat.radius * .8, -mat.radius * .42);
    ctx.lineTo(mat.radius * .92, mat.radius * .58);
    ctx.lineTo(-mat.radius * .92, mat.radius * .58);
    ctx.closePath(); ctx.stroke();
    ctx.restore();
  }
  if (p.previousPhase === 'gas' && p.transition < 1) {
    const haze = 17 * (1 - p.transition);
    ctx.beginPath();
    ctx.arc(0, 0, haze, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(238,247,255,${(1 - p.transition) * .16})`;
    ctx.fill();
  } else if (p.previousPhase === 'frozen' && p.transition < 1) {
    ctx.save();
    ctx.globalAlpha = 1 - p.transition;
    ctx.strokeStyle = 'rgba(220,247,255,.85)';
    ctx.beginPath();
    const size = mat.radius * (1 - p.transition * .45);
    for (let i = 0; i < 6; i++) {
      const angle = i * Math.PI / 3;
      i ? ctx.lineTo(Math.cos(angle) * size, Math.sin(angle) * size)
        : ctx.moveTo(Math.cos(angle) * size, Math.sin(angle) * size);
    }
    ctx.closePath(); ctx.stroke(); ctx.restore();
  }
  const boilPoint = p.type === 'water' ? 100 : 125;
  const heat = Math.max(0, (conditions().temperature - boilPoint + 18) / 18);
  if (heat > 0 && p.seed < heat * .48) {
    ctx.beginPath();
    ctx.arc(0, -mat.radius * (.2 + (p.age % 900) / 900), 1.4 + heat * 1.7, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,.55)';
    ctx.lineWidth = .8;
    ctx.stroke();
  }
  ctx.restore();
}

function render() {
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const c = conditions();
  ctx.clearRect(0, 0, width, height);
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, 'rgba(129,158,170,.07)');
  gradient.addColorStop(1, 'rgba(186,174,150,.025)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.strokeStyle = 'rgba(74,88,91,.055)';
  ctx.lineWidth = 1;
  for (let x = 32; x < width; x += 32) { ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,height); ctx.stroke(); }
  for (let y = 32; y < height; y += 32) { ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(width,y); ctx.stroke(); }

  // Calibrated chamber edge: major ticks every 64 simulation pixels.
  ctx.save();
  ctx.strokeStyle = 'rgba(65,121,145,.28)';
  ctx.fillStyle = 'rgba(65,91,101,.48)';
  ctx.lineWidth = 1;
  ctx.font = '8px ui-monospace, SFMono-Regular, Menlo, monospace';
  for (let x = 64; x < width; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 7); ctx.stroke();
    ctx.fillText(`${x}`, x + 3, 11);
  }
  for (let y = 64; y < height; y += 64) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(7, y); ctx.stroke();
    ctx.fillText(`${y}`, 9, y + 3);
  }
  ctx.restore();

  const fluidTypes = new Set(particles
    .filter(p => p.phase === 'liquid' || p.phase === 'molten')
    .map(p => p.type));
  for (const type of fluidTypes) renderFluidLayer(type, width, height);
  renderFrozenWater(width, height);
  renderVapor(width, height);
  particles.sort((a,b) => (a.phase === 'gas') - (b.phase === 'gas'));
  for (const p of particles) {
    if (p.type === 'water' && p.phase === 'frozen') {
      continue;
    } else if (p.phase === 'liquid' || p.phase === 'molten' || p.phase === 'gas') {
      continue;
    } else {
      drawShape(p, MATERIALS[p.type]);
    }
  }
  for (const p of particles) drawPhaseTransition(p, MATERIALS[p.type]);

  // Temperature changes the atmosphere of the chamber as well as the matter.
  if (chamberTemperature > 80) {
    const heat = Math.min(.13, (chamberTemperature - 80) / 450);
    const warm = ctx.createLinearGradient(0, height, 0, 0);
    warm.addColorStop(0, `rgba(255,112,45,${heat})`);
    warm.addColorStop(1, 'rgba(255,112,45,0)');
    ctx.fillStyle = warm; ctx.fillRect(0,0,width,height);
  } else if (chamberTemperature < 0) {
    const cold = Math.min(.12, Math.abs(chamberTemperature) / 250);
    ctx.fillStyle = `rgba(116,205,255,${cold})`; ctx.fillRect(0,0,width,height);
  }

  const glass = ctx.createLinearGradient(0, 0, width, 0);
  glass.addColorStop(0, 'rgba(255,255,255,.18)');
  glass.addColorStop(.08, 'rgba(255,255,255,0)');
  glass.addColorStop(.92, 'rgba(255,255,255,0)');
  glass.addColorStop(1, 'rgba(118,105,81,.025)');
  ctx.fillStyle = glass; ctx.fillRect(0,0,width,height);
  drawFieldOverlay(width, height, c);
  drawTransitionStatus(width);
}

function updateAnalysis() {
  const c = conditions();
  const counts = { liquid: 0, solid: 0, gas: 0, frozen: 0, melting: 0 };
  const conversions = { boiling: 0, condensing: 0, freezing: 0, melting: 0, metalMelting: 0, metalSolidifying: 0 };
  let speed = 0;
  for (const p of particles) {
    counts[p.phase] = (counts[p.phase] || 0) + 1;
    speed += Math.hypot(p.vx,p.vy);
    if (p.transition < 1 && p.phase === 'gas' && p.previousPhase === 'liquid') conversions.boiling++;
    if (p.transition < 1 && p.phase === 'liquid' && p.previousPhase === 'gas') conversions.condensing++;
    if (p.transition < 1 && p.phase === 'frozen' && p.previousPhase === 'liquid') conversions.freezing++;
    if (p.phase === 'melting' || (p.transition < 1 && p.phase === 'liquid' && p.previousPhase === 'frozen')) conversions.melting++;
    if (p.transition < 1 && p.phase === 'molten' && p.previousPhase === 'solid') conversions.metalMelting++;
    if (p.transition < 1 && p.phase === 'solid' && p.previousPhase === 'molten') conversions.metalSolidifying++;
  }
  const averageSpeed = particles.length ? speed / particles.length : 0;
  const dominant = Object.entries(counts).sort((a,b) => b[1] - a[1])[0];
  const typeCounts = {};
  for (const p of particles) typeCounts[p.type] = (typeCounts[p.type] || 0) + 1;
  const dominantType = Object.entries(typeCounts).sort((a,b) => b[1] - a[1])[0]?.[0];
  const substance = dominantType ? MATERIALS[dominantType] : null;
  ui.particleCount.textContent = particles.length;
  ui.phaseMetric.textContent = particles.length ? dominant[0][0].toUpperCase() + dominant[0].slice(1) : '—';
  ui.speedMetric.textContent = particles.length ? `${averageSpeed.toFixed(1)} px/s` : '—';
  ui.pressureMetric.textContent = `${c.pressure.toFixed(2)} atm`;
  ui.chamberTempMetric.textContent = `${Math.round(chamberTemperature)} °C`;
  ui.targetTempMetric.textContent = `${c.temperature} °C`;
  ui.gravityMetric.textContent = `${(c.gravity * 9.81).toFixed(2)} m/s²`;
  ui.densityMetric.textContent = `${c.fluidDensity.toFixed(2)} g/cm³`;
  const referenceBoiling = dominantType === 'water' ? 100
    : dominantType === 'oil' ? 125 : substance?.boiling;
  const effectiveBoiling = Number.isFinite(referenceBoiling)
    ? referenceBoiling + 30 * Math.log(Math.max(.2, c.pressure)) : null;
  ui.boilingMetric.textContent = effectiveBoiling === null ? '—' : `${effectiveBoiling.toFixed(1)} °C`;
  const relativeVolume = particles.length
    ? particles.reduce((sum, p) => sum + (p.materialScale || 1) ** 3, 0) / particles.length : null;
  ui.volumeMetric.textContent = relativeVolume === null ? '—' : `${(relativeVolume * 100).toFixed(1)}% V₀`;
  const regime = !dominantType ? '—' : dominantType === 'sand' ? 'Granular solid'
    : dominant?.[0] === 'gas' ? 'Compressible gas'
    : dominant?.[0] === 'liquid' || dominant?.[0] === 'molten' ? 'Viscous continuum'
    : dominantType === 'rubber' ? 'Elastic solid' : 'Rigid solid';
  ui.regimeMetric.textContent = regime;
  ui.energyMetric.textContent = averageSpeed > 4 ? 'High' : averageSpeed > 1.5 ? 'Medium' : 'Low';
  ui.substanceMetric.textContent = substance?.name || '—';
  ui.formulaMetric.textContent = substance?.formula || '—';
  ui.molarMassMetric.textContent = substance?.molarMass ? `${substance.molarMass.toFixed(3)} g/mol` : '—';

  if (substance?.scientific && particles.length) {
    const phaseName = dominant?.[0] || 'solid';
    ui.phaseBadge.textContent = `${substance.name} · ${phaseName}`;
    ui.observation.textContent = `${substance.formula} has a molar mass of ${substance.molarMass.toFixed(3)} g/mol and a modeled density of ${substance.density} g/cm³. At ${Math.round(chamberTemperature)} °C it is ${phaseName}; reference melting point ${substance.melting} °C and boiling point ${substance.boiling} °C.`;
    return;
  }

  if (conversions.metalMelting) {
    ui.phaseBadge.textContent = 'MELTING  ·  METAL → LIQUID';
    ui.observation.textContent = `The metal has passed its melting point. Reflective ingots glow, lose their fixed shape, and merge into a dense orange stream of molten metal.`;
  } else if (conversions.metalSolidifying) {
    ui.phaseBadge.textContent = 'SOLIDIFYING  ·  LIQUID → METAL';
    ui.observation.textContent = `The molten metal is losing thermal energy. Its glow fades as the liquid contracts and reforms into solid reflective ingots.`;
  } else if (conversions.boiling) {
    ui.phaseBadge.textContent = 'BOILING  ·  LIQUID → GAS';
    ui.observation.textContent = `${conversions.boiling} heated droplets are visibly shrinking into expanding steam clouds. The new gas rises, spreads out, and responds strongly to wind.`;
  } else if (conversions.condensing) {
    ui.phaseBadge.textContent = 'CONDENSING  ·  GAS → LIQUID';
    ui.observation.textContent = `Cooling vapor is visibly collapsing into liquid droplets. The droplets become denser, fall, and collect at the bottom.`;
  } else if (conversions.freezing) {
    ui.phaseBadge.textContent = 'FREEZING  ·  LIQUID → SOLID';
    ui.observation.textContent = `Liquid cores are shrinking while crystalline shells grow around them. Motion decreases as the material becomes solid.`;
  } else if (conversions.melting) {
    ui.phaseBadge.textContent = 'MELTING  ·  SOLID → LIQUID';
    ui.observation.textContent = `Ice crystals are collapsing into visible pools of water before becoming free-flowing droplets.`;
  } else if (counts.molten) {
    ui.phaseBadge.textContent = 'Molten metal';
    ui.observation.textContent = `The metal is fully liquid. It flows as a dense, highly viscous glowing material and will solidify again below roughly 1000 °C.`;
  } else if (counts.gas) {
    ui.phaseBadge.textContent = 'Gas phase';
    ui.observation.textContent = `The liquid has become gas. The pale steam clouds rise, expand, drift with wind, and slowly dissipate.`;
  } else if (counts.frozen) {
    ui.phaseBadge.textContent = 'Freezing';
    ui.observation.textContent = `Below its freezing point, water loses mobility and behaves like a loose solid. Raise the temperature above 0 °C to restore flow.`;
  } else if (counts.melting) {
    ui.phaseBadge.textContent = 'Ice melting';
    ui.observation.textContent = `The temperature is above ice's melting point. The simplified model reduces its stability as thermal energy increases.`;
  } else if (counts.liquid && counts.solid) {
    const floating = particles.some(p => p.phase === 'solid' && MATERIALS[p.type].density < c.fluidDensity);
    ui.phaseBadge.textContent = 'Mixed materials';
    ui.observation.textContent = floating
      ? `Some objects are less dense than the surrounding liquid, so buoyancy opposes gravity and keeps them near the surface. Denser objects sink.`
      : `The solid objects are denser than the liquid and tend to sink. Increase liquid density to strengthen buoyancy.`;
  } else if (counts.liquid) {
    ui.phaseBadge.textContent = 'Liquid phase';
    ui.observation.textContent = c.viscosity > .65
      ? `High viscosity resists motion, so the liquid flows slowly and keeps a thicker shape.`
      : `The liquid flows under gravity and spreads across the container. Tilt and wind redirect its motion.`;
  } else if (counts.solid) {
    ui.phaseBadge.textContent = 'Solid phase';
    ui.observation.textContent = `Solid objects retain their shape, collide, bounce according to their material, and accelerate with gravity.`;
  } else {
    ui.phaseBadge.textContent = 'Ready';
    ui.observation.textContent = `Add a material to begin. Matter Lab will explain buoyancy, flow, phase changes, and forces as they happen.`;
  }
  if (particles.length && Math.abs(c.pressure - 1) > .05) {
    const response = c.pressure < 1
      ? ` Reduced pressure lowers boiling thresholds and lets gases occupy more volume.`
      : ` Elevated pressure raises boiling thresholds, compresses gases, and slightly compresses liquids and solids.`;
    ui.observation.textContent += response;
  }
}

function frame(now) {
  const dt = Math.min(32, now - lastTime || 16.7);
  lastTime = now;
  fpsAverage = fpsAverage * .92 + (1000 / dt) * .08;
  ui.fpsValue.textContent = Math.round(fpsAverage);
  if (running) {
    physicsAccumulator = Math.min(100, physicsAccumulator + dt * conditions().simulationSpeed);
    const fixedStep = 1000 / 60;
    while (physicsAccumulator >= fixedStep) {
      simulate(fixedStep);
      physicsAccumulator -= fixedStep;
    }
  }
  render();
  analysisClock += dt;
  if (analysisClock > 180) { analysisClock = 0; updateAnalysis(); }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

ui.pauseButton.addEventListener('click', () => {
  running = !running;
  ui.pauseButton.textContent = running ? 'Pause' : 'Resume';
  ui.statusText.textContent = running ? 'Simulation running' : 'Simulation paused';
  document.querySelector('.status-dot').style.background = running ? 'var(--accent)' : '#f0b44e';
});
ui.clearButton.addEventListener('click', () => {
  particles = [];
  ui.emptyState.classList.remove('hidden');
  updateAnalysis();
});
ui.resetButton.addEventListener('click', () => {
  particles = [];
  chamberTemperature = 22;
  physicsAccumulator = 0;
  selectedTool = 'water';
  running = true;
  Object.assign(ui.gravity, { value: 1 });
  Object.assign(ui.wind, { value: 0 });
  Object.assign(ui.temperature, { value: 22 });
  Object.assign(ui.pressure, { value: 1 });
  Object.assign(ui.viscosity, { value: .42 });
  Object.assign(ui.density, { value: 1 });
  Object.assign(ui.tilt, { value: 0 });
  Object.assign(ui.simulationSpeed, { value: 1 });
  document.querySelectorAll('.tool').forEach(button =>
    button.classList.toggle('active', button.dataset.material === 'water'));
  ui.pauseButton.textContent = 'Pause';
  ui.statusText.textContent = 'Simulation running';
  document.querySelector('.status-dot').style.background = 'var(--accent)';
  ui.emptyState.classList.remove('hidden');
  updateControls();
  updateMaterialCard();
  updateAnalysis();
});

function chooseMaterial(type) {
  selectedTool = type;
  document.querySelectorAll('.tool').forEach(button =>
    button.classList.toggle('active', button.dataset.material === type));
  updateMaterialCard();
}

function loadExperiment(name) {
  if (!name) return;
  particles = [];
  const width = canvas.clientWidth, height = canvas.clientHeight;
  const add = (type, count, x, y) => {
    for (let i = 0; i < count; i++) spawn(x + (Math.random() - .5) * 90, y + Math.random() * 35, type);
  };
  if (name === 'water-cycle') {
    ui.temperature.value = 110; ui.simulationSpeed.value = 1.5;
    add('water', 14, width * .5, height * .25); chooseMaterial('water');
  } else if (name === 'buoyancy') {
    ui.temperature.value = 22; ui.density.value = 1;
    add('water', 24, width * .5, height * .32);
    add('ice', 3, width * .4, height * .2); add('metal', 3, width * .62, height * .2);
    chooseMaterial('water');
  } else if (name === 'freezing') {
    ui.temperature.value = -15; ui.simulationSpeed.value = 1.5;
    add('water', 18, width * .5, height * .28); chooseMaterial('water');
  } else if (name === 'molten-metal') {
    ui.temperature.value = 1150; ui.simulationSpeed.value = 1.5;
    add('metal', 14, width * .5, height * .2); chooseMaterial('metal');
  }
  chamberTemperature = 22;
  ui.emptyState.classList.add('hidden');
  updateControls();
  ui.scenarioSelect.value = '';
}

ui.scenarioSelect.addEventListener('change', () => loadExperiment(ui.scenarioSelect.value));
ui.snapshotButton.addEventListener('click', () => {
  const link = document.createElement('a');
  link.download = `matter-lab-${new Date().toISOString().slice(0, 10)}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
});
ui.visualizeButton.addEventListener('click', () => {
  showFields = !showFields;
  ui.visualizeButton.textContent = showFields ? 'Fields on' : 'Fields off';
  ui.visualizeButton.classList.toggle('active-overlay', showFields);
});

document.addEventListener('keydown', event => {
  if (event.target.matches('input, select')) return;
  if (event.code === 'Space') { event.preventDefault(); ui.pauseButton.click(); }
  if (event.key.toLowerCase() === 'c') ui.clearButton.click();
  const shortcuts = ['water','oil','metal','rubber','ice','mercury','ethanol','aluminum','paraffin','stone'];
  if (/^[0-9]$/.test(event.key)) chooseMaterial(shortcuts[event.key === '0' ? 9 : +event.key - 1]);
});
