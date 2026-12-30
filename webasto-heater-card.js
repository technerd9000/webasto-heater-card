// Animated diagram of the heater, both water loops and the fuel tank, for Home Assistant.
// See README.md for how to install it and which entities it uses.
//
//   type: custom:webasto-heater-card
//   prefix: diesel_water_heater   # optional: the start of the controller's entity IDs
//   entities:                     # optional: any entity that has been renamed
//     return: sensor.my_return_temperature

const ENTITIES = {
  status: ["sensor", "status"],
  fault: ["sensor", "fault"],
  load: ["select", "load"],
  heater: ["binary_sensor", "heater_request"],
  pump: ["binary_sensor", "secondary_pump"],
  hot_tub_target: ["number", "hot_tub_target"],
  radiator_target: ["number", "radiator_target"],
  heater_outlet: ["sensor", "heater_outlet_temperature"],
  exchanger: ["sensor", "heat_exchanger_temperature"],
  outlet: ["sensor", "secondary_outlet_temperature"],
  return: ["sensor", "secondary_return_temperature"],
  exhaust: ["sensor", "exhaust_temperature"],
  case: ["sensor", "case_temperature"],
  case_hot: ["binary_sensor", "case_hot"],
  fuel: ["sensor", "fuel_level"],
  fuel_reading: ["sensor", "fuel_reading"],
  fuel_hours: ["sensor", "minimum_fuel_time_remaining"],
  fuel_leak: ["binary_sensor", "fuel_leak_suspected"],
  coolant: ["binary_sensor", "coolant_low"],
  maintenance: ["switch", "maintenance_mode"],
};

const LIT_EXHAUST = 70; // °C, hotter than this means the burner is lit
const COLOURS = [[15, [59, 130, 246]], [35, [20, 184, 166]], [50, [245, 158, 11]], [75, [239, 68, 68]]];
const FUEL_TOP = 132, FUEL_HEIGHT = 96;

function colour(celsius) {
  if (celsius === null) return "var(--disabled-text-color, #9ca3af)";
  if (celsius <= COLOURS[0][0]) return `rgb(${COLOURS[0][1]})`;
  for (let i = 1; i < COLOURS.length; i++) {
    const [high, to] = COLOURS[i], [low, from] = COLOURS[i - 1];
    if (celsius <= high) {
      const part = (celsius - low) / (high - low);
      return `rgb(${from.map((c, n) => Math.round(c + (to[n] - c) * part))})`;
    }
  }
  return `rgb(${COLOURS[COLOURS.length - 1][1]})`;
}

// A closed loop with rounded corners. Its water changes colour from the top run to the bottom run,
// which is what happens inside the heat exchanger.
const loop = (name, left, right, clockwise) => {
  const top = 78, bottom = 266, r = 16;
  const path = clockwise
    ? `M${left + r} ${top} H${right - r} Q${right} ${top} ${right} ${top + r} V${bottom - r} Q${right} ${bottom} ${right - r} ${bottom} H${left + r} Q${left} ${bottom} ${left} ${bottom - r} V${top + r} Q${left} ${top} ${left + r} ${top}Z`
    : `M${left + r} ${top} Q${left} ${top} ${left} ${top + r} V${bottom - r} Q${left} ${bottom} ${left + r} ${bottom} H${right - r} Q${right} ${bottom} ${right} ${bottom - r} V${top + r} Q${right} ${top} ${right - r} ${top}Z`;
  return `
    <linearGradient id="${name}" gradientUnits="userSpaceOnUse" x1="0" y1="126" x2="0" y2="220">
      <stop offset="0" data-stop="${name}-top"/><stop offset="1" data-stop="${name}-bottom"/>
    </linearGradient>
    <path class="wall" d="${path}"/><path class="water" stroke="url(#${name})" d="${path}"/>
    <path class="flow ${name}" d="${path}"/>`;
};

const label = (name, x, y, caption) => `
  <g class="tap" data-tap="${name}" tabindex="0" role="button" aria-label="${caption}">
    <rect class="hit" x="${x - 33}" y="${y - 30}" width="66" height="38" rx="6"/>
    <text class="caption" x="${x}" y="${y - 16}">${caption}</text>
    <text class="value" data-text="${name}" x="${x}" y="${y}">--</text>
  </g>`;

