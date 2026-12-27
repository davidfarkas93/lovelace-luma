import { LitElement, css, html, nothing } from 'lit';
import { customElement, property, state } from 'lit/decorators.js';
import { repeat } from 'lit/directives/repeat.js';
import { runAction } from '../helpers';
import { localized, isHungarian } from '../localize';
import { compareMaintenanceTasks, readMaintenanceGroup, type MaintenanceGroup, type MaintenanceReading } from '../maintenance';
import { navigateRoute } from '../navigation';
import { entityAvailable } from '../presentation';
import { lumaCardTitle, lumaHoverStyles, lumaInteractionStyles, lumaSurfaceStyles, lumaTokens } from '../styles';
import type { HomeAssistant, LovelaceCard } from '../types';
import '../components/luma-bottom-sheet';

interface Config {
  type: string;
  title?: string;
  groups: MaintenanceGroup[];
}

type Group = ReturnType<typeof readMaintenanceGroup>;
const TASKS = 3;

@customElement('luma-maintenance-card')
export class LumaMaintenanceCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private panel?: 'tasks' | 'missing' | { groupId: string };
  @state() private confirmation?: string;
  @state() private busy?: string;
  @state() private feedback?: { entity: string; error: boolean };
  private trigger?: HTMLElement;
  private moreInfoAfterClose?: string;

  static styles = [lumaTokens, lumaSurfaceStyles, lumaInteractionStyles, lumaHoverStyles, css`
    :host { min-width: 0; container-type: inline-size; }
    .page { max-width: 1060px; margin-inline: auto; display: grid; gap: 14px; padding: 5px 0 12px; }
    .page-header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 16px; padding-inline: 2px; min-height: 48px; }
    h1 { margin: 0; font-size: clamp(25px, 4cqi, 36px); letter-spacing: -.043em; line-height: 1.15; }
    h2 { ${lumaCardTitle} margin: 0; }
    h3 { margin: 0; font-size: var(--luma-text-sm); color: var(--luma-muted); }
    button, a { color: inherit; background: none; border: 0; text-align: start; font: inherit; text-decoration: none; }
    a:focus-visible { outline: 2px solid var(--primary-text-color); outline-offset: -3px; }
    .groups { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: inherit; }
    ha-card { padding: 14px; min-width: 0; }
    .group { display: grid; grid-template-rows: auto 1fr; }
    .section-heading, .group-button { display: flex; align-items: center; gap: 9px; min-height: 42px; padding-inline: 10px; }
    .group-button { width: 100%; }
    .group-button h2 { flex: 1; }
    .section-heading > ha-icon, .group-button > ha-icon:first-child { --mdc-icon-size: 19px; color: var(--primary-color); }
    .group-button > ha-icon:last-child, .link > ha-icon, .detail-button ha-icon { --mdc-icon-size: 17px; color: var(--luma-muted); }
    .task-count { margin-inline-start: auto; font-size: var(--luma-text-sm); color: var(--luma-muted); }
    .task-list, .summary { margin-top: 5px; }
    .task-row, .detail-row, .summary-row {
      display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center;
      gap: 5px 14px; min-height: 48px; padding: 8px 10px;
      border-top: 1px solid var(--luma-border);
    }
    .task-row { grid-template-columns: 19px minmax(0, 1fr) minmax(0, auto); column-gap: 11px; }
    .task-row > ha-icon { --mdc-icon-size: 17px; color: var(--state-color); }
    .copy, .summary-row > span { min-width: 0; overflow-wrap: anywhere; }
    .name { font-size: var(--luma-text-md); line-height: 1.35; font-weight: var(--luma-weight-strong); }
    .sub { display: block; margin-top: 2px; font-size: var(--luma-text-sm); color: var(--luma-muted); }
    .value { color: var(--state-color, var(--primary-text-color)); text-align: end; font-size: var(--luma-text-sm); font-weight: var(--luma-weight-strong); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
    [data-status="critical"] { --state-color: var(--luma-state-error); }
    [data-status="due"], [data-status="planned"] { --state-color: var(--luma-state-warning); }
    [data-status="missing"] { --state-color: var(--luma-muted); }
    .detail-button, .link, .gap-button, .confirm-action {
      min-height: 44px; padding: 8px 11px; border-radius: var(--luma-radius-control);
      display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      color: var(--primary-color); font-size: var(--luma-text-sm); font-weight: var(--luma-weight-strong);
    }
    .detail-button { text-align: end; justify-content: end; }
    .detail-button ha-icon { color: currentColor; }
    .solid { background: color-mix(in srgb, var(--primary-color) 13%, transparent); }
    .task-row .sub { line-height: 1.4; }
    .gap-button { color: var(--luma-muted); }
    .gap-button ha-icon { --mdc-icon-size: 16px; }
    .confirm { display: flex; grid-column: 1 / -1; flex-wrap: wrap; align-items: center; justify-content: end; gap: 4px 7px; color: var(--luma-muted); font-size: var(--luma-text-sm); }
    .confirm span { margin-inline-end: auto; }
    .feedback { grid-column: 1 / -1; margin: 0; font-size: var(--luma-text-sm); color: var(--success-color); }
    .feedback.error { color: var(--error-color); }
    .empty { margin: 0; padding: 7px 10px 12px; }
    .sheet-list { display: grid; min-width: 0; }
    .sheet-list + .sheet-list { margin-top: 10px; }
    .sheet-list h3 { padding: 7px 10px; }
    .sheet-links { display: flex; flex-wrap: wrap; gap: 4px 10px; padding-top: 8px; border-top: 1px solid var(--luma-border); }
    .detail-row .detail-button { margin-inline-end: -4px; white-space: normal; }
    .detail-tail { display: flex; flex-wrap: wrap; align-items: center; justify-content: end; gap: 1px 5px; }
    @container (max-width: 599px) {
      .page { gap: 8px; }
      .groups { grid-template-columns: 1fr; }
      ha-card { padding: 10px; }
    }
    @container (max-width: 350px) {
      .task-row { grid-template-columns: 17px minmax(0, 1fr); column-gap: 9px; }
      .task-row .detail-button { grid-column: 2; justify-self: start; margin-inline-start: -8px; }
      .task-row .solid { margin-inline-start: 0; }
      .detail-row { column-gap: 6px; }
    }
  `];

  setConfig(config: Config) {
    if (!config.groups?.length || config.groups.some(group => !group.id || !group.title || !group.icon) ||
        new Set(config.groups.map(group => group.id)).size !== config.groups.length) {
      throw new Error('Luma maintenance requires groups with unique IDs, titles and icons.');
    }
    this.config = config;
    this.panel = undefined;
    this.confirmation = undefined;
  }

  getCardSize() { return 7; }

  private t(en: string, hu: string) { return localized(this.hass, en, hu); }

  private open(panel: NonNullable<typeof this.panel>, event: Event) {
    this.trigger = event.currentTarget as HTMLElement;
    this.panel = panel;
    this.confirmation = undefined;
  }

  private close() {
    this.panel = undefined;
    this.confirmation = undefined;
  }

  private afterClose() {
    const entity = this.moreInfoAfterClose;
    this.moreInfoAfterClose = undefined;
    this.trigger?.focus();
    if (entity && this.hass) void runAction(this, this.hass, { action: 'more-info' }, entity);
  }

  private count(count: number, en: string, plural: string, hu: string) {
    return `${count} ${isHungarian(this.hass) ? hu : count === 1 ? en : plural}`;
  }

  private link(label: string, url: string, className = 'link hover-surface') {
    return html`<a class=${className} href=${url} @click=${(event: MouseEvent) => navigateRoute(event, url)}>
      ${label}<ha-icon icon="mdi:arrow-right" aria-hidden="true"></ha-icon>
    </a>`;
  }

  private canAct(row: MaintenanceReading) {
    if (!row.item.action || !this.hass || row.status === 'missing') return false;
    const target = this.hass.states[row.item.action.target];
    const unusedButton = target?.state === 'unknown' && target.attributes.restored !== true &&
      /^(input_)?button\./.test(target.entity_id);
    return entityAvailable(target) || unusedButton;
  }

  private async perform(row: MaintenanceReading) {
    const { action, entity } = row.item;
    if (!action || !this.hass || this.busy || this.confirmation !== entity || !this.canAct(row)) return;
    this.confirmation = undefined;
    this.busy = entity;
    this.feedback = undefined;
    try {
      await runAction(this, this.hass, {
        action: 'perform-action', perform_action: action.service, target: { entity_id: action.target },
      });
      this.feedback = { entity, error: false };
    } catch {
      this.feedback = { entity, error: true };
    } finally {
      this.busy = undefined;
    }
  }

  private actionButton(row: MaintenanceReading) {
    const { action, entity } = row.item;
    if (!action) return nothing;
    return html`<button type="button" class="detail-button solid hover-surface" aria-expanded=${this.confirmation === entity}
      title=${this.canAct(row) ? '' : this.t('Action unavailable', 'A művelet nem elérhető')}
      ?disabled=${!this.canAct(row) || !!this.busy}
      @click=${() => { this.confirmation = this.confirmation === entity ? undefined : entity; this.feedback = undefined; }}>
      ${this.busy === entity ? this.t('Saving…', 'Mentés…') : action.label}
    </button>`;
  }

  private confirmationFor(row: MaintenanceReading) {
    const { action, entity } = row.item;
    if (this.confirmation === entity && action) {
      return html`<div class="confirm"><span>${action.confirm}</span>
        <button type="button" class="confirm-action hover-surface" @click=${() => { this.confirmation = undefined; }}>${this.t('Cancel', 'Mégse')}</button>
        <button type="button" class="confirm-action solid hover-surface" ?disabled=${!this.canAct(row)} @click=${() => this.perform(row)}>${this.t('Confirm', 'Megerősítés')}</button>
      </div>`;
    }
    if (this.feedback?.entity !== entity) return nothing;
    return this.feedback.error
      ? html`<p class="feedback error" role="alert">${this.t('Could not save. Try again.', 'A mentés sikertelen. Próbáld újra.')}</p>`
      : html`<p class="feedback" role="status">${this.t('Saved', 'Rögzítve')}</p>`;
  }

  private task(row: MaintenanceReading) {
    const { item, value, status } = row;
    const repeatedName = item.task?.toLocaleLowerCase().includes(item.name.toLocaleLowerCase());
    const context = [status === 'planned' ? this.t('Planned', 'Tervezhető') : undefined,
      repeatedName ? undefined : item.name, item.note, value].filter(Boolean).join(' · ');
    const button = item.action ? this.actionButton(row) : item.url
      ? this.link(this.t('Open', 'Megnyitás'), item.url, 'detail-button hover-surface')
      : this.moreInfo(row, this.t('Details', 'Részletek'));
    return html`<div class="task-row" data-status=${status}>
      <ha-icon icon=${status === 'planned' ? 'mdi:calendar-clock-outline' : 'mdi:alert-circle-outline'} aria-hidden="true"></ha-icon>
      <span class="copy"><span class="name">${item.task}</span>
        <span class="sub">${context}</span>
      </span>
      ${button}${this.confirmationFor(row)}
    </div>`;
  }

  private moreInfo(row: MaintenanceReading, label?: string) {
    if (!this.hass?.states[row.item.entity] || row.item.read_only) return nothing;
    // The shared modal is in the top layer. Close it before HA opens its own dialog.
    const show = () => {
      if (!this.hass) return;
      if (this.panel) {
        this.moreInfoAfterClose = row.item.entity;
        this.close();
      } else {
        void runAction(this, this.hass, { action: 'more-info' }, row.item.entity);
      }
    };
    return html`<button type="button" class="detail-button hover-surface" aria-label=${`${label ?? this.t('Details', 'Részletek')}: ${row.item.name}`} @click=${show}>
      ${label}<ha-icon icon="mdi:chevron-right" aria-hidden="true"></ha-icon>
    </button>`;
  }

  private summaryRow(name: string, value: string, status = 'normal', note?: string) {
    return html`<div class="summary-row" data-status=${status}>
      <span class="copy"><span class="name">${name}</span>${note ? html`<span class="sub">${note}</span>` : nothing}</span>
      <span class="value">${value}</span>
    </div>`;
  }

  private groupCard(model: Group) {
    const { group, items, list, batteries, low } = model;
    const nearest = list.find(row => row.amount !== null);
    const batteryMissing = batteries.filter(row => row.status === 'missing').length;
    const critical = low.some(row => row.status === 'critical');
    return html`<ha-card class="group">
      <button class="group-button hover-surface" type="button" aria-haspopup="dialog" @click=${(event: Event) => this.open({ groupId: group.id }, event)}>
        <ha-icon icon=${group.icon} aria-hidden="true"></ha-icon><h2>${group.title}</h2><ha-icon icon="mdi:chevron-right" aria-hidden="true"></ha-icon>
      </button>
      <div class="summary">
        ${items.filter(row => row.item.summary).map(row => this.summaryRow(row.item.name, row.value, row.status))}
        ${group.list ? this.summaryRow(group.list.title, nearest?.value ?? this.t('No reading', 'Nincs mérés'),
          nearest?.status ?? 'missing', nearest?.item.name) : nothing}
        ${group.batteries ? html`
          ${this.summaryRow(this.t(`Below ${group.batteries.warning_below}%`, `${group.batteries.warning_below}% alatt`),
            batteries.length > batteryMissing ? this.count(low.length, 'device', 'devices', 'eszköz') : this.t('No reading', 'Nincs mérés'),
            critical ? 'critical' : low.length ? 'due' : batteries.length === batteryMissing ? 'missing' : 'normal')}
          ${low.length ? this.summaryRow(this.t('Lowest battery', 'Legalacsonyabb szint'), low[0].value, low[0].status, low[0].item.name)
            : batteryMissing ? this.summaryRow(this.t('Missing data', 'Adathiány'), this.count(batteryMissing, 'device', 'devices', 'eszköz'), 'missing')
            : nothing}
        ` : nothing}
      </div>
    </ha-card>`;
  }

  private detail(row: MaintenanceReading) {
    const { item, value, status } = row;
    return html`<div class="detail-row" data-status=${status}>
      <span class="copy"><span class="name">${item.name}</span>${item.note ? html`<span class="sub">${item.note}</span>` : nothing}</span>
      <span class="detail-tail"><span class="value">${value}</span>
        ${item.action ? this.actionButton(row) : item.url ? this.link(this.t('Open', 'Megnyitás'), item.url, 'detail-button hover-surface') : this.moreInfo(row)}
      </span>
      ${this.confirmationFor(row)}
    </div>`;
  }

  render() {
    if (!this.config || !this.hass) return nothing;
    const groups = this.config.groups.map(group => readMaintenanceGroup(this.hass!, group));
    const all = groups.flatMap(group => [...group.items, ...group.list, ...group.batteries]);
    const tasks = all.filter(row => row.item.task && row.status !== 'normal' && row.status !== 'missing').sort(compareMaintenanceTasks);
    const missing = all.filter(row => row.status === 'missing');
    const panel = this.panel;
    const selected = typeof panel === 'object' ? groups.find(model => model.group.id === panel.groupId) : undefined;
    const taskTitle = this.t('Maintenance tasks', 'Teendők');
    const gapTitle = this.t('Missing data', 'Adathiány');

    return html`<main class="page">
      <header class="page-header"><h1>${this.config.title ?? this.t('Maintenance', 'Karbantartás')}</h1>
        ${missing.length ? html`<button type="button" class="gap-button hover-surface" aria-haspopup="dialog" @click=${(event: Event) => this.open('missing', event)}>
          <ha-icon icon="mdi:information-outline" aria-hidden="true"></ha-icon>${gapTitle} · ${missing.length}
        </button>` : nothing}
      </header>
      <ha-card class="tasks" style="--tone: ${tasks.length ? 'var(--warning-color)' : 'var(--primary-color)'}">
        <div class="section-heading">
          <ha-icon icon="mdi:clipboard-check-outline" aria-hidden="true"></ha-icon><h2>${taskTitle}</h2>
          <span class="task-count">${this.count(tasks.length, 'open task', 'open tasks', 'nyitott teendő')}</span>
        </div>
        ${tasks.length ? html`
          <div class="task-list">${repeat(tasks.slice(0, TASKS), row => row.item.entity, row => this.task(row))}</div>
          ${tasks.length > TASKS ? html`<button type="button" class="link hover-surface" aria-haspopup="dialog" @click=${(event: Event) => this.open('tasks', event)}>
            ${this.t('View all tasks', 'Összes teendő')}<ha-icon icon="mdi:arrow-right" aria-hidden="true"></ha-icon>
          </button>` : nothing}
        ` : html`<p class="empty">${missing.length
          ? this.t('The available data shows no open tasks.', 'A beérkezett adatok alapján nincs nyitott teendő.')
          : this.t('Nothing is due right now.', 'Most nincs esedékes teendő.')}</p>`}
      </ha-card>
      <div class="groups">${groups.map(group => this.groupCard(group))}</div>
    </main>
    <luma-bottom-sheet .open=${!!panel} .heading=${selected?.group.title ?? (panel === 'missing' ? gapTitle : taskTitle)}
      .icon=${selected?.group.icon ?? (panel === 'missing' ? 'mdi:information-outline' : 'mdi:clipboard-check-outline')}
      .closeLabel=${this.t('Close', 'Bezárás')} .maxWidth=${660} @sheet-dismiss=${() => this.close()} @sheet-closed=${() => this.afterClose()}>
      ${panel === 'tasks' ? html`<div class="sheet-list">${repeat(tasks, row => row.item.entity, row => this.task(row))}</div>` : nothing}
      ${panel === 'missing' ? html`<div class="sheet-list">${repeat(missing, row => row.item.entity, row => this.detail(row))}
        ${!missing.length ? html`<p class="empty">${this.t('Data is now available.', 'Az adatok megérkeztek.')}</p>` : nothing}
      </div>` : nothing}
      ${selected?.items.length ? html`<div class="sheet-list">${repeat(selected.items, row => row.item.entity, row => this.detail(row))}</div>` : nothing}
      ${selected?.group.links?.length ? html`<div class="sheet-links">${selected.group.links.map(link => this.link(link.label, link.url))}</div>` : nothing}
      ${selected?.group.list ? html`<div class="sheet-list"><h3>${selected.group.list.title}</h3>
        ${repeat(selected.list, row => row.item.entity, row => this.detail(row))}
      </div>` : nothing}
      ${selected?.group.batteries ? html`<div class="sheet-list">
        ${repeat(selected.batteries, row => row.item.entity, row => this.detail(row))}
        ${!selected.batteries.length ? html`<p class="empty">${this.t('No battery readings available.', 'Nincs elérhető elemadat.')}</p>` : nothing}
      </div>` : nothing}
    </luma-bottom-sheet>`;
  }
}
