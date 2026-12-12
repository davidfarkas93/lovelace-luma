import { LitElement, css, html, nothing, svg } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { flowMotionToggle, flowParticles, lumaFlowMotionStyles } from "../flow-motion";
import { localized } from "../localize";
import { entityAvailable, entityMeasurement, formatNumber } from "../presentation";
import { lumaTokens } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";

interface Boiler {
  connection_entity?: string;
  burner_entity: string;
  heating_entity: string;
  hot_water_entity: string;
}

interface Config {
  type: string;
  title?: string;
  language?: string;
  boiler?: Boiler;
  climate_entities?: string[];
  readings?: { entity: string; name: string; icon?: string; decimals?: number }[];
}

const paths = {
  boiler: "M80 47 C145 47 142 30 217 30 S315 35 391 43",
  air: "M87 116 C150 116 147 84 219 84 S313 61 391 53",
  airHeat: "M87 109 C150 109 141 66 218 66 S314 52 391 47",
  water: "M80 58 C143 58 146 117 221 117 S314 117 391 117",
};
const arrows = { boiler: "M217 26l5 4-5 4", air: "M218 80l5 4-5 4", airHeat: "M218 62l5 4-5 4", water: "M221 113l5 4-5 4" };
type Route = keyof typeof paths;
type Tone = "heat" | "cool" | "water";

