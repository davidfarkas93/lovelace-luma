import { css } from "lit";
import { lumaCardTitle } from "../styles";

export const lumaEvSolarIntelligenceStyles = css`
    luma-history-card { --luma-history-padding-inline: var(--luma-dashboard-card-padding); }
    :host { container-type: inline-size; min-width: 0; }
    .content { display: grid; gap: var(--luma-dashboard-gap); }
    .content > luma-bottom-sheet { position: absolute; }
    @container (max-width: 599px) { .content { gap: var(--luma-dashboard-mobile-gap); } }
    .today { --tone: var(--warning-color); padding: var(--luma-dashboard-card-padding); }
    .section-title { ${lumaCardTitle} margin: 0; display: flex; align-items: center; gap: 8px; font-size: 12px; }
    .section-title ha-icon { color: var(--warning-color); --mdc-icon-size: 18px; }
    .today[data-tone="ready"] { --tone: var(--success-color); }
    .today[data-tone="closed"], .today[data-tone="missing"] { --tone: var(--primary-color); }
    .today[data-tone="closed"] .window-band { opacity: .6; }
    .today[data-tone="closed"] .status { color: var(--luma-muted); }
    .today[data-tone="missing"] .status { color: var(--error-color); }
    .decision { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 10px 24px; }
    .decision h3 { margin: 9px 0 5px; font-size: clamp(22px, 3.2vw, 32px); line-height: 1.15; letter-spacing: -.035em; }
    .decision p { margin: 0; max-width: 63ch; font-size: 14px; color: var(--luma-muted); line-height: 1.5; text-wrap: pretty; }
    .status { color: var(--tone); border: 0; background: color-mix(in srgb, currentColor 12%, transparent); display: inline-flex; gap: 7px; align-items: center; padding: 5px 9px; font-size: 12px; font-weight: var(--luma-weight-strong); min-height: 26px; border-radius: 99px; white-space: nowrap; }
    .dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; flex: none; }
    .timeline-section { margin-top: 21px; border-top: 1px solid var(--luma-border); padding-top: 17px; }
    .timeline-head { display: flex; align-items: baseline; justify-content: space-between; gap: 13px; flex-wrap: wrap; }
    .timeline-head strong { font-size: 15px; font-weight: var(--luma-weight-title); }
    .timeline-head span { color: var(--luma-muted); font-size: 12px; }
    .timeline { margin: 26px 0 14px; }
    .rail { position: relative; margin: 0 8px; height: 16px; border-radius: 99px; background: color-mix(in srgb, var(--primary-text-color) 7%, transparent); }
    .window-band { position: absolute; inset-block: 0; inset-inline-start: var(--start); width: var(--duration); border-radius: 99px; background: linear-gradient(90deg, var(--warning-color), color-mix(in srgb, var(--warning-color) 76%, var(--primary-text-color))); box-shadow: 0 0 18px 0 color-mix(in srgb, var(--warning-color) 25%, transparent); }
    .today[data-tone="ready"] .window-band { background: linear-gradient(90deg, var(--warning-color), var(--success-color)); box-shadow: 0 0 20px color-mix(in srgb, var(--success-color) 25%, transparent); }
    .marker { position: absolute; left: var(--now); top: -4px; bottom: -5px; width: 2px; border-radius: 2px; background: var(--primary-text-color); }
    .marker span { position: absolute; bottom: calc(100% + 3px); left: 50%; transform: translateX(-50%); color: var(--primary-text-color); min-width: max-content; font-size: 11px; font-weight: var(--luma-weight-strong); }
    .ticks { display: flex; justify-content: space-between; margin-block-start: 8px; color: var(--luma-muted); font-size: 11px; font-variant-numeric: tabular-nums; }
    .facts { margin: 0; padding-top: 14px; border-top: 1px solid var(--luma-border); display: grid; grid-template-columns: 1fr 1fr 1fr; }
    .facts div { min-width: 0; display: flex; justify-content: space-between; flex-direction: column; gap: 7px; padding: 0 16px; }
    .facts div:first-child { padding-left: 0; }
    .facts div + div { border-left: 1px solid var(--luma-border); }
    dt { color: var(--luma-muted); font-size: 12px; font-weight: var(--luma-weight-medium); }
    dd { margin: 0; font-size: clamp(19px, 2.6vw, 26px); font-weight: var(--luma-weight-title); letter-spacing: -.03em; font-variant-numeric: tabular-nums; }
    dd small { font-size: .58em; letter-spacing: 0; color: var(--luma-muted); }
    .technical { padding: 4px calc(var(--luma-dashboard-card-padding) - 12px); }
    .technical button { display: grid; grid-template-columns: 24px minmax(0, 1fr) 16px; align-items: center; gap: 10px; width: 100%; min-height: 58px; border: 0; text-align: start; background: transparent; padding: 8px 12px; }
    .technical button > ha-icon:first-child { --mdc-icon-size: 23px; color: var(--primary-color); }
    .technical button > ha-icon:last-child { --mdc-icon-size: 17px; color: var(--luma-muted); }
    .technical strong { font-size: 14px; }
    .technical small { display: block; margin-top: 3px; font-size: 12px; color: var(--luma-muted); }
    .filters { display: flex; gap: 4px; flex-wrap: wrap; margin-bottom: 8px; }
    .filters button { padding: 4px 11px; min-height: 40px; border: 0; border-radius: var(--luma-radius-control); background: none; font-size: 13px; font-weight: 650; color: var(--luma-muted); }
    .filters button[aria-pressed="true"] { background: color-mix(in srgb, var(--primary-color) 14%, transparent); color: var(--primary-color); }
    .diagnostic-rows { margin: 0; }
    .diagnostic-reading { background: transparent; border: 0; width: 100%; color: inherit; text-align: start;
      border-radius: 0; padding: 0; }
    .diagnostic-rows div, .diagnostic-reading { display: flex; justify-content: space-between; gap: 14px; min-height: 44px; align-items: center; padding: 8px 12px; border-top: 1px solid var(--luma-border); }
    .diagnostic-label, .diagnostic-value { font-size: 14px; letter-spacing: 0; }
    .diagnostic-value { max-width: 55%; text-align: end; overflow-wrap: anywhere; font-weight: var(--luma-weight-strong); }
    .no-window { display: grid; min-height: 70px; align-items: center; color: var(--luma-muted); font-size: 13px; }
    @container (max-width: 630px) {
      .decision { gap: 10px; }
      .decision .copy { grid-column: 1 / -1; grid-row: 2; }
      .decision h3 { margin-top: 0; }
      .timeline-section { margin-top: 16px; padding-top: 13px; }
      .timeline-head { gap: 4px 10px; }
      .timeline-head strong { font-size: 14px; }
      .facts div { padding: 0 9px; }
      .facts div:last-child { padding-right: 0; }
    }
  `;
