import { css, html, LitElement, nothing, svg, type PropertyValues } from "lit";
import { repeat } from "lit/directives/repeat.js";
import { customElement, property, state } from "lit/decorators.js";
import { energyBalance, energyKwh, powerWatts, type FlowSegment } from "../energy-overview";
import { runAction } from "../helpers";
import { flowMotionToggle, flowParticles, lumaFlowMotionStyles } from "../flow-motion";
import { localized } from "../localize";
import { formatNumber, missingLabel } from "../presentation";
import { lumaCardTitle, lumaInteractionStyles, lumaSurfaceStyles, lumaTokens } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";

interface Config {
  type: string;
  solar_entity: string;
  load_entity: string;
  grid_entity: string;
  grid_export_positive?: boolean;
  grid_phase_entities?: string[];
  grid_phase_export_positive?: boolean;
  production_today_entity?: string;
  consumption_today_entity?: string;
  forecast_today_entity?: string;
  display?: "dashboard";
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
  @state() private flowPaused = false;

  static styles = [lumaTokens, lumaSurfaceStyles, lumaInteractionStyles, lumaFlowMotionStyles, css`
    :host { container-type: inline-size; min-width: 0; }
    ha-card { --tone: var(--primary-color); padding: 18px 20px; }
    .content { display: grid; grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 20px; }
    .section { display: grid; align-content: start; gap: 11px; min-width: 0; }
    .day { padding-inline-start: 20px; border-inline-start: 1px solid var(--luma-border); }
    .content:not(:has(.day)) { grid-template-columns: 1fr; }
    h2 { ${lumaCardTitle} margin: 0 0 0 4px; }
    .live-heading { display: flex; align-items: flex-start; justify-content: space-between; gap: 5px 10px; }
    .live-heading h2 { padding-block-start: 10px; }
    .direction-wrap { display: grid; justify-items: end; gap: 2px; min-width: 0; }
    .directions { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 5px; }
    .direction {
      display: inline-flex; align-items: center; justify-content: center; gap: 5px;
      min-height: 38px; padding: 5px 9px;
      border: 0; border-radius: 999px;
      background: color-mix(in srgb, var(--reading-tone) 15%, var(--luma-surface));
      font-size: 11px; font-weight: var(--luma-weight-title); white-space: nowrap;
    }
    .direction:hover { background: color-mix(in srgb, var(--reading-tone) 23%, var(--luma-surface)); }
    .direction ha-icon { color: var(--reading-tone); --mdc-icon-size: 17px; }
    .direction-value, .direction-note { font-size: 10px; color: var(--luma-muted); }
    .direction-note { padding-inline: 5px; text-align: end; }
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
    .dashboard { display: grid; }
    .flow-live { display: grid; grid-template-rows: auto minmax(min-content, 1fr) auto; gap: 5px; min-width: 0; }
    .flow-heading { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
    .flow-heading h2 { margin: 0; }
    .flow-value:hover { background: var(--luma-hover-surface); color: var(--primary-text-color); }
    .flow-canvas { display: grid; grid-template-columns: 58px minmax(0, 1fr) 58px; min-width: 0; min-height: 122px; position: relative; }
    .flow-graph { width: 100%; height: 100%; overflow: visible; display: block; grid-column: 2; grid-row: 1; }
    .flow-values {
      position: absolute; z-index: 1; inset: 0 46px auto; display: flex; justify-content: center;
      align-items: start; gap: clamp(8px, 5cqi, 30px); pointer-events: none;
    }
    .flow-value { display: grid; justify-items: center; gap: 1px; min-height: 44px; min-width: 0; padding: 3px 4px; border: 0; border-radius: var(--luma-radius-control); background: transparent; color: var(--primary-text-color); text-align: center; pointer-events: auto; }
    .flow-label { font-size: 11px; font-weight: var(--luma-weight-strong); white-space: nowrap; color: var(--flow-color); }
    .flow-watts { font-size: clamp(25px, 4.7cqi, 37px); line-height: 1; letter-spacing: -.035em; font-weight: var(--luma-weight-title); font-variant-numeric: tabular-nums; white-space: nowrap; }
    .flow-watts .unit { font-size: .48em; font-weight: var(--luma-weight-strong); letter-spacing: 0; margin-inline-start: 4px; }
    .two-way .flow-watts { font-size: clamp(21px, 4cqi, 30px); }
    .flow-note { margin: 0; font-size: var(--luma-text-xs); line-height: 1.35; color: var(--luma-muted); }
    .flow-status { display: grid; align-content: center; min-width: 0; color: var(--luma-muted); font-size: var(--luma-text-sm); }
    .flow-node { grid-row: 1; position: relative; display: grid; justify-items: center; align-content: start; gap: 3px; color: var(--primary-text-color); }
    .flow-node.grid { grid-column: 1; padding-block-start: 31px; }
    .flow-node.home { grid-column: 3; padding-block-start: 58px; }
    .flow-node svg { width: 39px; height: 39px; color: var(--luma-muted); }
    .flow-node-label { font-size: 11px; font-weight: var(--luma-weight-strong); white-space: nowrap; }
    .flow-ribbon, .flow-outline, .flow-particle, .flow-arrow, .flow-terminal { vector-effect: non-scaling-stroke; }
    .flow-ribbon, .flow-outline, .flow-particle, .flow-arrow { fill: none; stroke-linecap: round; }
    .flow-ribbon { stroke: var(--flow-color); stroke-width: 20px; opacity: .14; }
    .flow-outline { stroke: var(--flow-color); stroke-width: 1.25px; opacity: .42; }
    [data-flow="export"] .flow-particle { animation-direction: reverse; }
    .flow-arrow { color: var(--flow-color); stroke: currentColor; stroke-width: 1.5; }
    .flow-terminal { fill: var(--flow-color); stroke: var(--luma-surface); stroke-width: 1.5px; }
    .flow-quiet { stroke: var(--luma-border); stroke-width: 1px; stroke-dasharray: 4 5; fill: none; vector-effect: non-scaling-stroke; }
    .flow-footer { border-top: 1px solid var(--luma-border); padding-top: 6px; }
    .flow-context { display: flex; align-items: center; flex-wrap: wrap; gap: 3px 8px; margin: 0; font-size: var(--luma-text-xs); color: var(--luma-muted); }
    .flow-context ha-icon { --mdc-icon-size: 15px; flex: none; }
    .flow-readings .reading { min-height: 42px; padding-block: 2px; gap: 3px; }
    .flow-readings .reading-value { font-size: 17px; }
    @container (max-width: 380px) {
      .flow-canvas { grid-template-columns: 47px minmax(0, 1fr) 47px; }
      .flow-values { inset-inline: 32px; }
      .flow-node svg { width: 34px; }
    }
    @container (width > 720px) {
      ha-card.dashboard:has(.day) { padding: 22px 24px; }
      .dashboard .content:has(.day) { column-gap: 24px; }
      .dashboard .day { padding-inline-start: 24px; }
      .dashboard .day h2 { margin-inline-start: 12px; }
      .dashboard .day .readings {
        grid-auto-flow: row;
        grid-auto-columns: minmax(0, 1fr);
        grid-auto-rows: 1fr;
      }
      .dashboard .day .reading {
        grid-template-columns: minmax(0, 1fr) auto;
        grid-template-rows: 1fr auto 1fr;
        grid-template-areas: ". ." "label value" ". note";
        align-items: center;
        gap: 0 12px;
        min-height: 68px;
        padding: 6px 12px;
        border-radius: 0;
      }
      .dashboard .day .reading + .reading { border-top: 1px solid var(--luma-border); }
      .dashboard .day .reading-label { grid-area: label; }
      .dashboard .day .reading-value { grid-area: value; justify-self: end; white-space: nowrap; }
      .dashboard .day .day-note { grid-area: note; align-self: start; text-align: end; }
    }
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
      .direction { gap: 4px; padding-inline: 7px; }
    }
  `];

