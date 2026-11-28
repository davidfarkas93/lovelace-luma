import { LitElement, css, html, nothing, type PropertyValues } from "lit";
import { ref } from "lit/directives/ref.js";
import { LumaDailyReportCard, type DailyReportConfig } from "./luma-daily-report-card";
import { customElement, property, state } from "lit/decorators.js";
import {
  entityIcon,
  entityName,
  entityState,
  itemIsVisible,
  relevantEntityIds,
  runAction,
} from "../helpers";
import { lumaTokens } from "../styles";
import { localized } from "../localize";
import { entityMeasurement, formatNumber } from "../presentation";
import { summarizeHeroGroup, type HeroSummaryGroup } from "../hero-status";
import type {
  HomeAssistant,
  LumaAction,
  LumaBannerConfig,
  LumaEntityItem,
  LovelaceCard,
} from "../types";

interface HeroMetric {
  entity: string;
  name?: string;
  decimals?: number;
}

interface LumaHeroConfig {
  type: string;
  entity?: string;
  name?: string;
  subtitle?: string;
  icon?: string;
  accent_color?: string;
  badge?: LumaEntityItem;
  chips?: LumaEntityItem[];
  chips_inline?: boolean;
  metrics?: HeroMetric[];
  top_spacing?: number;
  banners?: LumaBannerConfig[];
  tap_action?: LumaAction;
  state_map?: Record<string,string>;
  language?: string;
  summary_groups?: HeroSummaryGroup[];
  report?: Omit<DailyReportConfig,"type"|"presentation">;
}

@customElement("luma-hero-card")
export class LumaHeroCard extends LitElement implements LovelaceCard {
  @property({ attribute: false }) hass?: HomeAssistant;
  @state() private config?: LumaHeroConfig;

