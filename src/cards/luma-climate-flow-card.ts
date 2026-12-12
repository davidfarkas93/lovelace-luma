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
  boiler: "M42 47 C124 47 132 30 217 30 S331 35 438 43",
  air: "M42 116 C131 116 143 84 219 84 S334 61 438 53",
  airHeat: "M42 109 C129 109 137 66 218 66 S334 52 438 47",
  water: "M42 58 C125 58 141 117 221 117 S332 117 438 117",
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
    ha-card { display:grid; align-content:start; gap:7px; box-sizing:border-box; padding:14px 18px 12px;
      border:1px solid var(--luma-border); border-radius:var(--luma-radius-hero); background:var(--luma-surface); box-shadow:var(--luma-shadow); }
    .header { display:flex; align-items:center; justify-content:space-between; gap:8px; min-height:30px; }
    h2 { margin:0; font-size:var(--luma-text-md); line-height:1.25; }
    .status { display:grid; justify-items:center; gap:3px; text-align:center; }
    .status strong { font-size:clamp(21px,5.1cqi,31px); font-weight:var(--luma-weight-title); line-height:1.1; letter-spacing:-.035em; }
    .status small { color:var(--luma-muted); font-size:var(--luma-text-xs); line-height:1.4; }
    .scene { position:relative; width:100%; min-width:0; height:156px; --port-inset:12.5%; --device-width:58px; }
    .wiring { position:absolute; inset:0; display:block; width:100%; height:100%; overflow:visible; }
    .route-lines { transform-origin:center; transform-box:view-box; transform:scaleX(.9091); }
    .device { position:absolute; display:block; width:var(--device-width); overflow:visible; color:var(--luma-muted); }
    .device[data-active] { color:var(--primary-text-color); }
    .device text { fill:currentColor; font:600 11px system-ui,sans-serif; text-anchor:middle; }
    .art { fill:none; stroke:currentColor; stroke-width:1.55; stroke-linecap:round; stroke-linejoin:round; }
    .device.boiler,.device.air { left:var(--port-inset); transform:translateX(-100%); }
    .device.house,.device.water { right:var(--port-inset); transform:translateX(100%); }
    .device.boiler { top:14.74%; }
    .device.air { top:63.46%; }
    .device.house { top:11.54%; }
    .device.water { top:63.46%; }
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
    @container(min-width:660px) {
      ha-card { grid-template-columns:minmax(192px, .34fr) minmax(0, 1fr);
        grid-template-areas:"heading scene" "status scene" "modes scene" "readings readings";
        column-gap:18px; row-gap:8px; }
      .header { grid-area:heading; align-self:end; }
      .status { grid-area:status; justify-items:start; text-align:start; align-content:center; }
      .status strong { font-size:clamp(23px,3.3cqi,31px); }
      .scene { grid-area:scene; align-self:center; }
      .legend { grid-area:modes; justify-content:flex-start; border:0; padding-top:0; align-self:start; }
      .readings { grid-area:readings; }
    }
    @container(min-width:900px) {
      ha-card { padding-inline:36px; column-gap:36px; }
      .scene { --port-inset:8.75%; }
      .route-lines { transform:none; }
    }
    @container(max-width:480px) {
      .scene { height:117px; --port-inset:14.17%; --device-width:43.5px; }
      .route-lines { transform:scaleX(.8687); }
      .device text { font-size:14px; }
    }
    @container(max-width:390px) {
      ha-card { padding:11px 10px 9px; }
      .legend { gap:6px 10px; padding-top:7px; }
      .readings { padding-top:8px; }
      .reading ha-icon { display:none; }
    }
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
      <div class="scene" aria-hidden="true" ?data-paused=${this.paused}>
        <svg class="wiring" viewBox="0 0 480 156" preserveAspectRatio="none">
          <g class="route-lines">
            ${boiler ? this.route("boiler", boilerHeat ? "heat" : undefined) : nothing}
            ${air && (!airHeat || cool) ? this.route("air", cool ? "cool" : undefined) : nothing}
            ${airHeat ? this.route("airHeat", "heat") : nothing}
            ${boiler ? this.route("water", water ? "water" : undefined) : nothing}
          </g>
        </svg>
        ${boiler ? html`<svg class="device boiler" viewBox="0 0 58 64" ?data-active=${boilerHeat || water}>
          <g class="art"><rect x="10" y="3" width="43" height="43" rx="8"/><path d="M17 11h29m-19 35v7m10-7v7m16-29h5m-5 11h5M28 39h7M29 32c-3-5 4-7 4-13 5 3 8 8 4 13-2 2-6 2-8 0Z"/></g>
          <text x="31" y="63">${t("Boiler", "Kazán")}</text>
        </svg>` : nothing}
        ${air ? html`<svg class="device air" viewBox="0 0 58 50" ?data-active=${airHeat || cool}>
          <g class="art"><rect x="1" y="5" width="52" height="22" rx="7"/><path d="M6 17h42m-38 5h37m6-12h5m-5 7h5M12 32l-2 4m17-4v4m15-4 2 4"/><circle cx="44" cy="11" r="1.4"/></g>
          <text x="27" y="49">${t("Air con", "Klíma")}</text>
        </svg>` : nothing}
        <svg class="device house" viewBox="0 0 58 65" ?data-active=${heat || cool}>
          <g class="art"><path d="m0 25 29-22 28 22M6 21v27h45V21M1 35h5m12-8h6v7h-6zm17 0h6v7h-6zm1 21V36H25v12m20-29V8h-7v6"/>${airHeat ? svg`<path d="M0 29h6"/>` : nothing}</g>
          <text x="29" y="62">${t("Home", "Otthon")}</text>
        </svg>
        ${boiler ? html`<svg class="device water" viewBox="0 0 58 50" ?data-active=${water}>
          <g class="art"><path d="M0 18h6v-8h14m-5-6h18m-9 0v6h16c6 0 11 4 11 10v3h-9v-3h-26v7H6v-9m40 9c-1 2-4 4-4 7a4 4 0 0 0 8 0c0-2-3-5-4-7Z"/></g>
          <text x="29" y="49">${waterLabel}</text>
        </svg>` : nothing}
      </div>
      <div class="legend">
        <span data-tone="heat" ?data-active=${heat}><i aria-hidden="true"></i>${heatLabel}</span>
        ${air ? html`<span data-tone="cool" ?data-active=${cool}><i aria-hidden="true"></i>${coolLabel}</span>` : nothing}
        ${boiler ? html`<span data-tone="water" ?data-active=${water}><i aria-hidden="true"></i>${waterLabel}</span>` : nothing}
      </div>
      ${this.contextReadings(language)}
    </ha-card>`;
  }
}