const rotor = (x, y, size, name) => `
  <circle class="pump" cx="${x}" cy="${y}" r="${size}"/>
  <g transform="translate(${x} ${y}) scale(${size / 16})"><g class="rotor ${name}">
    ${[0, 90, 180, 270].map((turn) => `<path transform="rotate(${turn})" d="M0 0 Q2 -9 9 -8"/>`).join("")}</g></g>`;

const steam = (...xs) => `<g class="steam">${xs.map((x) => `<path d="M${x} 122 q-5 -5 0 -10 t0 -10"/>`).join("")}</g>`;

const DIAGRAM = `
<svg viewBox="0 0 400 312" role="group" aria-label="Diagram of the heating system">
  <defs>
    <linearGradient id="flame-outer" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ef4444"/><stop offset="1" stop-color="#fb923c"/></linearGradient>
    <linearGradient id="flame-inner" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fde047"/><stop offset="1" stop-color="#fbbf24"/></linearGradient>
    <linearGradient id="diesel" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f0b94a"/><stop offset="1" stop-color="#cf8f22"/></linearGradient>
    <clipPath id="fuel-clip"><rect x="14" y="${FUEL_TOP}" width="28" height="${FUEL_HEIGHT}" rx="7"/></clipPath>
    <clipPath id="tub-clip"><path d="M304 160 H380 L374 208 Q373 216 365 216 H319 Q311 216 310 208Z"/></clipPath>
  </defs>

  <rect class="part" x="190" y="112" width="68" height="120" rx="14"/>
  <path class="plates" d="${[...Array(7)].map((_, i) => `M216 ${130 + i * 14} l8 -5 l8 5`).join(" ")}"/>
  ${loop("primary", 112, 204, true)}
  ${loop("secondary", 244, 342, false)}
  <text class="caption" x="224" y="304">Exchanger</text>

  <g class="tap" data-tap="coolant" tabindex="0" role="button" aria-label="Header tank">
    <path class="wall thin" d="M158 50 V72"/>
    <rect class="part" x="136" y="20" width="44" height="32" rx="11"/>
    <path class="coolant" data-id="coolant" d="M141 36 q5.6 -3 11.3 0 t11.3 0 t11.4 0 V40 Q175 47 168 47 H148 Q141 47 141 40Z"/>
    <text class="caption" x="158" y="13">Header tank</text>
  </g>

  <g class="tap" data-tap="fuel" tabindex="0" role="button">
    <path class="fuel-line" d="M42 212 H68"/><path class="fuel-flow" d="M42 212 H68"/>
    <rect class="cap" x="20" y="120" width="16" height="9" rx="3"/>
    <rect class="part" x="10" y="${FUEL_TOP - 4}" width="36" height="${FUEL_HEIGHT + 8}" rx="11"/>
    <g clip-path="url(#fuel-clip)"><rect class="fuel" data-id="fuel" x="14" y="${FUEL_TOP}" width="28" height="${FUEL_HEIGHT}"/></g>
    <text class="caption" x="28" y="94">Fuel</text>
    <text class="value" data-text="fuel" x="28" y="111">--</text>
  </g>

  <g class="tap" data-tap="heater_outlet" tabindex="0" role="button" aria-label="Heater outlet temperature">
    <g class="smoke"><circle cx="84" cy="106" r="5"/><circle cx="84" cy="106" r="5"/><circle cx="84" cy="106" r="5"/></g>
    <path class="stack" d="M84 130 V112"/>
    <rect class="part" x="66" y="124" width="92" height="112" rx="16"/>
    <g class="flame">
      <path fill="url(#flame-outer)" d="M112 134 C122 149 134 157 134 174 C134 188 124 196 112 196 C100 196 90 188 90 174 C90 163 99 159 102 147 C106 151 110 147 112 134Z"/>
      <path fill="url(#flame-inner)" d="M113 160 C118 168 124 172 124 181 C124 189 119 193 112 193 C105 193 100 189 100 181 C100 173 108 171 113 160Z"/>
    </g>
    <text class="value" data-text="heater_outlet" x="112" y="215">--</text>
    <text class="caption" x="112" y="229">Heater</text>
  </g>

  <g class="tap" data-tap="load" tabindex="0" role="button" aria-label="Load">
    ${steam(326, 342, 358)}
    <rect class="part" x="296" y="124" width="92" height="112" rx="16"/>
    <g data-id="tub">
      <path class="vessel" d="M302 148 H382 L374 208 Q373 216 365 216 H319 Q311 216 310 208Z"/>
      <g clip-path="url(#tub-clip)"><path class="waves" data-id="tub-water" d="M256 164 q12 -7 24 0 t24 0 t24 0 t24 0 t24 0 t24 0 V220 H256Z"/></g>
    </g>
    <g data-id="radiator">${[0, 1, 2, 3, 4].map((i) => `<rect class="fin" x="${306 + i * 15}" y="140" width="12" height="76" rx="6"/>`).join("")}</g>
    <text class="on-load value" data-text="target" x="342" y="193"></text>
    <text class="caption" data-text="load" x="342" y="229"></text>
  </g>

  <g aria-hidden="true">${rotor(158, 266, 11, "inner")}</g>
  <g class="tap" data-tap="pump" tabindex="0" role="button" aria-label="Secondary pump">
    ${rotor(286, 266, 16, "outer")}
    <text class="caption" x="286" y="304">Pump</text>
  </g>

  ${label("exhaust", 84, 58, "Exhaust")}
  ${label("exchanger", 224, 290, "").replace('aria-label=""', 'aria-label="Heat exchanger temperature"')}
  ${label("outlet", 294, 62, "Outlet")}
  ${label("return", 350, 304, "Return")}
</svg>`;

