import { css } from "lit";
import { lumaCardTitle } from "../styles";

export const lumaPolicyStyles = css`
    :host { container-type: inline-size; min-width: 0; }
    .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--luma-dashboard-gap); align-items: stretch; }
    .effective { grid-column: 1 / -1; --tone: var(--primary-color); }
    .card { padding: var(--luma-dashboard-card-padding); min-width: 0; }
    .card-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 26px; }
    h2 { ${lumaCardTitle} margin: 0; display: flex; align-items: center; gap: 9px; font-size: var(--luma-text-sm); }
    h2 ha-icon { color: var(--primary-color); --mdc-icon-size: 18px; }
    .badge { display: inline-flex; align-items: center; gap: 6px; flex: none; font-size: var(--luma-text-sm); font-weight: var(--luma-weight-strong); min-height: 26px; color: var(--badge-tone, var(--luma-muted)); border-radius: 99px; padding: 4px 9px; background: color-mix(in srgb, currentColor 11%, transparent); }
    .badge::before { content: ""; width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
    .winter, .modified { --badge-tone: var(--warning-color); }
    .clean { --badge-tone: var(--success-color); }
    .quick-facts { margin: 19px 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .fact { min-width: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 8px; padding-inline: 20px; }
    .fact:first-child { padding-inline-start: 0; }
    .fact + .fact { border-inline-start: 1px solid var(--luma-border); }
    .fact dt { font-size: var(--luma-text-sm); font-weight: var(--luma-weight-strong); color: var(--luma-muted); }
    .fact dd { font-size: clamp(22px, 3.2vw, 32px); margin: 0; font-weight: var(--luma-weight-title); font-variant-numeric: tabular-nums; letter-spacing: -.042em; }
    .fact small { color: var(--luma-muted); font-size: .56em; margin-left: .25em; font-weight: var(--luma-weight-strong); letter-spacing: 0; }
    .card-tail { border-top: 1px solid var(--luma-border); display: flex; gap: 12px; align-items: center; justify-content: space-between; padding-top: 11px; }
    p { margin: 0; }
    .note { color: var(--luma-muted); font-size: 13px; line-height: 1.45; }
    .inline-link { padding: 8px 10px; border: 0; min-height: 44px; margin-inline-end: -10px; display: inline-flex; align-items: center; justify-content: flex-end; gap: 6px; color: var(--primary-color); background: none; text-align: end; font-size: var(--luma-text-sm); font-weight: var(--luma-weight-strong); }
    .inline-link ha-icon { --mdc-icon-size: 16px; }
    .status-card { display: flex; flex-direction: column; }
    .status-card .card-tail { margin-top: auto; }
    .overrides { padding-block: 9px 14px; }
    .empty-status { display: flex; gap: 10px; align-items: flex-start; padding: 12px 0; }
    .empty-status ha-icon { --mdc-icon-size: 19px; color: var(--status-tone, var(--success-color)); }
    .empty-status strong, .entry-title { font-size: 14px; font-weight: var(--luma-weight-strong); }
    .empty-status .note { margin-top: 4px; }
    dl { margin: 0; }
    .override, .detail-row { display: flex; gap: 12px; align-items: baseline; justify-content: space-between; padding: 11px 0; }
    .override + .override, .detail-row + .detail-row { border-top: 1px solid var(--luma-border); }
    .override dd, .detail-row dd { margin: 0; text-align: end; max-width: 52%; }
    .override dt small { display: block; margin-top: 4px; font-size: var(--luma-text-sm); color: var(--luma-muted); }
    .override dd { font-weight: var(--luma-weight-title); color: var(--warning-color); }
    .body-value { font-size: 14px; font-weight: var(--luma-weight-title); font-variant-numeric: tabular-nums; }
    .editor-card .card-head { margin-bottom: 8px; }
    .group-entry { display: grid; grid-template-columns: 24px minmax(0, 1fr) 16px; gap: 10px; align-items: center; width: calc(100% + 24px); margin-inline: -12px; min-height: 54px; text-align: start; border: 0; background: transparent; padding: 8px 12px; }
    .group-container + .group-container { border-top: 1px solid var(--luma-border); }
    .group-entry > ha-icon:first-child { --mdc-icon-size: 19px; color: var(--primary-color); }
    .group-entry > ha-icon:last-child { --mdc-icon-size: 16px; color: var(--luma-muted); }
    .group-entry small { display: block; margin-top: 2px; color: var(--luma-muted); line-height: 1.4; font-size: 12px; }
    .secondary, .primary-action { min-height: 44px; display: inline-flex; justify-content: center; align-items: center; gap: 6px; padding: 7px 12px; border: 1px solid var(--luma-border); border-radius: 12px; font-size: var(--luma-text-sm); font-weight: var(--luma-weight-strong); background: var(--luma-control-surface); }
    .secondary ha-icon { --mdc-icon-size: 16px; }
    .primary-action { color: var(--primary-color); background: color-mix(in srgb, var(--primary-color) 14%, transparent); }
    .danger { color: var(--error-color); background: color-mix(in srgb, var(--error-color) 14%, transparent); }
    .confirmation { display: grid; justify-items: start; gap: 8px; }
    .confirmation-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    legend, .sheet-title { padding: 0; ${lumaCardTitle} font-size: var(--luma-text-sm); margin-bottom: 4px; }
    fieldset { border: 0; padding: 0; margin: 0 0 18px; min-inline-size: 0; }
    .field { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: center; min-height: 58px; border-bottom: 1px solid var(--luma-border); font-size: 14px; }
    .field label { padding-block: 6px; min-width: 0; font-weight: var(--luma-weight-medium); }
    .field label small { display: block; margin-top: 4px; color: var(--luma-muted); font-size: var(--luma-text-sm); font-weight: 400; }
    .field input[type="number"] { width: 85px; min-height: 40px; padding: 6px 6px 6px 9px; background: var(--luma-control-surface); color: inherit; border: 1px solid var(--luma-control-border); border-radius: 10px; font: inherit; }
    .field input[type="checkbox"] { width: 24px; height: 24px; accent-color: var(--primary-color); margin: 8px; }
    .field-control { font-size: var(--luma-text-sm); color: var(--luma-muted); display: flex; align-items: center; gap: 6px; }
    .sheet-actions { display: flex; align-items: center; justify-content: end; gap: 8px; margin-top: 12px; }
    .error { color: var(--error-color); padding-block: 8px; font-size: 13px; }
    .saved { color: var(--success-color); }
    .feedback { margin-top: 8px; }
    .override dd { overflow-wrap: anywhere; }
    .facts-empty { padding-block: 15px; }
    @container (max-width: 630px) {
      .grid { grid-template-columns: minmax(0, 1fr); }
      .quick-facts { margin: 17px 0; }
      .fact { padding-inline: 10px; gap: 7px; }
      .fact:last-child { padding-inline-end: 0; }
      .fact dd { font-size: 24px; }
      .card-tail { align-items: start; }
      .inline-link { text-align: right; }
    }
    @container (max-width: 599px) {
      .grid { gap: var(--luma-dashboard-mobile-gap); }
    }
    @container (max-width: 360px) {
      .fact { padding-inline: 6px; }
      .fact dd { font-size: 20px; }
    }
  `;