@customElement("luma-climate-flow-card")
export class LumaClimateFlowCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private paused = false;

  static styles = [lumaTokens, lumaFlowMotionStyles, css`
    :host { display:block; min-width:0; container-type:inline-size; }
    ha-card { display:grid; align-content:start; gap:9px; box-sizing:border-box; padding:16px 18px 13px;
      border:1px solid var(--luma-border); border-radius:var(--luma-radius-hero); background:var(--luma-surface); box-shadow:var(--luma-shadow); }
    .header { display:flex; align-items:start; justify-content:space-between; gap:8px; }
    h2 { margin:0; font-size:var(--luma-text-md); line-height:1.25; }
    .status { display:grid; justify-items:center; gap:3px; text-align:center; }
    .status strong { font-size:clamp(21px,5.1cqi,31px); font-weight:var(--luma-weight-title); line-height:1.1; letter-spacing:-.035em; }
    .status small { color:var(--luma-muted); font-size:var(--luma-text-xs); line-height:1.4; }
    .scene { display:block; width:min(100%, 720px); max-height:225px; margin-inline:auto; overflow:visible; }
    .device { color:var(--luma-muted); }
    .device[data-active] { color:var(--primary-text-color); }
    .device text { fill:currentColor; font:600 13px system-ui,sans-serif; text-anchor:middle; }
    .art { fill:none; stroke:currentColor; stroke-width:1.65; stroke-linecap:round; stroke-linejoin:round; }
    [data-tone="heat"] { --flow-color:color-mix(in srgb,var(--warning-color) 85%,#ff714f); }
    [data-tone="cool"] { --flow-color:var(--primary-color); }
    [data-tone="water"] { --flow-color:#52cabd; }
    .pipe,.pipe-glow,.direction { fill:none; stroke-linecap:round; stroke-linejoin:round; vector-effect:non-scaling-stroke; }
    .pipe { stroke:color-mix(in srgb,var(--luma-muted) 24%,transparent); stroke-width:1.5px; }
    .route[data-tone] .pipe { stroke:color-mix(in srgb,var(--flow-color) 65%,transparent); stroke-width:2px; }
    .pipe-glow { stroke:var(--flow-color); stroke-width:15px; opacity:.13; }
    .direction { stroke:var(--flow-color); stroke-width:2px; }
    .legend { display:flex; flex-wrap:wrap; justify-content:center; gap:7px 16px; border-top:1px solid var(--luma-border); padding-top:9px; }
    .legend span { display:inline-flex; align-items:center; gap:5px; color:var(--luma-muted); font-size:11px; }
    .legend span[data-active] { color:var(--primary-text-color); font-weight:var(--luma-weight-strong); }
    .legend i { width:7px; height:7px; border-radius:50%; background:var(--luma-muted); opacity:.45; }
    .legend [data-active] i { background:var(--flow-color); opacity:1; }
    .readings { display:flex; flex-wrap:wrap; margin:4px 0 0; padding:11px 0 0; border-top:1px solid var(--luma-border); }
    .reading { flex:1 1 88px; min-width:0; display:grid; gap:4px; justify-items:center; padding:0 6px; text-align:center; }
    .reading + .reading { border-inline-start:1px solid var(--luma-border); }
    .reading dt { display:flex; align-items:center; justify-content:center; gap:5px; min-width:0; color:var(--luma-muted); font-size:11px; line-height:1.25; }
    .reading ha-icon { --mdc-icon-size:15px; flex:none; }
    .reading dd { margin:0; font-size:clamp(16px,4cqi,21px); font-weight:var(--luma-weight-strong); font-variant-numeric:tabular-nums; }
    .reading dd small { margin-inline-start:3px; color:var(--luma-muted); font-size:11px; }
    button:focus-visible { outline:2px solid var(--primary-color); outline-offset:2px; }
    @container(max-width:390px) { ha-card { padding:13px 10px 11px; } .legend { gap:6px 10px; } .device text { font-size:16px; } .reading ha-icon { display:none; } }
  `];

  setConfig(config: Config) {
    const boiler = config?.boiler;
    if (!boiler && !config?.climate_entities?.length) throw Error("Configure a boiler or climate entities");
    if (boiler && (!boiler.burner_entity || !boiler.heating_entity || !boiler.hot_water_entity)) {
      throw Error("Boiler burner, heating and hot water entities are required");
    }
    if (config.readings?.some(reading => !reading.entity || !reading.name)) throw Error("Climate readings need an entity and name");
    this.config = config;
  }

  getCardSize() { return 4; }

  private binary(id?: string) {
    const entity = id ? this.hass?.states[id] : undefined;
    if (!entityAvailable(entity)) return null;
    return entity.state === "on" ? true : entity.state === "off" ? false : null;
  }

  private route(key: Route, tone?: Tone) {
    const path = paths[key];
    return svg`<g class="route" data-route=${key} data-tone=${tone ?? nothing}>
      ${tone ? svg`<path class="pipe-glow" d=${path}/>` : nothing}
      <path class="pipe" d=${path}/>
      ${tone ? svg`${flowParticles(path)}<path class="direction" d=${arrows[key]}/>` : nothing}
    </g>`;
  }

  private contextReadings(language: HomeAssistant) {
    const readings = this.config?.readings;
    if (!readings?.length) return nothing;
    return html`<dl class="readings">
      ${readings.map(reading => {
        const entity = language.states[reading.entity];
        const value = entityMeasurement(entity);
        return html`<div class="reading">
          <dt>${reading.icon ? html`<ha-icon icon=${reading.icon} aria-hidden="true"></ha-icon>` : nothing}${reading.name}</dt>
          <dd>${value === null ? html`<span aria-label=${localized(language, "No reading", "Nincs adat")}>—</span>`
            : html`${formatNumber(language, value, reading.decimals)}<small>${entity.attributes.unit_of_measurement ?? ""}</small>`}</dd>
        </div>`;
      })}
    </dl>`;
  }

  render() {
    const { config, hass } = this;
    if (!config || !hass) return nothing;
    const language = config.language ? { ...hass, locale: { ...hass.locale, language: config.language } } : hass;
    const t = (en: string, hu: string) => localized(language, en, hu);
    const boiler = config.boiler;
    const linked = !boiler?.connection_entity || this.binary(boiler.connection_entity) === true;
    const flame = linked ? this.binary(boiler?.burner_entity) : null;
    const circuit = linked ? this.binary(boiler?.heating_entity) : null;
    const waterCircuit = linked ? this.binary(boiler?.hot_water_entity) : null;
    // A boiler can report the heating circuit on while the burner is off or serving hot water.
    const boilerHeat = !!boiler && flame === true && circuit === true && waterCircuit === false;
    const water = !!boiler && flame === true && waterCircuit === true;
    const actions = (config.climate_entities ?? []).map(id => {
      const entity = hass.states[id];
      if (!entityAvailable(entity)) return null;
      if (entity.state === "off") return "off";
      const action = entity.attributes.hvac_action;
      return typeof action === "string" && !["unknown", "unavailable", ""].includes(action) ? action : null;
    });
    const airHeat = actions.includes("heating");
    const cool = actions.includes("cooling");
    const heat = boilerHeat || airHeat;
    const air = actions.length > 0;
    const missingBoiler = !!boiler && (flame === null || circuit === null || waterCircuit === null || (flame === true && !circuit && !waterCircuit));
    const missingAir = actions.some(action => action === null);
    const active = heat || cool || water;
    const heatLabel = t("Heating", "Fűtés");
    const coolLabel = t("Cooling", "Hűtés");
    const waterLabel = t("Hot water", "Melegvíz");
    const activeLabels = [heat && heatLabel, cool && coolLabel, water && waterLabel].filter(Boolean);
    const title = activeLabels.length > 1 ? activeLabels.join(" + ")
      : heat ? t("Heating the home", "Fűt a rendszer")
        : cool ? t("Cooling the home", "Hűt a klíma")
          : water ? t("Heating hot water", "Melegvíz készül")
            : missingBoiler || missingAir ? t("Incomplete readings", "Hiányos állapotadat")
              : t("Standby", "Készenlét");
    const note = missingBoiler || missingAir ? t("Some equipment readings are unavailable.", "A berendezések egy részéről nincs friss adat.")
      : !active && flame === false && (circuit || waterCircuit) ? t("Boiler circuit active · burner off", "A kazán köre aktív · az égő áll")
        : !active ? t("No active heating, cooling or water heating", "Most nincs fűtés, hűtés vagy melegvíz-készítés")
          : t("Active equipment is highlighted", "A fény az aktív berendezéstől indul");
    return html`<ha-card part="surface">
      <div class="header"><h2>${config.title || t("Climate now", "Mi működik most?")}</h2>
        ${active ? flowMotionToggle(language, this.paused, () => { this.paused = !this.paused; }) : nothing}
      </div>
      <div class="status" role="status"><strong>${title}</strong><small>${note}</small></div>
      <svg class="scene" viewBox="0 0 480 156" aria-hidden="true" data-paused=${this.paused ? "" : nothing}>
        ${boiler ? this.route("boiler", boilerHeat ? "heat" : undefined) : nothing}
        ${air && (!airHeat || cool) ? this.route("air", cool ? "cool" : undefined) : nothing}
        ${airHeat ? this.route("airHeat", "heat") : nothing}
        ${boiler ? this.route("water", water ? "water" : undefined) : nothing}
        ${boiler ? svg`<g class="device" data-active=${boilerHeat || water ? "" : nothing}>
          <g class="art"><rect x="30" y="12" width="48" height="49" rx="8"/><path d="M37 20h34M47 61v8m14-8v8M78 47h3m-3 11h3M50 54h8M49 42c-3-7 6-7 5-15 5 4 9 10 5 15-3 4-8 4-10 0Z"/></g>
          <text x="54" y="83">${t("Boiler", "Kazán")}</text>
        </g>` : nothing}
        ${air ? svg`<g class="device" data-active=${airHeat || cool ? "" : nothing}>
          <g class="art"><rect x="20" y="100" width="66" height="23" rx="8"/><path d="M25 114h56m-51 4h48m-44 10-3 5m23-5v5m18-5 3 5"/><circle cx="74" cy="107" r="1.5"/></g>
          <text x="54" y="151">${t("Air con", "Klíma")}</text>
        </g>` : nothing}
        <g class="device" data-active=${heat || cool ? "" : nothing}>
          <g class="art"><path d="m391 43 36-32 36 32m-63-7v30h54V36m-21 30V49h-12v17m-11-27h7v8h-7zm27 0h7v8h-7zM449 29V15h-9v6M392 53h8"/></g>
          <text x="427" y="83">${t("Home", "Otthon")}</text>
        </g>
        ${boiler ? svg`<g class="device" data-active=${water ? "" : nothing}>
          <g class="art"><path d="M392 117h9v-10h15m-4-7h22m-11 0v7h16a10 10 0 0 1 10 10v5h-10v-4h-24v8h-14v-9m42 9c-1 3-4 5-4 8a4 4 0 0 0 8 0c0-3-3-5-4-8Z"/></g>
          <text x="425" y="151">${waterLabel}</text>
        </g>` : nothing}
      </svg>
      <div class="legend">
        <span data-tone="heat" ?data-active=${heat}><i aria-hidden="true"></i>${heatLabel}</span>
        ${air ? html`<span data-tone="cool" ?data-active=${cool}><i aria-hidden="true"></i>${coolLabel}</span>` : nothing}
        ${boiler ? html`<span data-tone="water" ?data-active=${water}><i aria-hidden="true"></i>${waterLabel}</span>` : nothing}
      </div>
      ${this.contextReadings(language)}
    </ha-card>`;
  }
}