  static styles = [
    lumaTokens,
    css`
      .hero {
        position: relative;
        padding: 26px;
        border-radius: var(--luma-radius-hero);
        border: 1px solid color-mix(in srgb, var(--luma-accent) 22%, transparent);
        background: linear-gradient(
          135deg,
          color-mix(in srgb, var(--luma-accent) 15%, var(--luma-surface)),
          color-mix(in srgb, var(--luma-accent) 4%, var(--luma-surface)) 64%
        );
        box-shadow: 0 18px 50px rgba(0, 0, 0, 0.08);
      }

      .hero-metrics {
        display: grid;
        grid-column: 1 / -1;
        grid-template-columns: repeat(auto-fit, minmax(min(100%, 88px), 1fr));
        padding-top: 10px;
        margin-top: 14px;
        border-top: 1px solid var(--luma-border);
      }

      .hero-metric {
        position: relative;
        display: grid;
        justify-items: start;
        align-content: center;
        gap: 3px;
        min-height: 49px;
        min-width: 0;
        padding: 4px 14px;
        border: 0;
        border-radius: 10px;
        color: inherit;
        background: transparent;
        font: inherit;
        text-align: start;
      }

      .hero-metric + .hero-metric::before {
        content: "";
        position: absolute;
        inset-block: 6px;
        inset-inline-start: 0;
        width: 1px;
        background: var(--luma-border);
      }

      .hero-metric:hover { background: color-mix(in srgb, var(--primary-text-color) 5%, transparent); }
      .metric-name { color: var(--luma-muted); font-size: var(--luma-text-sm); overflow-wrap: anywhere; }
      .metric-value { font-size: var(--luma-text-lg); font-weight: var(--luma-weight-medium); font-variant-numeric: tabular-nums; }
      .metric-unit, .metric-value.missing { color: var(--luma-muted); font-size: var(--luma-text-sm); }

      @media (max-width: 599px) {
        .hero-metrics { margin-top: 9px; padding-top: 6px; }
        .hero-metric { padding-inline: 8px; }
      }

      .hero.has-report {padding-bottom:14px}
      .report {grid-column:1/-1;margin-top:12px;padding-top:10px;border-top:1px solid var(--luma-border);min-width:0}
      .top {
        display: grid;
        grid-template-columns: 58px minmax(0, 1fr) auto;
        grid-template-areas: "icon title badge" "icon subtitle badge";
        align-items: center;
        column-gap: 17px;
      }

      .icon {
        grid-area: icon;
        display: grid;
        place-items: center;
        width: 58px;
        height: 58px;
        border-radius: 19px;
        color: var(--luma-accent);
        background: color-mix(in srgb, var(--luma-accent) 15%, transparent);
      }

      .icon ha-icon {
        --mdc-icon-size: 31px;
      }

      h2 {
        grid-area: title;
        align-self: end;
        margin: 0;
        font-size: clamp(20px, 4vw, 27px);
        line-height: 1.12;
        font-weight: 720;
      }

      .subtitle {
        grid-area: subtitle;
        align-self: start;
        margin-top: 5px;
        color: var(--luma-muted);
        font-size: 13px;
        line-height: 1.35;
      }

      .badge {
        grid-area: badge;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 11px;
        border-radius: 999px;
        color: var(--item-color, var(--luma-accent));
        background: color-mix(in srgb, var(--item-color, var(--luma-accent)) 13%, transparent);
        font-size: 11px;
        font-weight: 720;
        white-space: nowrap;
      }

      .badge ha-icon {
        --mdc-icon-size: 16px;
      }

      .chips {
        display: flex;
        justify-content: flex-end;
        flex-wrap: wrap;
        gap: 7px;
        margin-top: 16px;
      }

      .hero.chips-inline {
        display: grid;
        grid-template-columns: minmax(0, 1fr) auto;
        align-items: center;
        column-gap: 22px;
      }

      .hero.chips-inline .chips {
        justify-content: flex-end;
        margin-top: 0;
      }

      .hero.chips-inline .banners {
        grid-column: 1 / -1;
      }

      .chip {
        display: inline-flex;
        align-items: center;
        gap: 7px;
        min-height: 34px;
        padding: 7px 11px;
        border: 0;
        border-radius: 999px;
        color: var(--item-color, var(--primary-text-color));
        background: color-mix(in srgb, var(--item-color, var(--primary-text-color)) 9%, transparent);
        font: inherit;
        font-size: 11px;
        font-weight: 680;
      }

      .chip ha-icon {
        --mdc-icon-size: 17px;
      }

      .banners {
        display: grid;
        gap: 8px;
        margin-top: 14px;
      }

      .banner {
        display: grid;
        grid-template-columns: 24px auto minmax(0, 1fr) auto;
        align-items: center;
        gap: 9px;
        width: 100%;
        min-height: 42px;
        padding: 9px 12px;
        border: 1px solid color-mix(in srgb, var(--item-color, var(--luma-accent)) 17%, transparent);
        border-radius: var(--luma-radius-control);
        color: var(--item-color, var(--luma-accent));
        background: color-mix(in srgb, var(--item-color, var(--luma-accent)) 11%, transparent);
        font: inherit;
        text-align: left;
      }

      .banner ha-icon {
        --mdc-icon-size: 19px;
      }

      .banner-label {
        font-size: 11px;
        font-weight: 720;
        white-space: nowrap;
      }

      .banner-state {
        min-width: 0;
        overflow: hidden;
        color: var(--primary-text-color);
        font-size: 11px;
        font-weight: 620;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .banner-action {
        padding: 4px 7px;
        border-radius: 999px;
        background: color-mix(in srgb, var(--item-color, var(--luma-accent)) 14%, transparent);
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.05em;
      }

      @media (max-width: 599px) {
        .hero {
          padding: 18px;
        }
        .hero.has-report {padding-bottom:12px}

        .hero.chips-inline {
          display: block;
        }

        .hero.chips-inline .chips {
          margin-top: 12px;
          justify-content: flex-start;
        }

        .top {
          grid-template-columns: 46px minmax(0, 1fr) auto;
          column-gap: 12px;
        }

        .icon {
          width: 46px;
          height: 46px;
          border-radius: 15px;
        }

        .icon ha-icon {
          --mdc-icon-size: 25px;
        }

        .subtitle {
          font-size: 12px;
        }

        .chips {
          justify-content: flex-start;
          margin-top: 12px;
        }

        .banner {
          grid-template-columns: 21px minmax(0, 1fr) auto;
          padding: 8px 10px;
        }

        .banner-label {
          display: none;
        }
      }
    `,
  ];

