import { LitElement, css, html, nothing, svg } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { runAction } from "../helpers";
import { flowMotionToggle, flowParticles, lumaFlowMotionStyles } from "../flow-motion";
import { energyKwh, powerWatts } from "../energy-overview";
import { quickChargingState } from "../ev-quick";
import { localized, localizedMap } from "../localize";
import { entityAvailable, entityMeasurement } from "../presentation";
import { lumaInteractionStyles, lumaTokens } from "../styles";
import type { HassEntity, HomeAssistant, LovelaceCard } from "../types";

interface Config {
  type: string;
  controller_state_entity: string;
  controller_reason_entity: string;
  charging_power_entity: string;
  base_mode_entity: string;
  readiness_entity: string;
  readiness_reason_entity: string;
  window_active_entity: string;
  window_start_entity: string;
  window_end_entity: string;
  window_remaining_entity: string;
  expected_charge_entity?: string;
  ownership_entity?: string;
  charge_now_active_entity?: string;
  charge_now_armed_entity?: string;
  charge_now_remaining_entity?: string;
  pv_power_entity?: string;
  grid_power_entity?: string;
  ocpp_connected_entity?: string;
  telemetry_stale_entity?: string;
  restart_inhibited_entity?: string;
  title?: string;
  language?: string;
  stop_entity?: string;
  display?: "simple" | "details";
  session_energy?: { total_entity: string; pv_entity: string; grid_entity: string };
  charger_status_entity?: string;
  mode_details_hash?: string;
}

interface Presentation {
  icon: string;
  tone: string;
  eyebrow: string;
  title: string;
  detail: string;
  source: string;
  kind: "charging" | "waiting" | "attention" | "offline";
}

type ChargeCable = "connected" | "unplugged" | "unknown";

const quickLabels = {
  offline: ["Charger offline", "A töltő nem elérhető", "Charging status is unavailable.", "A töltés állapota nem látszik.", "mdi:ev-station-off", "var(--error-color)"],
  fault: ["Charging fault", "Töltési hiba", "Open charging details for more information.", "A részletes nézetben ellenőrizheted a hibát.", "mdi:alert-circle-outline", "var(--error-color)"],
  stopping: ["Stopping", "A töltés leáll", "Wait for the charger to stop.", "Várd meg, amíg a töltő leáll.", "mdi:stop-circle-outline", "var(--warning-color)"],
  charging: ["Charging", "Tölt az autó", "", "", "mdi:car-electric", "var(--success-color)"],
  starting: ["Starting", "A töltés indul", "Waiting for the car to start charging.", "A töltő az autó visszajelzésére vár.", "mdi:progress-clock", "var(--primary-color)"],
  finished: ["Charging finished", "A töltés befejeződött", "", "", "mdi:check-circle-outline", "var(--success-color)"],
  reconnect: ["Waiting for reconnection", "Újracsatlakoztatásra vár", "Unplug and reconnect for the next automatic charge.", "Az automatikus indításhoz húzd ki, majd dugd vissza a kábelt.", "mdi:ev-plug-type2", "var(--warning-color)"],
  armed: ["Ready for one-time charging", "Az egyszeri töltés elő van készítve", "It will start when the car is ready.", "Elindul, amint az autó készen áll.", "mdi:timer-sand", "var(--primary-color)"],
  unplugged: ["Car not plugged in", "Az autó nincs csatlakoztatva", "Plug in the car to charge.", "Csatlakoztasd a kábelt a töltéshez.", "mdi:ev-plug-type2", "var(--primary-color)"],
  vehiclePaused: ["The car paused charging", "Az autó szünetelteti a töltést", "Check the car’s charging settings.", "Az autó töltési beállításait érdemes megnézni.", "mdi:pause-circle-outline", "var(--warning-color)"],
  unknown: ["Charging status unknown", "Nem ismert a töltés állapota", "There is no fresh status from the charger.", "A töltőtől nincs friss állapotadat.", "mdi:help-circle-outline", "var(--luma-muted)"],
  manual: ["Not charging", "Az autó nem tölt", "You can start a one-time charge below.", "Lent indíthatsz egyszeri töltést.", "mdi:power", "var(--luma-muted)"],
  solarDataMissing: ["Waiting for energy data", "A töltő mérési adatra vár", "Automatic solar charging needs fresh measurements.", "A napelemes töltéshez friss mérés kell.", "mdi:solar-power", "var(--warning-color)"],
  solarFinished: ["Not charging", "Az autó nem tölt", "No more useful solar energy is expected today.", "Ma már nem várható elég napenergia a töltéshez.", "mdi:weather-sunset-down", "var(--luma-muted)"],
  waitingForSolar: ["Waiting for solar", "Napenergiára vár", "Charging will start when there is enough solar energy.", "Elég napenergiánál elindul a töltés.", "mdi:solar-power", "var(--primary-color)"],
  waiting: ["Not charging", "Az autó nem tölt", "", "", "mdi:ev-station", "var(--luma-muted)"],
} as const;

