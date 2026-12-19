import { LitElement, css, html, nothing } from "lit";
import { customElement, property, state } from "lit/decorators.js";
import { lumaCardTitle, lumaTokens } from "../styles";
import { runAction } from "../helpers";
import { localized } from "../localize";
import { navigateRoute, type NavigationRoute } from "../navigation";
import { entityAvailable } from "../presentation";
import type { HomeAssistant, LumaAction, LovelaceCard } from "../types";

interface Config {
  type: string;
  heading: string;
  display?: "page";
  link?: Pick<NavigationRoute, "label" | "url" | "icon">;
  icon?: string;
  description?: string;
  active_entities?: string[];
  tap_action?: LumaAction;
  lights_off?: boolean;
}

@customElement("luma-heading-card")
export class LumaHeadingCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: Config;
  @state() private turningOff = false;
  @state() private lightsOffFailed = false;
  static styles = [lumaTokens, css`
    .heading { display:grid; grid-template-columns:auto minmax(0,1fr) auto; gap:10px; align-items:center; width:100%; padding:8px 2px 5px; box-sizing:border-box; border:0; color:inherit; background:transparent; font:inherit; text-align:left; }
    .heading.interactive{cursor:pointer;border-radius:12px;transition:color .16s ease}.heading.interactive:is(:hover,:focus-visible){color:var(--luma-accent)}.heading.interactive:is(:hover,:focus-visible) .arrow{color:var(--luma-accent);opacity:1}
    .icon { display:grid; place-items:center; width:30px; height:30px; border-radius:10px; color:var(--luma-accent); background:color-mix(in srgb,var(--luma-accent) 10%,transparent); }
    ha-icon { --mdc-icon-size:17px; }
    h2 { ${lumaCardTitle} margin:0; }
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
    .with-lights-off { container-type:inline-size; }
    .heading-actions { display:grid; grid-template-columns:minmax(0,1fr) auto; align-items:center; gap:7px; }
    .heading-actions .heading { padding-block:5px; gap:7px; }
    .lights-off { display:grid; place-items:center; min-width:44px; min-height:44px; padding:0; border:0; border-radius:12px; color:var(--luma-accent); background:none; font:inherit; }
    .lights-off:disabled { cursor:default; color:var(--luma-muted); }
    .lights-off-face { display:inline-flex; align-items:center; justify-content:center; gap:5px; min-width:34px; min-height:29px; padding:0 8px; border-radius:10px; white-space:nowrap; background:color-mix(in srgb,currentColor 10%,transparent); font-size:11px; font-weight:var(--luma-weight-strong); }
    .lights-off:hover:not(:disabled) .lights-off-face { background:color-mix(in srgb,currentColor 18%,transparent); }
    .lights-off:disabled .lights-off-face { opacity:.62; }
    .lights-off ha-icon { --mdc-icon-size:16px; }
    .lights-off-error { margin:2px; color:var(--error-color); }
    @container(max-width:280px) {
      .lights-off-label { display:none; }
    }
    .arrow{color:var(--luma-muted);opacity:.72}.arrow ha-icon{--mdc-icon-size:18px}
    .page-heading { display:flex; align-items:center; justify-content:space-between; gap:10px; min-height:44px; }
    .page-heading h1 { margin:0; color:var(--primary-text-color); font-size:clamp(25px,4cqi,36px); letter-spacing:-.043em; line-height:1.15; overflow-wrap:anywhere; }
    .page-heading a { display:inline-flex; align-items:center; gap:4px; min-height:44px; color:var(--primary-color); font-size:var(--luma-text-sm); font-weight:650; text-align:end; text-decoration:none; }
    .page-heading a:hover { text-decoration:underline; text-underline-offset:3px; }
    .page-heading a:focus-visible { outline:2px solid var(--primary-color); outline-offset:3px; }
    .page-heading a ha-icon { flex:none; --mdc-icon-size:14px; }
  `];
  setConfig(config: Config) { if (!config?.heading) throw new Error("heading is required"); this.config = config; }
  getCardSize() { return 1; }

  private async turnLightsOff(entityIds: string[]) {
    const { hass, config } = this;
    if (!hass || !entityIds.length || this.turningOff) return;
    this.turningOff = true;
    this.lightsOffFailed = false;
    try {
      await hass.callService("homeassistant", "turn_off", {}, { entity_id: entityIds });
    } catch {
      if (this.config === config) this.lightsOffFailed = true;
    } finally {
      this.turningOff = false;
    }
  }
  render() {
    const { config, hass } = this;
    if (!config) return nothing;
    if (config.display === "page") {
      const { link } = config;
      return html`<header class="page-heading">
        <h1>${config.heading}</h1>
        ${link ? html`<a href=${link.url} @click=${(event: MouseEvent) => navigateRoute(event, link.url)}>${link.label}${link.icon ? html`<ha-icon icon=${link.icon} aria-hidden="true"></ha-icon>` : nothing}</a>` : nothing}
      </header>`;
    }
    const ids = [...new Set(config.active_entities ?? [])];
    const active = ids.filter(id => {
      const entity = hass?.states[id];
      return entityAvailable(entity) && entity.state === "on";
    });
    const count = hass && ids.length ? html`<span class="active-count" ?data-active=${active.length > 0}
      role="status">${active.length}/${ids.length} ${localized(hass, "active", "aktív")}</span>` : nothing;
    const content = html`
      ${config.icon ? html`<span class="icon"><ha-icon icon=${config.icon} aria-hidden="true"></ha-icon></span>` : nothing}
      <div class="heading-copy"><h2>${config.heading}</h2>${config.description ? html`<p>${config.description}</p>` : nothing}</div>
      ${count !== nothing || config.tap_action ? html`<span class="heading-end">
        ${count}
        ${config.tap_action ? html`<span class="arrow"><ha-icon icon="mdi:chevron-right" aria-hidden="true"></ha-icon></span>` : nothing}
      </span>` : nothing}
    `;
    const heading = config.tap_action
      ? html`<button type="button" class="heading interactive" @click=${() => hass && runAction(this, hass, config.tap_action)}>${content}</button>`
      : html`<div class="heading">${content}</div>`;
    if (!config.lights_off) return heading;

    const activeLights = active.filter(id => id.startsWith("light.") || id.startsWith("switch."));
    const label = localized(hass, "Lights off", "Fények le");
    return html`<div class="with-lights-off">
      <div class="heading-actions">
        ${heading}
        <button type="button" class="lights-off interactive" aria-label=${label} title=${label}
          ?disabled=${!activeLights.length || this.turningOff} aria-busy=${this.turningOff}
          @click=${() => this.turnLightsOff(activeLights)}>
          <span class="lights-off-face">
            <ha-icon icon=${this.turningOff ? "mdi:loading" : "mdi:lightbulb-group-off-outline"} aria-hidden="true"></ha-icon>
            <span class="lights-off-label">${label}</span>
          </span>
        </button>
      </div>
      ${this.lightsOffFailed ? html`<p class="lights-off-error" role="alert">${localized(hass, "Could not turn off the lights", "Nem sikerült lekapcsolni a lámpákat")}</p>` : nothing}
    </div>`;
  }
}
