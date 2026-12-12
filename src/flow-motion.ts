import { css, html, svg } from "lit";
import { localized } from "./localize";
import type { HomeAssistant } from "./types";

export const lumaFlowMotionStyles = css`
  .flow-particle { fill: none; stroke: var(--flow-color); stroke-linecap: round; stroke-width: 2px; vector-effect: non-scaling-stroke; stroke-dasharray: 1 19; opacity: .9; animation: luma-flow-packets 5.3s linear infinite; }
  .flow-particle.edge { stroke-width: 1px; stroke-dasharray: 1 24; opacity: .7; animation-duration: 7.4s; animation-delay: -2.7s; }
  .flow-particle.edge.far { animation-duration: 6s; animation-delay: -1.3s; opacity: .55; }
  [data-paused] .flow-particle { animation-play-state: paused; }
  .flow-motion { display: grid; place-items: center; min-width: 44px; min-height: 44px; margin: -7px -8px -7px 0; padding: 0; border: 0; border-radius: 12px; background: transparent; color: var(--luma-muted); }
  .flow-motion:hover { background: color-mix(in srgb, var(--primary-text-color) 9%, transparent); color: var(--primary-text-color); }
  .flow-motion ha-icon { --mdc-icon-size: 19px; }
  @keyframes luma-flow-packets { to { stroke-dashoffset: -100; } }
  @media (prefers-reduced-motion: reduce) {
    .flow-particle, .flow-motion { display: none; animation: none; }
  }
`;

export function flowParticles(path: string) {
  return svg`
    <path class="flow-particle edge" d=${path} pathLength="100" transform="translate(0 -5)"/>
    <path class="flow-particle" d=${path} pathLength="100"/>
    <path class="flow-particle edge far" d=${path} pathLength="100" transform="translate(0 5)"/>`;
}

export function flowMotionToggle(hass: HomeAssistant | undefined, paused: boolean, toggle: () => void) {
  return html`<button class="flow-motion" type="button"
    aria-label=${localized(hass, "Pause flow animation", "Áramlási animáció szüneteltetése")} aria-pressed=${paused}
    title=${paused ? localized(hass, "Resume animation", "Animáció folytatása") : localized(hass, "Pause animation", "Animáció szüneteltetése")}
    @click=${toggle}>
    <ha-icon aria-hidden="true" icon=${paused ? "mdi:play" : "mdi:pause"}></ha-icon>
  </button>`;
}