  setConfig(config: LumaHeroConfig): void {
    if (!config) throw new Error("Luma hero requires a configuration.");
    if (config.summary_groups?.some(group => !group.items?.length)) throw new Error("Hero summary groups require items.");
    this.config = { chips: [], banners: [], ...config };
  }

  getCardSize(): number {
    return 3 + (this.config?.banners?.length || 0);
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    if (!changed.has("hass") || changed.has("config")) return true;
    const previous = changed.get("hass") as HomeAssistant | undefined;
    if (!previous || !this.hass || !this.config) return true;
    if(this.config.report || previous.connection!==this.hass.connection || previous.locale?.language!==this.hass.locale?.language)return true;
    return this.entityIds.some((id) => previous.states[id] !== this.hass?.states[id]);
  }

  private get entityIds(): string[] {
    if (!this.config) return [];
    return relevantEntityIds([
      ...(this.config.entity ? [{ entity: this.config.entity }] : []),
      ...(this.config.badge ? [this.config.badge] : []),
      ...(this.config.chips || []),
      ...(this.config.metrics || []),
      ...(this.config.banners || []),
      ...(this.config.summary_groups || []).flatMap(group => group.items),
    ]);
  }

  private renderItem(item: LumaEntityItem, className: "chip" | "badge") {
    if (!this.hass || !itemIsVisible(this.hass, item)) return nothing;
    const entity = this.hass.states[item.entity];
    const label = item.name || entityName(entity, item.entity);
    const state = item.show_state === false ? "" : entityState(this.hass, entity, item.state_map);
    const content = html`
      <ha-icon icon=${item.icon || entityIcon(entity)}></ha-icon>
      <span>${label}${state ? html` · ${state}` : nothing}</span>
    `;
    const color = item.color || "var(--luma-accent)";

    if (className === "badge") {
      return html`<div class="badge" style=${`--item-color:${color}`}>${content}</div>`;
    }

    return html`
      <button
        class="chip interactive"
        style=${`--item-color:${color}`}
        @click=${(event: Event) => {
          event.stopPropagation();
          void runAction(this, this.hass!, item.tap_action, item.entity);
        }}
      >
        ${content}
      </button>
    `;
  }

  private renderMetrics() {
    if (!this.hass || !this.config?.metrics?.length) return nothing;
    const { language, metrics } = this.config;
    const hass = language ? { ...this.hass, locale: { ...this.hass.locale, language } } : this.hass;
    return html`<div class="hero-metrics">${metrics.map(item => {
      const entity = hass.states[item.entity];
      const measurement = entityMeasurement(entity);
      const unit = entity?.attributes.unit_of_measurement;
      return html`<button class="hero-metric interactive" type="button"
        @click=${(event: Event) => {
          event.stopPropagation();
          void runAction(this, this.hass!, { action: "more-info" }, item.entity);
        }}>
        <span class="metric-name">${item.name ?? entityName(entity, item.entity)}</span>
        ${measurement === null
          ? html`<span class="metric-value missing">${localized(hass, "No data", "Nincs adat")}</span>`
          : html`<span class="metric-value">${formatNumber(hass, measurement, item.decimals ?? 1)}${unit ? html` <span class="metric-unit">${unit}</span>` : nothing}</span>`}
      </button>`;
    })}</div>`;
  }

  private renderBanner(item: LumaBannerConfig) {
    if (!this.hass || !itemIsVisible(this.hass, item)) return nothing;
    const entity = this.hass.states[item.entity];
    const label = item.label || item.name || entityName(entity, item.entity);
    const state = item.state_label || entityState(this.hass, entity, item.state_map);
    const color = item.color || "var(--luma-accent)";
    return html`
      <button
        class="banner interactive"
        style=${`--item-color:${color}`}
        @click=${(event: Event) => {
          event.stopPropagation();
          void runAction(this, this.hass!, item.tap_action, item.entity);
        }}
      >
        <ha-icon icon=${item.icon || entityIcon(entity)}></ha-icon>
        <span class="banner-label">${label}</span>
        <span class="banner-state">${state}</span>
        <span class="banner-action">${item.name || "OPEN"}</span>
      </button>
    `;
  }

