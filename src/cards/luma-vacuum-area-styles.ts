import { css } from "lit";
import { lumaCardTitle } from "../styles";

export const lumaVacuumAreaStyles = css`
    :host { container-type: inline-size; min-width: 0; }
    ha-card { padding: var(--luma-dashboard-card-padding); --tone: var(--primary-color); }
    header { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
    h2 { ${lumaCardTitle} margin: 0; display: flex; align-items: center; gap: 8px; font-size: var(--luma-text-sm); }
    /* The native ha-icon wraps an inline ha-svg-icon. Center the inner box independently of text metrics. */
    ha-icon {
      --mdc-icon-size: 19px;
      display: grid;
      place-items: center;
      inline-size: var(--mdc-icon-size);
      block-size: var(--mdc-icon-size);
      flex: none;
    }
    h2 ha-icon { color: var(--primary-color); }
    .choices { margin-block: 13px 10px; display: grid; grid-template-columns: repeat(var(--columns), minmax(0, 1fr)); gap: 5px 12px; }
    .room { display: grid; grid-template-columns: 21px minmax(0,1fr) 21px; gap: 10px; align-items: center; min-height: 53px; width: 100%; padding: 8px 12px; text-align: start; border: 0; border-radius: var(--luma-radius-control); background: transparent; }
    .room ha-icon { color: var(--luma-muted); }
    .room-name { font-size: var(--luma-text-md); font-weight: var(--luma-weight-strong); overflow-wrap: anywhere; }
    .mark { box-sizing: border-box; width: 21px; height: 21px; border: 1.5px solid var(--luma-control-border); border-radius: 50%; display: grid; place-items: center; }
    .room[aria-pressed="true"] { background: color-mix(in srgb,var(--primary-color) 13%,transparent); }
    .room:not(:disabled)[aria-pressed="true"]:hover { background: color-mix(in srgb,var(--primary-color) 20%,transparent); }
    .room[aria-pressed="true"] > ha-icon { color: var(--primary-color); }
    .room[aria-pressed="true"] .mark { border-color: transparent; background: var(--primary-color); }
    .mark ha-icon { --mdc-icon-size: 15px; color: var(--primary-background-color); }
    .clear { padding: 6px 9px; margin: -7px -9px -7px 0; min-height: 44px; border: 0; text-align: end; color: var(--luma-muted); background: none; font-size: var(--luma-text-sm); }
    .mode-picker { display: flex; flex-wrap: wrap; align-items: center; gap: 7px 15px; padding-block: 9px 13px; border-top: 1px solid var(--luma-border); }
    .mode-label { color: var(--luma-muted); font-weight: var(--luma-weight-strong); font-size: var(--luma-text-sm); }
    .modes { display: flex; flex-wrap: wrap; gap: 4px; }
    .mode { min-height: 44px; border: 0; color: var(--luma-muted); background: transparent; padding: 6px 12px; font-size: var(--luma-text-sm); font-weight: var(--luma-weight-strong); }
    .mode[aria-pressed="true"] { color: var(--primary-text-color); background: color-mix(in srgb, var(--primary-color) 17%, transparent); }
    .mode:not(:disabled)[aria-pressed="true"]:hover { background: color-mix(in srgb, var(--primary-color) 24%, transparent); }
    .footer { border-top: 1px solid var(--luma-border); display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 10px 14px; align-items: center; padding-top: 12px; }
    .summary { margin: 0; font-size: var(--luma-text-sm); line-height: 1.45; color: var(--luma-muted); overflow-wrap: anywhere; }
    .summary strong { font-size: var(--luma-text-md); color: var(--primary-text-color); display: block; margin-bottom: 3px; }
    .confirmation-mode { display: block; }
    .confirmation-readings { display: flex; flex-wrap: wrap; gap: 6px 20px; margin: 8px 0 0; }
    .confirmation-readings > div { display: flex; flex-wrap: wrap; column-gap: 6px; align-items: baseline; }
    .confirmation-readings dd { margin: 0; color: var(--primary-text-color); font-weight: var(--luma-weight-strong); }
    .settings-note { display: block; margin-top: 5px; }
    .actions { display: flex; flex-wrap: wrap; gap: 8px; justify-content: end; }
    .start, .cancel { display: inline-flex; gap: 8px; align-items: center; justify-content: center; min-height: 44px; padding: 8px 13px; line-height: 1.25; text-align: center; border: 0; border-radius: var(--luma-radius-control); font-weight: var(--luma-weight-strong); font-size: var(--luma-text-sm); }
    .start { color: var(--primary-background-color); background: var(--primary-color); }
    .start:not(:disabled):hover { filter: brightness(1.13); }
    .start:disabled { background: var(--luma-control-surface); color: var(--luma-muted); opacity: .8; }
    .cancel { background: var(--luma-control-surface); }
    .start-content { display: inline-flex; gap: 8px; align-items: center; justify-content: center; translate: 0 -.5px; }
    .start-content ha-icon { --mdc-icon-size: 18px; }
    /* Trim empty space from the 24-unit MDI viewboxes so the visible glyphs center with the label. */
    .start-content ha-icon[icon="mdi:play"] { margin-left: -6px; margin-right: -3.75px; }
    .start-content ha-icon[icon="mdi:check"] { margin-left: -2.625px; margin-right: -2.25px; }
    .success { color: var(--success-color); }
    .error { color: var(--error-color); }
    @container (max-width: 820px) {
      .choices { grid-template-columns: repeat(2,minmax(0,1fr)); }
    }
    @container (max-width: 599px) {
      .choices { gap: 4px; margin-block: 8px; }
      .room { grid-template-columns: 18px minmax(0,1fr) 19px; gap: 7px; min-height: 47px; padding: 8px 10px; }
      .mark { width: 19px; height: 19px; }
      .mode-picker { display: grid; }
      .modes { display: grid; grid-template-columns: repeat(var(--mode-columns), minmax(0, 1fr)); }
      .mode { padding-inline: 5px; }
      .footer { grid-template-columns: 1fr; }
      .actions { justify-content: stretch; }
      .start { flex: 1; }
    }
  `;
