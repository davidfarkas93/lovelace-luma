import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { repeat } from "lit/directives/repeat.js";
import "../components/luma-climate-control";
import type { ClimateControlConfig } from "../components/luma-climate-control";
import { thermostatSummary } from "../climate";
import { entityName, runAction } from "../helpers";
import { localized } from "../localize";
import { entityMeasurement, formatNumber } from "../presentation";
import { lumaRoomActivityStyles, lumaTokens } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";

interface Room {
  entity: string;
  name?: string;
  icon?: string;
  humidity_entity?: string;
  climate?: ClimateControlConfig;
}

interface Config {
  type: string;
  name?: string;
  language?: string;
  presentation?: "table" | "comfort";
  show_heading?: boolean;
  surface?: boolean;
  rooms: Room[];
}

@customElement("luma-thermostat-list-card")
export class LumaThermostatListCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;

  static styles = [lumaTokens, css`
    :host { display: block; min-width: 0; container-type: inline-size; }
    ha-card {
      overflow: clip;
      background: var(--luma-surface);
      border: 1px solid var(--luma-border);
      border-radius: var(--luma-radius-card);
    }
    h2 { margin: 0; padding: 17px 18px 9px; font-size: var(--luma-text-lg); font-weight: var(--luma-weight-title); }
    .columns, .room {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(74px, .25fr) minmax(74px, .25fr) 16px;
      gap: 12px;
      align-items: center;
      padding-inline: 18px;
      text-align: end;
    }
    .columns { padding-block: 5px 9px; color: var(--luma-muted); font-size: var(--luma-text-xs); }
    .columns :first-child { text-align: start; }
    .room {
      border: 0;
      border-top: 1px solid var(--luma-border);
      width: 100%;
      min-height: 65px;
      padding-block: 10px;
      color: var(--primary-text-color);
      background: transparent;
      font: inherit;
      cursor: pointer;
    }
    .room:hover { background: color-mix(in srgb, var(--primary-text-color) 5%, transparent); }
    .room:focus-visible { outline: 2px solid var(--primary-color); outline-offset: -3px; }
    .identity { display: flex; align-items: center; min-width: 0; gap: 10px; text-align: start; }
    .room-icon {
      display: grid; place-items: center; flex: none; width: 36px; height: 36px;
      border-radius: var(--luma-radius-control);
      background: color-mix(in srgb, var(--primary-text-color) 5%, transparent);
      color: var(--luma-muted);
    }
    .room-icon ha-icon { --mdc-icon-size: 19px; }
    .name { display: block; overflow-wrap: anywhere; font-weight: var(--luma-weight-strong); }
    .status { display: block; color: var(--luma-muted); font-size: var(--luma-text-sm); line-height: 1.35; }
    .room[data-heating] .status { color: var(--room-tone); }
    .current, .target { white-space: nowrap; font-variant-numeric: tabular-nums; }
    .current { font-weight: var(--luma-weight-strong); font-size: var(--luma-text-lg); }
    .target { color: var(--secondary-text-color); font-size: var(--luma-text-md); }
    .unit, .chevron { color: var(--luma-muted); font-size: var(--luma-text-xs); }
    .chevron { --mdc-icon-size: 16px; }
    .values { display: grid; justify-items: end; line-height: 1.3; gap: 1px; }
    .humidity { color: var(--luma-muted); font-size: var(--luma-text-sm); }
    .comfort h2 { padding: 4px 12px 8px; }
    .comfort.framed { padding:12px 12px 8px; border-radius:var(--luma-radius-hero); box-shadow:var(--luma-shadow); }
    .framed .room-group + .room-group { border-top:1px solid var(--luma-border); margin-top:3px; padding-top:3px; }
    .comfort.framed .auxiliary { border-bottom:0; padding-bottom:7px; }
    .comfort .room {
      padding-inline: 12px;
      grid-template-columns: minmax(0, 1fr) auto 16px;
      border: 0;
      border-radius: var(--luma-radius-control);
    }
    .comfort .room + .room { margin-block-start: 5px; }
    .comfort .name { margin-bottom: 3px; }
    .comfort .auxiliary { border-top: 0; border-bottom: 1px solid var(--luma-border); margin: -1px 12px 4px; padding: 0 0 5px 35px; }
    .auxiliary { border-top: 1px dashed var(--luma-border); padding: 2px 12px 3px 52px; }
    @container (max-width: 440px) {
      .columns, .room { grid-template-columns: minmax(0, 1fr) 60px 59px 12px; gap: 8px; padding-inline: 11px; }
      .identity { gap: 8px; }
      .current { font-size: var(--luma-text-md); }
      .room-icon { width: 30px; height: 34px; }
      .auxiliary { padding-inline: 9px; }
      .comfort .auxiliary { margin-inline: 8px; padding-inline: 0; }
      .comfort .room { padding-inline: 8px; gap: 8px; }
      .comfort h2 { padding-inline: 8px; }
      .comfort.framed { padding-inline:7px; }
      h2 { padding-inline: 12px; }
    }
    @container (max-width: 310px) { .identity .room-icon { display: none; } }
  `, lumaRoomActivityStyles];

  setConfig(config: Config) {
    if (!config?.rooms?.length || config.rooms.some(room => !room.entity?.startsWith("climate.") ||
        (room.climate && !room.climate.entity?.startsWith("climate."))) ||
        new Set(config.rooms.map(room => room.entity)).size !== config.rooms.length) {
      throw new Error("Luma thermostat list requires distinct climate entities.");
    }
    this.config = config;
  }

  getCardSize() { return (this.config?.rooms.length ?? 0) + 2; }

  protected shouldUpdate(changed: PropertyValues<this>) {
    if ([...changed.keys()].some(key => key !== "hass")) return true;
    const previous = changed.get("hass") as HomeAssistant | undefined;
    const next = this.hass;
    if (!previous || !next || previous.locale !== next.locale || previous.config !== next.config) return true;
    return this.config?.rooms.some(room => previous.states[room.entity] !== next.states[room.entity] ||
      (room.humidity_entity && previous.states[room.humidity_entity] !== next.states[room.humidity_entity]) ||
      (room.climate && previous.states[room.climate.entity] !== next.states[room.climate.entity])) ?? false;
  }

  private row(room: Room, hass: HomeAssistant) {
    const entity = hass.states[room.entity];
    const summary = thermostatSummary(entity);
    const status = summary.active ? localized(hass, "Requests heat", "Fűtést kér")
      : summary.en === "Not heating" ? localized(hass, "No heat demand", "Nem kér fűtést")
      : localized(hass, summary.en, summary.hu);
    const unit = entity?.attributes.temperature_unit ?? hass.config?.unit_system?.temperature ?? "°C";
    const temperature = (value?: number) => value === undefined
      ? html`<span aria-label=${localized(hass, "No reading", "Nincs adat")}>—</span>`
      : html`${formatNumber(hass, value, 1)} <span class="unit">${unit}</span>`;
    const name = room.name ?? entityName(entity, room.entity);
    const comfort = this.config?.presentation === "comfort";
    const humidity = room.humidity_entity ? entityMeasurement(hass.states[room.humidity_entity]) : null;
    const target = summary.target === undefined ? nothing : html`
      · ${localized(hass, "target", "cél")} ${formatNumber(hass, summary.target)} ${unit}`;
    return html`
      <button class="room room-activity" ?data-heating=${summary.active} type="button"
        @click=${() => runAction(this, this.hass!, { action: "more-info" }, room.entity)}>
        <span class="identity">
          <span class="room-icon" aria-hidden="true"><ha-icon icon=${room.icon ?? "mdi:thermostat"}></ha-icon></span>
          <span>
            <span class="name">${name}</span>
            <span class="status"><span class="room-dot" aria-hidden="true"></span>${status}${comfort ? target : nothing}</span>
          </span>
        </span>
        <span class="values">
          <span class="current">${temperature(summary.current)}</span>
          ${humidity === null ? nothing : html`<span class="humidity">${formatNumber(hass, humidity, 0)} %</span>`}
        </span>
        ${comfort ? nothing : html`<span class="target">${temperature(summary.target)}</span>`}
        <ha-icon class="chevron" icon="mdi:chevron-right" aria-hidden="true"></ha-icon>
      </button>
      ${room.climate ? html`<div class="auxiliary">
        <luma-climate-control .hass=${hass} .config=${room.climate} .compact=${true} .alwaysVisible=${true}></luma-climate-control>
      </div>` : nothing}
    `;
  }

  render() {
    if (!this.config || !this.hass) return nothing;
    const { language, name, rooms, show_heading } = this.config;
    const hass = language ? { ...this.hass, locale: { ...this.hass.locale, language } } : this.hass;
    const heading = name ?? localized(hass, "Room thermostats", "Szobatermosztátok");
    const title = show_heading === false ? nothing : html`<h2>${heading}</h2>`;
    const framed = this.config.presentation === "comfort" && this.config.surface === true;
    const rows = repeat(rooms, room => room.entity, room => framed
      ? html`<div class="room-group">${this.row(room, hass)}</div>`
      : this.row(room, hass));
    if (framed) {
      return html`<ha-card part="surface" class="comfort framed">
        ${title}${rows}
      </ha-card>`;
    }
    if (this.config.presentation === "comfort") {
      return html`<section class="comfort" aria-label=${heading}>
        ${title}${rows}
      </section>`;
    }
    return html`<ha-card>
      ${title}
      <div class="columns" aria-hidden="true">
        <span>${localized(hass, "Room", "Helyiség")}</span>
        <span>${localized(hass, "Measured", "Mért")}</span>
        <span>${localized(hass, "Target", "Cél")}</span>
      </div>
      ${rows}
    </ha-card>`;
  }
}