const STYLE = `
  ha-card { padding: 16px; overflow: hidden; --line: color-mix(in srgb, var(--primary-text-color) 22%, transparent); }
  header { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  h2 { margin: 0; font-size: 1.35rem; font-weight: 500; color: var(--primary-text-color); }
  .chip { border: 0; border-radius: 16px; padding: 6px 12px; font: inherit; font-size: .875rem; cursor: pointer;
    color: var(--primary-text-color); background: color-mix(in srgb, var(--primary-text-color) 8%, transparent); }
  .case-hot .chip { background: color-mix(in srgb, var(--error-color, #db4437) 25%, transparent); font-weight: 600; }
  .alert { margin: 12px 0 0; padding: 10px 12px; border-radius: 10px; color: var(--primary-text-color);
    background: color-mix(in srgb, var(--error-color, #db4437) 18%, transparent); }
  .alert.note { background: color-mix(in srgb, var(--warning-color, #ffa600) 22%, transparent); }
  .alert:empty { display: none; }
  svg { display: block; width: 100%; max-width: 680px; margin: 14px auto 0; }
  text { font-family: inherit; fill: var(--primary-text-color); text-anchor: middle; }
  .caption { font-size: 12px; fill: var(--secondary-text-color); }
  .value { font-size: 16px; font-weight: 600; }
  .on-load { paint-order: stroke; stroke: var(--card-background-color, #fff); stroke-width: 4px; stroke-linejoin: round; }
  .tap { cursor: pointer; outline: none; }
  .tap:focus-visible .hit, .tap:focus-visible .part, .tap:focus-visible .pump { stroke: var(--primary-color); stroke-width: 3; }
  .hit { fill: transparent; }
  .part, .pump { fill: color-mix(in srgb, var(--primary-text-color) 5%, var(--card-background-color, #fff)); stroke: var(--line); stroke-width: 1.5; }
  .wall, .water, .flow, .plates, .steam, .rotor { fill: none; stroke-linecap: round; stroke-linejoin: round; }
  .wall { stroke: var(--line); stroke-width: 13; }
  .wall.thin { stroke-width: 6; stroke-linecap: butt; }
  .water { stroke-width: 9; }
  stop[data-stop] { transition: stop-color 1s; }
  .flow { stroke: #fff; stroke-width: 3; stroke-dasharray: .1 15.9; opacity: 0; }
  .plates { stroke: var(--line); stroke-width: 2; }
  .cap { fill: var(--line); }
  .coolant { fill: #3b82f6; opacity: .7; }
  .coolant.low { fill: var(--error-color, #db4437); opacity: 1; }
  .fuel { fill: url(#diesel); transition: transform 1s; }
  .fuel.low { fill: var(--error-color, #db4437); }
  .fuel-line { stroke: var(--line); stroke-width: 5; }
  .fuel-flow { stroke: #e0a02f; stroke-width: 3; stroke-dasharray: .1 7.9; stroke-linecap: round; opacity: 0; }
  .stack { stroke: var(--secondary-text-color); stroke-width: 9; opacity: .6; }
  .smoke circle { fill: var(--secondary-text-color); opacity: 0; }
  .flame { opacity: .15; filter: grayscale(1); transform-origin: 112px 196px; }
  .vessel { fill: var(--card-background-color, #fff); stroke: var(--line); stroke-width: 2; }
  .fin { stroke: var(--line); stroke-width: 1; transition: fill 1s; }
  .waves { opacity: .75; transition: fill 1s; }
  .steam { stroke: var(--secondary-text-color); stroke-width: 2.5; opacity: 0; }
  .rotor { stroke: var(--secondary-text-color); stroke-width: 3.2; }
  .heater-on .flow.primary, .pump-on .flow.secondary { opacity: .9; animation: flow 1s linear infinite; }
  .heater-on .fuel-flow { opacity: 1; animation: fuel 1.2s linear infinite; }
  .heater-on .flame { opacity: .45; filter: none; animation: flicker 1.6s ease-in-out infinite; }
  .lit .flame { opacity: 1; animation-duration: .8s; }
  .lit .smoke circle { animation: smoke 3s linear infinite; }
  .lit .smoke circle:nth-child(2) { animation-delay: 1s; } .lit .smoke circle:nth-child(3) { animation-delay: 2s; }
  .heater-on .rotor.inner, .pump-on .rotor.outer { stroke: var(--primary-color); animation: spin 1.2s linear infinite; }
  .pump-on .waves { animation: waves 2.6s linear infinite; }
  .warm .steam { opacity: .5; animation: rise 2.8s ease-in-out infinite; }
  .offline svg { opacity: .4; }
  @keyframes flow { to { stroke-dashoffset: -16; } }
  @keyframes fuel { to { stroke-dashoffset: -8; } }
  @keyframes spin { to { transform: rotate(360deg); } }
  @keyframes waves { to { transform: translateX(48px); } }
  @keyframes flicker { 0%, 100% { transform: scale(1, 1); } 30% { transform: scale(.95, 1.05); } 65% { transform: scale(1.03, .95); } }
  @keyframes smoke { 0% { opacity: .5; transform: none; } 100% { opacity: 0; transform: translate(6px, -36px); } }
  @keyframes rise { 0%, 100% { transform: translateY(2px); opacity: .15; } 50% { transform: translateY(-3px); opacity: .6; } }
  @media (prefers-reduced-motion: reduce) { * { animation: none !important; } }
`;

