import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { runAction } from "../helpers";
import { localized } from "../localize";
import { entityAvailable, presentedState } from "../presentation";
import { lumaInteractionStyles, lumaSurfaceStyles, lumaTokens } from "../styles";
import { securityCardHeading, securityCardStyles } from "../security-card-styles";
import type { HomeAssistant, LovelaceCard } from "../types";
import "../components/luma-bottom-sheet";

interface Sensor { entity: string; name: string }
interface Config {
  type: string;
  name?: string;
  alarm_entity?: string;
  display?: "sensors";
  doors?: Sensor[];
  motion?: Sensor[];
}

type Group = "doors" | "motion" | "missing";
const alarmLabels = {
  disarmed:["Disarmed","Kikapcsolva"], triggered:["Alarm triggered","Riasztás"],
  armed_away:["Armed away","Élesítve · Távol"], armed_home:["Armed home","Élesítve · Otthon"],
  armed_night:["Armed night","Élesítve · Éjszaka"], armed_vacation:["Armed vacation","Élesítve · Szabadság"],
  arming:["Arming","Élesítés"], disarming:["Disarming","Hatástalanítás"], pending:["Entry delay","Belépési késleltetés"],
} as const;

@customElement("luma-security-heading-card")
export class LumaSecurityHeadingCard extends LitElement implements LovelaceCard {
  @property({attribute:false}) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private details?: Group;

  static styles = [lumaTokens,lumaInteractionStyles,lumaSurfaceStyles,securityCardStyles,css`
    :host { display:block; min-width:0; container-type:inline-size }
    header { display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:9px; padding:4px 2px }
    h1 { margin:0; font-size:clamp(24px,4vw,36px); letter-spacing:-.04em; line-height:1.15 }
    .statuses { display:flex; align-items:center; justify-content:flex-end; flex-wrap:wrap; min-width:0; gap:6px }
    button { font:inherit; color:inherit; border:0; background:transparent; cursor:pointer }
    .pill { min-height:40px; display:inline-flex; align-items:center; gap:6px; padding:5px 8px; border-radius:12px; background:var(--luma-control-surface); font-size:var(--luma-text-xs); text-align:left }
    .pill ha-icon { flex:none; --mdc-icon-size:16px }
    .pill.warning { color:var(--warning-color); background:color-mix(in srgb,var(--warning-color) 12%,transparent) }
    .pill.danger { color:var(--error-color); background:color-mix(in srgb,var(--error-color) 12%,transparent) }
    .pill.quiet { color:var(--luma-muted) }
    .row { width:100%; display:flex; justify-content:space-between; text-align:left; gap:9px; min-height:44px; align-items:center; border-bottom:1px solid var(--luma-border); padding:6px 4px }
    .row:last-child { border-bottom:0 }
    .row span:last-child { color:var(--luma-muted) }
    .sensor-list .row { padding: 5px 0; }
    .sensor-list .row span:last-child { white-space: normal; text-align: right; }
    .sensor-list .row[data-closed] span:last-child { color: var(--success-color); }
    .motion-label { display:flex; align-items:center; gap:5px; }
    .motion-label ha-icon { color:var(--luma-muted); --mdc-icon-size:16px; }
    .row[data-active] span:last-child { color:var(--warning-color) }
    @container(max-width:500px) { .statuses { justify-content:flex-start } }
  `];

  setConfig(config: Config): void {
    if (!config || (config.display !== "sensors" && !config.alarm_entity?.startsWith("alarm_control_panel."))) throw new Error("A security alarm entity is required.");
    this.details = undefined;
    this.config = config;
  }
  getCardSize(): number { return this.config?.display === "sensors" ? 3 : 1; }

  private text(en: string, hu: string): string { return localized(this.hass,en,hu); }
  private sensors(group: Group) {
    const { doors = [], motion = [] } = this.config!;
    if (group === "missing") return [...doors,...motion].filter(sensor => !entityAvailable(this.hass?.states[sensor.entity]));
    return group === "doors" ? doors : motion;
  }
  private active(group: "doors" | "motion"): Sensor[] {
    return this.sensors(group).filter(sensor => this.hass?.states[sensor.entity]?.state === "on");
  }
  private heading(group: Group) {
    if (group === "doors") return this.text("Doors and gates","Nyílászárók");
    return group === "motion" ? this.text("Motion sensors","Mozgásérzékelők") : this.text("Unavailable sensors","Nem elérhető érzékelők");
  }
  private pill(group: Group, icon: string, label: string) {
    return html`<button class=${`pill interactive ${group === "missing" ? "quiet" : "warning"}`} type="button" aria-haspopup="dialog"
      @click=${() => { this.details = group; }}><ha-icon icon=${icon} aria-hidden="true"></ha-icon>${label}</button>`;
  }
  private sensorState(sensor: Sensor, group: Group) {
    const entity = this.hass!.states[sensor.entity];
    if (!entityAvailable(entity)) return presentedState(this.hass!,entity);
    const door = group === "doors" || this.config!.doors?.some(item => item.entity === sensor.entity);
    return presentedState(this.hass!,entity,{
      on:door ? this.text("Open","Nyitva") : this.text("Motion","Mozgás"),
      off:door ? this.text("Closed","Zárva") : this.text("Clear","Nyugalomban"),
    });
  }

