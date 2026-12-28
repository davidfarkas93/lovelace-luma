import { LitElement, html, nothing, type PropertyValues } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import "./luma-history-card";
import "../components/luma-bottom-sheet";
import type { LumaHistoryCard } from "./luma-history-card";
import { runAction } from "../helpers";
import { localized } from "../localize";
import { entityAvailable, entityMeasurement, formatNumber, presentedState } from "../presentation";
import { lumaHoverStyles, lumaInteractionStyles, lumaSurfaceStyles, lumaTokens } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";
import { quickChargingState } from "../ev-quick";
import { solarDayWindow } from "../ev-solar-intelligence";
import { lumaEvSolarIntelligenceStyles } from "./luma-ev-solar-intelligence-styles";

interface Reading { entity: string; label: string; state_map?: Record<string, string> }
interface Config {
  type: string;
  readiness_entity: string;
  window_start_entity: string;
  window_end_entity: string;
  expected_charge_entity: string;
  pv_threshold_entity: string;
  start_confidence_entity: string;
  start_confidence_threshold_entity: string;
  controller_state_entity?: string;
  charging_power_entity?: string;
  charger_status_entity?: string;
  ownership_entity?: string;
  ocpp_connected_entity?: string;
  telemetry_stale_entity?: string;
  restart_inhibited_entity?: string;
  history?: Omit<Parameters<LumaHistoryCard["setConfig"]>[0], "type">;
  diagnostics?: { name: string; readings: Reading[] }[];
}

const labels = {
  waiting: ["May start later", "Később indulhat", "Not enough solar power yet", "Most még kevés a napenergia", "The controller is waiting for stable surplus in the learned window.", "A vezérlő a megtanult időablakon belül stabil többletre vár.", "waiting"],
  marginal: ["Waiting", "Várakozás", "The solar window is open", "A napelemes ablak már nyitva van", "The live input does not yet meet the start conditions.", "A pillanatnyi értékek még nem érik el az indításhoz szükséges küszöböt.", "waiting"],
  ready: ["Can start", "Indulhat", "Conditions are right for a start", "Megvannak az indítási feltételek", "The controller has enough stable surplus for solar charging.", "A vezérlő szerint elég stabil a többlet a napelemes töltéshez.", "ready"],
  solar: ["Charging", "Töltés folyamatban", "Solar mode is charging the car", "Most Solar módban tölt az autó", "The controller adjusts charging power to the available energy.", "A vezérlő a rendelkezésre álló energiához igazítja a kért teljesítményt.", "ready"],
  charging: ["Charging", "Töltés folyamatban", "The car is charging", "Az autó tölt", "The solar window below describes the learned opportunity.", "Az alábbi időablak a megtanult napelemes lehetőséget mutatja.", "ready"],
  starting: ["Starting", "Indul", "Charging is starting", "A töltés éppen elindul", "The controller is waiting for the car.", "A vezérlő az autó visszajelzésére vár.", "ready"],
  stopping: ["Stopping", "Leállítás", "The charger is ending the session", "A töltő lezárja a töltést", "The controller is waiting for confirmation from the charger.", "A vezérlő a töltő visszajelzésére vár.", "waiting"],
  vehiclePaused: ["Paused", "Szünetel", "The car paused charging", "Az autó szünetelteti a töltést", "See the vehicle's charging settings.", "Az autó töltési beállításaiban megnézheted az okát.", "waiting"],
  late: ["Window closed", "Ma már lezárult", "No more useful solar charging expected today", "Ma már nem várható új töltési ablak", "The controller looks for the next opportunity using the new day's data.", "A vezérlő a következő nap adatai alapján keres új lehetőséget.", "closed"],
  learning: ["Learning", "Tanulás", "The solar window is still being learned", "A vezérlő még tanulja a napelemes időablakot", "A useful estimate needs more recent measurements.", "A becsléshez még több friss napelemes mérésre van szükség.", "waiting"],
  missing: ["No data", "Adathiány", "No fresh energy measurements", "Nincs friss energiamérés", "Recorded power history is still available.", "A korábban rögzített teljesítményadatok továbbra is visszanézhetők.", "missing"],
  offline: ["Offline", "Nem elérhető", "The charger is offline", "A töltő nem elérhető", "The controller has no live charger connection.", "A vezérlőnek nincs élő kapcsolata a töltővel.", "missing"],
  fault: ["Fault", "Töltőhiba", "Charging is blocked by a fault", "Hiba blokkolja a töltést", "Check the charger details before starting another session.", "A következő indítás előtt nézd meg a töltő részleteit.", "missing"],
  reconnect: ["Waiting for cable", "Kábelre vár", "Reconnect the car to start automatically", "Az automatikus indításhoz csatlakoztasd újra az autót", "The controller has inhibited another start on this connection.", "A vezérlő ezen a csatlakozáson tiltja az újabb automatikus indítást.", "waiting"],
} as const;