  setConfig(config: Config): void {
    if (!config?.solar_entity || !config.load_entity || !config.grid_entity) {
      throw new Error("Solar, load, and grid power entities are required.");
    }
    const phases = config.grid_phase_entities;
    if (phases && (!Array.isArray(phases) || phases.some(entity => typeof entity !== "string" || !entity) || new Set(phases).size !== phases.length)) {
      throw new Error("Grid phase entities must be a list of distinct entity IDs.");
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
      config.consumption_today_entity, config.forecast_today_entity, ...(config.grid_phase_entities ?? []),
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

  private gridDirection(entity: string, icon: string, label: string, tone: string, watts?: number) {
    const [value, unit, decimals] = watts === undefined ? [] : this.power(watts);
    const amount = value === undefined ? "" : `${formatNumber(this.hass, value, decimals)} ${unit}`;
    const moreInfo = this.t("Grid meter details", "Hálózati mérő részletei");
    return html`<button type="button" class="direction" style=${`--reading-tone:${tone}`}
      title=${moreInfo} aria-label=${[label, amount, moreInfo].filter(Boolean).join(" · ")}
      @click=${() => runAction(this, this.hass!, { action: "more-info" }, entity)}>
      <ha-icon icon=${icon} aria-hidden="true"></ha-icon><span class="direction-label">${label}</span>
      ${amount ? html`<span class="direction-value">${amount}</span>` : nothing}
    </button>`;
  }

  private renderDashboardLive(values: ReturnType<typeof energyBalance>) {
    const { grid_entity, solar_entity, load_entity } = this.config!;
    const directions = [
      { key: "import", watts: values.imported, label: values.hasPhases ? "Import" : this.t("Net import", "Nettó import") },
      { key: "export", watts: values.exported, label: values.hasPhases ? "Export" : this.t("Net export", "Nettó export") },
    ] as const;
    const active = directions.filter(direction => (direction.watts ?? 0) > 0);
    const net = values.grid === null ? null : this.power(Math.abs(values.grid));
    const netLabel = values.grid === null ? "" : values.grid < 0 ? this.t("Net import", "Nettó import")
      : values.grid > 0 ? this.t("Net export", "Nettó export") : this.t("Net balance", "Nettó egyenleg");
    const note = active.length === 2 && net ? `${netLabel} · ${formatNumber(this.hass, net[0], net[2])} ${net[1]}`
      : this.config!.grid_phase_entities?.length && !values.hasPhases ? this.t("Phase data incomplete", "Hiányos fázisadat") : "";
    const meter = this.t("Grid meter details", "Hálózati mérő részletei");
    const twoWay = active.length === 2;
    const over = "M 3 52 C 109 52 128 46 189 48 S 289 70 357 79 S 471 89 597 79";
    const under = "M 3 52 C 109 52 136 101 220 102 S 284 92 330 96 S 445 97 482 93 S 550 79 597 79";
    return html`<section class=${`flow-live ${twoWay ? "two-way" : ""}`} ?data-paused=${this.flowPaused}>
      <div class="flow-heading">
        <h2>${this.t("Power direction", "Áramirány")}</h2>
        ${active.length ? flowMotionToggle(this.hass, this.flowPaused, () => { this.flowPaused = !this.flowPaused; }) : nothing}
      </div>
      <div class="flow-canvas">
        <div class="flow-values">
          ${active.map(({ key, watts, label }) => {
            const [number, unit, decimals] = this.power(watts!);
            const formatted = formatNumber(this.hass, number, decimals);
            return html`<button class="flow-value" type="button" style=${`--flow-color:${palette[key]}`}
              aria-label=${`${label} · ${formatted} ${unit} · ${meter}`}
              @click=${() => runAction(this, this.hass!, { action: "more-info" }, grid_entity)}>
              <span class="flow-label"><span aria-hidden="true">${key === "import" ? "→" : "←"}</span> ${label}</span>
              <strong class="flow-watts">${formatted}<span class="unit">${unit}</span></strong>
            </button>`;
          })}
          ${active.length === 0 ? html`<span class="flow-status">${values.grid === null && !values.hasPhases
            ? this.t("No grid data", "Nincs hálózati adat") : this.t("No grid flow", "Nincs hálózati áramlás")}</span>` : nothing}
        </div>
        <span class="flow-node grid">
          <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M12 35 18 5h4l6 30M10 35h20M12 24h16M9 17h22m-18-6h14M14 29l11-5m-10-7 11 7m-13-7v4m14-4v4"/>
          </svg><span class="flow-node-label">${this.t("Grid", "Hálózat")}</span>
        </span>
        <svg class="flow-graph" viewBox="0 0 600 122" preserveAspectRatio="none" aria-hidden="true">
          ${repeat(active, direction => direction.key, ({ key }) => {
            const lower = twoWay && key === "export";
            const path = lower ? under : over;
            return svg`<g data-flow=${key} style=${`--flow-color:${palette[key]}`}>
              <path class="flow-ribbon" d=${path}/><path class="flow-outline" d=${path}/>
              ${flowParticles(path)}
              <path class="flow-arrow" transform=${lower ? "translate(315 95)" : "translate(315 70) rotate(10)"}
                d=${key === "import" ? "M-5-5 5 0l-10 5" : "M5-5-5 0l10 5"}/>
            </g>`;
          })}
          ${active.length ? svg`
            <circle class="flow-terminal" cx="3" cy="52" r="3" style=${`--flow-color:${palette[active[0].key]}`}/>
            <circle class="flow-terminal" cx="597" cy="79" r="3" style=${`--flow-color:${palette[active[0].key]}`}/>
          ` : svg`<path class="flow-quiet" d=${over}/>`}
        </svg>
        <span class="flow-node home">
          <svg viewBox="0 0 40 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
            <path d="M4 20 20 6l16 14M8 17v18h24V17M17 35V24h7v11m2-18h3m-15 0h3m10-6V7h4v8"/>
          </svg><span class="flow-node-label">${this.t("Home", "Otthon")}</span>
        </span>
      </div>
      ${values.gridOnly ? html`<p class="flow-context flow-footer"><ha-icon icon="mdi:solar-power" aria-hidden="true"></ha-icon>${this.t("Solar is not generating.", "A napelem most nem termel.")}</p>`
        : html`<div class="flow-footer">
          ${note ? html`<p class="flow-note">${note}</p>` : nothing}
          <div class="readings flow-readings">
            ${this.reading(solar_entity, this.t("Solar", "Napenergia"), "mdi:solar-power", palette.solar, values.solar === null ? null : this.power(values.solar))}
            ${this.reading(load_entity, this.t("Home load", "Otthoni fogyasztás"), "mdi:home-lightning-bolt-outline", palette.home, values.home === null ? null : this.power(values.home))}
          </div>
        </div>`}
    </section>`;
  }

  render() {
    const { config, hass } = this;
    if (!config || !hass) return nothing;
    const dashboard = config.display === "dashboard";
    const phaseReadings = config.grid_phase_entities?.map(id => powerWatts(hass.states[id]));
    const values = energyBalance(powerWatts(hass.states[config.solar_entity]), powerWatts(hass.states[config.load_entity]),
      powerWatts(hass.states[config.grid_entity]), config.grid_export_positive, phaseReadings, config.grid_phase_export_positive);
    const importing = values.imported !== null && values.imported > 0;
    const exporting = values.exported !== null && values.exported > 0;
    const importLabel = values.hasPhases ? this.t("Import", "Import") : this.t("Net import", "Nettó import");
    const exportLabel = values.hasPhases ? this.t("Export", "Export") : this.t("Net export", "Nettó export");
    const gridKnown = values.imported !== null && values.exported !== null;
    const grid = values.grid;
    const netLabel = grid === null ? "" : grid < 0 ? this.t("Net import", "Nettó import")
      : grid > 0 ? this.t("Net export", "Nettó export") : this.t("Net balance", "Nettó egyenleg");
    const netPower = grid === null ? null : this.power(Math.abs(grid));
    const production = config.production_today_entity ? energyKwh(hass.states[config.production_today_entity]) : null;
    const consumption = config.consumption_today_entity ? energyKwh(hass.states[config.consumption_today_entity]) : null;
    const forecast = config.forecast_today_entity ? energyKwh(hass.states[config.forecast_today_entity]) : null;
    const ratio = production !== null && forecast !== null && forecast > 0 ? formatNumber(hass, production / forecast * 100, 0) : null;
    return html`<ha-card part="surface" class=${dashboard ? "dashboard" : ""}><div class="content">
      ${dashboard ? this.renderDashboardLive(values) : html`<section class="section" aria-label=${this.t("Live power", "Pillanatnyi teljesítmény")}>
        <div class="live-heading">
          <h2>${this.t("Live power", "Most")}</h2>
          <div class="direction-wrap">
            <div class="directions" aria-label=${this.t("Grid direction", "Hálózati irány")}>
              ${importing ? this.gridDirection(config.grid_entity, "mdi:arrow-down", importLabel, palette.import, values.imported!) : nothing}
              ${exporting ? this.gridDirection(config.grid_entity, "mdi:arrow-up", exportLabel, palette.export, values.exported!) : nothing}
              ${!importing && !exporting ? this.gridDirection(config.grid_entity, gridKnown ? "mdi:swap-horizontal" : "mdi:transmission-tower-off",
                !gridKnown ? this.t("Grid data missing", "Nincs hálózati adat")
                  : values.hasPhases ? this.t("No grid flow", "Nincs hálózati áramlás") : this.t("Net balance", "Nettó egyenleg"),
                palette.neutral, gridKnown && !values.hasPhases ? 0 : undefined) : nothing}
            </div>
            ${importing && exporting && netPower ? html`<span class="direction-note">${netLabel} · ${formatNumber(hass, netPower[0], netPower[2])} ${netPower[1]}</span>`
              : phaseReadings?.length && !values.hasPhases ? html`<span class="direction-note">${this.t("Phase data incomplete", "Hiányos fázisadat")}</span>` : nothing}
          </div>
        </div>
        <div class="readings">
          ${this.reading(config.solar_entity, this.t("Solar", "Napenergia"), "mdi:solar-panel", palette.solar, values.solar === null ? null : this.power(values.solar))}
          ${this.reading(config.load_entity, this.t("Home", "Otthon"), "mdi:home-lightning-bolt-outline", palette.home, values.home === null ? null : this.power(values.home))}
        </div>
        <div class="balance">
          ${this.rail(this.t("Supply", "Forrás"), values.sources, values.scale)}
          ${this.rail(this.t("Use", "Felhasználás"), values.destinations, values.scale)}
        </div>
      </section>`}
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
