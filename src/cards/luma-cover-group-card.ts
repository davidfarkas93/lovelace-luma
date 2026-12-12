import { css, html, LitElement, nothing, type PropertyValues } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { entityName, runAction } from "../helpers";
import { localize, localized } from "../localize";
import { entityAvailable, entityMeasurement, finiteMeasurement, formatNumber, missingLabel, presentedState } from "../presentation";
import { lumaInteractionStyles, lumaSurfaceStyles, lumaTokens } from "../styles";
import type { HomeAssistant, LovelaceCard } from "../types";

interface Config {
  type: string;
  entity: string;
  name?: string;
  icon?: string;
  variant?: "standard" | "master";
  open_count_entity?: string;
  details_hash?: string;
  confirm_open?: boolean;
  confirm_close?: boolean;
}

const controls = [
  { key: "open", service: "open_cover", feature: 1, icon: "mdi:arrow-up", label: ["Up", "Fel"], confirm: "confirm_open" },
  { key: "stop", service: "stop_cover", feature: 8, icon: "mdi:stop", label: ["Stop", "Stop"] },
  { key: "close", service: "close_cover", feature: 2, icon: "mdi:arrow-down", label: ["Down", "Le"], confirm: "confirm_close" },
] as const;
type Control = typeof controls[number];