class WebastoHeaterCard extends HTMLElement {
  setConfig(config) {
    const prefix = config.prefix || "diesel_water_heater";
    this._ids = {};
    for (const [key, [domain, name]] of Object.entries(ENTITIES)) this._ids[key] = `${domain}.${prefix}_${name}`;
    for (const [key, id] of Object.entries(config.entities || {})) {
      if (!(key in ENTITIES)) throw new Error(`Unknown entity "${key}". Use one of: ${Object.keys(ENTITIES).join(", ")}`);
      this._ids[key] = id;
    }
    this._seen = null;
    if (this._hass) this.hass = this._hass;
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._ids) return;
    const states = Object.values(this._ids).map((id) => hass.states[id]);
    if (this._seen && states.every((state, i) => state === this._seen[i])) return;
    this._seen = states;
    if (!this._root) this._build();
    this._update();
  }

  getCardSize() { return 7; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: "auto" }; }
  static getStubConfig() { return {}; }

  _build() {
    this._root = this.attachShadow({ mode: "open" });
    this._root.innerHTML = `<style>${STYLE}</style><ha-card>
      <header><h2 data-text="status"></h2><button class="chip" data-tap="case" data-text="case"></button></header>
      <div class="alert" role="alert" data-text="alert"></div>
      <div class="alert note" role="status" data-text="note"></div>${DIAGRAM}</ha-card>`;
    this._card = this._root.querySelector("ha-card");
    const open = (event) => {
      const target = event.target.closest("[data-tap]");
      if (!target) return;
      if (event.type === "keydown") {
        // Buttons turn these keys into clicks by themselves
        if (target.tagName === "BUTTON" || (event.key !== "Enter" && event.key !== " ")) return;
        event.preventDefault();
      }
      this.dispatchEvent(new CustomEvent("hass-more-info", {
        bubbles: true, composed: true, detail: { entityId: this._ids[target.dataset.tap] },
      }));
    };
    this._root.addEventListener("click", open);
    this._root.addEventListener("keydown", open);
  }

  _state(key) {
    const state = this._hass.states[this._ids[key]];
    return !state || state.state === "unavailable" || state.state === "unknown" ? null : state.state;
  }
  _number(key) {
    const value = parseFloat(this._state(key));
    return Number.isFinite(value) ? value : null;
  }
  _celsius(key) {
    const value = this._number(key);
    const unit = this._hass.states[this._ids[key]]?.attributes.unit_of_measurement;
    return value !== null && unit === "°F" ? (value - 32) / 1.8 : value;
  }
  _degrees(key, digits = 1) {
    const value = this._number(key);
    return value === null ? "--" : `${value.toFixed(digits)}°`;
  }
  _text(name, value) { this._root.querySelector(`[data-text="${name}"]`).textContent = value; }
  _id(name) { return this._root.querySelector(`[data-id="${name}"]`); }

  _update() {
    const status = this._state("status");
    const heater = this._state("heater") === "on", pump = this._state("pump") === "on";
    const exhaust = this._celsius("exhaust");
    const lit = heater && (exhaust === null || exhaust === 0 || exhaust >= LIT_EXHAUST);
    const radiators = this._state("load") === "Radiators";
    const water = this._celsius(radiators ? "outlet" : "return");

    this._card.classList.toggle("offline", status === null);
    this._card.classList.toggle("heater-on", heater);
    this._card.classList.toggle("lit", lit);
    this._card.classList.toggle("pump-on", pump);
    this._card.classList.toggle("warm", water !== null && water >= 30);

    this._text("status", status ?? (this._hass.states[this._ids.status] ? "Controller offline" : "Controller not found"));
    const fault = this._state("fault");
    const alerts = [];
    if (fault && fault !== "None") alerts.push(`Fault: ${fault}`);
    if (this._state("fuel_leak") === "on") alerts.push("Fuel level is falling while the heater is off. Check for a leak");
    if (this._state("case_hot") === "on" && fault !== "Case too hot") alerts.push("The case is hot");
    if (this._state("coolant") === "on" && fault !== "Low coolant") alerts.push("The header tank is low");
    if (!this._hass.states[this._ids.status]) alerts.push(`No entity ${this._ids.status}. Set "prefix" or "entities" on this card`);
    this._text("alert", alerts.join(". "));
    this._text("note", this._state("maintenance") === "on" ? "Heating and priming are locked for maintenance" : "");
    this._text("case", `Case ${this._degrees("case", 0)}`);
    this._card.classList.toggle("case-hot", this._state("case_hot") === "on");

    for (const key of ["heater_outlet", "outlet", "return"]) this._text(key, this._degrees(key));
    this._text("exchanger", this._degrees("exchanger", 0));
    this._text("exhaust", this._degrees("exhaust", 0));
    const stops = {
      "primary-top": "heater_outlet", "primary-bottom": "exchanger", "secondary-top": "outlet", "secondary-bottom": "return",
    };
    for (const [name, key] of Object.entries(stops))
      this._root.querySelector(`[data-stop="${name}"]`).style.stopColor = colour(this._celsius(key));

    this._text("load", radiators ? "Radiators" : "Hot tub");
    this._text("target", `Set ${this._degrees(radiators ? "radiator_target" : "hot_tub_target").replace(".0°", "°")}`);
    this._id("tub").style.display = radiators ? "none" : "";
    this._id("radiator").style.display = radiators ? "" : "none";
    this._id("tub-water").style.fill = colour(water);
    for (const fin of this._root.querySelectorAll(".fin")) fin.style.fill = colour(water);

    // Unknown unless a level sensor is fitted and enabled
    this._id("coolant").classList.toggle("low", this._state("coolant") === "on");

    const fuel = this._number("fuel"), above = this._state("fuel_reading") === "Full or nearly";
    const hours = this._number("fuel_hours");
    this._text("fuel", fuel === null ? "--" : above ? "Full" : `${Math.round(fuel)}%`);
    const level = fuel === null ? 0 : Math.min(Math.max(fuel, 0), 100) / 100;
    this._id("fuel").style.transform = `translateY(${(1 - level) * FUEL_HEIGHT}px)`;
    this._id("fuel").classList.toggle("low", level < 0.2);
    this._root.querySelector('[data-tap="fuel"]').setAttribute("aria-label",
      fuel === null ? "Fuel level unknown" : `Fuel ${above ? "full or nearly" : Math.round(fuel) + "%"}, at least ${hours ?? "?"} hours`);
  }
}

if (!customElements.get("webasto-heater-card")) {
  customElements.define("webasto-heater-card", WebastoHeaterCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "webasto-heater-card",
    name: "Webasto heater",
    description: "Animated diagram of the heater, water loops and fuel tank",
  });
}