@customElement("luma-ev-overview-card")
export class LumaEvOverviewCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private confirmingStop = false;
  @state() private stopping = false;
  @state() private stopError = "";
  @state() private flowPaused = false;
  private stopTimer?: number;

  static styles = [lumaTokens, lumaInteractionStyles, lumaFlowMotionStyles, css`
    :host{display:block;min-width:0}
    ha-card{display:grid;gap:16px;padding:18px;border:1px solid color-mix(in srgb,var(--tone) 18%,var(--luma-border));border-radius:var(--luma-radius-hero);background:radial-gradient(circle at 94% 3%,color-mix(in srgb,var(--tone) 11%,transparent),transparent 37%),linear-gradient(145deg,color-mix(in srgb,var(--tone) 6%,var(--luma-surface)),var(--luma-surface) 70%);box-shadow:var(--luma-shadow);overflow:hidden}
    .hero{appearance:none;display:grid;grid-template-columns:52px minmax(0,1fr) auto;grid-template-areas:"icon eyebrow chips" "icon title chips" "icon detail chips";align-items:center;gap:2px 13px;width:100%;min-width:0;padding:0;border:0;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}.icon{grid-area:icon;display:grid;place-items:center;width:52px;height:52px;border-radius:17px;color:var(--tone);background:color-mix(in srgb,var(--tone) 14%,transparent)}.icon ha-icon{--mdc-icon-size:27px}.eyebrow{grid-area:eyebrow;color:var(--luma-muted);font-size:9px;font-weight:760;letter-spacing:.065em;text-transform:uppercase}.title{grid-area:title;font-size:22px;font-weight:780;letter-spacing:-.025em;line-height:1.15}.detail{grid-area:detail;margin-top:2px;color:var(--luma-muted);font-size:11px;line-height:1.4}.chips{grid-area:chips;display:flex;justify-content:flex-end;gap:7px;flex-wrap:wrap}.chip{display:flex;align-items:center;gap:5px;min-height:29px;padding:5px 9px;border-radius:999px;background:color-mix(in srgb,var(--tone) 10%,transparent);color:var(--tone);font-size:9px;font-weight:720;white-space:nowrap}.chip.secondary{background:color-mix(in srgb,var(--primary-text-color) 5%,transparent);color:var(--luma-muted)}.chip ha-icon{--mdc-icon-size:14px}
    .facts{display:grid;grid-template-columns:repeat(var(--fact-count),minmax(0,1fr));gap:9px}.fact{appearance:none;display:grid;grid-template-columns:34px minmax(0,1fr);grid-template-areas:"fact-icon fact-label" "fact-icon fact-value";align-items:center;gap:1px 9px;min-width:0;padding:9px;border:0;border-radius:14px;background:color-mix(in srgb,var(--tone) 6%,transparent);color:inherit;font:inherit;text-align:left;cursor:pointer}.fact-icon{grid-area:fact-icon;display:grid;place-items:center;width:34px;height:34px;border-radius:11px;color:var(--fact-tone,var(--tone));background:color-mix(in srgb,var(--fact-tone,var(--tone)) 13%,transparent)}.fact-icon ha-icon{--mdc-icon-size:18px}.fact-label{grid-area:fact-label;align-self:end;overflow:hidden;color:var(--luma-muted);font-size:9px;font-weight:680;text-overflow:ellipsis;white-space:nowrap}.fact strong{grid-area:fact-value;align-self:start;overflow:hidden;font-size:13px;font-weight:750;text-overflow:ellipsis;white-space:nowrap}
    .visual{display:grid;gap:9px;padding:13px 14px;border-radius:17px;background:color-mix(in srgb,var(--primary-text-color) 3.5%,transparent)}.visual-head{display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:10px}.visual-title{display:flex;align-items:center;gap:7px;font-weight:720}.visual-title ha-icon{--mdc-icon-size:17px;color:var(--tone)}.visual-note{color:var(--luma-muted);font-size:9px;font-weight:680}.rail{position:relative;display:flex;height:12px;padding:3px;border-radius:999px;background:color-mix(in srgb,var(--primary-text-color) 8%,transparent);overflow:hidden}.segment{height:100%;min-width:0;border-radius:999px;background:var(--segment);transition:flex-basis .35s ease}.segment+.segment{margin-left:3px}.mix-labels{display:flex;justify-content:space-between;gap:12px;color:var(--luma-muted);font-size:9px;font-weight:680}.mix-labels span{display:flex;align-items:center;gap:5px}.dot{width:7px;height:7px;border-radius:50%;background:var(--dot)}
    .timeline{position:relative;height:39px;padding-top:18px}.day-rail{position:relative;height:10px;border-radius:999px;background:color-mix(in srgb,var(--primary-text-color) 8%,transparent)}.window{position:absolute;top:0;bottom:0;left:var(--start);width:var(--width);min-width:3px;border-radius:999px;background:linear-gradient(90deg,color-mix(in srgb,var(--warning-color) 78%,white),var(--success-color))}.now{position:absolute;top:-5px;bottom:-5px;left:var(--now);width:2px;border-radius:2px;background:var(--primary-text-color);transform:translateX(-1px)}.edge{position:absolute;top:0;left:var(--edge);transform:translateX(-50%);font-size:9px;font-weight:720;white-space:nowrap}.axis{position:absolute;right:0;bottom:0;left:0;display:flex;justify-content:space-between;color:var(--luma-muted);font-size:7px;font-weight:650}
    .power{grid-area:title;font-size:38px;line-height:1.1;font-weight:780;letter-spacing:-.03em}.stop{display:flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:10px;border:1px solid color-mix(in srgb,var(--error-color) 22%,transparent);border-radius:var(--luma-radius-control);background:color-mix(in srgb,var(--error-color) 8%,transparent);color:var(--error-color);font:inherit;font-size:12px;font-weight:700;cursor:pointer}.stop:disabled{opacity:.45;cursor:default}.error{color:var(--error-color);font-size:12px}
    .power{font-variant-numeric:tabular-nums;white-space:nowrap}
    .charging-sources .visual-head{display:grid;grid-template-columns:minmax(0,1fr) 9.5em}
    .charging-sources .visual-note{text-align:end;font-variant-numeric:tabular-nums}
    .charging-sources .mix-labels{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
    .charging-sources .mix-labels > div{display:grid;align-content:start;gap:2px}
    .charging-sources .mix-labels .dot{flex:none}
    .source-power{padding-inline-start:12px;color:var(--primary-text-color);font-size:11px;font-variant-numeric:tabular-nums;white-space:nowrap}
    .details-card { align-content:start; }
    .details-head { display:flex; gap:12px; align-items:start; }
    .details-head .icon { width:42px; height:42px; flex:none; border-radius:var(--luma-radius-control); }
    .details-head .icon ha-icon { --mdc-icon-size:22px; }
    .details-status { display:block; font-weight:var(--luma-weight-title); margin:2px 0 0; min-height:2lh; font-size:clamp(16px,2.4vw,20px); line-height:1.2; text-wrap:balance; }
    .details-status button { padding:0; border:0; background:none; color:inherit; font:inherit; text-align:start; cursor:pointer; }
    .details-head .eyebrow { display:block; line-height:1.4; }
    .details-metrics { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 12px; }
    .details-reading { display:grid; align-content:start; gap:3px; border-top:1px solid var(--luma-border); padding:10px 0; }
    .details-reading span, .details-reading small, .details-footer span { color:var(--luma-muted); font-size:11px; line-height:1.3; }
    .details-reading strong { font-size:20px; font-variant-numeric:tabular-nums; line-height:1.1; }
    .details-reading small { min-height:1lh; font-variant-numeric:tabular-nums; }
    .details-footer { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); align-items:center; gap:12px; padding-top:10px; border-top:1px solid var(--luma-border); }
    .details-footer strong { display:block; font-size:12px; line-height:1.25; }
    .details-footer .stop { min-height:44px; padding:6px; }
    .details-footer .stop ha-icon { --mdc-icon-size:16px; }
    .simple{gap:12px}
    .quick-status{display:grid;grid-template-columns:46px minmax(0,1fr);align-items:center;gap:12px}
    .quick-status:has(.flow-motion){grid-template-columns:46px minmax(0,1fr) auto}
    .quick-status .icon{grid-area:auto;width:46px;height:46px;border-radius:var(--luma-radius-control);--mdc-icon-size:24px}
    .quick-status h2{margin:0;font-size:clamp(20px,4vw,25px);line-height:1.15;letter-spacing:-.025em}
    .quick-status p{margin:5px 0 0;color:var(--luma-muted);font-size:13px;line-height:1.4}
    .charge-drawing { display:grid; grid-template-columns:54px minmax(0,1fr) min(37%, 150px); grid-template-rows:1fr; position:relative; min-height:100px; min-width:0; --flow-color:var(--success-color); }
    .charge-node { grid-row:1; display:grid; justify-items:center; align-content:start; color:var(--luma-muted); font-size:11px; font-weight:var(--luma-weight-strong); }
    .charge-node.station { grid-column:1; padding-top:21px; }
    .charge-node.vehicle { grid-column:3; padding-top:31px; }
    .charge-node svg { display:block; height:62px; width:100%; overflow:visible; }
    .charge-node[data-energized] { color:var(--primary-text-color); }
    .charge-route { grid-row:1; grid-column:2; width:100%; height:100%; overflow:visible; min-width:0; }
    .charge-cable, .charge-halo, .charge-arrow { vector-effect:non-scaling-stroke; fill:none; stroke-linejoin:round; stroke-linecap:round; }
    .charge-cable { stroke:color-mix(in srgb,var(--luma-muted) 46%,transparent); stroke-width:2px; }
    .charge-drawing[data-cable="unknown"] .charge-cable { stroke-dasharray:3 5; opacity:.65; }
    .charge-drawing[data-energized] .charge-cable { stroke:color-mix(in srgb,var(--flow-color) 64%,transparent); }
    .charge-drawing[data-standby] { --charge-connection:color-mix(in srgb,var(--primary-color) 76%,var(--primary-text-color)); }
    .charge-drawing[data-standby] .charge-route { height:100px; }
    .charge-drawing[data-standby] .charge-cable { stroke:color-mix(in srgb,var(--charge-connection) 57%,transparent); }
    .charge-socket-ring { fill:color-mix(in srgb,var(--charge-connection) 24%,transparent); stroke:none; }
    .charge-socket-pin { fill:var(--charge-connection); stroke:none; }
    .charge-reading .charge-connected { display:inline-block; margin-top:5px; font-size:12px; font-weight:var(--luma-weight-strong); color:var(--charge-connection); }
    .charge-halo { stroke:var(--flow-color); stroke-width:16px; opacity:.13; }
    .charge-arrow { stroke:var(--flow-color); stroke-width:1.5px; }
    .charge-plug { fill:var(--luma-muted); }
    .charge-reading { position:absolute; inset:0 min(38%, 152px) auto 54px; text-align:center; font-variant-numeric:tabular-nums; }
    .charge-reading strong { font-size:clamp(23px,5vw,36px); letter-spacing:-.04em; font-weight:var(--luma-weight-title); }
    .charge-reading small { font-size:var(--luma-text-xs); color:var(--luma-muted); }
    .quick-mode{display:flex;align-items:center;gap:7px;min-height:42px;width:100%;padding:7px 3px 0;border:0;border-top:1px solid var(--luma-border);background:transparent;text-align:left;font-size:12px;color:var(--luma-muted)}
    .quick-mode-copy{display:grid;gap:4px;min-width:0}
    .quick-mode-label{display:flex;flex-wrap:wrap;gap:3px 7px}
    .quick-outlook{font-size:11px;line-height:1.4;color:var(--luma-muted)}
    .quick-mode strong{color:var(--primary-text-color);font-weight:var(--luma-weight-strong)}
    .quick-mode ha-icon{--mdc-icon-size:16px;margin-inline-start:auto;flex:none}
    button.quick-mode:hover{color:var(--primary-text-color)}
    .fact-label{white-space:normal;overflow:visible;line-height:1.4}.visual-head{flex-wrap:wrap}.hero{grid-template-columns:52px minmax(0,1fr);grid-template-areas:"icon eyebrow" "icon title" "icon detail"}
    button:focus-visible{outline:2px solid var(--tone);outline-offset:2px}
    @media(max-width:700px){ha-card{gap:13px;padding:15px}.hero{grid-template-columns:46px minmax(0,1fr);grid-template-areas:"icon eyebrow" "icon title" "icon detail" "chips chips";gap:2px 11px}.icon{width:46px;height:46px;border-radius:15px}.icon ha-icon{--mdc-icon-size:24px}.title{font-size:18px}.detail{font-size:10px}.chips{justify-content:flex-start;margin-top:8px}.facts{grid-template-columns:repeat(2,minmax(0,1fr))}.fact:last-child:nth-child(odd){grid-column:1/-1}.visual{padding:12px}.mix-labels{flex-wrap:wrap}}
  `];

  setConfig(config: Config) {
    const required: Array<keyof Config> = [
      "controller_state_entity", "controller_reason_entity", "charging_power_entity",
      "base_mode_entity", "readiness_entity", "readiness_reason_entity",
      "window_active_entity", "window_start_entity", "window_end_entity",
      "window_remaining_entity",
    ];
    if (!config || required.some((key) => !config[key])) throw Error("EV overview entities required");
    if (config.display === "details" && (!config.session_energy?.total_entity || !config.session_energy.pv_entity || !config.session_energy.grid_entity)) {
      throw Error("Session energy entities required for the detailed EV overview");
    }
    if (config.mode_details_hash && !/^[a-z\d_-]+$/i.test(config.mode_details_hash)) throw Error("Invalid charging mode details hash");
    this.config = config;
  }

  private get languageHass() {
    return this.config?.language && this.hass ? { ...this.hass, locale: { ...this.hass.locale, language: this.config.language } } : this.hass;
  }

  getCardSize() { return 4; }
  private entity(id?: string): HassEntity | undefined { return id ? this.hass?.states[id] : undefined; }
  private stateOf(id?: string) { return this.entity(id)?.state || "unknown"; }
  private valid(entity?: HassEntity) { return Boolean(entity && !["unknown", "unavailable", ""].includes(entity.state)); }
  private isOn(id?: string) { return this.stateOf(id) === "on"; }
  private numeric(id?: string): number | undefined {
    const entity = this.entity(id);
    if (!this.valid(entity)) return undefined;
    const value = Number(entity!.state);
    return Number.isFinite(value) ? Math.max(0, value) : undefined;
  }
  private moreInfo(entity: string) { void runAction(this, this.hass!, { action: "more-info" }, entity); }

  disconnectedCallback() { super.disconnectedCallback(); clearTimeout(this.stopTimer); }
  private async stop() {
    if (this.stopping) return;
    if (!this.confirmingStop) {
      this.confirmingStop = true;
      this.stopTimer = window.setTimeout(() => this.confirmingStop = false, 3500);
      return;
    }
    clearTimeout(this.stopTimer);
    this.confirmingStop = false;
    this.stopping = true;
    this.stopError = "";
    try { await this.hass!.callService("button", "press", {}, { entity_id: this.config!.stop_entity! }); }
    catch { this.stopError = localized(this.languageHass,"Could not send stop request. Try again.","Nem sikerült elküldeni a leállítást. Próbáld újra."); }
    finally { this.stopping = false; }
  }

  private baseMode() {
    return localizedMap(this.languageHass,
      { Off: "Off", Solar: "Solar", Always: "Always charge" },
      { Off: "Kikapcsolva", Solar: "Napelemes", Always: "Mindig tölts" },
      this.stateOf(this.config?.base_mode_entity));
  }

  private presentation(): Presentation {
    const config = this.config!;
    const controller = this.stateOf(config.controller_state_entity);
    const reason = this.stateOf(config.controller_reason_entity);
    const readiness = this.stateOf(config.readiness_entity);
    const baseMode = this.stateOf(config.base_mode_entity);
    const power = this.numeric(config.charging_power_entity) || 0;
    const active = power >= 100 || ["CHARGING", "LOW_PV_GRACE"].includes(controller);
    const common = { eyebrow: config.title || localized(this.languageHass, "Current charging state", "Jelenlegi töltési állapot") };
    if (config.ocpp_connected_entity && !this.isOn(config.ocpp_connected_entity)) return { ...common, kind:"offline", icon:"mdi:ev-station-off", tone:"var(--error-color)", title:localized(this.languageHass,"Charger unavailable","A töltő nem elérhető"), detail:localized(this.languageHass,"There is no OCPP connection to the charger","Nincs OCPP-kapcsolat a töltővel"), source:config.ocpp_connected_entity };
    if (config.telemetry_stale_entity && this.isOn(config.telemetry_stale_entity)) return { ...common, kind:"offline", icon:"mdi:alert-circle-outline", tone:"var(--error-color)", title:localized(this.languageHass,"No fresh energy data","Nincs friss energiamérés"), detail:localized(this.languageHass,"Charging automation is waiting for reliable telemetry","A töltésvezérlés megbízható mérési adatra vár"), source:config.telemetry_stale_entity };
    if (controller === "FAULT") return { ...common, kind:"offline", icon:"mdi:alert-octagon-outline", tone:"var(--error-color)", title:localized(this.languageHass,"Charging fault","Töltési hiba"), detail:reason, source:config.controller_state_entity };
    if (config.restart_inhibited_entity && this.isOn(config.restart_inhibited_entity)) return { ...common, kind:"attention", icon:"mdi:check-circle-outline", tone:"var(--warning-color)", title:localized(this.languageHass,"Charging has finished","A töltés befejeződött"), detail:localized(this.languageHass,"Unplug the vehicle before another automatic start","Új automatikus indításhoz húzd ki az autót"), source:config.restart_inhibited_entity };
    if (config.charge_now_armed_entity && this.isOn(config.charge_now_armed_entity)) return { ...common, kind:"waiting", icon:"mdi:timer-sand", tone:"var(--warning-color)", title:localized(this.languageHass,"Charge Now is armed","A Töltés most élesítve"), detail:localized(this.languageHass,"Waiting for the vehicle; the timer has not started","Az autóra vár; az időzítő még nem indult el"), source:config.charge_now_armed_entity };
    if (active) {
      const chargeNow = config.charge_now_active_entity && this.isOn(config.charge_now_active_entity);
      const solar = this.stateOf(config.ownership_entity) === "solar";
      return { ...common, kind:"charging", icon:chargeNow ? "mdi:flash" : solar ? "mdi:solar-power" : "mdi:car-electric", tone:"var(--success-color)", title:chargeNow ? localized(this.languageHass,"Charge Now is running","Töltés most folyamatban") : solar ? localized(this.languageHass,"Solar charging is running","Napelemes töltés folyamatban") : localized(this.languageHass,"Charging is running","Töltés folyamatban"), detail:controller === "LOW_PV_GRACE" ? localized(this.languageHass,"Temporary low-PV grace period is active","Ideiglenes alacsony-PV türelmi idő aktív") : localized(this.languageHass,"The charger is delivering power to the vehicle","A töltő energiát ad az autónak"), source:config.controller_state_entity };
    }
    if (controller === "START_PENDING") return { ...common, kind:"waiting", icon:"mdi:progress-clock", tone:"var(--primary-color)", title:localized(this.languageHass,"Charging is starting","A töltés indul"), detail:localized(this.languageHass,"Waiting for physical charging confirmation","A tényleges töltés visszaigazolására vár"), source:config.controller_state_entity };
    if (controller === "STOP_PENDING") return { ...common, kind:"waiting", icon:"mdi:stop-circle-outline", tone:"var(--warning-color)", title:localized(this.languageHass,"Charging is stopping","A töltés leáll"), detail:reason, source:config.controller_state_entity };
    if (baseMode === "Off") return { ...common, kind:"waiting", icon:"mdi:power", tone:"var(--luma-muted)", title:localized(this.languageHass,"Automatic charging is off","Az automatikus töltés ki van kapcsolva"), detail:this.readinessSummary(readiness), source:config.base_mode_entity };
    if (baseMode === "Always") return { ...common, kind:"waiting", icon:"mdi:ev-plug-type2", tone:"var(--primary-color)", title:localized(this.languageHass,"Waiting for the vehicle","Az autóra vár"), detail:localized(this.languageHass,"Charging starts automatically after connection","Csatlakoztatás után a töltés automatikusan elindul"), source:config.base_mode_entity };
    const readinessMap: Record<string, Pick<Presentation,"icon"|"tone"|"title">> = {
      ready_now:{icon:"mdi:solar-power",tone:"var(--success-color)",title:localized(this.languageHass,"Worth connecting now","Érdemes most rádugni")},
      connect_and_wait:{icon:"mdi:clock-outline",tone:"var(--primary-color)",title:localized(this.languageHass,"You can connect it now","Most már rádughatod")},
      marginal:{icon:"mdi:weather-partly-cloudy",tone:"var(--warning-color)",title:localized(this.languageHass,"Waiting for better conditions","Jobb feltételekre vár")},
      too_late_today:{icon:"mdi:weather-sunset-down",tone:"var(--luma-muted)",title:localized(this.languageHass,"No more useful Solar charging today","Ma már nem várható elég napenergia")},
      learning:{icon:"mdi:chart-timeline-variant-shimmer",tone:"var(--primary-color)",title:localized(this.languageHass,"The system is still learning","A rendszer még tanul")},
      telemetry_unavailable:{icon:"mdi:alert-circle-outline",tone:"var(--error-color)",title:localized(this.languageHass,"No Solar recommendation","Nincs Solar ajánlás")},
    };
    const item = readinessMap[readiness] || readinessMap.telemetry_unavailable;
    return { ...common, kind:"waiting", ...item, detail:this.readinessSummary(readiness), source:config.readiness_entity };
  }

  private readinessSummary(readiness: string) {
    const summaries: Record<string,string> = {
      ready_now:localized(this.languageHass,"Solar conditions are suitable right now","Most megfelelőek a Solar töltés feltételei"),
      connect_and_wait:localized(this.languageHass,"A useful Solar period is expected later today","Ma később várható megfelelő Solar-időszak"),
      marginal:localized(this.languageHass,"The daily window is active, but live conditions are not sufficient yet","A napi időablak aktív, de a pillanatnyi feltételek még nem elegendők"),
      too_late_today:localized(this.languageHass,"Today's learned Solar window has ended","A mai tanult Solar-időablak lezárult"),
      learning:localized(this.languageHass,"More production history is needed for a reliable recommendation","Még több termelési adat kell a megbízható ajánláshoz"),
      telemetry_unavailable:localized(this.languageHass,"Fresh energy measurements are required","Friss energiamérés szükséges"),
    };
    return summaries[readiness] || this.stateOf(this.config?.readiness_reason_entity);
  }

  private formatPower(value?: number) {
    if (value === undefined) return "—";
    return value >= 1000 ? `${(value / 1000).toLocaleString(this.languageHass?.locale?.language || undefined,{minimumFractionDigits:1,maximumFractionDigits:1})} kW` : `${Math.round(value)} W`;
  }
  private formatDurationSeconds(value?: number, long = false) {
    if (value === undefined) return "—";
    const minutes = Math.max(0,Math.ceil(value / 60));
    const hours = Math.floor(minutes / 60), rest = minutes % 60;
    if (!hours) return localized(this.languageHass, `${rest} min`, long ? `${rest} perc` : `${rest} p`);
    if (long) return localized(this.languageHass, `${hours} h${rest ? ` ${rest} min` : ""}`, `${hours} óra${rest ? ` ${rest} perc` : ""}`);
    return localized(this.languageHass, `${hours} h${rest ? ` ${rest} min` : ""}`, `${hours} ó${rest ? ` ${rest} p` : ""}`);
  }
  private time(date?: Date) { return date ? new Intl.DateTimeFormat(this.languageHass?.locale?.language || undefined,{hour:"2-digit",minute:"2-digit"}).format(date) : "—"; }
  private date(id?: string) {
    const entity = this.entity(id);
    if (!this.valid(entity)) return undefined;
    const value = new Date(entity!.state);
    return Number.isNaN(value.getTime()) ? undefined : value;
  }
  private timeline(start: Date,end: Date) {
    const dayStart = new Date(start); dayStart.setHours(0,0,0,0);
    const dayEnd = new Date(dayStart); dayEnd.setDate(dayEnd.getDate()+1);
    const total = dayEnd.getTime()-dayStart.getTime();
    const pos=(value:Date)=>Math.max(0,Math.min(100,(value.getTime()-dayStart.getTime())/total*100));
    return {start:pos(start),width:Math.max(0,pos(end)-pos(start)),now:pos(new Date())};
  }

  render() {
    if (!this.hass || !this.config) return nothing;
    if (this.config.display === "simple") return this.renderSimple();
    const presentation = this.presentation();
    if (this.config.display === "details") return this.renderDetails(presentation);
    const power = this.numeric(this.config.charging_power_entity);
    const charging = presentation.kind === "charging";
    const ownership = this.stateOf(this.config.ownership_entity);
    const transaction = !["", "unknown", "unavailable", "none"].includes(ownership);
    const canStop = transaction || (power ?? 0) >= 100;
    const start = this.date(this.config.window_start_entity), end = this.date(this.config.window_end_entity);
    return html`<ha-card style=${`--tone:${presentation.tone}`}>
      <button class="hero" @click=${()=>this.moreInfo(presentation.source)}>
        <span class="icon"><ha-icon icon=${presentation.icon}></ha-icon></span>
        <span class="eyebrow">${charging ? presentation.title : presentation.eyebrow}</span><strong class=${charging ? "power" : "title"}>${charging ? this.formatPower(power) : presentation.title}</strong>${!charging || this.stateOf(this.config.controller_state_entity) === "LOW_PV_GRACE" ? html`<span class="detail">${presentation.detail}</span>` : nothing}
      </button>
      ${charging ? this.chargingBody() : presentation.kind === "waiting" && this.stateOf(this.config.base_mode_entity) === "Solar" && !this.isOn(this.config.charge_now_armed_entity) && start && end ? this.solarBody(start,end) : nothing}
      ${this.config.stop_entity && (charging || canStop) ? html`<button class="stop" ?disabled=${!canStop || this.stopping || this.stateOf(this.config.controller_state_entity) === "STOP_PENDING" || (this.config.ocpp_connected_entity && !this.isOn(this.config.ocpp_connected_entity))} @click=${()=>this.stop()}><ha-icon icon=${this.confirmingStop ? "mdi:check" : "mdi:stop"}></ha-icon>${this.stopping ? localized(this.languageHass,"Sending stop…","Leállítás küldése…") : this.confirmingStop ? localized(this.languageHass,"Tap again to stop charging","Koppints újra a leállításhoz") : localized(this.languageHass,"Stop charging","Töltés leállítása")}</button>` : nothing}
      ${this.stopError ? html`<div class="error" role="alert">${this.stopError}</div>` : nothing}
    </ha-card>`;
  }

  private renderDetails(presentation: Presentation) {
    const config = this.config!, language = this.languageHass;
    const ownership = this.stateOf(config.ownership_entity);
    const hasSession = !["unknown", "unavailable", "none"].includes(ownership);
    const charging = presentation.kind === "charging";
    const fresh = presentation.kind !== "offline";
    const power = fresh && charging ? powerWatts(this.entity(config.charging_power_entity)) : null;
    const powerText = (value: number | null) => this.formatPower(value ?? undefined);
    const formatEnergy = (id?: string) => {
      const reading = hasSession || charging ? energyKwh(this.entity(id)) : null;
      return reading === null ? "—" : `${reading.toLocaleString(language?.locale?.language, { maximumFractionDigits: 2 })} kWh`;
    };
    const sourcePower = (id?: string) => powerText(fresh && charging ? powerWatts(this.entity(id)) : null);
    const session = config.session_energy;
    const timed = this.isOn(config.charge_now_active_entity);
    const remaining = this.numeric(config.charge_now_remaining_entity);
    const start = this.date(config.window_start_entity), end = this.date(config.window_end_entity);
    const mode = this.stateOf(config.base_mode_entity);
    const footerLabel = timed ? localized(language, "Time remaining", "Hátralévő idő")
      : mode === "Solar" ? localized(language, "Today's solar window", "Mai napos időablak")
        : localized(language, "Automatic mode", "Automatikus mód");
    const footerValue = timed ? this.formatDurationSeconds(remaining)
      : mode !== "Solar" ? this.baseMode()
        : !start || !end ? "—"
          : end <= new Date() ? localized(language, "Ended", "Lezárult") : `${this.time(start)}–${this.time(end)}`;
    const stop = this.entity(config.stop_entity);
    const canStop = stop && stop.state !== "unavailable" && !stop.attributes.restored
      && (hasSession || (power ?? 0) >= 100) && !this.stopping && this.stateOf(config.controller_state_entity) !== "STOP_PENDING"
      && (!config.ocpp_connected_entity || this.isOn(config.ocpp_connected_entity));
    return html`<ha-card part="surface" class="details-card" style=${`--tone:${presentation.tone}`}>
      <div class="details-head">
        <span class="icon" aria-hidden="true"><ha-icon icon=${presentation.icon}></ha-icon></span>
        <div><span class="eyebrow">${presentation.eyebrow}</span>
          <h2 class="details-status"><button type="button" @click=${() => this.moreInfo(presentation.source)}>${presentation.title}</button></h2></div>
      </div>
      <div class="details-metrics">
        <div class="details-reading"><span>${localized(language, "Charging power", "Töltési teljesítmény")}</span><strong class="details-power">${powerText(power)}</strong></div>
        <div class="details-reading"><span>${localized(language, "Session energy", "Betöltött energia")}</span><strong class="details-energy">${formatEnergy(session?.total_entity)}</strong></div>
        <div class="details-reading"><span>${localized(language, "Solar", "Napenergia")}</span><strong>${formatEnergy(session?.pv_entity)}</strong><small>${sourcePower(config.pv_power_entity)}</small></div>
        <div class="details-reading"><span>${localized(language, "Grid", "Hálózat")}</span><strong>${formatEnergy(session?.grid_entity)}</strong><small>${sourcePower(config.grid_power_entity)}</small></div>
      </div>
      <div class="details-footer">
        <div><span>${footerLabel}</span><strong>${footerValue}</strong></div>
        ${config.stop_entity ? html`<button class="stop" type="button" ?disabled=${!canStop} @click=${() => this.stop()}>
          <ha-icon aria-hidden="true" icon=${this.confirmingStop ? "mdi:check" : "mdi:stop"}></ha-icon>
          ${this.stopping ? localized(language, "Sending stop…", "Leállítás küldése…") : this.confirmingStop
            ? localized(language, "Confirm stop", "Leállítás megerősítése") : localized(language, "Stop charging", "Töltés leállítása")}
        </button>` : nothing}
      </div>
      ${this.stopError ? html`<div class="error" role="alert">${this.stopError}</div>` : nothing}
    </ha-card>`;
  }

  private renderSimple() {
    const config = this.config!, hass = this.hass!, language = this.languageHass;
    const state = (id?: string) => {
      const entity = this.entity(id);
      return entityAvailable(entity) ? entity.state : undefined;
    };
    const online = state(config.ocpp_connected_entity);
    const mode = state(config.base_mode_entity);
    const readiness = state(config.readiness_entity);
    const stale = state(config.telemetry_stale_entity) === "on";
    const watts = powerWatts(this.entity(config.charging_power_entity));
    const charger = state(config.charger_status_entity);
    const result = quickChargingState({
      charger, controller: state(config.controller_state_entity),
      online: online === "on" ? true : online === "off" ? false : undefined,
      watts, mode, readiness,
      armed: state(config.charge_now_armed_entity) === "on",
      restartInhibited: state(config.restart_inhibited_entity) === "on",
      stale,
    });
    const [en, hu, detailEn, detailHu, icon, tone] = quickLabels[result];
    const remaining = config.charge_now_remaining_entity ? entityMeasurement(this.entity(config.charge_now_remaining_entity)) : null;
    const chargeNow = state(config.charge_now_active_entity) === "on";
    const power = result === "charging" && !stale && watts !== null && watts >= 100 ? this.formatPower(watts) : "";
    const time = result === "charging" && chargeNow && remaining !== null && remaining > 0
      ? localized(language, `${this.formatDurationSeconds(remaining, true)} left`, `${this.formatDurationSeconds(remaining, true)} van hátra`) : "";
    const outlook = mode === "Solar" ? this.quickSolarOutlook(stale ? undefined : readiness) : "";
    const detail = result === "armed" && charger === "Available"
      ? localized(language, "Plug in the car to start charging.", "Csatlakoztasd az autót, és elindul a töltés.")
      : time || (result === "solarFinished" && outlook ? "" : localized(language, detailEn, detailHu));
    const modeLabel = mode === "Solar" ? localized(language, "When there’s enough sunshine", "Ha van elég napenergia")
      : mode === "Always" ? localized(language, "When the car is plugged in", "Csatlakoztatáskor")
      : mode === "Off" ? localized(language, "Off", "Kikapcsolva") : localized(language, "Unknown", "Ismeretlen");
    const modeContent = html`<span class="quick-mode-copy">
      <span class="quick-mode-label"><span>${localized(language, "Automatic charging", "Automatikus töltés")}</span><strong>${modeLabel}</strong></span>
      ${outlook ? html`<span class="quick-outlook">${outlook}</span>` : nothing}
    </span>`;
    const stopEntity = this.entity(config.stop_entity);
    const canStop = result === "charging" && stopEntity && stopEntity.state !== "unavailable" && !stopEntity.attributes.restored;
    const cable: ChargeCable = result === "offline" || result === "fault" ? "unknown"
      : charger === "Available" ? "unplugged"
        : result === "charging" || ["Preparing", "SuspendedEV", "SuspendedEVSE", "Finishing"].includes(charger ?? "") ? "connected" : "unknown";
    return html`<ha-card part="surface" class="simple" style=${`--tone:${tone}`}>
      <div class="quick-status">
        <span class="icon" aria-hidden="true"><ha-icon icon=${icon}></ha-icon></span>
        <div><h2>${localized(language, en, hu)}</h2>${detail ? html`<p>${detail}</p>` : nothing}</div>
        ${power ? flowMotionToggle(language, this.flowPaused, () => { this.flowPaused = !this.flowPaused; }) : nothing}
      </div>
      ${this.renderChargeDrawing(cable, power, result === "charging")}
      ${config.mode_details_hash ? html`<button type="button" class="quick-mode"
        @click=${() => runAction(this, hass, { action: "navigate", navigation_path: `#${config.mode_details_hash}` })}>
        ${modeContent}<ha-icon icon="mdi:chevron-right" aria-hidden="true"></ha-icon></button>` : html`<div class="quick-mode">${modeContent}</div>`}
      ${canStop ? html`<button class="stop" ?disabled=${this.stopping} @click=${() => this.stop()}><ha-icon icon=${this.confirmingStop ? "mdi:check" : "mdi:stop"}></ha-icon>
        ${this.stopping ? localized(language, "Sending stop…", "Leállítás küldése…") : this.confirmingStop
          ? localized(language, "Tap again to stop charging", "Koppints újra a leállításhoz") : localized(language, "Stop charging", "Töltés leállítása")}</button>` : nothing}
      ${this.stopError ? html`<div class="error" role="alert">${this.stopError}</div>` : nothing}
    </ha-card>`;
  }

  private renderChargeDrawing(cable: ChargeCable, power: string, charging: boolean) {
    const language = this.languageHass;
    const connectedPath = "M 3 55 C 67 55 96 81 161 82 S 267 78 397 65";
    const standby = cable === "connected" && !charging;
    const standbyPath = "M 3 55 C 67 55 103 77 165 77 S 283 70 400 63";
    const detachedPath = "M 3 55 C 67 55 96 81 161 82 S 252 78 318 69";
    const path = cable === "unplugged" ? detachedPath : standby ? standbyPath : connectedPath;
    return html`<div class="charge-drawing" data-cable=${cable} ?data-standby=${standby} ?data-energized=${Boolean(power)} ?data-paused=${this.flowPaused}>
      <span class="charge-node station" aria-hidden="true" ?data-energized=${Boolean(power)}>
        <svg viewBox="0 0 54 62" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
          <path d="M5 10h7m-7 43h7M12 7v49M46 35h8"/>
          <rect x="12" y="7" width="34" height="46" rx="8"/>
          <rect x="19" y="14" width="20" height="14" rx="3"/>
          <path d="m30 18-3 5h4l-3 3M22 39h14m-12 5h10"/>
        </svg><span>${localized(language, "Charger", "Töltő")}</span>
      </span>
      <svg class="charge-route" viewBox="0 0 400 100" preserveAspectRatio="none" aria-hidden="true">
        ${power ? svg`<path class="charge-halo" d=${path}/>` : nothing}
        <path class="charge-cable" d=${path}/>
        ${power ? flowParticles(path) : nothing}
        ${power ? svg`<path class="charge-arrow" d="M201 77l6 5-6 5M391 61v8"/>` : nothing}
        ${cable === "unplugged" ? svg`<g transform="translate(317 68) rotate(-8)">
          <rect class="charge-plug" x="0" y="-4" width="9" height="8" rx="2"/>
          <path class="charge-cable" d="M9-2h6m-6 4h6"/>
        </g>` : nothing}
      </svg>
      <span class="charge-node vehicle" aria-hidden="true" ?data-energized=${Boolean(power)}>
        <svg viewBox="0 0 150 62" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
          <path d="M2 32h12m4 10-9-3v-9l7-9 23-5 16-11h38c12 0 25 6 36 17l11 5v10l-11 5m-24 0H44"/>
          <path d="M44 16 58 8h32c10 0 19 3 28 11H43m36-11v11m5 7h8m-71 2h13m102 2h4M5 52h140" opacity=".65"/>
          <circle cx="32" cy="42" r="10"/><circle cx="117" cy="42" r="10"/>
          <circle cx="32" cy="42" r="3" opacity=".65"/><circle cx="117" cy="42" r="3" opacity=".65"/>
          ${standby ? svg`<circle class="charge-socket-ring" cx="4" cy="32" r="7"/>
            <circle class="charge-socket-pin" cx="4" cy="32" r="3"/>` : nothing}
        </svg><span>${localized(language, "Car", "Autó")}</span>
      </span>
      <div class="charge-reading">
        ${power ? html`<strong>${power}</strong>`
          : charging ? html`<small>${localized(language, "Waiting for a power reading", "Teljesítményadatra vár")}</small>`
            : standby ? html`<small class="charge-connected">${localized(language, "Cable connected", "Kábel csatlakoztatva")}</small>` : nothing}
      </div>
    </div>`;
  }

  private quickSolarOutlook(readiness?: string): string {
    const language = this.languageHass;
    if (readiness === "ready_now") return localized(language, "Enough solar power now", "Most van elég napenergia");
    if (readiness === "connect_and_wait") {
      const { window_start_entity, window_end_entity } = this.config!;
      const start = entityAvailable(this.entity(window_start_entity)) ? this.date(window_start_entity) : undefined;
      const end = entityAvailable(this.entity(window_end_entity)) ? this.date(window_end_entity) : undefined;
      const expected = localized(language, "Enough solar power expected later today", "Ma később várható elég napenergia");
      const now = new Date();
      if (!start || !end || start <= now || end <= start) return expected;
      const timeZone = this.hass?.config?.time_zone;
      const day = new Intl.DateTimeFormat("en", { timeZone });
      if (day.format(start) !== day.format(now)) return expected;
      const format = new Intl.DateTimeFormat(language?.locale?.language, {
        hour: "2-digit", minute: "2-digit", timeZone,
      });
      return `${expected} · ${format.format(start)}–${format.format(end)}`;
    }
    if (readiness === "too_late_today") return localized(language, "Enough solar power is no longer expected today", "Ma már nem várható elég napenergia");
    if (readiness === "marginal") return localized(language, "Solar charging is uncertain today", "A mai napelemes töltés bizonytalan");
    if (readiness === "learning") return localized(language, "Not enough data for today’s outlook yet", "Még nincs elég adat a mai becsléshez");
    return localized(language, "Today’s solar outlook is unavailable", "A mai napelemes becslés nem elérhető");
  }

  private chargingBody() {
    const { charge_now_active_entity, charge_now_remaining_entity, pv_power_entity, grid_power_entity } = this.config!;
    const chargeNow = this.isOn(charge_now_active_entity);
    const remaining = this.numeric(charge_now_remaining_entity);
    return html`
      ${chargeNow && charge_now_remaining_entity ? html`
        <div class="facts" style="--fact-count:1">${this.fact(charge_now_remaining_entity,"mdi:timer-sand",localized(this.languageHass,"Time remaining","Hátralévő idő"),this.formatDurationSeconds(remaining),"var(--warning-color)")}</div>` : nothing}
      ${pv_power_entity && grid_power_entity ? this.chargingSources(this.numeric(pv_power_entity), this.numeric(grid_power_entity)) : nothing}
    `;
  }

  private chargingSources(pv?: number, grid?: number) {
    const total = pv !== undefined && grid !== undefined ? pv + grid : 0;
    const pvPct = total > 0 ? (pv ?? 0) / total * 100 : 0;
    const note = total > 0 ? `${Math.round(pvPct)}% ${localized(this.languageHass,"Solar","napenergia")}` : "—";
    return html`
      <div class="visual charging-sources">
        <div class="visual-head">
          <span class="visual-title"><ha-icon icon="mdi:chart-donut"></ha-icon>${localized(this.languageHass,"Current charging source","Pillanatnyi töltési forrás")}</span>
          <span class="visual-note">${note}</span>
        </div>
        <div class="rail" aria-hidden="true">
          ${total > 0 ? html`
            <span class="segment" style=${`--segment:#58b984;flex-basis:${pvPct}%`}></span>
            <span class="segment" style=${`--segment:#f4a62a;flex-basis:${100 - pvPct}%`}></span>` : nothing}
        </div>
        <div class="mix-labels">
          <div>
            <span><i class="dot" style="--dot:#58b984"></i>${localized(this.languageHass,"Solar","Napenergia")}</span>
            <strong class="source-power">${this.formatPower(pv)}</strong>
          </div>
          <div>
            <span><i class="dot" style="--dot:#f4a62a"></i>${localized(this.languageHass,"Grid","Hálózat")}</span>
            <strong class="source-power">${this.formatPower(grid)}</strong>
          </div>
        </div>
      </div>`;
  }

  private solarBody(start:Date,end:Date) {
    const timeline=this.timeline(start,end), active=this.isOn(this.config!.window_active_entity), expired=new Date()>=end;
    const remaining=this.numeric(this.config!.window_remaining_entity), expected=this.config!.expected_charge_entity ? this.entity(this.config!.expected_charge_entity) : undefined;
    const expectedValue=this.valid(expected) ? `${Number(expected!.state).toLocaleString(this.languageHass?.locale?.language || undefined,{maximumFractionDigits:1})} kWh` : "—";
    return html`<div class="visual"><div class="visual-head"><span class="visual-title"><ha-icon icon="mdi:timeline-clock-outline"></ha-icon>${localized(this.languageHass,"Today's Solar window","Mai Solar-időablak")}</span><span class="visual-note">${this.time(start)}–${this.time(end)}${expired ? ` · ${localized(this.languageHass,"ended","lezárult")}` : active ? ` · ${localized(this.languageHass,"active","aktív")}` : ""}</span></div><div class="timeline"><div class="day-rail"><span class="window" style=${`--start:${timeline.start}%;--width:${timeline.width}%`}></span><span class="now" style=${`--now:${timeline.now}%`}></span></div><div class="axis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24</span></div></div><div class="facts" style=${`--fact-count:${this.config!.expected_charge_entity ? 2 : 1}`}>
      ${this.fact(this.config!.window_remaining_entity,"mdi:timer-sand",expired ? localized(this.languageHass,"Window status","Időablak állapota") : localized(this.languageHass,"Useful time remaining","Hátralévő hasznos idő"),expired ? localized(this.languageHass,"Ended","Lezárult") : remaining === undefined ? "—" : this.formatDurationSeconds(remaining * 60),"var(--warning-color)")}
      ${this.config!.expected_charge_entity ? this.fact(this.config!.expected_charge_entity,"mdi:battery-charging-medium",localized(this.languageHass,"Estimated Solar energy","Becsült Solar energia"),expectedValue,"var(--success-color)") : nothing}
    </div></div>`;
  }

  private fact(entity:string,icon:string,label:string,value:string,tone:string) {
    return html`<button class="fact" style=${`--fact-tone:${tone}`} @click=${()=>this.moreInfo(entity)}><span class="fact-icon"><ha-icon icon=${icon}></ha-icon></span><span class="fact-label">${label}</span><strong>${value}</strong></button>`;
  }
}
