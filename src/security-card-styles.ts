import { css, html, nothing } from "lit";

export const securityCardStyles = css`
  ha-card.security-card {
    display: grid;
    box-sizing: border-box;
    align-content: start;
    gap: 12px;
    padding: 16px;
    border: 1px solid var(--luma-border);
    border-radius: var(--luma-radius-card);
    background: linear-gradient(145deg, color-mix(in srgb,var(--primary-color) 7%,var(--luma-surface)),var(--luma-surface) 80%);
    box-shadow: var(--luma-shadow);
  }

  .security-card-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 28px;
    min-width: 0;
  }

  .security-card-heading h2, .security-card-heading button {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    margin: 0;
    font-size: 16px;
    line-height: 1.25;
    font-weight: var(--luma-weight-title);
  }

  .security-card-heading button { padding:0; border:0; color:inherit; background:none; }

  .security-card-heading h2 ha-icon {
    flex: none;
    color: var(--primary-color);
    --mdc-icon-size: 19px;
  }

  .security-card-heading .aside {
    color: var(--luma-muted);
    font-size: var(--luma-text-sm);
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }

  .security-card .security-control {
    min-height: 44px;
    font-size: var(--luma-text-sm);
    line-height: 1.35;
  }

  @container (max-width: 385px) {
    ha-card.security-card { gap: 10px; padding: 12px; }
  }
`;

export function securityCardHeading(title: string, icon: string, aside?: string, action?: () => void) {
  const contents = html`<ha-icon icon=${icon} aria-hidden="true"></ha-icon>${title}`;
  return html`<header class="security-card-heading">
    <h2>${action ? html`<button type="button" class="interactive" @click=${action}>${contents}</button>` : contents}</h2>
    ${aside ? html`<span class="aside">${aside}</span>` : nothing}
  </header>`;
}