@customElement("luma-cover-group-card")
export class LumaCoverGroupCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private pending?: Control["key"];
  @state() private busy = false;
  @state() private failed = false;
  private confirmTimer?: number;

  static styles = [lumaTokens, lumaSurfaceStyles, lumaInteractionStyles, css`
    :host { container-type: inline-size; height: 100%; min-width: 0; }
    ha-card { display: grid; align-content: start; gap: 12px; height: 100%; padding: 16px; }
    ha-card.master {
      border-color: color-mix(in srgb, var(--tone) 22%, var(--luma-border));
      background: linear-gradient(140deg, color-mix(in srgb, var(--tone) 13%, var(--luma-surface)), var(--luma-surface) 85%);
    }
    .header { display: grid; grid-template-columns: 38px minmax(0, 1fr) 44px; align-items: center; min-height: 44px; gap: 10px; }
    h2 { margin: 0; font-size: 15px; font-weight: var(--luma-weight-title); line-height: 1.3; overflow-wrap: anywhere; }
    .room-icon { display: grid; place-items: center; height: 38px; border-radius: var(--luma-radius-control); color: var(--tone); background: color-mix(in srgb, var(--tone) 10%, transparent); --mdc-icon-size: 20px; }
    .reading { display: flex; align-items: baseline; justify-content: space-between; flex-wrap: wrap; gap: 4px 10px; min-height: 20px; font-size: var(--luma-text-sm); color: var(--luma-muted); }
    .position { color: var(--primary-text-color); font-size: 16px; font-weight: var(--luma-weight-title); font-variant-numeric: tabular-nums; }
    .track { height: 5px; }
    progress { display: block; width: 100%; height: 100%; border: 0; border-radius: 999px; background: var(--luma-control-border); appearance: none; }
    progress::-webkit-progress-bar { background: transparent; }
    progress::-webkit-progress-value { background: var(--tone); border-radius: 999px; }
    progress::-moz-progress-bar { background: var(--tone); border-radius: 999px; }
    .actions { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 7px; }
    button {
      display: flex; align-items: center; justify-content: center; gap: 5px;
      min-height: 44px; min-width: 0; padding: 5px; border: 0;
      border-radius: 12px; background: var(--luma-control-surface);
      font-size: var(--luma-text-sm); font-weight: var(--luma-weight-strong); --mdc-icon-size: 17px;
    }
    .details-trigger { background: transparent; color: var(--luma-muted); --mdc-icon-size: 20px; }
    button:not(:disabled):hover { background: var(--luma-hover-surface); }
    button[data-confirming] { color: var(--primary-color); background: color-mix(in srgb, var(--primary-color) 14%, transparent); }
    .error { margin: 0; color: var(--luma-state-error); font-size: var(--luma-text-sm); }
    @container (max-width: 255px) {
      ha-card { gap: 8px; padding: 10px 8px; }
      .header { grid-template-columns: minmax(0, 1fr) 44px; gap: 4px; }
      .room-icon { display: none; }
      h2, .reading { padding-inline: 3px; }
      h2, .position { font-size: var(--luma-text-md); }
      .reading { column-gap: 4px; }
      .actions { gap: 3px; }
      .actions button { padding: 3px; }
      .actions button span { display: none; }
    }
    @container (max-width: 150px) {
      .header { grid-template-columns: minmax(0, 1fr) 36px; }
      ha-card { padding-inline: 6px; }
    }
  `];

  setConfig(config: Config): void {
    if (!config?.entity?.startsWith("cover.")) throw new Error("A cover entity is required.");
    if (config.details_hash && !/^[a-z\d_-]+$/i.test(config.details_hash)) throw new Error("Invalid cover details hash.");
    this.clearConfirmation();
    this.failed = false;
    this.config = config;
  }

  getCardSize(): number { return 3; }

  disconnectedCallback(): void {
    this.clearConfirmation();
    super.disconnectedCallback();
  }

  protected willUpdate(changed: PropertyValues<this>): void {
    if (changed.has("hass") && this.pending && !this.available) this.clearConfirmation();
  }

  private get cover() {
    return this.config && this.hass?.states[this.config.entity];
  }

  private get available(): boolean {
    return entityAvailable(this.cover) && ["open", "closed", "opening", "closing"].includes(this.cover.state);
  }

  private supports(control: Control): boolean {
    return this.available && (Number(this.cover?.attributes.supported_features) & control.feature) !== 0;
  }

  private requiresConfirmation(control: Control): boolean {
    return "confirm" in control && Boolean(this.config?.[control.confirm]);
  }

  private clearConfirmation(): void {
    window.clearTimeout(this.confirmTimer);
    this.pending = undefined;
  }

  private async activate(control: Control): Promise<void> {
    const config = this.config;
    if (!config || !this.hass || this.busy || !this.supports(control)) return;
    const confirmed = this.pending === control.key;
    this.clearConfirmation();
    this.failed = false;
    if (this.requiresConfirmation(control) && !confirmed) {
      this.pending = control.key;
      this.confirmTimer = window.setTimeout(() => this.clearConfirmation(), 3500);
      return;
    }
    this.busy = true;
    try {
      await this.hass.callService("cover", control.service, undefined, { entity_id: config.entity });
    } catch {
      if (this.config === config) this.failed = true;
    } finally {
      this.busy = false;
    }
  }

  render() {
    const { config, hass, cover } = this;
    if (!config || !hass) return nothing;
    const name = config.name || entityName(cover, config.entity);
    const stateLabel = this.available ? presentedState(hass, cover) : missingLabel(hass, cover);
    const reading = this.available ? finiteMeasurement(cover?.attributes.current_position) : null;
    const position = reading !== null && reading >= 0 && reading <= 100 ? reading : null;
    const countReading = config.open_count_entity ? entityMeasurement(hass.states[config.open_count_entity]) : null;
    const count = countReading !== null && Number.isInteger(countReading) && countReading >= 0 ? formatNumber(hass, countReading) : null;
    const countLabel = count === null ? "" : localized(hass, `${count} open`, `${count} nyitva`);
    const status = countLabel && this.available && (cover?.state === "open" || cover?.state === "closed")
      ? countLabel : [stateLabel, countLabel].filter(Boolean).join(" · ");
    const tone = !this.available ? "var(--luma-state-neutral)"
      : cover?.state === "opening" ? "var(--luma-state-success)"
      : cover?.state === "closing" ? "var(--luma-state-warning)" : "var(--primary-color)";
    const detailsLabel = `${name} · ${localize(hass, "details")}`;

    return html`
      <ha-card class=${config.variant === "master" ? "master" : ""} style=${`--tone:${tone}`}>
        <div class="header">
          <span class="room-icon" aria-hidden="true"><ha-icon icon=${config.icon || "mdi:window-shutter"}></ha-icon></span>
          <h2>${name}</h2>
          ${config.details_hash ? html`<button type="button" class="details-trigger" aria-label=${detailsLabel} title=${detailsLabel}
            @click=${() => runAction(this, hass, { action: "navigate", navigation_path: `#${config.details_hash}` })}><ha-icon icon="mdi:tune-variant" aria-hidden="true"></ha-icon></button>` : nothing}
        </div>
        <div class="reading">
          <span>${status}</span>
          ${position === null ? nothing : html`<span class="position">${formatNumber(hass, position, 0)}%</span>`}
        </div>
        <div class="track">
          ${position === null ? nothing : html`<progress max="100" .value=${position} aria-label=${localized(hass, "Cover position", "Redőnyállás")}></progress>`}
        </div>
        <div class="actions">
          ${controls.map((control) => {
            const confirming = this.pending === control.key;
            const nameLabel = localized(hass, control.label[0], control.label[1]);
            const label = confirming ? localize(hass, "confirm") : nameLabel;
            const actionLabel = `${name} · ${nameLabel}${confirming ? ` · ${label}` : ""}`;
            return html`<button type="button" title=${actionLabel} aria-label=${actionLabel} ?data-confirming=${confirming}
              ?disabled=${this.busy || !this.supports(control)} @click=${() => this.activate(control)}>
              <ha-icon icon=${confirming ? "mdi:check" : control.icon} aria-hidden="true"></ha-icon><span>${label}</span>
            </button>`;
          })}
        </div>
        ${this.failed ? html`<p class="error" role="status">${localized(hass, "The command failed", "A parancs nem sikerült")}</p>` : nothing}
      </ha-card>`;
  }
}