const readinessLabels: Record<string, keyof typeof labels> = {
  ready_now: "ready", connect_and_wait: "waiting", marginal: "marginal", too_late_today: "late", learning: "learning",
};
const icon = (value: string) => html`<ha-icon icon=${value} aria-hidden="true"></ha-icon>`;

@customElement("luma-ev-solar-intelligence-card")
export class LumaEvSolarIntelligenceCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private open = false;
  @state() private groupIndex = 0;
  @query("luma-history-card") private historyCard?: LumaHistoryCard;
  @query(".technical button") private trigger?: HTMLButtonElement;
  private returnFocus = false;
  private moreInfoAfterClose?: string;
  static styles = [lumaTokens, lumaSurfaceStyles, lumaInteractionStyles, lumaHoverStyles, lumaEvSolarIntelligenceStyles];

  setConfig(config: Config) {
    if (!config?.readiness_entity || !config.window_start_entity || !config.window_end_entity || !config.expected_charge_entity
        || !config.pv_threshold_entity || !config.start_confidence_entity || !config.start_confidence_threshold_entity) {
      throw new Error("Solar Intelligence requires readiness, window, energy and threshold entities.");
    }
    this.config = config;
    this.groupIndex = 0;
  }
  getCardSize() { return this.config?.history ? 9 : 4; }

  protected updated(changed: PropertyValues<this>) {
    if (changed.has("config" as never) && this.historyCard && this.config?.history) {
      this.historyCard.setConfig({ ...this.config.history, type: "custom:luma-history-card" });
    }
  }

  private copy(en: string, hu: string) { return localized(this.hass, en, hu); }
  private entity(id?: string) { return id ? this.hass?.states[id] : undefined; }
  private raw(id?: string) {
    const entity = this.entity(id);
    return entityAvailable(entity) ? entity.state : undefined;
  }
  private number(id: string) { return entityMeasurement(this.entity(id)); }
  private stamp(id: string) {
    const raw = this.raw(id);
    return raw ? Date.parse(raw) : NaN;
  }

  private presentation(config: Config): keyof typeof labels {
    const linked = this.raw(config.ocpp_connected_entity);
    const stale = this.raw(config.telemetry_stale_entity) === "on";
    const controller = this.raw(config.controller_state_entity);
    const charging = quickChargingState({
      charger: this.raw(config.charger_status_entity), controller, online: linked === "off" ? false : undefined,
      watts: !stale && config.charging_power_entity ? this.number(config.charging_power_entity) : null,
      armed: false, restartInhibited: this.raw(config.restart_inhibited_entity) === "on", stale,
    });
    if (charging === "offline" || charging === "fault") return charging;
    if (stale) return "missing";
    if (charging === "charging" || controller === "CHARGING") return this.raw(config.ownership_entity) === "solar" ? "solar" : "charging";
    if (charging === "starting" || charging === "stopping" || charging === "vehiclePaused" || charging === "reconnect") return charging;
    return readinessLabels[this.raw(config.readiness_entity) ?? ""] ?? "missing";
  }

  private displayTime(date: number) {
    const options: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };
    const timezone = this.hass?.config?.time_zone;
    const language = this.hass?.locale?.language;
    try { return new Intl.DateTimeFormat(language, { ...options, timeZone: timezone }).format(date); }
    catch { return new Intl.DateTimeFormat(undefined, options).format(date); }
  }

  private fact(label: string, value: number | null, unit: string, decimals?: number) {
    return html`<div><dt>${label}</dt><dd>${value === null ? "—" : html`
      ${formatNumber(this.hass, value, decimals)} ${unit ? html`<small>${unit}</small>` : nothing}`}</dd></div>`;
  }

  private renderToday(config: Config) {
    const state = this.presentation(config);
    const [badge, badgeHu, title, titleHu, note, noteHu, tone] = labels[state];
    const canEstimate = tone !== "missing";
    const start = this.stamp(config.window_start_entity), end = this.stamp(config.window_end_entity);
    const window = canEstimate ? solarDayWindow(start, end, Date.now(), this.hass?.config?.time_zone) : null;
    const ended = state === "late" || window?.ended;
    const expected = canEstimate && !ended ? this.number(config.expected_charge_entity) : null;
    const threshold = canEstimate ? this.number(config.pv_threshold_entity) : null;
    const confidence = canEstimate ? this.number(config.start_confidence_entity) : null;
    const confidenceLimit = canEstimate ? this.number(config.start_confidence_threshold_entity) : null;
    return html`<ha-card class="today" data-tone=${tone}>
      <header class="decision">
        <h2 class="section-title">${icon("mdi:solar-power")} ${this.copy("Solar charging", "Napelemes töltés")}</h2>
        <span class="status"><span class="dot"></span>${this.copy(badge, badgeHu)}</span>
        <div class="copy"><h3>${this.copy(title, titleHu)}</h3><p>${this.copy(note, noteHu)}</p></div>
      </header>
      <section class="timeline-section" aria-label=${this.copy("Solar window", "Napelemes időablak")}>
        ${window ? html`
          <div class="timeline-head"><strong>${ended ? this.copy("Today's window has ended", "A mai időablak véget ért")
            : this.copy("Expected charging window", "Várható töltési ablak")}</strong>
          <span>${this.copy("Today", "Ma")} ${this.displayTime(start)}–${this.displayTime(end)} · ${this.copy("learned estimate", "tanult becslés")}</span></div>
          <div class="timeline">
            <div class="rail" aria-hidden="true">
              <div class="window-band" style=${`--start:${window.left}%;--duration:${window.width}%`}></div>
              ${window.now !== null ? html`<div class="marker" style=${`--now:${window.now}%`}><span>${this.copy("Now", "Most")}</span></div>` : nothing}
            </div>
            <div class="ticks" aria-hidden="true">${window.ticks.map(hour => html`<span>${String(hour).padStart(2, "0")}:00</span>`)}</div>
          </div>` : html`<div class="no-window">${ended ? this.copy("No remaining solar window today.", "Ma már nincs hátralévő napelemes ablak.")
            : this.copy("No estimate for the solar window yet.", "A napelemes időablak most nem becsülhető.")}</div>`}
        <dl class="facts">
          ${this.fact(this.copy("Remaining solar estimate", "Még várható energia"), expected, "kWh", expected === null ? undefined : 1)}
          ${this.fact(this.copy("Useful PV threshold", "Hasznos PV-küszöb"), threshold === null ? null : threshold / 1000, "kW")}
          <div><dt>${this.copy("Start signal / threshold", "Indítási jel / küszöb")}</dt><dd>
            ${confidence === null ? "—" : formatNumber(this.hass, confidence)}
            ${confidenceLimit === null ? nothing : html`<small>/ ${formatNumber(this.hass, confidenceLimit)}</small>`}</dd></div>
        </dl>
      </section>
    </ha-card>`;
  }

  private renderDiagnostics(groups: NonNullable<Config["diagnostics"]>) {
    const diagnostics = this.copy("Decision details", "Döntési háttér");
    return html`<ha-card class="technical">
        <button type="button" class="hover-surface" aria-haspopup="dialog" @click=${() => { this.returnFocus = true; this.open = true; }}>
          ${icon("mdi:tune-variant")}<span><strong>${diagnostics}</strong>
          <small>${groups.map(group => group.name).join(" · ")}</small></span>${icon("mdi:chevron-right")}
        </button>
      </ha-card>
      <luma-bottom-sheet .open=${this.open} .heading=${diagnostics} .maxWidth=${620}
        .icon=${"mdi:tune-variant"} .closeLabel=${this.copy("Close", "Bezárás")}
        @sheet-dismiss=${() => { this.open = false; }} @sheet-closed=${this.afterClose}>
        <div class="filters" aria-label=${diagnostics}>${groups.map((group, index) => html`
          <button type="button" class="hover-surface" aria-pressed=${String(index === this.groupIndex)}
            @click=${() => { this.groupIndex = index; }}>${group.name}</button>`)}</div>
        <div class="diagnostic-rows">${groups[this.groupIndex]?.readings.map(reading => html`
          <button type="button" class="diagnostic-reading hover-surface"
            @click=${() => { this.moreInfoAfterClose = reading.entity; this.open = false; }}>
            <span class="diagnostic-label">${reading.label}</span>
            <span class="diagnostic-value">${this.hass ? presentedState(this.hass, this.entity(reading.entity), reading.state_map) : "—"}</span>
          </button>`)}</div>
      </luma-bottom-sheet>`;
  }

  private afterClose() {
    if (this.returnFocus) this.trigger?.focus({ preventScroll: true });
    this.returnFocus = false;
    const entity = this.moreInfoAfterClose;
    this.moreInfoAfterClose = undefined;
    if (entity && this.hass) void runAction(this, this.hass, { action: "more-info" }, entity);
  }

  render() {
    const config = this.config;
    if (!config) return nothing;
    return html`<div class="content">
      ${this.renderToday(config)}
      ${config.history ? html`<luma-history-card .hass=${this.hass}></luma-history-card>` : nothing}
      ${config.diagnostics?.length ? this.renderDiagnostics(config.diagnostics) : nothing}
    </div>`;
  }
}
