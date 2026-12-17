import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { lumaTokens } from "../styles";
import { runAction } from "../helpers";
import { localized } from "../localize";
import { entityAvailable } from "../presentation";
import type { HomeAssistant, LumaAction, LovelaceCard } from "../types";

interface Config { type: string; heading: string; icon?: string; description?: string; active_entities?: string[]; tap_action?: LumaAction }

@customElement("luma-heading-card")
export class LumaHeadingCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  static styles = [lumaTokens, css`
    .heading { display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:10px; align-items:center; width:100%; padding:8px 2px 5px; box-sizing:border-box; border:0; color:inherit; background:transparent; font:inherit; text-align:left; }
    .heading.interactive{cursor:pointer;border-radius:12px;transition:color .16s ease,background .16s ease,transform .16s ease}.heading.interactive:hover{color:var(--luma-accent);background:color-mix(in srgb,var(--luma-accent) 5%,transparent);transform:translateX(2px)}
    .icon { display:grid; place-items:center; width:30px; height:30px; border-radius:10px; color:var(--luma-accent); background:color-mix(in srgb,var(--luma-accent) 10%,transparent); }
    ha-icon { --mdc-icon-size:17px; }
    h2 { margin:0; font-size:var(--luma-text-md); line-height:1.2; font-weight:var(--luma-weight-title); letter-spacing:-.01em; }
    p { margin:2px 0 0; color:var(--luma-muted); font-size:var(--luma-text-xs); line-height:1.3; font-weight:var(--luma-weight-medium); }
    .heading-copy { grid-column: 2; min-width: 0; }
    .heading:not(:has(.icon)) { grid-template-columns: minmax(0,1fr) auto; }
    .heading:not(:has(.icon)) .heading-copy { grid-column: 1; }
    .heading:not(:has(.icon)) .heading-end { grid-column: 2; }
    .heading-end { grid-column: 3; display: flex; align-items: center; gap: 7px; }
    .active-count {
      padding: 4px 8px; border-radius: 999px; white-space: nowrap; color: var(--luma-muted);
      background: color-mix(in srgb, var(--primary-text-color) 6%, transparent);
      font-size: var(--luma-text-xs); font-weight: var(--luma-weight-strong); font-variant-numeric: tabular-nums;
    }
    .active-count[data-active] {
      color: var(--warning-color); background: color-mix(in srgb, var(--warning-color) 12%, transparent);
    }
    .arrow{color:var(--luma-muted);opacity:.72}.arrow ha-icon{--mdc-icon-size:18px}
  `];
  setConfig(config: Config) { if (!config?.heading) throw new Error("heading is required"); this.config = config; }
  getCardSize() { return 1; }
  render() {
    const { config, hass } = this;
    if (!config) return nothing;
    const ids = [...new Set(config.active_entities ?? [])];
    const active = ids.filter(id => {
      const entity = hass?.states[id];
      return entityAvailable(entity) && entity.state === "on";
    }).length;
    const count = hass && ids.length ? html`<span class="active-count" ?data-active=${active > 0}
      role="status">${active}/${ids.length} ${localized(hass, "active", "aktív")}</span>` : nothing;
    const content = html`
      ${config.icon ? html`<span class="icon"><ha-icon icon=${config.icon} aria-hidden="true"></ha-icon></span>` : nothing}
      <div class="heading-copy"><h2>${config.heading}</h2>${config.description ? html`<p>${config.description}</p>` : nothing}</div>
      ${count !== nothing || config.tap_action ? html`<span class="heading-end">
        ${count}
        ${config.tap_action ? html`<span class="arrow"><ha-icon icon="mdi:chevron-right" aria-hidden="true"></ha-icon></span>` : nothing}
      </span>` : nothing}
    `;
    return config.tap_action
      ? html`<button type="button" class="heading interactive" @click=${() => hass && runAction(this, hass, config.tap_action)}>${content}</button>`
      : html`<div class="heading">${content}</div>`;
  }
}
