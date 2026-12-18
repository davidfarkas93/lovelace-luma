import { css } from "lit";
import { lumaCardTitle } from "./styles";

export const weatherOverviewStyles = css`
  .overview-heading, .chart-heading { display:flex; align-items:center; justify-content:space-between; gap:8px; }
  .overview-heading { margin:0 2px 12px; }
  .overview-heading h1 { margin:0; font-size:clamp(26px,4cqi,36px); letter-spacing:-.043em; line-height:1.15; }
  ha-card.weather-overview {
    display:block; padding:20px 23px 13px; border-radius:var(--luma-radius-card);
    background:linear-gradient(145deg,color-mix(in srgb,var(--primary-color) 7%,var(--luma-surface)),var(--luma-surface) 70%);
  }
  .overview-now { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); align-items:center; min-height:152px; gap:10px; }
  .overview-temperature { font-size:clamp(45px,7cqi,68px); font-weight:650; letter-spacing:-.055em; line-height:1; white-space:nowrap; }
  .overview-temperature small { margin-inline-start:5px; font-size:.45em; letter-spacing:0; color:var(--luma-muted); }
  .overview-condition { margin-top:7px; font-size:18px; font-weight:650; }
  .overview-feels { margin-top:4px; color:var(--luma-muted); font-size:13px; }
  .overview-sky { justify-self:end; width:min(380px,100%); display:grid; place-items:center; color:var(--tone); }
  .overview-sky .home-sky { width:100%; max-width:380px; }
  .overview-sky > ha-icon { --mdc-icon-size:58px; }
  .overview-stats { display:flex; flex-wrap:wrap; align-items:center; gap:2px 15px; margin:9px 0 12px; }
  .overview-stats > span { display:inline-flex; align-items:center; gap:5px; min-height:25px; color:var(--luma-muted); font-size:12px; }
  .overview-stats strong { color:var(--primary-text-color); font-weight:660; }
  .overview-stats ha-icon, .quiet-action ha-icon, .forecast-outlook ha-icon { --mdc-icon-size:16px; }
  .quiet-action, .chart-heading button { font:inherit; border:0; background:none; cursor:pointer; }
  .quiet-action { display:inline-flex; align-items:center; gap:6px; min-height:44px; padding:4px 8px; border-radius:10px; color:var(--primary-color); font-size:13px; font-weight:650; }
  .quiet-action:hover { background:color-mix(in srgb,var(--primary-color) 10%,transparent); }
  .overview-stats button { margin-inline-start:auto; }
  .overview-hourly { border-top:1px solid var(--luma-border); padding-top:8px; }
  .chart-heading { flex-wrap:wrap; }
  .chart-heading h2 { ${lumaCardTitle} margin:0; }
  .chart-controls { display:flex; gap:3px; margin-inline-start:auto; }
  .chart-heading button { min-height:44px; padding:6px 8px; border-radius:10px; color:var(--luma-muted); font-size:12px; font-weight:650; }
  .chart-heading button[aria-pressed=true] { color:var(--primary-color); background:color-mix(in srgb,var(--primary-color) 12%,transparent); }
  .forecast-outlook { display:flex; align-items:center; gap:6px; min-height:24px; margin:3px 0 6px; color:var(--luma-muted); font-size:12px; }
  .forecast-outlook ha-icon { color:var(--primary-color); }
  .forecast-chart { display:grid; grid-template-columns:34px minmax(0,1fr); margin-top:7px; }
  .chart-axis, .chart-plot { position:relative; height:122px; }
  .chart-axis span { position:absolute; inset-inline-start:0; top:var(--y); transform:translateY(-50%); color:var(--luma-muted); font-size:10px; }
  .chart-plot { touch-action:pan-y; }
  .chart-plot > svg { position:absolute; inset:0; width:100%; height:100%; overflow:visible; pointer-events:none; }
  .chart-grid, .chart-selection, .chart-line { vector-effect:non-scaling-stroke; }
  .chart-grid { stroke:var(--luma-border); }
  .chart-selection { stroke:var(--primary-color); stroke-dasharray:3 3; opacity:.55; }
  .chart-line { fill:none; stroke:var(--primary-color); stroke-width:2.4; stroke-linecap:round; stroke-linejoin:round; }
  .chart-area { fill:var(--primary-color); opacity:.12; }
  .chart-bar { fill:var(--primary-color); opacity:.55; }
  .chart-bar.current { opacity:1; }
  .chart-point { position:absolute; left:var(--x); top:var(--y); width:10px; height:10px; border:2px solid var(--primary-color); border-radius:50%; background:var(--luma-surface); transform:translate(-50%,-50%); pointer-events:none; }
  .chart-scrub { position:absolute; inset:0; width:100%; height:100%; margin:0; opacity:0; cursor:ew-resize; }
  .chart-plot:has(.chart-scrub:focus-visible) { outline:2px solid var(--primary-color); outline-offset:2px; border-radius:4px; }
  .chart-ticks { grid-column:2; display:flex; justify-content:space-between; gap:3px; margin-top:5px; color:var(--luma-muted); font-size:10px; }
  .hour-readout, .missing-chart { margin:8px 0 0; min-height:24px; color:var(--luma-muted); font-size:12px; }
  .hour-readout strong { color:var(--primary-text-color); }
  @container(max-width:620px) {
    ha-card.weather-overview { padding:13px 13px 9px; }
    .overview-now { min-height:125px; }
    .overview-stats { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:0 6px; }
    .overview-stats button { justify-self:end; }
    .chart-axis, .chart-plot { height:106px; }
    .forecast-chart { grid-template-columns:28px minmax(0,1fr); }
    .chart-ticks span:nth-child(even) { display:none; }
  }
`;
