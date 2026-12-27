import { LitElement, css, html, nothing, type PropertyValues } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import { applianceDuration, applianceSeconds } from '../appliance';
import { runAction } from '../helpers';
import { localized } from '../localize';
import { operationActionEnabled, operationActionVisible, operationProgress, operationVisible,
  type OperationAction, type OperationConfig, type OperationReading } from '../operation';
import { entityAvailable, finiteMeasurement, formatNumber, missingLabel, presentedState } from '../presentation';
import { lumaCardTitle, lumaHoverStyles, lumaInteractionStyles, lumaSurfaceStyles, lumaTokens } from '../styles';
import type { HomeAssistant, LovelaceCard } from '../types';

@customElement('luma-operation-card')
export class LumaOperationCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: OperationConfig;
  @state() private pending?: OperationAction;
  @state() private busy = false;
  @state() private failed = false;

  static styles = [lumaTokens, lumaSurfaceStyles, lumaInteractionStyles, lumaHoverStyles, css`
    :host { min-width: 0; height: 100%; container-type: inline-size; }
    :host([hidden]) { display: none; }
    ha-card { height: 100%; padding: 18px 20px; }
    .embedded { padding: 1px 0; }
    .heading { display: flex; align-items: center; gap: 9px; margin-bottom: 12px; }
    .heading ha-icon { color: var(--primary-color); --mdc-icon-size: 19px; }
    h2 { ${lumaCardTitle} margin: 0; }
    .intro, .status-note { margin: 0 0 11px; color: var(--luma-muted); font-size: var(--luma-text-sm); line-height: 1.5; }
    .status { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: 5px 13px; margin-block: 4px 15px; }
    .status-sign { display: grid; place-items: center; position: relative; width: 43px; height: 43px; border-radius: 14px; color: var(--tone-color, var(--primary-color)); background: color-mix(in srgb, currentColor 12%, transparent); }
    .status-sign ha-icon { --mdc-icon-size: 23px; }
    .status-sign[data-moving]::after { content: ''; position: absolute; inset: 3px; border: 1px solid currentColor; border-radius: 11px; animation: pulse 2.4s ease-out infinite; }
    @keyframes pulse { from { opacity: .7; transform: scale(.88); } 75%, to { opacity: 0; transform: scale(1.37); } }
    .status-label { display: block; font-size: clamp(20px, 5cqi, 25px); letter-spacing: -.025em; font-weight: var(--luma-weight-title); line-height: 1.2; overflow-wrap: anywhere; }
    .status-note { display: block; margin: 4px 0 0; }
    .reading { min-height: 44px; padding: 6px 9px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, auto); align-items: center; gap: 6px 14px; border-top: 1px solid var(--luma-border); }
    .reading-label { display: inline-flex; align-items: center; gap: 8px; overflow-wrap: anywhere; font-size: var(--luma-text-md); }
    .reading-label ha-icon { flex: none; color: var(--luma-muted); --mdc-icon-size: 17px; }
    .reading-value { min-width: 0; text-align: end; overflow-wrap: anywhere; font-size: var(--luma-text-sm); font-weight: var(--luma-weight-strong); }
    .wrap { grid-template-columns: minmax(0, 1fr); padding-block: 9px; }
    .wrap .reading-value { text-align: start; font-weight: var(--luma-weight-medium); line-height: 1.45; }
    button.reading { width: 100%; text-align: start; color: inherit; background: none; border: 0; border-top: 1px solid var(--luma-border); padding: 6px 9px; }
    button .reading-value { display: flex; align-items: center; justify-content: end; gap: 6px; }
    button.wrap .reading-value { justify-content: start; }
    .reading-value ha-icon { flex: none; --mdc-icon-size: 15px; color: var(--luma-muted); }
    .select-row { grid-template-columns: minmax(0, 1fr) minmax(108px, 48%); padding-block: 4px; }
    select { width: 100%; min-width: 0; min-height: 38px; padding: 4px 7px; color: var(--primary-text-color); background: var(--luma-surface); border: 1px solid var(--luma-border); border-radius: 9px; font: inherit; font-size: var(--luma-text-sm); }
    select:focus-visible { outline: 2px solid var(--primary-color); }
    .progress { display: grid; gap: 6px; margin: 0 0 13px; }
    .progress-copy { display: flex; gap: 8px; justify-content: space-between; font-size: var(--luma-text-sm); color: var(--luma-muted); }
    progress { width: 100%; height: 7px; accent-color: var(--tone-color, var(--primary-color)); }
    .actions { display: flex; flex-wrap: wrap; gap: 6px 8px; margin-top: 10px; }
    .actions button { display: inline-flex; justify-content: center; align-items: center; gap: 6px; min-height: 44px; padding: 7px 12px; border: 1px solid transparent; border-radius: var(--luma-radius-control); color: var(--action-color, var(--primary-color)); background: none; font-size: var(--luma-text-sm); font-weight: var(--luma-weight-strong); }
    .actions button.primary { background: color-mix(in srgb, var(--action-color, var(--primary-color)) 13%, transparent); }
    .actions button:hover:not(:disabled) { background: color-mix(in srgb, var(--action-color, var(--primary-color)) 19%, transparent); }
    .actions ha-icon { --mdc-icon-size: 17px; }
    .confirmation { border-top: 1px solid var(--luma-border); padding-top: 8px; align-items: center; justify-content: end; }
    .confirmation span { margin-inline-end: auto; font-size: var(--luma-text-sm); color: var(--luma-muted); }
    [data-tone="active"] { --tone-color: var(--success-color); }
    [data-tone="warning"] { --tone-color: var(--warning-color); }
    [data-tone="error"] { --tone-color: var(--error-color); }
    .error { margin: 8px 0 0; color: var(--error-color); font-size: var(--luma-text-sm); }
    @container (max-width: 400px) {
      ha-card { padding: 15px 13px; }
      .reading { gap: 6px 9px; }
    }
  `];

  setConfig(config: OperationConfig) {
    if (!config?.name) throw new Error('Luma operation requires a name.');
    this.config = config;
    this.pending = undefined;
    this.failed = false;
  }

  getCardSize() { return 3; }

  protected willUpdate(changed: PropertyValues<this>) {
    if (!this.config || !this.hass || !(changed.has('hass') || changed.has('config' as never))) return;
    this.hidden = !operationVisible(this.hass, this.config.visible_when);
    if (this.pending && (this.hidden || !operationActionEnabled(this.hass, this.pending))) this.pending = undefined;
  }

  private t(en: string, hu: string) { return localized(this.hass, en, hu); }

  private async run(task: () => Promise<unknown>) {
    if (this.busy) return;
    this.busy = true;
    this.failed = false;
    try { await task(); }
    catch { this.failed = true; }
    finally { this.busy = false; }
  }

  private invoke(control: OperationAction) {
    if (!this.hass || this.busy || !operationActionEnabled(this.hass, control)) return;
    if (control.confirm && this.pending !== control) {
      this.pending = control;
      return;
    }
    this.pending = undefined;
    void this.run(() => runAction(this, this.hass!, control.action));
  }

  private reading(row: OperationReading) {
    const hass = this.hass!;
    const entity = hass.states[row.entity];
    const label = html`<span class="reading-label">${row.icon ? html`<ha-icon icon=${row.icon} aria-hidden="true"></ha-icon>` : nothing}${row.label}</span>`;
    const available = entityAvailable(entity);
    const fan = row.control === 'fan-speed';
    const raw = row.attribute ? entity?.attributes[row.attribute] : entity?.state;
    const mapped = row.state_map?.[String(raw)];
    if (row.control && available) {
      const options = entity.attributes[fan ? 'fan_speed_list' : 'options'];
      const domain = fan ? 'vacuum' : row.entity.split('.')[0];
      if (Array.isArray(options) && options.length && (fan ? row.entity.startsWith('vacuum.') : ['select', 'input_select'].includes(domain))) {
        const selected = String(fan ? entity.attributes.fan_speed ?? '' : entity.state);
        return html`<label class="reading select-row">${label}<select .value=${live(selected)} ?disabled=${this.busy}
          @change=${(event: Event) => {
            const target = event.currentTarget as HTMLSelectElement;
            const option = target.value;
            target.value = selected;
            if (option !== selected && options.includes(option)) void this.run(() => hass.callService(
              domain, fan ? 'set_fan_speed' : 'select_option', fan ? { fan_speed: option } : { option }, { entity_id: row.entity },
            ));
          }}>
          ${!options.includes(selected) ? html`<option value="" disabled>${this.t('Unknown', 'Ismeretlen')}</option>` : nothing}
          ${options.map(option => html`<option value=${option} ?selected=${option === selected}>${row.state_map?.[option] ?? option}</option>`)}
        </select></label>`;
      }
    }
    const value = available ? this.formatReading(row, raw, mapped) : missingLabel(hass, entity);
    return row.more_info && entity
      ? html`<button type="button" class="reading hover-surface ${row.wrap ? 'wrap' : ''}" @click=${() => void runAction(this, hass, { action: 'more-info' }, row.entity)}>
          ${label}<span class="reading-value">${value}<ha-icon icon="mdi:chevron-right" aria-hidden="true"></ha-icon></span>
        </button>`
      : html`<div class="reading ${row.wrap ? 'wrap' : ''}">${label}<span class="reading-value">${value}</span></div>`;
  }

  private formatReading(row: OperationReading, raw: unknown, mapped?: string) {
    const hass = this.hass!;
    const entity = hass.states[row.entity];
    if (mapped !== undefined) return mapped;
    if (row.format === 'date' || row.format === 'time') {
      const value = typeof raw === 'string' ? raw : '';
      if (row.format === 'time' && /^\d{2}:\d{2}:\d{2}$/.test(value)) return value.slice(0, 5);
      const date = new Date(value.includes(' ') ? value.replace(' ', 'T') : value);
      return Number.isNaN(date.getTime()) ? this.t('Unknown', 'Ismeretlen') :
        new Intl.DateTimeFormat(hass.locale?.language, {
          ...(row.format === 'date' ? { dateStyle: 'medium' } : { timeStyle: 'short' }), timeZone: hass.config?.time_zone,
        }).format(date);
    }
    if (row.format === 'duration') return applianceDuration(applianceSeconds(entity), hass) || this.t('Unknown', 'Ismeretlen');
    const value = finiteMeasurement(raw);
    if (value !== null) {
      const unit = row.unit ?? entity.attributes.unit_of_measurement ?? '';
      return `${formatNumber(hass, value, row.decimals)}${unit && unit !== '%' ? ' ' : ''}${unit}`;
    }
    return row.attribute ? String(raw ?? this.t('Unknown', 'Ismeretlen')) : presentedState(hass, entity, row.state_map);
  }

  private body(config: OperationConfig, hass: HomeAssistant) {
    const status = config.states?.find(item => operationVisible(hass, item.when));
    const progress = operationProgress(hass, config.progress);
    const controls = config.actions?.filter(item => operationActionVisible(hass, item)) ?? [];
    const pending = this.pending;
    return html`
      ${config.embedded ? nothing : html`<header class="heading">${config.icon ? html`<ha-icon icon=${config.icon} aria-hidden="true"></ha-icon>` : nothing}<h2>${config.name}</h2></header>`}
      ${config.description ? html`<p class="intro">${config.description}</p>` : nothing}
      ${status ? html`<div class="status" data-tone=${status.tone ?? 'neutral'}>
        <span class="status-sign" ?data-moving=${status.moving} aria-hidden="true">
          <ha-icon icon=${status.icon ?? config.icon ?? 'mdi:information-outline'}></ha-icon>
        </span>
        <span><strong class="status-label">${status.label}</strong>${status.note ? html`<span class="status-note">${status.note}</span>` : nothing}</span>
      </div>` : nothing}
      ${progress === undefined ? nothing : html`<div class="progress" data-tone=${status?.tone ?? 'neutral'}>
        <div class="progress-copy"><span>${config.progress?.label ?? this.t('Progress', 'Előrehaladás')}</span>
          <strong>${formatNumber(hass, progress, 0)}%</strong></div>
        <progress value=${progress} max="100" aria-label=${config.progress?.label ?? this.t('Progress', 'Előrehaladás')}></progress>
      </div>`}
      ${repeat((config.readings ?? []).filter(row => operationVisible(hass, row.when)), row => row.label, row => this.reading(row))}
      ${controls.length ? html`<div class="actions">${repeat(controls, control => control.label, control => html`
        <button type="button" class=${control.primary ? 'primary' : ''} data-tone=${control.tone ?? 'neutral'}
          style="--action-color:var(--tone-color,var(--primary-color))" ?disabled=${this.busy || !operationActionEnabled(hass, control)}
          aria-expanded=${control.confirm ? String(pending === control) : nothing} @click=${() => this.invoke(control)}>
          ${control.icon ? html`<ha-icon icon=${control.icon} aria-hidden="true"></ha-icon>` : nothing}${control.label}
        </button>`)}</div>` : nothing}
      ${pending ? html`<div class="actions confirmation"><span>${pending.confirm}</span>
        <button type="button" @click=${() => { this.pending = undefined; }}>${this.t('Cancel', 'Mégse')}</button>
        <button type="button" class="primary" @click=${() => this.invoke(pending)}>${this.t('Confirm', 'Megerősítés')}</button>
      </div>` : nothing}
      ${this.failed ? html`<p class="error" role="alert">${this.t('The action failed. Try again.', 'A művelet nem sikerült. Próbáld újra.')}</p>` : nothing}
    `;
  }

  render() {
    if (!this.config || !this.hass || this.hidden) return nothing;
    const body = this.body(this.config, this.hass);
    return this.config.embedded ? html`<section class="embedded" aria-label=${this.config.name}>${body}</section>`
      : html`<ha-card part="surface">${body}</ha-card>`;
  }
}