  render() {
    const {hass,config,details} = this;
    if (!hass || !config) return nothing;
    const alarm = config.alarm_entity ? hass.states[config.alarm_entity] : undefined;
    const state = alarm?.state || "";
    const known = alarmLabels[state as keyof typeof alarmLabels];
    const open = this.active("doors"), motion = this.active("motion"), missing = this.sensors("missing");
    const motionSensors = this.sensors("motion");
    const unavailableMotion = missing.filter(sensor => motionSensors.some(item => item.entity === sensor.entity)).length;
    const motionState = unavailableMotion
      ? [motion.length ? `${motion.length} ${this.text("active","aktív")}` : "",
        `${unavailableMotion} ${this.text("unavailable","nem elérhető")}`].filter(Boolean).join(" · ")
      : `${motion.length}/${motionSensors.length} ${this.text("active","aktív")}`;
    return html`${config.display === "sensors" ? html`
      <ha-card class="security-card" part="surface">
        ${securityCardHeading(config.name || this.text("Sensors","Érzékelők"),"mdi:radar")}
        <div class="sensor-list">
          ${this.sensors("doors").map(sensor => html`
            <button type="button" class="row security-control interactive"
              ?data-active=${hass.states[sensor.entity]?.state === "on"} ?data-closed=${hass.states[sensor.entity]?.state === "off"}
              @click=${() => runAction(this,hass,{action:"more-info"},sensor.entity)}>
              <span>${sensor.name}</span><span>${this.sensorState(sensor,"doors")}</span>
            </button>`)}
          ${motionSensors.length ? html`<button type="button" class="row security-control interactive"
            aria-haspopup="dialog" ?data-active=${motion.length>0} @click=${() => { this.details = "motion"; }}>
            <span class="motion-label">${this.heading("motion")}<ha-icon icon="mdi:chevron-right" aria-hidden="true"></ha-icon></span>
            <span>${motionState}</span>
          </button>` : nothing}
        </div>
      </ha-card>` : html`<header>
      <h1>${config.name || this.text("Security","Biztonság")}</h1>
      <div class="statuses">
        <button class=${`pill interactive ${state === "triggered" ? "danger" : ""}`} type="button"
          @click=${() => runAction(this,hass,{action:"more-info"},config.alarm_entity)}>
          <ha-icon icon="mdi:shield-outline" aria-hidden="true"></ha-icon>
          ${known ? this.text(known[0],known[1]) : presentedState(hass,alarm)}
        </button>
        ${open.length ? this.pill("doors","mdi:door-open",open.length === 1 ?
          `${open[0].name} · ${this.text("Open","Nyitva")}` :
          `${open.length} ${this.text("doors open","nyílászáró nyitva")}`) : nothing}
        ${motion.length ? this.pill("motion","mdi:motion-sensor",motion.length === 1 ?
          `${this.text("Motion","Mozgás")} · ${motion[0].name}` :
          `${this.text("Motion","Mozgás")} · ${motion.length} ${this.text("sensors","érzékelő")}`) : nothing}
        ${missing.length ? this.pill("missing","mdi:alert-circle-outline",
          `${missing.length} ${this.text("sensors unavailable","érzékelő nem elérhető")}`) : nothing}
      </div>
    </header>`}
    <luma-bottom-sheet .open=${!!details} .heading=${details ? this.heading(details) : ""}
      .icon=${"mdi:shield-outline"} .closeLabel=${this.text("Close","Bezárás")}
      @sheet-dismiss=${() => { this.details = undefined; }}>
      ${details ? this.sensors(details).map(sensor => html`<button type="button" class="row interactive"
        ?data-active=${hass.states[sensor.entity]?.state === "on"}
        @click=${() => { this.details = undefined; void runAction(this,hass,{action:"more-info"},sensor.entity); }}>
        <span>${sensor.name}</span><span>${this.sensorState(sensor,details)}</span>
      </button>`) : nothing}
    </luma-bottom-sheet>`;
  }
}
