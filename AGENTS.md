# Luma

Use Node 22 and `npm ci`. Run `npm run docs -- --host 127.0.0.1` for Storybook. Update the relevant story alongside each UI change. Keep Home Assistant state and service calls mocked. Use synthetic household data.

Run `npm run check` for TypeScript, story coverage and behavior checks, then `npm run build` for the card bundle. Use `npm run build:docs` for the static documentation site. Keep dist, storybook-static, tokens and real dashboard exports out of Git.

Preserve saved dashboard configuration and existing card identifiers. Verify the rendered states in Storybook before shipping UI changes. Pages and tagged card releases are separate workflows. Do not publish a release or install into Home Assistant during tests.
