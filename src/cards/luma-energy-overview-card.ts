import { css, html, LitElement, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { energyBalance, energyKwh, powerWatts, type FlowSegment } from "../energy-overview";
import { runAction } from "../helpers";
import { localized } from "../localize";
import { formatNumber, missingLabel } from "../presentation";
import { lumaInteractionStyles, lumaSurfaceStyles, lumaTokens } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";

interface Config {
  type: string;
  solar_entity: string;
  load_entity: string;
  grid_entity: string;
  grid_export_positive?: boolean;
  production_today_entity?: string;
  consumption_today_entity?: string;
  forecast_today_entity?: string;
}

const palette = {
  solar: "var(--warning-color)",
  home: "var(--primary-color)",
  import: "var(--info-color, var(--primary-color))",
  export: "var(--success-color)",
  neutral: "var(--luma-muted)",
};

@customElement("luma-energy-overview-card")
export class LumaEnergyOverviewCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;

  static styles = [lumaTokens, lumaSurfaceStyles, lumaInteractionStyles, css`
    :host { container-type: inline-size; min-width: 0; }
    ha-card { --tone: var(--primary-color); padding: 18px 20px; }
    .content { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 20px; }
    .section { display: grid; align-content: start; gap: 11px; min-width: 0; }
    .day { padding-inline-start: 20px; border-inline-start: 1px solid var(--luma-border); }
    .content:not(:has(.day)) { grid-template-columns: 1fr; }
    h2 { margin: 0 0 0 4px; font-size: var(--luma-text-md); font-weight: var(--luma-weight-title); }
    .readings { display: grid; grid-auto-columns: minmax(0, 1fr); grid-auto-flow: column; min-width: 0; }
    .reading {
      display: grid; align-content: start; gap: 5px;
      min-width: 0; min-height: 60px; padding: 4px 7px;
      border: 0; border-radius: var(--luma-radius-control); background: transparent;
      text-align: start;
    }
    .reading:hover { background: var(--luma-hover-surface); }
    .reading-label { display: flex; align-items: center; gap: 5px; min-width: 0; color: var(--luma-muted); font-size: 11px; font-weight: var(--luma-weight-strong); }
    .reading-label span { overflow-wrap: anywhere; }
    .reading-label ha-icon { color: var(--reading-tone); --mdc-icon-size: 16px; flex: none; }
    .reading-value { font-size: clamp(16px, 2.6cqi, 25px); font-weight: var(--luma-weight-title); line-height: 1.15; font-variant-numeric: tabular-nums; }
    .reading-value.missing { font-size: 12px; color: var(--luma-muted); }
    .unit { margin-inline-start: 3px; color: var(--luma-muted); font-size: 10px; white-space: nowrap; }
    .day-note { color: var(--luma-muted); font-size: 10px; line-height: 1.25; }
    .balance { display: grid; gap: 6px; min-width: 0; padding: 0 5px; }
    .balance-row { display: grid; grid-template-columns: 88px minmax(0, 1fr); align-items: center; gap: 9px; min-height: 15px; }
    .balance-label, .no-data { font-size: 10px; color: var(--luma-muted); }
    .rail { display: flex; align-items: stretch; height: 7px; overflow: hidden; border-radius: 999px; background: var(--luma-control-surface); }
    .segment { background: var(--segment-color); flex: 0 0 var(--size); min-width: 0; }
    .segment + .segment { border-inline-start: 2px solid var(--luma-surface); }
    @container (max-width: 720px) {
      .content { grid-template-columns: minmax(0, 1fr); gap: 13px; }
      .day { padding: 11px 0 0; border-inline-start: 0; border-top: 1px solid var(--luma-border); }
    }
    @container (max-width: 400px) {
      ha-card { padding: 13px 10px; }
      .section { gap: 8px; }
      .reading { gap: 4px; min-height: 55px; padding-inline: 5px; }
      .reading-label { font-size: 10px; }
      .reading-label ha-icon { --mdc-icon-size: 14px; }
      .balance-row { grid-template-columns: 78px minmax(0, 1fr); gap: 6px; }
    }
  `];

  setConfig(config: Config): void {
    if (!config?.solar_entity || !config.load_entity || !config.grid_entity) {
      throw new Error("Solar, load, and grid power entities are required.");
    }
    this.config = config;
  }

  getCardSize(): number { return 3; }

  protected shouldUpdate(changed: PropertyValues<this>): boolean {
    const old = changed.get("hass") as HomeAssistant | undefined;
    const config = this.config;
    if (!config || !old || !this.hass || !changed.has("hass") || changed.size > 1) return true;
    return old.locale !== this.hass.locale || [
      config.solar_entity, config.load_entity, config.grid_entity, config.production_today_entity,
      config.consumption_today_entity, config.forecast_today_entity,
    ].some(id => id && old.states[id] !== this.hass!.states[id]);
  }

  private t(en: string, hu: string): string { return localized(this.hass, en, hu); }

  private power(watts: number): [number, string, number?] {
    if (watts >= 1_000_000) return [Math.round(watts / 10_000) / 100, "MW"];
    if (watts >= 1_000) return [Math.round(watts / 10) / 100, "kW"];
    return [watts, "W", 0];
  }

  private reading(entity: string, label: string, icon: string, tone: string, reading: [number, string, number?] | null, note?: string) {
    const hass = this.hass!;
    const missing = this.t("No data", "Nincs adat");
    const value = reading ? formatNumber(hass, reading[0], reading[2]) : missing;
    return html`<button type="button" class="reading" style=${`--reading-tone:${tone}`}
      aria-label=${[label, reading ? `${value} ${reading[1]}` : missingLabel(hass, hass.states[entity]), note].filter(Boolean).join(" · ")}
      @click=${() => runAction(this, hass, { action: "more-info" }, entity)}>
      <span class="reading-label"><ha-icon icon=${icon} aria-hidden="true"></ha-icon><span>${label}</span></span>
      <span class=${`reading-value${reading ? "" : " missing"}`}>${value}${reading ? html`<span class="unit">${reading[1]}</span>` : nothing}</span>
      ${note ? html`<span class="day-note">${note}</span>` : nothing}
    </button>`;
  }

  private rail(label: string, segments: FlowSegment[] | null, scale: number) {
    const channelLabel = {
      solar: this.t("Solar", "Napenergia"), home: this.t("Home", "Otthon"),
      import: this.t("Grid import", "Import"), export: this.t("Grid export", "Export"),
    };
    const shown = segments?.filter(segment => segment.watts > 0) ?? [];
    const description = shown.map(segment => {
      const [value, unit, decimals] = this.power(segment.watts);
      return `${channelLabel[segment.channel]} ${formatNumber(this.hass, value, decimals)} ${unit}`;
    }).join(", ");
    return html`<div class="balance-row">
      <span class="balance-label">${label}</span>
      ${segments === null ? html`<span class="no-data">${this.t("No data", "Nincs adat")}</span>` :
        html`<div class="rail" role="img" aria-label=${`${label}: ${description || "0 W"}`}>
          ${shown.map(segment => html`<span class="segment" style=${`--size:${segment.watts / scale * 100}%;--segment-color:${palette[segment.channel]}`}></span>`)}
        </div>`}
    </div>`;
  }

  render() {
    const { config, hass } = this;
    if (!config || !hass) return nothing;
    const values = energyBalance(powerWatts(hass.states[config.solar_entity]), powerWatts(hass.states[config.load_entity]),
      powerWatts(hass.states[config.grid_entity]), config.grid_export_positive);
    const importing = values.grid !== null && values.grid < 0;
    const exporting = values.grid !== null && values.grid > 0;
    const gridLabel = importing ? this.t("Grid import", "Hálózati import")
      : exporting ? this.t("Grid export", "Visszatáplálás") : this.t("Grid", "Hálózat");
    const gridTone = importing ? palette.import : exporting ? palette.export : palette.neutral;
    const gridIcon = importing ? "mdi:transmission-tower-import" : exporting ? "mdi:transmission-tower-export" : "mdi:transmission-tower";
    const production = config.production_today_entity ? energyKwh(hass.states[config.production_today_entity]) : null;
    const consumption = config.consumption_today_entity ? energyKwh(hass.states[config.consumption_today_entity]) : null;
    const forecast = config.forecast_today_entity ? energyKwh(hass.states[config.forecast_today_entity]) : null;
    const ratio = production !== null && forecast !== null && forecast > 0 ? formatNumber(hass, production / forecast * 100, 0) : null;
    return html`<ha-card><div class="content">
      <section class="section" aria-label=${this.t("Live power", "Pillanatnyi teljesítmény")}>
        <h2>${this.t("Live power", "Most")}</h2>
        <div class="readings">
          ${this.reading(config.solar_entity, this.t("Solar", "Napenergia"), "mdi:solar-panel", palette.solar, values.solar === null ? null : this.power(values.solar))}
          ${this.reading(config.load_entity, this.t("Home", "Otthon"), "mdi:home-lightning-bolt-outline", palette.home, values.home === null ? null : this.power(values.home))}
          ${this.reading(config.grid_entity, gridLabel, gridIcon, gridTone, values.grid === null ? null : this.power(Math.abs(values.grid)))}
        </div>
        <div class="balance">
          ${this.rail(this.t("Supply", "Forrás"), values.sources, values.scale)}
          ${this.rail(this.t("Use", "Felhasználás"), values.destinations, values.scale)}
        </div>
      </section>
      ${config.production_today_entity || config.consumption_today_entity || config.forecast_today_entity ? html`
        <section class="section day" aria-label=${this.t("Today’s energy", "Mai energia")}>
          <h2>${this.t("Today", "Ma")}</h2>
          <div class="readings">
            ${config.production_today_entity ? this.reading(config.production_today_entity, this.t("Production", "Termelés"), "mdi:weather-sunny", palette.solar, production === null ? null : [production, "kWh", 1]) : nothing}
            ${config.consumption_today_entity ? this.reading(config.consumption_today_entity, this.t("Consumption", "Fogyasztás"), "mdi:home-import-outline", palette.home, consumption === null ? null : [consumption, "kWh", 1]) : nothing}
            ${config.forecast_today_entity ? this.reading(config.forecast_today_entity, this.t("Forecast", "Előrejelzés"), "mdi:weather-partly-cloudy", palette.neutral,
              forecast === null ? null : [forecast, "kWh", 1], ratio ? this.t(`${ratio}% of forecast`, `A vártnak ${ratio}%-a`) : undefined) : nothing}
          </div>
        </section>` : nothing}
    </div></ha-card>`;
  }
}
