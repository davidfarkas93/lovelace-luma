import { css, html, nothing, svg } from "lit";
import { keyed } from "lit/directives/keyed.js";

export const homeWeatherMotionStyles = css`
  .home-sky { display:block; width:clamp(72px,17cqi,190px); height:auto; flex:none; overflow:visible; color:var(--primary-color); }
  .home-sky .sky-line { fill:none; stroke-linecap:round; stroke-linejoin:round; stroke-width:1.5; }
  .home-sky .horizon { stroke:color-mix(in srgb,var(--luma-muted) 50%,transparent); }
  .home-sky .sky-glow { fill:currentColor; opacity:.2; filter:blur(8px); }
  .home-sky .sun { color:var(--warning-color); }
  .home-sky .moon { color:color-mix(in srgb,var(--primary-color) 45%,var(--primary-text-color)); }
  .home-sky .cloud { color:color-mix(in srgb,var(--primary-text-color) 65%,var(--primary-color)); }
  .home-sky .sun,.home-sky .moon,.home-sky .cloud { animation:home-sky-drift 3.2s ease-in-out infinite alternate both; }
  .home-sky .weather-drop { animation:home-weather-drop 1.08s ease-out infinite both; }
  .home-sky .weather-drop:nth-child(2n) { animation-delay:.31s; }
  .home-sky .weather-drop:nth-child(3n) { animation-delay:.58s; }
  .home-sky :is(.sun,.moon,.cloud,.weather-drop) {
    animation-play-state:var(--home-motion-play-state,running);
  }
  @keyframes home-sky-drift { from { opacity:.65; transform:translate(-17px,3px); } to { opacity:1; transform:none; } }
  @keyframes home-weather-drop { from { opacity:.14; transform:translate(1px,-5px); } 75% { opacity:1; } to { opacity:.62; transform:none; } }
  @container(max-width:420px) {
    .home-sky { width:68px; }
  }
  @media (prefers-reduced-motion:reduce) {
    .home-sky :is(.sun,.moon,.cloud,.weather-drop) {
      animation-duration:var(--home-motion-enabled-duration,0s);
      animation-delay:0s;
      animation-iteration-count:var(--home-motion-enabled-count,1);
    }
  }
`;

export function animatedWeather(condition: string) {
  const sun = condition === "sunny" || condition === "partlycloudy";
  const night = condition === "clear-night";
  const rain = ["rainy", "pouring", "snowy-rainy", "lightning-rainy"].includes(condition);
  const snow = ["snowy", "snowy-rainy", "hail"].includes(condition);
  const cloud = ["partlycloudy", "cloudy", "fog", "lightning", "windy-variant"].includes(condition) || rain || snow;
  const wind = ["windy", "windy-variant", "fog"].includes(condition);
  if (!sun && !night && !cloud && !wind) return nothing;
  return keyed(condition, html`<svg class="home-sky" viewBox="0 0 174 72" aria-hidden="true">
    <g class="sky-line horizon">
      <path d="M5 61h26l10-6 10 5 17-11 13 11h18l12-6 12 6h44"/>
      <path d="M29 61v-9l9-8 9 8v8m-11 1v-5h4v5m87-1v-9l8-7 8 7v9m-10 0v-5h4v5"/>
    </g>
    ${sun ? svg`<g class="sun sky-line" stroke="currentColor">
      <circle class="sky-glow" cx="77" cy="27" r="21" stroke="none"/>
      <circle cx="77" cy="27" r="13" fill="currentColor" fill-opacity=".12"/>
      <path d="M77 8V3m0 43v6M58 27h-6m44 0h6M63 14l-4-4m32 4 4-4M63 40l-4 4m32-4 4 4"/>
    </g>` : nothing}
    ${night ? svg`<g class="moon sky-line" stroke="currentColor">
      <circle class="sky-glow" cx="88" cy="28" r="23" stroke="none"/>
      <path d="M91 11a18 18 0 1 0 15 26A16 16 0 0 1 91 11Z" fill="currentColor" fill-opacity=".12"/>
      <path d="M114 14v8m-4-4h8M56 19v6m-3-3h6m73 6v5m-2.5-2.5h5"/>
    </g>` : nothing}
    ${cloud ? svg`<g class="cloud sky-line" stroke="currentColor">
      <path d="M68 40a9 9 0 0 1 4-17 13 13 0 0 1 25-2 10 10 0 0 1 15 5 7 7 0 0 1 3 14Z" fill="var(--luma-surface)" fill-opacity=".86"/>
      <path d="M113 17h17m-11 5h20" opacity=".45"/>
    </g>` : nothing}
    ${wind ? svg`<path class="cloud sky-line" stroke="currentColor" d="M48 43h38m-29 5h44m-58 5h42m18-8h14c9 0 10-10 4-10"/>` : nothing}
    ${rain || snow ? svg`<g stroke="currentColor" stroke-linecap="round" fill="currentColor">
      ${rain ? svg`<path class="weather-drop" d="m75 44-3 7m24-6-3 7" fill="none"/><path class="weather-drop" d="m86 47-3 6m25-10-3 7" fill="none"/>` : nothing}
      ${snow ? svg`<circle class="weather-drop" cx="78" cy="47" r="1.5"/><circle class="weather-drop" cx="93" cy="52" r="1.5"/><circle class="weather-drop" cx="107" cy="46" r="1.5"/>` : nothing}
    </g>` : nothing}
    ${condition.startsWith("lightning") ? svg`<path class="sun" fill="currentColor" d="M96 40l-8 8h6l-4 7 11-10h-6l3-5Z"/>` : nothing}
  </svg>`);
}
