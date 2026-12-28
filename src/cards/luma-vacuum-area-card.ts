import { LitElement, html, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { localized } from "../localize";
import { operationVisible, type OperationCondition, type OperationReading } from "../operation";
import { entityAvailable, missingLabel, presentedState } from "../presentation";
import { lumaTokens, lumaHoverStyles, lumaInteractionStyles, lumaSurfaceStyles } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";
import { lumaVacuumAreaStyles } from "./luma-vacuum-area-styles";

interface Area { area_id: string; name?: string; icon?: string }
interface Mode { value: string; label: string; summary?: string }
interface ConfirmationReading extends Pick<OperationReading, "entity" | "attribute" | "label" | "state_map"> {
  modes?: string[];
}
interface Config {
  type: string;
  entity: string;
  areas: Area[];
  mode_entity: string;
  modes: Mode[];
  confirmation_readings?: ConfirmationReading[];
  ready_when?: OperationCondition[];
  waiting_message?: string;
}
interface VacuumRegistryEntry {
  options?: { vacuum?: { area_mapping?: Record<string, string[]> } };
}

const cleanAreaFeature = 1 << 14;
const readyStates = ["docked", "idle"];
const icon = (name: string) => html`<ha-icon icon=${name} aria-hidden="true"></ha-icon>`;

@customElement("luma-vacuum-area-card")
export class LumaVacuumAreaCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private selected: string[] = [];
  @state() private requestedMode?: string;
  @state() private confirmedMode?: string;
  @state() private sending = false;
  @state() private settingsChanged = false;
  @state() private notice = "";
  @state() private failure = "";
  private attempt?: object;
  private modeAck?: { value: string; finish: (confirmed: boolean) => void };

  static styles = [lumaTokens, lumaSurfaceStyles, lumaInteractionStyles, lumaHoverStyles, lumaVacuumAreaStyles];

  setConfig(config: Config) {
    if (!config?.entity?.startsWith("vacuum.") || !config.mode_entity?.startsWith("select.")) {
      throw new Error("Luma Vacuum Area requires a vacuum and a cleaning mode select.");
    }
    if (!Array.isArray(config.areas) || !config.areas.length || config.areas.some(area => !area.area_id?.trim())
        || new Set(config.areas.map(area => area.area_id)).size !== config.areas.length) {
      throw new Error("Luma Vacuum Area requires unique Home Assistant area IDs.");
    }
    if (!Array.isArray(config.modes) || !config.modes.length || config.modes.some(mode => !mode.value?.trim() || !mode.label?.trim())
        || new Set(config.modes.map(mode => mode.value)).size !== config.modes.length) {
      throw new Error("Luma Vacuum Area requires unique mode values and labels.");
    }
    this.cancelAttempt();
    this.config = config;
    this.selected = [];
    this.requestedMode = undefined;
    this.resetFeedback();
  }
  getCardSize() { return 4; }

  private copy(en: string, hu: string) { return localized(this.hass, en, hu); }
  private areaName(area: Area) { return area.name ?? this.hass?.areas?.[area.area_id]?.name ?? area.area_id; }
  private get chosen() { return this.config?.areas.filter(area => this.selected.includes(area.area_id)) ?? []; }

  private get availableModes() {
    const { config, hass } = this;
    if (!config || !hass) return [];
    const source = hass.states[config.mode_entity];
    const options = source?.attributes.options;
    return entityAvailable(source) && Array.isArray(options) ? config.modes.filter(mode => options.includes(mode.value)) : [];
  }
  private get currentMode() {
    const entity = this.config && this.hass?.states[this.config.mode_entity];
    return this.availableModes.find(mode => mode.value === entity?.state)?.value;
  }
  private get mode() {
    return this.availableModes.some(mode => mode.value === this.requestedMode) ? this.requestedMode : this.currentMode;
  }
  private get unavailableReason() {
    const { config, hass } = this;
    const entity = config && hass?.states[config.entity];
    if (!config || !hass || !entityAvailable(entity)) {
      return this.copy("The robot is currently unavailable.", "A robot jelenleg nem érhető el.");
    }
    if (!(Number(entity.attributes.supported_features) & cleanAreaFeature)) {
      return this.copy("Area cleaning is not available for this robot.", "A robotnál nem érhető el a szobánkénti takarítás.");
    }
    if (!readyStates.includes(entity.state)) {
      return this.copy("Start another run when the robot is ready.", "Ha a robot újra készen áll, innen indíthatod a következő kört.");
    }
    if (!operationVisible(hass, config.ready_when)) {
      return config.waiting_message ?? this.copy("The robot is not ready to start yet.", "A robot még nem áll készen az indításra.");
    }
    return "";
  }

  private toggle(id: string) {
    this.selected = this.selected.includes(id) ? this.selected.filter(area => area !== id) : [...this.selected, id];
    this.resetFeedback();
  }

  private resetFeedback() {
    this.confirmedMode = undefined;
    this.settingsChanged = false;
    this.notice = "";
    this.failure = "";
  }

  private cancelAttempt() {
    this.attempt = undefined;
    this.modeAck?.finish(false);
    this.sending = false;
  }

  protected willUpdate(changed: PropertyValues<this>) {
    if (!changed.has("hass")) return;
    if (this.confirmedMode && (this.unavailableReason || this.confirmedMode !== this.mode)) this.confirmedMode = undefined;
    const pending = this.modeAck;
    if (!pending) return;
    if (pending.value === this.currentMode) pending.finish(true);
    else if (this.unavailableReason) pending.finish(false);
  }

  disconnectedCallback() {
    this.cancelAttempt();
    this.confirmedMode = undefined;
    super.disconnectedCallback();
  }

  private waitForMode(mode: string): Promise<boolean> {
    if (this.currentMode === mode) return Promise.resolve(true);
    if (this.unavailableReason || !this.isConnected) return Promise.resolve(false);
    return new Promise(resolve => {
      const finish = (confirmed: boolean) => {
        window.clearTimeout(timeout);
        this.modeAck = undefined;
        resolve(confirmed);
      };
      const timeout = window.setTimeout(() => finish(false), 10000);
      this.modeAck = { value: mode, finish };
    });
  }

  private async getAreaMapping(hass: HomeAssistant, entity: string) {
    try {
      const registry = await hass.callWS?.<VacuumRegistryEntry>({ type: "config/entity_registry/get", entity_id: entity });
      return registry?.options?.vacuum?.area_mapping ?? null;
    } catch {
      return null;
    }
  }

  private confirmationReadings(mode: string) {
    const hass = this.hass;
    if (!hass) return [];
    return (this.config?.confirmation_readings ?? [])
      .filter(reading => !reading.modes || reading.modes.includes(mode))
      .map(reading => {
        const entity = hass.states[reading.entity];
        const value = entityAvailable(entity) ? (reading.attribute ? entity.attributes[reading.attribute] : entity.state) : undefined;
        const hasValue = typeof value === "number"
          || (typeof value === "string" && value.trim() !== "" && !["unknown", "unavailable"].includes(value));
        if (!hasValue) return { label: reading.label, raw: undefined, text: missingLabel(hass, entity) };

        const raw = String(value);
        const mapped = reading.state_map && Object.hasOwn(reading.state_map, raw) ? reading.state_map[raw] : undefined;
        const text = reading.attribute ? (mapped ?? raw) : presentedState(hass, entity, reading.state_map);
        return { label: reading.label, raw, text };
      });
  }

  private async start() {
    const { config, hass, mode, chosen } = this;
    if (!config || !hass || !chosen.length || !mode || this.unavailableReason || this.sending) return;
    if (this.confirmedMode !== mode) {
      this.confirmedMode = mode;
      return;
    }
    const ids = chosen.map(area => area.area_id);
    const confirmedReadings = this.confirmationReadings(mode);
    const attempt = {};
    const active = () => this.attempt === attempt && this.isConnected && this.hass?.connection === hass.connection;
    this.attempt = attempt;
    this.sending = true;
    this.settingsChanged = false;
    this.failure = "";
    this.notice = "";
    let stage: "mapping" | "mode" | "start" = "mapping";
    try {
      const mapping = await this.getAreaMapping(hass, config.entity);
      if (!active()) return;
      const allMapped = mapping && ids.every(id => {
        const segments = Object.hasOwn(mapping, id) ? mapping[id] : undefined;
        return Array.isArray(segments) && segments.length > 0
          && segments.every(segment => typeof segment === "string" && segment.trim());
      });
      if (!allMapped) {
        this.failure = this.copy("Check the selected areas in the robot’s Home Assistant mapping.", "Ellenőrizd a kijelölt helyiségek hozzárendelését a Home Assistantban.");
        return;
      }
      if (this.unavailableReason || this.mode !== mode) throw Error("Vacuum readiness changed");
      stage = "mode";
      if (mode !== this.currentMode) {
        await hass.callService("select", "select_option", { option: mode }, { entity_id: config.mode_entity });
      }
      if (!active()) return;
      const ready = await this.waitForMode(mode);
      if (!active()) return;
      if (!ready || this.currentMode !== mode) throw Error("Missing mode acknowledgement");
      stage = "start";
      if (this.unavailableReason) throw Error("Vacuum readiness changed");
      if (this.confirmationReadings(mode).some((reading, index) => reading.raw !== confirmedReadings[index]?.raw)) {
        this.settingsChanged = true;
        return;
      }
      await hass.callService("vacuum", "clean_area", { cleaning_area_id: ids }, { entity_id: config.entity });
      if (!active()) return;
      this.selected = [];
      this.requestedMode = undefined;
      this.notice = this.copy("Start request sent.", "Indítás elküldve.");
    } catch {
      if (!active()) return;
      this.failure = stage === "mode"
        ? this.copy("The cleaning mode could not be verified.", "A takarítási módot nem sikerült visszaigazolni.")
        : this.copy("Could not start cleaning. Your selection is saved.", "Az indítás sikertelen. A kijelölt helyiségek megmaradtak.");
    } finally {
      if (this.attempt === attempt) {
        if (!this.settingsChanged) this.confirmedMode = undefined;
        this.cancelAttempt();
      }
    }
  }

  render() {
    const config = this.config;
    if (!config) return nothing;
    const chosen = this.chosen;
    const blocked = this.unavailableReason;
    const mode = this.mode;
    const modes = this.availableModes;
    const confirm = mode && this.confirmedMode === mode && !blocked;
    const readings = confirm ? this.confirmationReadings(mode) : [];
    const detail = confirm ? modes.find(option => option.value === mode) : undefined;
    return html`<ha-card part="surface">
      <header>
        <h2>${icon("mdi:floor-plan")} ${this.copy("Clean by room", "Szobánkénti takarítás")}</h2>
        ${chosen.length ? html`<button class="clear hover-surface" type="button" ?disabled=${this.sending}
          @click=${() => { this.selected = []; this.resetFeedback(); }}>
          ${this.copy("Clear selection", "Kijelölés törlése")}</button>` : nothing}
      </header>
      <div class="choices" style=${`--columns:${Math.min(4, config.areas.length)}`} role="group"
        aria-label=${this.copy("Cleanable areas", "Takarítható helyiségek")}>
        ${config.areas.map(area => {
          const selected = this.selected.includes(area.area_id);
          return html`<button class="room hover-surface" type="button" aria-pressed=${String(selected)} ?disabled=${this.sending}
            @click=${() => this.toggle(area.area_id)}>${icon(area.icon ?? "mdi:door")}
            <span class="room-name">${this.areaName(area)}</span>
            <span class="mark" aria-hidden="true">${selected ? icon("mdi:check") : nothing}</span></button>`;
        })}
      </div>
      <div class="mode-picker">
        <span class="mode-label" id="cleaning-mode-label">${this.copy("Cleaning mode", "Tisztítás módja")}</span>
        ${modes.length ? html`<div class="modes" role="group" style=${`--mode-columns:${Math.min(3, modes.length)}`} aria-labelledby="cleaning-mode-label">
          ${modes.map(option => html`<button type="button" class="mode hover-surface"
            aria-pressed=${String(mode === option.value)} ?disabled=${this.sending}
            @click=${() => { this.requestedMode = option.value; this.resetFeedback(); }}>${option.label}</button>`)}
        </div>` : html`<span class="summary">${this.copy("Cleaning modes are unavailable.", "A módválasztó nem elérhető.")}</span>`}
      </div>
      <div class="footer">
        <div class="summary" aria-live="polite">
          ${this.notice ? html`<strong class="success">${this.notice}</strong>`
            : confirm ? html`<strong>${this.copy("Start cleaning these rooms?", "Indulhat a takarítás?")}</strong>`
            : chosen.length ? html`<strong>${this.copy(chosen.length === 1 ? "1 room selected" : `${chosen.length} rooms selected`, `${chosen.length} szoba kijelölve`)}</strong>`
            : html`<strong>${this.copy("Select one or more rooms", "Válassz egy vagy több helyiséget")}</strong>`}
          ${this.failure ? html`<span class="error">${this.failure}</span>`
            : blocked || (chosen.length ? chosen.map(area => this.areaName(area)).join(" · ") : "")}
          ${detail ? html`<span class="confirmation-mode">${detail.summary ?? detail.label}</span>` : nothing}
          ${readings.length ? html`<dl class="confirmation-readings">
            ${readings.map(reading => html`<div><dt>${reading.label}</dt><dd>${reading.text}</dd></div>`)}
          </dl>` : nothing}
          ${confirm && this.settingsChanged ? html`<span class="settings-note">${this.copy(
            "The robot reported new settings. Review them before starting.",
            "A robot új értékeket jelzett. Indítás előtt ellenőrizd őket.")}</span>`
            : confirm && readings.length && mode !== this.currentMode ? html`<span class="settings-note">${this.copy(
              "Changing modes may update these settings.",
              "A módváltás megváltoztathatja ezeket az értékeket.")}</span>` : nothing}
        </div>
        <div class="actions">
          ${confirm ? html`<button class="cancel hover-surface" type="button" ?disabled=${this.sending}
            @click=${() => this.resetFeedback()}>${this.copy("Cancel", "Mégse")}</button>` : nothing}
          <button class="start" type="button" ?disabled=${!chosen.length || !mode || !!blocked || this.sending}
            @click=${this.start}><span class="start-content">
              ${icon(confirm ? "mdi:check" : "mdi:play")}
              <span class="start-label">${this.sending ? this.copy("Starting…", "Indítás…") : confirm ? this.copy("Confirm", "Megerősítés")
                : this.copy("Clean selected rooms", "Kijelölt szobák indítása")}</span>
            </span></button>
        </div>
      </div>
    </ha-card>`;
  }
}
