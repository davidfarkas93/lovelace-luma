import { LitElement, html, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { live } from "lit/directives/live.js";
import { repeat } from "lit/directives/repeat.js";
import "../components/luma-bottom-sheet";
import { localized } from "../localize";
import { orderPolicyChanges, readPolicy, violatedPolicyRule, type PolicyField, type PolicyRule, type PolicyValue, type PolicyValues } from "../policy";
import { entityAvailable, entityMeasurement, formatNumber, missingLabel, presentedState } from "../presentation";
import { lumaTokens, lumaHoverStyles, lumaInteractionStyles, lumaSurfaceStyles } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";
import { lumaPolicyStyles } from "./luma-policy-styles";

interface Reading {
  entity: string;
  label: string;
  unit?: string;
  state_map?: Record<string, string>;
}
interface Group {
  name: string;
  description?: string;
  icon?: string;
  sections: { title: string; fields: PolicyField[] }[];
}
interface Config {
  type: string;
  policy_entity: string;
  reset_entity?: string;
  status?: { entity: string; states: Record<string, { label: string; detail?: string; tone?: "warning" | "success" }> };
  summary?: Reading[];
  details?: Reading[];
  groups: Group[];
  limits?: PolicyRule[];
}

const icon = (name: string) => html`<ha-icon icon=${name} aria-hidden="true"></ha-icon>`;

@customElement("luma-policy-card")
export class LumaPolicyCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private sheet: number | "details" | null = null;
  @state() private draft: PolicyValues = {};
  @state() private baseline: PolicyValues = {};
  @state() private resetPending = false;
  @state() private busy = false;
  @state() private error = "";
  @state() private notice = "";
  private trigger?: HTMLElement;
  private verifyPending?: () => void;
  private cancelVerification?: () => void;
  static styles = [lumaTokens, lumaSurfaceStyles, lumaInteractionStyles, lumaHoverStyles, lumaPolicyStyles];

  setConfig(config: Config) {
    if (!config?.policy_entity || !config.groups?.length || config.groups.some(group => !group.sections?.length)) {
      throw new Error("Luma Policy requires a policy entity and setting groups.");
    }
    const fields = config.groups.flatMap(group => group.sections.flatMap(section => section.fields ?? []));
    if (!fields.length || fields.some(field => !field.key || !/^(number|switch)\./.test(field.entity))
        || new Set(fields.map(field => field.key)).size !== fields.length) {
      throw new Error("Luma Policy fields require unique keys and number or switch entities.");
    }
    this.config = config;
  }
  getCardSize() { return 7; }

  protected updated(changed: PropertyValues<this>) {
    if (changed.has("hass")) this.verifyPending?.();
  }
  disconnectedCallback() {
    this.cancelVerification?.();
    super.disconnectedCallback();
  }

  private copy(en: string, hu: string) { return localized(this.hass, en, hu); }
  private get snapshot() { return readPolicy(this.hass?.states[this.config?.policy_entity ?? ""]); }
  private get fields() { return this.config?.groups.flatMap(group => group.sections.flatMap(section => section.fields)) ?? []; }
  private get group() { return typeof this.sheet === "number" ? this.config?.groups[this.sheet] : undefined; }

  private available(field: PolicyField) {
    return entityAvailable(this.hass?.states[field.entity]) && this.snapshot?.effective[field.key] !== undefined;
  }

  private unit(field: Reading | PolicyField) {
    return field.unit ?? this.hass?.states[field.entity]?.attributes.unit_of_measurement ?? "";
  }

  private formatted(value: PolicyValue | undefined, unit = ""): [string, string] {
    if (value === undefined) return ["—", ""];
    if (typeof value === "boolean") {
      return [value ? this.copy("Enabled", "Engedélyezve") : this.copy("Off", "Kikapcsolva"), ""];
    }
    if (unit === "W" && Math.abs(value) >= 1000) return [formatNumber(this.hass, value / 1000), "kW"];
    if (unit === "s" && value > 0 && value % 60 === 0) return [formatNumber(this.hass, value / 60), this.copy("min", "perc")];
    const label = unit === "s" ? this.copy("s", "mp") : unit === "min" ? this.copy("min", "perc") : unit === "d" ? this.copy("days", "nap") : unit;
    return [formatNumber(this.hass, value), label];
  }

  private reading(reading: Reading, succinct = false): [string, string] {
    const state = this.hass?.states[reading.entity];
    if (!this.hass || !entityAvailable(state)) return [succinct ? "—" : missingLabel(this.hass, state), ""];
    if (reading.state_map && Object.hasOwn(reading.state_map, state.state)) return [reading.state_map[state.state], ""];
    const value = entityMeasurement(state);
    return value === null
      ? [presentedState(this.hass, state), ""]
      : this.formatted(value, this.unit(reading));
  }

  private open(sheet: number | "details", event: Event) {
    this.trigger = event.currentTarget as HTMLElement;
    this.baseline = { ...this.snapshot?.effective };
    this.draft = { ...this.baseline };
    this.error = "";
    this.resetPending = false;
    this.sheet = sheet;
  }

  private close() {
    if (this.busy) return;
    this.sheet = null;
    this.error = "";
  }

  private restoreFocus() { this.trigger?.focus(); }

  private setDraft(key: string, value: PolicyValue) {
    this.draft = { ...this.draft, [key]: value };
    this.error = "";
  }

  private async waitForPolicy(
    done: () => boolean,
    revision: number | null,
    previousError: string | null,
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const finish = (error?: Error) => {
        window.clearTimeout(timer);
        this.verifyPending = undefined;
        this.cancelVerification = undefined;
        if (error) reject(error);
        else resolve();
      };
      const missing = () => new Error(this.copy("The controller did not confirm the change.", "A vezérlő nem igazolta vissza a módosítást."));
      const timer = window.setTimeout(() => finish(missing()), 8000);
      this.cancelVerification = () => finish(missing());
      this.verifyPending = () => {
        const snapshot = this.snapshot;
        if (!snapshot) return;
        if (snapshot.error && (snapshot.error !== previousError || snapshot.revision !== revision)) {
          finish(new Error(snapshot.error));
        } else if (done()) {
          finish();
        }
      };
      this.verifyPending();
    });
  }

  private async save(event: SubmitEvent, fields: PolicyField[]) {
    event.preventDefault();
    const snapshot = this.snapshot;
    const hass = this.hass;
    if (this.busy || !snapshot || !hass) return;
    const edited = fields.filter(field => this.draft[field.key] !== this.baseline[field.key]);
    if (!edited.length) { this.close(); return; }
    if (edited.some(field => !this.available(field) || snapshot.effective[field.key] !== this.baseline[field.key])) {
      this.error = this.copy("A setting changed or is unavailable. Reopen this panel to refresh.", "Az egyik mező megváltozott vagy nem érhető el. Nyisd meg újra a panelt a frissítéshez.");
      return;
    }
    const rules = this.config?.limits ?? [];
    const proposed = { ...snapshot.effective };
    for (const field of edited) proposed[field.key] = this.draft[field.key];
    const invalid = violatedPolicyRule(proposed, rules);
    if (invalid) {
      const label = this.fields.find(field => field.key === invalid.lower)?.label ?? invalid.lower;
      this.error = `${label} · ${invalid.strict
        ? this.copy("Must be below the upper limit", "A felső határnál kisebb érték kell")
        : this.copy("Must be at or below the upper limit", "Az érték legfeljebb a felső határ lehet")}`;
      return;
    }
    const ordered = orderPolicyChanges(snapshot.effective, proposed, edited.map(field => field.key), rules);
    if (!ordered) {
      this.error = this.copy("The controller cannot apply these limits in a valid order.", "A vezérlő ezeket a határokat nem tudja érvényes sorrendben menteni.");
      return;
    }
    this.busy = true;
    this.error = "";
    this.notice = "";
    let applied = 0;
    try {
      for (const key of ordered) {
        const current = this.snapshot;
        const field = edited.find(item => item.key === key)!;
        if (!this.isConnected || !current || !this.available(field) || current.effective[key] !== this.baseline[key]) {
          throw new Error(this.copy("A setting changed or became unavailable.", "Egy beállítás megváltozott vagy elérhetetlenné vált."));
        }
        const value = proposed[key];
        const target = { entity_id: field.entity };
        if (typeof value === "boolean") {
          await hass.callService("switch", value ? "turn_on" : "turn_off", {}, target);
        } else {
          await hass.callService("number", "set_value", { value }, target);
        }
        if (!this.isConnected) return;
        await this.waitForPolicy(() => this.snapshot?.effective[key] === value, current.revision, current.error);
        this.baseline = { ...this.baseline, [key]: value };
        applied++;
      }
      this.notice = this.copy("Changes saved.", "A módosítások mentve.");
      this.sheet = null;
    } catch (error) {
      const reason = error instanceof Error ? error.message : this.copy("The request failed.", "A kérés sikertelen.");
      this.error = applied
        ? `${this.copy("Some changes were saved.", "A módosítások egy része mentve.")} ${reason}`
        : reason;
    } finally {
      this.busy = false;
    }
  }

  private async reset() {
    const config = this.config, hass = this.hass, snapshot = this.snapshot;
    if (!config?.reset_entity || !hass || !snapshot || !this.canReset || !this.resetPending) return;
    this.busy = true;
    this.error = "";
    this.notice = "";
    try {
      await hass.callService("button", "press", {}, { entity_id: config.reset_entity });
      if (!this.isConnected) return;
      await this.waitForPolicy(() => this.snapshot !== null && Object.keys(this.snapshot.overrides).length === 0, snapshot.revision, snapshot.error);
      this.resetPending = false;
      this.notice = this.copy("Defaults restored.", "Az alapértékek visszaálltak.");
    } catch (error) {
      this.error = error instanceof Error ? error.message : this.copy("Reset failed.", "A visszaállítás sikertelen.");
    } finally {
      this.busy = false;
    }
  }

  private get canReset() {
    const snapshot = this.snapshot;
    const entity = this.hass?.states[this.config?.reset_entity ?? ""];
    return !this.busy && !!snapshot && Object.keys(snapshot.overrides).length > 0 && !!entity
      && entity.state !== "unavailable" && entity.attributes.restored !== true;
  }

  private renderSummary(config: Config) {
    const status = config.status && this.hass?.states[config.status.entity];
    const available = !!this.snapshot && (!config.status || entityAvailable(status));
    const display = available && status ? config.status?.states[status.state] : undefined;
    const name = display?.label ?? (available && status && this.hass ? presentedState(this.hass, status) : "");
    const note = available ? display?.detail : this.copy("Controller data is unavailable.", "A vezérlő adatai jelenleg nem érhetők el.");
    return html`<ha-card class="card effective">
      <header class="card-head">
        <h2>${icon("mdi:flash")} ${this.copy("Effective policy", "Érvényes beállítások")}</h2>
        ${name || !available ? html`<span class="badge ${display?.tone === "warning" ? "winter" : display?.tone === "success" ? "clean" : ""}">
          ${name || this.copy("No data", "Adathiány")}</span>` : nothing}
      </header>
      ${config.summary?.length ? html`<dl class="quick-facts">${config.summary.map(reading => {
        const [value, unit] = this.reading(reading, true);
        return html`<div class="fact"><dt>${reading.label}</dt><dd>${value}${unit ? html`<small> ${unit}</small>` : nothing}</dd></div>`;
      })}</dl>` : nothing}
      ${note || config.details?.length ? html`<div class="card-tail">
        <p class="note">${note ?? ""}</p>
        ${config.details?.length ? html`<button type="button" class="inline-link hover-surface" aria-haspopup="dialog"
          @click=${(event: Event) => this.open("details", event)}>
          ${this.copy("Calculated values", "Számított értékek")} ${icon("mdi:chevron-right")}
        </button>` : nothing}
      </div>` : nothing}
    </ha-card>`;
  }

  private renderOverrides() {
    const snapshot = this.snapshot;
    const entries = snapshot ? this.fields.filter(field => Object.hasOwn(snapshot.overrides, field.key)) : [];
    const count = Object.keys(snapshot?.overrides ?? {}).length;
    const more = count - entries.length;
    return html`<ha-card class="card status-card">
      <header class="card-head">
        <h2>${icon("mdi:history")} ${this.copy("Overrides", "Felülírások")}</h2>
        <span class="badge ${snapshot ? count ? "modified" : "clean" : ""}">
          ${snapshot ? `${count} ${this.copy("active", "aktív")}` : this.copy("Unknown", "Ismeretlen")}</span>
      </header>
      <div class="overrides">
        ${snapshot && count ? html`<dl>${entries.map(field => html`<div class="override"><dt class="entry-title">
          ${field.label}<small>${this.copy("Default", "Alapérték")} ${this.formatted(snapshot.defaults[field.key], this.unit(field)).join(" ").trim()}</small>
          </dt><dd>${this.formatted(snapshot.overrides[field.key], this.unit(field)).join(" ").trim()}</dd></div>`)}</dl>
          ${more > 0 ? html`<p class="note feedback">${more} ${this.copy("additional overrides", "további felülírás")}</p>` : nothing}`
        : html`<div class="empty-status" style=${snapshot ? "" : "--status-tone:var(--luma-muted)"}>
          ${icon(snapshot ? "mdi:check-circle-outline" : "mdi:alert-circle-outline")}
          <div><strong>${snapshot ? this.copy("Defaults are in use", "Az alapértékek érvényesek")
            : this.copy("No response from the controller", "Nincs visszajelzés a vezérlőtől")}</strong>
          <p class="note">${snapshot ? this.copy("Saved changes appear here.", "Minden mentett módosítás itt jelenik meg.")
            : this.copy("The override status is unknown.", "A felülírások állapota jelenleg ismeretlen.")}</p></div>
        </div>`}
      </div>
      ${this.config?.reset_entity ? html`<div class="card-tail">
        ${this.resetPending ? html`<div class="confirmation">
          <p class="note">${this.copy("Restore defaults for all active overrides?", "Visszaállítod az összes aktív felülírást?")}</p>
          <div class="confirmation-actions">
            <button type="button" class="secondary hover-surface" ?disabled=${this.busy}
              @click=${() => { this.resetPending = false; this.error = ""; }}>${this.copy("Cancel", "Mégse")}</button>
            <button type="button" class="secondary danger hover-surface" ?disabled=${!this.canReset}
              @click=${this.reset}>${this.busy ? this.copy("Applying…", "Visszaállítás…")
                : this.copy("Confirm reset", "Visszaállítás megerősítése")}</button>
          </div>
        </div>` : html`<button type="button" class="secondary hover-surface" ?disabled=${!this.canReset}
            @click=${() => { this.resetPending = true; this.notice = ""; this.error = ""; }}>
          ${icon("mdi:restart")} ${this.copy("Restore defaults", "Alapértékek visszaállítása")}</button>`}
      </div>` : nothing}
      ${this.sheet === null && this.error ? html`<p class="error" role="alert">${this.error}</p>` : nothing}
      ${this.notice ? html`<p class="note saved feedback" role="status">${this.notice}</p>` : nothing}
    </ha-card>`;
  }

  private renderGroups(config: Config) {
    return html`<ha-card class="card editor-card">
      <header class="card-head"><h2>${icon("mdi:tune-variant")} ${this.copy("Settings", "Beállítások")}</h2></header>
      ${config.groups.map((group, index) => html`<div class="group-container">
        <button type="button" class="group-entry hover-surface" aria-haspopup="dialog"
          ?disabled=${!this.snapshot || this.busy} @click=${(event: Event) => this.open(index, event)}>
          ${icon(group.icon ?? "mdi:cog-outline")}
          <span class="entry-title">${group.name}${group.description ? html`<small>${group.description}</small>` : nothing}</span>
          ${icon("mdi:chevron-right")}
        </button>
      </div>`)}
    </ha-card>`;
  }

  private renderField(field: PolicyField) {
    const entity = this.hass?.states[field.entity];
    const value = this.draft[field.key];
    const enabled = this.available(field);
    const numeric = field.entity.startsWith("number.");
    const id = `field-${field.key}`;
    const unit = this.unit(field);
    const displayUnit = unit === "s" ? this.copy("s", "mp") : unit === "min" ? this.copy("min", "perc") : unit === "d" ? this.copy("days", "nap") : unit;
    const defaultValue = this.snapshot?.defaults[field.key];
    return html`<div class="field">
      <label for=${id}>${field.label}
        <small>${enabled ? `${this.copy("Default", "Alapérték")} ${this.formatted(defaultValue, unit).join(" ").trim()}`
          : missingLabel(this.hass, entity)}</small>
      </label>
      <div class="field-control">
        ${numeric ? html`<input id=${id} type="number" inputmode="decimal"
          min=${entity?.attributes.min ?? nothing} max=${entity?.attributes.max ?? nothing}
          step=${entity?.attributes.step ?? "any"} required ?disabled=${!enabled || this.busy}
          .value=${typeof this.baseline[field.key] === "number" ? String(this.baseline[field.key]) : ""}
          @input=${(event: Event) => this.setDraft(field.key, (event.target as HTMLInputElement).valueAsNumber)}>
          ${displayUnit}`
          : html`<input id=${id} type="checkbox" ?disabled=${!enabled || this.busy} .checked=${live(value === true)}
            @change=${(event: Event) => this.setDraft(field.key, (event.target as HTMLInputElement).checked)}>`}
      </div>
    </div>`;
  }

  render() {
    const { config, group } = this;
    if (!config) return nothing;
    const editorFields = group?.sections.flatMap(section => section.fields) ?? [];
    const isEdited = editorFields.some(field => this.draft[field.key] !== this.baseline[field.key]);
    return html`
      <div class="grid">${this.renderSummary(config)}${this.renderOverrides()}${this.renderGroups(config)}</div>
      <luma-bottom-sheet .open=${this.sheet !== null}
        .heading=${group?.name ?? this.copy("Calculated values", "Számított értékek")}
        .icon=${group?.icon ?? "mdi:chart-line"} .maxWidth=${620}
        .closeLabel=${this.copy("Close", "Bezárás")} @sheet-dismiss=${this.close} @sheet-closed=${this.restoreFocus}>
        ${group ? html`<form @submit=${(event: SubmitEvent) => this.save(event, editorFields)}>
          ${repeat(group.sections, section => section.title, section => html`<fieldset>
            <legend>${section.title}</legend>${repeat(section.fields, field => field.key, field => this.renderField(field))}
          </fieldset>`)}
          ${this.error ? html`<p class="error" role="alert">${this.error}</p>` : nothing}
          <div class="sheet-actions">
            <button type="button" class="secondary hover-surface" ?disabled=${this.busy}
              @click=${this.close}>${this.copy("Cancel", "Mégse")}</button>
            <button type="submit" class="primary-action hover-surface" ?disabled=${!isEdited || !this.snapshot || this.busy}>
              ${this.busy ? this.copy("Saving…", "Mentés…") : this.copy("Save changes", "Módosítások mentése")}</button>
          </div>
        </form>` : html`<dl>${(config.details ?? []).map(reading => html`<div class="detail-row"><dt class="note">
          ${reading.label}</dt><dd class="body-value">${this.reading(reading).join(" ").trim()}</dd></div>`)}</dl>`}
      </luma-bottom-sheet>`;
  }
}