  private renderSummary() {
    if (!this.hass || !this.config?.summary_groups?.length) return nothing;
    const languageHass = this.config.language ? { ...this.hass, locale: { ...this.hass.locale, language: this.config.language } } : this.hass;
    const names = (items: string[]) => `${items.slice(0,2).join(", ")}${items.length > 2 ? ` +${items.length - 2}` : ""}`;
    return html`${this.config.summary_groups.map(group => {
      const summary = summarizeHeroGroup(this.hass!.states,group);
      return html`${summary.clear && group.clear_label ? html`<span class="chip summary-part" style="--item-color:var(--secondary-text-color)"><ha-icon icon="mdi:check-circle-outline"></ha-icon><span>${group.clear_label}</span></span>` : nothing}
        ${summary.active.length && group.show_active !== false ? html`<span class="chip summary-part" style="--item-color:var(--warning-color)"><ha-icon icon="mdi:alert-circle-outline"></ha-icon><span>${names(summary.active)} · ${group.active_label || localized(languageHass,"active","aktív")}</span></span>` : nothing}
        ${summary.unavailable.length ? html`<span class="chip summary-part" style="--item-color:var(--warning-color)"><ha-icon icon="mdi:alert-outline"></ha-icon><span>${names(summary.unavailable)} · ${localized(languageHass,"unavailable","nem elérhető")}</span></span>` : nothing}`;
    })}`;
  }

  render() {
    if (!this.hass || !this.config) return nothing;
    const entity = this.config.entity ? this.hass.states[this.config.entity] : undefined;
    const title = this.config.name || entityName(entity, "Luma");
    const subtitle = this.config.subtitle || (this.config.entity ? entity ? entityState(this.hass, entity, this.config.state_map) : this.config.state_map?.unavailable || localized(this.hass,"Unavailable","Nem elérhető") : "");
    const icon = this.config.icon || entityIcon(entity, "mdi:home-outline");
    const accent = this.config.accent_color || "var(--primary-color)";
    const chips = (this.config.chips || []).filter((item) => itemIsVisible(this.hass!, item));
    const banners = (this.config.banners || []).filter((item) => itemIsVisible(this.hass!, item));

    return html`
      <ha-card
        class=${`hero ${this.config.report ? "has-report" : ""} ${this.config.chips_inline ? "chips-inline" : ""} ${this.config.tap_action ? "interactive" : ""}`}
        style=${`--luma-accent:${accent};margin-top:${this.config.top_spacing || 0}px`}
        tabindex=${this.config.tap_action ? "0" : "-1"}
        @click=${() => runAction(this, this.hass!, this.config?.tap_action, this.config?.entity)}
        @keydown=${(event: KeyboardEvent) => {
          if (event.target===event.currentTarget && (event.key === "Enter" || event.key === " ")) {
            event.preventDefault();
            void runAction(this, this.hass!, this.config?.tap_action, this.config?.entity);
          }
        }}
      >
        <div class="top">
          <div class="icon"><ha-icon icon=${icon}></ha-icon></div>
          <h2>${title}</h2>
          <div class="subtitle">${subtitle}</div>
          ${this.config.badge ? this.renderItem(this.config.badge, "badge") : nothing}
        </div>
        ${chips.length || this.config.summary_groups?.length ? html`<div class="chips">${chips.map((item) => this.renderItem(item, "chip"))}${this.renderSummary()}</div>` : nothing}
        ${this.renderMetrics()}
        ${banners.length
          ? html`<div class="banners">${banners.map((item) => this.renderBanner(item))}</div>`
          : nothing}
        ${this.config.report?html`<div class="report" @click=${(e:Event)=>e.stopPropagation()} @keydown=${(e:Event)=>e.stopPropagation()}><luma-daily-report-card .hass=${this.hass} ${ref(node=>{if(node)(node as LumaDailyReportCard).setConfig({type:'custom:luma-daily-report-card',...this.config!.report,presentation:'hero'});})}></luma-daily-report-card></div>`:nothing}
      </ha-card>
    `;
  }
}
