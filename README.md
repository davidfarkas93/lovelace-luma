# Luma

### Daily summaries inside the hero (0.57)

`custom:luma-hero-card` accepts an optional `report` object using the existing
report scope (`policy`, `energy_profile`, `heating_profile` or `nas_profile`),
`title`, `due_time` and `household_path`. The separate saved headline appears as part of the hero after a subtle divider.
The hero contains only the short previous-day finding and Details. Report date,
completion/attempt time and data-quality information remain in the detail sheet. The Details entry opens the same shared report sheet as the
standalone card; it never follows the hero's navigation or runs AI/device actions.
The report has no separate background, border, card title icon or duplicated row.
Failure, missing runs, private access restrictions, stale data and prior successful
results retain the existing semantics and account/scope isolation. The hero's live
accent and status remain independent of yesterday's report. Standalone cards remain
supported; remove the old standalone instance when adopting an embedded report.

```yaml
type: custom:luma-hero-card
name: Energy
icon: mdi:lightning-bolt
report:
  energy_profile: home
  title: Yesterday’s energy balance
  due_time: '08:00'
```

### Previous-day reports

Luma 0.50 + Home Insights 0.4 provides `custom:luma-daily-report-card` with `policy`
set to the existing backend-bound attention policy name. Optional `title`, `due_time`
(default `08:00`) and `household_path` are runtime presentation settings. The time
must match the native morning automation. No source IDs or topology are baked in.

The card is a compact, tappable previous-day summary: report date, the first
complete sentence of the saved narrative and its completion time. Measurements,
coverage percentages and technical disclosures live in the shared bottom sheet.
A visible data-quality qualifier accompanies partial/minor-gap observations;
known backend partial-data disclaimers stay in the full report while the preview
uses the daily finding alongside that explicit qualifier;
failed, missed, waiting and unavailable states replace the current summary explicitly.
An earlier successful result appears only in its separately dated disclosure.
Opening the report never runs AI or controls a device.

Luma **0.54** uses this presentation for all three scopes, with keyboard opening,
focus return, Escape, backdrop and swipe dismissal through the shared sheet shell.
Account/scope changes close the sheet and clear private cached detail content.
The complete narrative, source metrics/More Info, supporting observations and checks
remain available inside. Report access follows the backend's administrator-only
private journal permission model. Place the card near its topic page's heading;
no default/main dashboard placement is installed by the component itself.

Luma **0.51** with Home Insights **0.5** also supports `energy_profile` instead of
`policy`. The backend profile explicitly maps cumulative solar/import/export/EV
statistics and comparison thresholds. The same card renders four measured kWh
totals, a short prior-day interpretation and expandable per-source hourly coverage,
previous-day medians and differences. Verified zero and missing data remain distinct.
The report scope is independent of attention policies; there is no browser-side
energy calculation, AI invocation or device control. Tapping a measured total opens
the source entity's More Info. Scope/connection changes discard private cached data.

Luma **0.53** with Home Insights **0.7** distinguishes raw short heating burns
from rapid restart sequences. The heating card shows ignitions, runtime, median
burn length and rapid sequences; details include pauses, start intervals, recorded
flow/return/target values and their timestamps. Approved warm-operation context is
visible and never hides rapid restart evidence. Brief observation gaps appear as
an explicit data-quality note with neutral styling, preserving `≥` totals. Larger
or interrupted observation remains insufficient; a previous success cannot hide
an unsuccessful current run. No boiler controls are attached to a report.

Luma **0.55 + Home Insights 0.8** adds `nas_profile` as the fourth mutually exclusive
report selector. The compact NAS summary opens measured array/parity state, disk
maximum temperatures and sustained review thresholds, UPS battery intervals and
coverage in the existing sheet. Unknown measurements stay unknown; a running parity
check is not a fault, and battery operation does not prove a grid outage. Report
cards never invoke AI or perform NAS operations. Rejected AI responses have a
separate administrator-only diagnostic disclosure with a reason and escaped,
bounded response preview; they are never published as the current narrative.

NAS reports also retain a notification timeline, including errors followed by later
clearance or parity-sync activity. An explicitly separate **Since midnight** section
shows overnight events saved at report generation, with its own timestamps; it is
not live status and cannot rewrite yesterday. A compact warning in the card footer
surfaces overnight NAS alerts. A running sync or disappearing entity never implies
restored parity protection.

### Home Insights attention backend

Luma 0.48 can consume authoritative rows from Home Insights 0.2. Import the v1
policy into the integration using `home_insights.set_attention_policy`, then bind
the existing named policy to it:

```js
window.lumaAttentionPolicies.home = {
  version: 1, revision: "Backend binding", rules: [],
  backend: { policy_id: "home", health_entity: "sensor.example_journal_status" }
};
window.dispatchEvent(new Event("luma-attention-policy-changed"));
```

`health_entity` is optional; its `event_count` invalidates the shared snapshot promptly.
Otherwise the client polls every 15 seconds. The server's policy owns conditions
and presentation metadata; the client only groups/renders rows and performs confirmed
user actions. Existing card `attention_policy`/`policy` references stay the same.
Keep the household binding locally too when its editor must remain usable before the
first backend read. A backend-bound policy never falls back to browser evaluation:
loading, errors and expired observations are visible. If the first read reports
that the observer is unavailable, the client stays in the checking state for
one retry. Private cache data is reset between HA connections and locales.
Standalone browser policies remain supported.

Luma **0.49 + Home Insights 0.3** adds durable handling inside the existing detail
surface: report a user-performed fix, add a plain-text note and read
paged episode history. Source observations remain authoritative; these metadata
operations never close a fault or install an update. Group handling is atomic,
revision-checked and audited per member. Lost responses retry the same request ID.
Read-only entity access permits history; handling additionally requires control
permission, and native non-entity channels require an administrator.

Backend episode snoozes replace the short legacy helper for these clients. A new
episode gets fresh handling state; critical/non-dismissible rows cannot be snoozed.
Snoozed alerts are hidden from the main hero and default active list, and remain
accessible through the explicit Snoozed filter. Backend unsnooze overrides obsolete
legacy helper state. The available handling actions are fix claims and notes; use
Snooze to temporarily hide eligible alerts. Mark as read and its separate status
have been removed; existing read receipts remain in episode history. No implicit
read receipt is written when opening an item. Desktop attention chips share sibling chip sizing.
Standalone policies retain their existing helper behavior. Refresh all open clients
after upgrading: pre-0.49 clients do not understand backend-owned snooze metadata.
Notes are not automatic exceptions; approved conditional household knowledge stays
in its separate editor. Update installation still uses the existing confirmed controls.

[![Validate](https://github.com/davidfarkas93/lovelace-luma/actions/workflows/validate.yml/badge.svg)](https://github.com/davidfarkas93/lovelace-luma/actions/workflows/validate.yml)
[![HACS](https://img.shields.io/badge/HACS-Custom-41BDF5.svg?logo=home-assistant-community-store)](https://hacs.xyz/)
[![Release](https://img.shields.io/github/v/release/davidfarkas93/lovelace-luma?display_name=tag&sort=semver)](https://github.com/davidfarkas93/lovelace-luma/releases/latest)
[![Storybook](https://img.shields.io/badge/Storybook-Explore-FF4785?logo=storybook&logoColor=white)](https://davidfarkas93.github.io/lovelace-luma/)
[![License](https://img.shields.io/github/license/davidfarkas93/lovelace-luma)](LICENSE)

A polished, context-aware Lovelace card suite for Home Assistant.

![Luma home hero](docs/luma-home-hero.svg)

**[Explore every card in the interactive component catalogue](https://davidfarkas93.github.io/lovelace-luma/)** — including responsive viewports, working actions, live-style mock data, and a production-scale home hero pattern.

Luma replaces deeply nested `button-card` and `card-mod` configurations with
small, reusable web components. It shares one responsive visual language across
heroes, room summaries, controls, live status, tabs, and Material-inspired
bottom sheets while keeping actions and entity selection configurable at runtime.

Built-in interface copy follows Home Assistant's active language. English is
the fallback locale and Hungarian is included; explicit labels supplied in a
card configuration always take precedence over the built-in translation. The
interactive catalogue has a locale switcher in its toolbar, so every component
can be reviewed in either language without changing Home Assistant.

The EV Solar readiness card places the learned useful window on a full-day
timeline with a live “now” marker, elapsed-window fill, start/end labels,
remaining useful time, and estimated Solar energy. Set `show_reason: false` on
a glanceable household-facing view to replace the backend's technical reason
with a localized plain-language summary; the detailed backend reason remains
the default.

## Cards

The EV overview emphasizes actual charging power and the PV/grid mix. Set its
optional `stop_entity` to an HA button entity for an inline, confirmed stop action.
When using that stop control, set `hide_stop: true` on the EV control card to avoid
duplicating it; other installations retain the control card's stop button by default.
The control card edits power directly in kW, converts W-backed number entities on
submission, and honors their limits and step. The mode selector adapts to its
container width and keeps the selected mode explanation visible. All three EV
cards accept optional `language: hu` or `language: en`; otherwise they follow HA.

For a household charging page, use `display: simple` on the EV overview and
EV control cards and supply the OCPP `charger_status_entity` to both. The
overview leads with the connector or charging state and shows automatic mode
in a single row. The charger-to-car illustration identifies a disconnected
or connected cable. While fresh measurements show active charging, it
displays the measured power and animates the cable. The motion can be paused
and honors the system's reduced-motion preference. In Solar mode that row also shows today's outlook from the
controller's readiness reading, including the upcoming window when available.
An optional `mode_details_hash` opens a popup containing the
mode selector with `display: plain`. The control card shows the saved limit
and duration, then the confirmed one-time action. Editing those settings is a
disclosure. Supply `ocpp_connected_entity` to the control as well to disable
starting while the charger is disconnected. An optional `details_path` adds
a link to the detailed charging view below the simple controls.

Use `display: details` on the EV overview for a fixed set of readings in a
detailed dashboard. Supply `session_energy` with `total_entity`, `pv_entity`,
and `grid_entity`. These sensors report the current session in Wh, kWh, or MWh.
Current power and session energy have their own fields, which stay in place
while a reading is unavailable. The card participates in grid row alignment
with `match_row_height: true`.

The session browser, period statistics and energy mix also accept `language` and
adapt to their container width, including desktop half-columns. Session history
supports `completed_only: true` to keep an active charge out of the completed
history list. Set `display: dashboard` on the session browser for a compact
layout with flat session readings in an aligned dashboard row. Gray segments have an explicit **Unclassified** value and explanation:
measured energy for which no reliable source attribution exists. Energy-mix shares
use the measured total (when supplied) rather than normalizing missing energy away;
missing source measurements display a dash. Period and session cards use the same
gray-segment convention. `Remote` stop reasons are labelled remote stops because
the OCPP value alone does not identify who sent the command.

| Card | Purpose |
| --- | --- |
| `custom:luma-home-hero-card` | Weather-aware home hero, dynamic greeting, incidents, acknowledgements, alarm, waste and irrigation context |
| `custom:luma-hero-card` | General-purpose responsive hero with chips, badge and banners |
| `custom:luma-heading-card` | Compact section heading with optional navigation/action affordance |
| `custom:luma-control-card` | Entity action with mapped state and contextual styling |
| `custom:luma-control-group-card` | Dense, responsive row of controls |
| `custom:luma-metric-card` | Primary and secondary live metrics |
| `custom:luma-storage-card` | Disk/volume usage, capacity, temperature and SMART health in one card |
| `custom:luma-room-card` | Room summary with environment and quick actions |
| `custom:luma-action-card` | Compact scene, service, or navigation action |
| `custom:luma-comfort-card` | Indoor measurements, explained comfort and optional active climate controls |
| `custom:luma-thermostat-list-card` | Room thermostat rows with aligned temperatures and heat demand |
| `custom:luma-climate-card` | Compact climate controller |
| `custom:luma-tab-card` | Responsive tab container for any Lovelace cards |
| `custom:luma-active-card` | Runtime-filtered list of active entities |
| `custom:luma-quick-access-card` | Flat sheet sections for scenes, active and frequently used lights, and related controls |
| `custom:luma-popup-card` | Hash-driven, draggable Material-style bottom sheet |
| `custom:luma-alarm-card` | Alarm status with segmented, confirmed arming and disarming controls |
| `custom:luma-sensor-grid-card` | Responsive, grouped sensor values without `entities` or `card-mod` |
| `custom:luma-remote-card` | Android TV remote with a large D-pad, integrated playback rail and app shortcuts |
| `custom:luma-gate-card` | Gate and garage controls with inline confirmation or an anchored action popover |
| `custom:luma-cover-card` | Cover position, motion state, progress bar and open/stop/close controls |
| `custom:luma-cover-group-card` | Responsive room and whole-home shade controls with a details sheet shortcut |
| `custom:luma-disclosure-card` | Compact expandable container for related controls |
| `custom:luma-temperature-card` | Comfort-colored temperature hero and comparable room scale |
| `custom:luma-energy-flow-card` | Animated solar, optional measured home load, and configurable-sign grid power flow |
| `custom:luma-energy-overview-card` | Compact live power balance and daily production, consumption, and forecast |
| `custom:luma-energy-mix-card` | Live or session energy-source split with a Luma rail, totals and percentages |
| `custom:luma-history-card` | Recorder lines, calendar-aligned bars, attribute series and shaded activity intervals |
| `custom:luma-session-browser-card` | Swipeable completed-session browser combining Recorder events with a retained recent-session fallback |
| `custom:luma-period-stats-card` | Compact swipeable day/month/year energy and source-attribution summary |
| `custom:luma-ev-mode-card` | Persistent Off, Solar or Always charging strategy selector with confirmed changes |
| `custom:luma-ev-control-card` | Temporary Charge Now override with lifecycle-aware handoff to the persistent base mode |
| `custom:luma-ev-overview-card` | Context-aware current EV state, Solar opportunity and live PV/grid charging mix |
| `custom:luma-ev-solar-readiness-card` | Canonical Solar recommendation, operational priority overrides and EVCC-style daily Solar-window timeline |
| `custom:luma-navigation-card` | Contextual navigation card with shared Luma styling |
| `custom:luma-navbar-card` | Primary navigation, grouped menu and switchable active-media dock |
| `custom:luma-route-tabs-card` | Scrollable section-page links with active-route indication |
| `custom:luma-homelab-hero-card` | Dynamic Kuma, Komodo and infrastructure health summary |
| `custom:luma-rack-cooling-card` | Rack thermal delta, fan speed and PWM visualization |
| `custom:luma-irrigation-hero-card` | Context-aware irrigation status with ad-hoc/program progress and next scheduled run |
| `custom:luma-irrigation-schedule-card` | Explicit weekday/every-N-days mode selector, persistent boolean mode, automation health and next-run preview |
| `custom:luma-irrigation-zone-card` | Adjustable timed zone start/stop with confirmation and live progress |
| `custom:luma-irrigation-program-card` | Confirmed program launch with live progress |
| `custom:luma-logbook-card` | Recorder-backed event history grouped by day |
| `custom:luma-update-card` | Confirmed update installation with live progress |
| `custom:luma-timeline-card` | Responsive camera-event timeline with authenticated snapshots and video playback |
| `custom:luma-camera-activity-card` | Latest security event with playable authenticated thumbnail and on-demand live camera selector |
| `custom:luma-waste-hero-card` | Dynamic next-collection summary with urgency and acknowledgement state |
| `custom:luma-waste-collection-card` | Next collection date and countdown for a waste schedule sensor |
| `custom:luma-waste-ack-card` | Confirmed, state-aware bin placement acknowledgement |
| `custom:luma-lawn-hero-card` | Contextual robot mower status, battery and progress hero |
| `custom:luma-lawn-control-card` | Confirmed start, resume and stop controls with live task progress |
| `custom:luma-battery-hero-card` | Dynamic low-battery summary with critical and warning counts |
| `custom:luma-battery-grid-card` | Runtime-discovered, sorted battery devices without template-generated cards |
| `custom:luma-discovery-card` | Native runtime discovery for favorite lights, Homelab incidents, infrastructure updates, and Komodo deployments |
| `custom:luma-layout-card` | Child-card grid with independent desktop, tablet and mobile column counts |
| `custom:luma-appliance-card` | Appliance state, remaining time and cycle progress |
| `custom:luma-entity-grid-card` | Fast runtime-filtered responsive entity collection without `auto-entities` templates |
| `custom:luma-service-grid-card` | One card per application: availability, container counts, metrics and confirmed management in a detail sheet |
| `custom:luma-weather-hero-card` | Current weather and conditions, with an optional 24-hour chart for the weather overview |
| `custom:luma-weather-forecast-card` | Daily forecast with dated rows, a subtle Today highlight, shared temperature bands, precipitation chance and per-day detail sheets |
| `custom:luma-weather-hourly-card` | Scrollable 24-hour temperature, precipitation and wind outlook |
| `custom:luma-weather-details-card` | Current atmospheric, recent rain, optional air-quality and sun details |

On a weather dashboard, set `display: overview` on both weather cards. The
hero shows a flat heading, current conditions and a 24-hour temperature and
precipitation chart. Set `animate_weather: true` to show the animated weather
illustration. Optional `radar_action` and `details_action` use Luma actions,
such as navigation to a configured popup. The forecast card shows the weekly
heading and compact daily rows on one surface.

`luma-remote-card` automatically adds a restrained now-playing artwork strip
when the media player exposes `entity_picture_local` or `entity_picture`. It
falls back to the compact text header without reserving empty space. Set
`artwork: false` to disable it for a specific remote.
Set `artwork_entity` to another media-player entity to use its
`entity_picture` as a fallback when the primary entity has no artwork. This is
useful with an Android Debug Bridge entity that exposes a periodic TV
screenshot.
Application shortcuts are supplied by the dashboard through `apps`; Luma does
not include a vendor-specific default list. Each item can use an Android TV
`activity`, or a standard Luma `tap_action` for scripts and arbitrary Home
Assistant actions. The pressed shortcut shows loading and success/error
feedback.

```yaml
type: custom:luma-remote-card
remote_entity: remote.living_room_tv
media_entity: media_player.living_room_tv
apps:
  - name: YouTube
    icon: mdi:youtube
    activity: https://www.youtube.com
  - name: Wholphin
    icon: mdi:jellyfish
    tap_action:
      action: perform-action
      perform_action: script.turn_on
      target:
        entity_id: script.launch_wholphin
```

`luma-control-card` automatically recognizes active lights and media players,
and actions with `confirmation` use an inline second-tap confirmation state.
Lights receive a warm accent and brightness subtitle; media players receive a
distinct media accent and show the current title or application when available.
Active media-player controls also use their artwork as a subtle backdrop and
thumbnail when available; set `artwork: false` to keep the icon-only variant.
For a relay whose Home Assistant domain does not describe its physical use,
set `display_as: light`. This changes only presentation and active-state
styling; actions still target the entity's real domain.
Light controls open Home Assistant's More Info dialog on long press by default,
giving direct access to brightness, color temperature, and color controls when
the entity supports them. An explicit `hold_action` overrides this behavior.

Long press on control cards requires a stationary primary pointer for 500 ms.
Moving 8 px, scrolling an ancestor (including a bottom sheet), or cancelling
the touch stops the hold and suppresses the following pointer click. Normal
taps, keyboard activation, and stationary More Info holds remain available.

The active-entity list renders the same `luma-control-card` surface for each
result, so active controls keep identical visuals, tap behavior, and long-press
More Info access.

`luma-control-card` supports `variant: row` for binary devices. It reuses the
control's icon and active tint and exposes a separate switch. The name
opens More Info. The switch toggles the configured entity directly. Place multiple rows in a surfaced `luma-layout-card` for
a single shared card background.

`luma-heading-card` accepts `active_entities` to show the number of listed
entities that are on. Set `lights_off: true` on a lighting section to show a
dedicated button beside that count. It turns off the active lights and switches
in `active_entities`, so list only switches that operate lighting. A control card can take an `off_action` to render a
single power button while its entity is known to be off. The regular control
returns when the entity turns on.

Set `display: page` on a heading to render a flat page title. An optional
`link` accepts a `label`, `url`, and `icon`. A full-width daily report with
`presentation: hero` can sit under this title on the same page surface.

`luma-control-group-card` supports `compact: true` for icon-and-name action
buttons without state text, useful for scene selectors in bottom sheets.
Set `columns: 3` for six scenes in two rows, or use `columns: 6` with
`mobile_columns: 3` to show six buttons in one row on wide cards. The card
uses `mobile_columns` up to 800 px with `layout: stacked`, or up to 640 px
with the standard layout. Set `heading`, optional `heading_icon`, and
`layout: stacked` for a shared scene card with centered icon-and-label buttons.
Labels wrap and touch targets remain at least 44 px high. Each item keeps its configured `tap_action` and optional
`hold_action`. Scene timestamps are not shown or treated as an active scene.

```yaml
type: custom:luma-control-group-card
compact: true
columns: 3
items:
  - entity: scene.movie
    name: Movie
    icon: mdi:movie-open-outline
    tap_action:
      action: perform-action
      perform_action: scene.turn_on
      target:
        entity_id: scene.movie
```

`luma-metric-card` is the single compact read-only status primitive. It supports
numeric formatting, secondary entities, mapped states, and direct attribute
display through `attribute`. The former `luma-status-card` was removed in 0.54;
replace its type with `custom:luma-metric-card` without changing the remaining
configuration.

The home hero's alarm chip opens an anchored alarm control by default. Its
`alarm_modes` remain runtime-configurable, each state change requires an
explicit second confirmation tap, and `alarm_action` continues to open the
full detailed alarm sheet. Set `alarm_popover: false` to keep the direct action.

The home hero has no installation-specific incident preset. Pass every warning
rule through `incidents`; entity IDs, thresholds, labels, messages, and
navigation paths therefore stay in the dashboard that owns them. Rules support
explicit entities, glob patterns, entity-registry platform/label filters,
device classes, numeric thresholds, duration, aggregation, and acknowledgement
scope.

The same boundary applies to specialized cards: `luma-homelab-hero-card`
receives `status_rules`, `luma-discovery-card` in `homelab-incidents` mode
receives `incident_rules`, and `luma-rack-cooling-card` receives all sensor
entity IDs explicitly. Luma provides rendering and rule evaluation, while the
runtime dashboard owns the installation topology.

`luma-navbar-card` keeps installation-specific paths and entities outside the
package. Pass Navbar Card-compatible `routes` explicitly, plus an optional
`media_players` list. When multiple configured players are active, swipe the
dock horizontally or tap its subtle page indicator to switch players; tapping
the dock opens the selected player's configured popup. `app_names` can map
integration-specific package IDs to friendly labels.

For controls that work from every dashboard, make `popup` an object with `hash`
and `cards`, plus optional `name`, `subtitle`, `icon` and `max_width`. The navbar
hosts the existing Luma popup shell and its cards on the current view, so opening
and closing a remote keeps the current dashboard. A hash-only string still opens
an independently configured popup, which must exist on that view. When migrating
to an embedded popup, remove the standalone popup with the same hash from that
view so only one host responds. Keep embedded popup hashes unique within the view.
The dock also opens with Enter or Space; swipe and playback buttons keep their
existing behavior.

On mobile the persistent dock is a compact 46 px strip, separated from the navbar
by 4 px. Small artwork and two short text lines keep the device and current title
visible, while playback/player-switch buttons retain 44 px touch targets. Tapping
the strip opens the full remote; it does not add another expansion layer. The dock
stays visible while a configured device is on, idle, playing, paused or buffering,
and disappears for off, unavailable, unknown or missing activity states. Mobile
bottom-space reservation shrinks with the dock and is released when it disappears.

For a consistent five-item primary bar, configure four labelled `routes` and a
`menu` with named `groups`. The fifth item opens the shared Luma sheet with large,
grouped links. All URLs, labels, icons and grouping remain dashboard configuration.
The grouped mode uses native links and buttons; legacy Navbar Card-compatible
routes remain supported when `menu` is omitted. Modifier-clicks keep native browser
behavior. Back, Escape, the close button, backdrop and drag dismiss the menu.

`match_paths` optionally assigns explicit paths or `*` patterns to a primary
route. Without it, only the exact pathname matches (query strings and hashes are
ignored). This keeps deep pages in the right section without accidental prefix
matches. Pages outside the four primary sections highlight Menu.
The grouped bar stays at the bottom at every viewport width, reserving space for
itself and any active-media dock so section content remains unobstructed.

```yaml
type: custom:luma-navbar-card
routes:
  - {url: /lovelace/home, label: Home, icon: 'mdi:home-outline'}
  - {url: /rooms/overview, label: Rooms, icon: 'mdi:sofa-outline', match_paths: ['/rooms/*']}
  - {url: /cameras/live, label: Cameras, icon: 'mdi:camera-outline', match_paths: ['/cameras/*']}
  - {url: /lovelace/energy, label: Energy, icon: 'mdi:lightning-bolt-outline', match_paths: ['/lovelace/energy*']}
menu:
  name: Menu
  hash: navigation
  groups:
    - name: Home
      icon: mdi:home-outline
      items:
        - {url: /cleaning/overview, label: Cleaning, icon: 'mdi:robot-vacuum'}
        - {url: /climate/overview, label: Heating and cooling, icon: 'mdi:home-thermometer-outline'}
```

Place `custom:luma-route-tabs-card` near the top of a section's pages to keep
local navigation separate from the primary bar. It takes `name` (accessible
navigation label) and `routes` in the same URL/label/icon/`match_paths` format.
The active link stays visible in a horizontally scrollable row on narrow screens.
For a short menu, set `fit_on_mobile: true` to place all links in the row and
show only labels on phone screens.
Set `display: page` for a short flat row of equal-width links, with compact
labels and hidden icons on narrow cards.
These are page links with `aria-current`, rather than in-page ARIA tabs.

```yaml
type: custom:luma-navbar-card
routes:
  - url: /lovelace/home
    label: Home
    icon: mdi:home
  - url: /config?disable_km
    label: Settings
    icon: mdi:cog-outline
media_players:
  - entity: media_player.living_room
    name: Living room
    popup:
      hash: living-room-remote
      name: Living room TV
      icon: mdi:television
      max_width: 760
      cards:
        - type: custom:luma-remote-card
          remote_entity: remote.living_room
          media_entity: media_player.living_room
```

`luma-cover-card` supports `master`, `group`, and `compact` variants, allowing
the same behavior and visual language to cover whole-house, room, and individual
shutter controls. Destructive group actions can use inline second-tap confirmation.

Use `luma-cover-group-card` for the room or whole-home cards in a dashboard grid.
It shows the cover state and published position, with compact icon controls when
space is limited. It disables unsupported commands and omits the position when
the cover has no current measurement. `details_hash` links to a `luma-popup-card`
on the same view. Use `variant: master` for the whole-home card and optionally
provide an `open_count_entity` and confirmation for raising or lowering the group.

```yaml
type: custom:luma-cover-group-card
entity: cover.living_room_shades
name: Living room
icon: mdi:sofa
details_hash: living-room-shades
```

In the details sheet, place one `variant: row` card per cover inside an
unsurfaced single-column layout. Rows use separators on the sheet's shared
surface. Each row opens the cover's More Info from its title. Pair a row with an
`automation_entity` to show an automation switch. Long-press the switch to
open the automation's More Info.

```yaml
type: custom:luma-cover-group-card
variant: row
entity: cover.living_room_left_shade
name: Left window
automation_entity: automation.living_room_left_shade
```

`luma-gate-card` defaults to permanently visible controls with second-tap
confirmation. Set `display: popover` for compact overview cards: the first tap
opens a control surface anchored to that card, and the labelled confirmation
action performs the state-aware open or close command. Moving covers offer stop
instead, and an optional pedestrian button can share the same surface.

```yaml
type: custom:luma-gate-card
entity: cover.driveway_gate
name: Driveway
kind: cover
display: popover
pedestrian_entity: button.driveway_pedestrian_open
```

Security-oriented layouts can use `compact_mobile: true` on
`luma-alarm-card`, `surface: true` on `luma-sensor-grid-card`, and a numeric
`top_spacing` on `luma-hero-card`. These options keep kiosk headers clear of
the viewport edge and make dense alarm and zone controls more comfortable on
small screens without changing their desktop behavior.

`luma-irrigation-zone-card` can use a shared firmware duration number and
dedicated start/stop button entities while remaining compatible with direct
switch toggle configurations. Each card keeps its own ad-hoc duration in
browser storage. Its compact minus/plus controls change only that local value;
after the second confirmation tap, the card writes the value to the shared
number and then presses the zone start button sequentially. Minimum, maximum,
and step values still come from the number entity.

```yaml
type: custom:luma-irrigation-zone-card
entity: switch.garden_zone
name: Garden
duration_entity: number.custom_zone_duration
default_duration: 10
start_entity: button.start_garden_custom_duration
stop_entity: button.stop_irrigation
progress_entity: sensor.active_zone_progress
remaining_entity: sensor.active_zone_remaining
```

The home hero accepts `irrigation_zone_entities` in addition to
`irrigation_entity`, so manually or ad-hoc started zones also produce the
irrigation banner. Entries may be entity IDs or objects with a shorter display
name.

```yaml
irrigation_entity: sensor.active_irrigation_program
irrigation_zone_entities:
  - entity: switch.garden_zone
    name: Garden
  - switch.drip_zone
```

Active appliances can use the same contextual banner area. Timestamp-based
completion sensors and duration sensors with `s`, `min`, or `h` units are
interpreted automatically.

When three or more contextual banners are visible, the home hero groups them
into a collapsed summary with activity icons and a count. Tap or use the keyboard
to expand the individual statuses and their actions. Incidents stay separate and
visible. Set `banner_collapse_threshold` to change the minimum count, or `0` to
always show all banners. Hidden banners do not count toward the threshold.

```yaml
appliances:
  - entity: sensor.washer_state
    name: Washer
    active_entity: input_boolean.washer_cycle_active
    remaining_entity: sensor.washer_completion_time
    path: /dashboard-rooms/laundry
    state_map:
      washing: Washing
      rinsing: Rinsing
      spinning: Spinning
```

`luma-timeline-card` is intentionally data-source agnostic. It reads an `events`
attribute from a sensor and expects each item to provide `timestamp`, `type`,
`snapshot`, and `url`; this keeps integrations responsible for fetching events
while Luma owns presentation. The attribute name, visible item count, column
count, and excluded event types remain configurable at runtime. Snapshot tiles
show a tone-aware shimmer while authenticated images load and a clear fallback
when an image is missing or unavailable. Set `initial_items` to keep long
timelines compact behind an explicit expand/collapse control. Set `group_seconds`
(e.g. `30`, default `0`) to group related detections from this camera into bounded
time windows. A specific person/animal/vehicle detection represents related motion
and line/zone detections; distinct object types and doorbell rings stay separate.
Expand a group's detection count to play any original recording. Set
`show_group_details: false` to hide that disclosure while retaining grouping.
For a latest-event preview, combine `max_items: 1`, `show_count: false` and
`history_path: /your-dashboard/events`; an integrated footer opens the complete
event view. `history_label` optionally overrides its localized “All events”
label. The history link remains available for empty or unavailable sources. `max_items`
applies after grouping. `language` optionally overrides the profile language
(e.g. `hu`); `subtitle` overrides the supporting copy. Unavailable sources have
an explicit unavailable state.

`luma-sensor-grid-card` accepts `collapsible: true` to show a compact summary,
active binary sensors and unavailable/missing entities by default. Its Details
button reveals every configured item. Use `clear_label` for a domain-specific
normal-state summary, `language` for a language override, and per-item `state_map`
for installation-specific state names. Normal sensors stay neutral; active and
unavailable sensors remain visible with warning color.

`luma-alarm-card` also accepts `language`. A disarmed mode uses a neutral tone;
unknown/unavailable alarm state is explicitly marked as unavailable. All mode
actions retain the inline second-tap confirmation.

Event video uses Home Assistant's chunked UniFi Protect proxy directly. The
player requests data eagerly, starts as soon as the first playable MP4 data is
available, and uses muted inline autoplay for mobile-browser compatibility;
sound can be enabled from the native controls.

```yaml
type: custom:luma-timeline-card
entity: sensor.front_door_timeline
title: Front door events
max_items: 24
columns: 2
exclude_types:
  - lowMemory
```

## Live hero summaries

`luma-hero-card` can use its primary `entity` as a live subtitle, with an optional
`state_map` for installation-specific labels. `summary_groups` adds compact
normal/exception chips to the same row as `chips`. Use `chips_inline: true`
to align the shared chip row beside the title on desktop; it wraps naturally
on narrow screens. Each group takes `items` (`entity`, optional
`name`), optional `active_states` (default `[on]`), `inactive_states` (default
`[off]`), `clear_label`, and `active_label`. Missing, unknown, unavailable or
unrecognized states prevent a clear summary and are explicitly reported.
Use `show_active: false` to show only availability problems for that group.
`language` overrides the summary's built-in labels. Names are shown up to two
per category, followed by the remaining count; all source entities remain in
runtime dashboard configuration. Existing hero configs are unaffected.

## Installation

Add this repository to HACS as a custom **Dashboard** repository and install
Luma. HACS registers `/hacsfiles/lovelace-luma/lovelace-luma.js` as a module;
refresh the browser after an update.

For local development:

```bash
npm install
npm run check
npm run build
```

The HACS-compatible bundle is written to `dist/lovelace-luma.js`.

## Interactive documentation

Luma includes a Storybook catalogue that renders the real Lit card components
against a safe, simulated Home Assistant runtime. Entity states and card options
can be changed from Storybook controls; service calls are captured in an action
log and never reach a Home Assistant instance.

```bash
npm run docs
npm run build:docs
```

The static catalogue is built into `storybook-static`. The included GitHub
Pages workflow validates the TypeScript project, builds the catalogue, and
publishes it after every push to `main`.

Set `max_width` in pixels on a `luma-layout-card` to center its whole grid within
the available width. For a narrow page, share one layout across the hero, page
navigation, and content. Omit the setting to use the available width.
Set `surface: true` to place the grid on a shared neutral Luma card background.

Metric and control cards placed directly inside `luma-layout-card` stretch to
their row height. Content remains vertically centered without a subtitle;
no placeholder or fixed height is required. Other layout children retain their
top alignment. See the Metric / Equal Height Row story for a responsive example.

## Compute and operations layouts

[Interactive examples](https://davidfarkas93.github.io/lovelace-luma/?path=/story/patterns-infrastructure--virtual-machines)
demonstrate full-width VM and update grids and combined compute metrics.

- Entity grids accept `extra_cards: [...]` to append explicitly configured cards
  to the same responsive grid as discovered entities. This can place a manually
  controlled workstation beside dynamically discovered VMs, without a second grid.
  Extras render even if discovery is empty; `empty_card` is used only when both
  collections are empty. Actions and confirmation remain child-card configuration.
- Metric cards accept `secondary_tap_action`, e.g. `{ action: more-info, entity:
  sensor.cpu_temperature }`. Secondary clicks do not trigger the main card action.
  Without this option, existing secondary text remains non-interactive.
- Discovery mode `infrastructure-updates` uses the compact update list when
  `attention_policy` is set. Label-based discovery uses `luma-update-card` and
  accepts `columns`, `tablet_columns`, `mobile_columns` (all default to 1).
  Installing items remain visible, including numeric `in_progress: 0`.
- Rack cooling uses a horizontal summary/metrics layout when its available width
  is at least 620px, and keeps the compact vertical layout below that width.

## Storage cards

[Try disk, logical-volume, parity, warning and unavailable examples](https://davidfarkas93.github.io/lovelace-luma/?path=/story/cards-storage--responsive-section).

`custom:luma-storage-card` combines a **percentage** usage entity with optional
capacity, temperature and SMART health. Every source and threshold is runtime
configuration: there are no built-in Unraid/Proxmox entity names or attribute mappings.

Set `compact: true` for slightly tighter padding and card height without shrinking
the text. An optional `operation` displays a read-only task state and progress on
the disk itself, for example a parity check:

```yaml
type: custom:luma-storage-card
name: Parity disk
compact: true
health_entity: binary_sensor.parity_disk_problem
operation:
  label: Parity check
  state: { entity: binary_sensor.parity_check_running, attribute: status }
  state_map:
    running: Running
    paused: Paused
    completed: Completed
    idle: Idle
  progress: { entity: sensor.parity_check_progress }
  progress_states: [running, paused]
```

`progress_states` matches raw states, before `state_map`. Completed/idle tasks
therefore do not show a misleading 0% bar when the source resets after completion.
Missing or invalid progress is hidden. Both values open their source's more-info.

```yaml
type: custom:luma-storage-card
entity: sensor.data_disk_usage
name: Data disk
subtitle: Array · XFS
health_entity: binary_sensor.data_disk_problem
healthy_states: ["off"]
problem_states: ["on"]
used: { attribute: used }
free: { attribute: free }
total: { attribute: total }
temperature: { attribute: temperature_celsius, unit: "°C" }
health_detail: { entity: binary_sensor.data_disk_problem, attribute: reason }
warning_above: 85
critical_above: 95
```

A source accepts `entity`, `attribute`, and `unit`. Without `entity` it reads the
main usage entity (or `health_entity` on a health-only card). Without `attribute`
it reads that entity's state. Numeric values are rounded to one decimal using the
active HA locale; preformatted capacity strings such as `2.9 TB` are preserved.
For separate Proxmox sensors, use e.g. `used: { entity: sensor.volume_used }`.
Capacity values are displayed as reported, not recomputed: filesystem free space
may account for reserved blocks differently from total minus used.

Omit `health_entity` for logical volumes without SMART; omit `entity` for a
health-only/parity disk; `usage_note` overrides its explanatory text. Missing,
unavailable and restored data is never shown as
zero usage or healthy. Health and capacity warnings remain independent.
Usage, capacity, SMART and temperature buttons open the corresponding HA more-info
dialog; the card cannot start a disk operation or change power state. An attribute's
button opens its parent entity (HA does not create a separate history for attributes).

For full-width stacked sections, put each heading and one `luma-layout-card` in a
separate HA section with `column_span` equal to the view's `max_columns`. Set the
layout to `columns: 3`, `tablet_columns: 2`, `mobile_columns: 1` and
`grid_options: { columns: full, rows: auto }`. Do not nest the three sections in
side-by-side stacks: different row heights recreate the empty-space problem.

## Runtime entity filtering

### Unified services

`luma-service-grid-card` combines stack state and availability monitors without
adding a backend, polling another API, or guessing matches from application names.
Stacks, containers, updates and operation targets are discovered from selectors
and grouped by their existing Home Assistant device. Cross-integration monitor
bindings, names, URLs, selectors and operation definitions live in the dashboard.
New stacks and enabled container entities appear automatically; link a new monitor
by adding a binding. No Luma rebuild is needed for that change.

Set `compact: true` to reduce service tile padding and minimum height. Service
details, weather forecast day details and configured `luma-popup-card` popups all
use the same bottom-sheet shell: opaque themed surface, shared header and motion,
scrollable content, Escape/backdrop/close-button dismissal and drag-down handle.
On touchscreens, pulling the content down when it is already scrolled to the top
also dismisses the sheet. Normal scrolling and nested controls keep their native
behavior. Mobile sheets leave space below the status bar, with a 44px grab area
and close button. On mobile the sheet meets the bottom edge; on desktop it floats above it. Reduced
motion preferences are respected. No existing popup configuration needs changing.

```yaml
type: custom:luma-service-grid-card
columns: 3
tablet_columns: 2
mobile_columns: 1
stacks:
  integration: komodo
  entity_pattern: sensor.*_stack_state
containers:
  integration: komodo
  domain: switch
  exclude: [switch.*_stack]
updates:
  integration: komodo
  domain: update
monitors:
  integration: uptime_kuma
  entity_pattern: sensor.*_status
metrics:
  latency: {from: _status, to: _response_time}
  uptime: {from: _status, to: _uptime_30_days}
  url: {from: _status, to: _monitored_url}
uptime_label: 30 days
bindings:
  - entity: sensor.photos_stack_state
    monitor: sensor.photos_status
    name: Photos
    icon: mdi:image-multiple-outline
monitor_groups:
  - name: Infrastructure
    entity_pattern: sensor.host_*
  - name: Backups
    entity_pattern: sensor.backup_*
operations:
  - name: Redeploy stack
    icon: mdi:rocket-launch-outline
    selector: {domain: button, entity_pattern: button.*_deploy_*}
    service: button.press
    confirm: Redeploy this entire stack? Service may be interrupted.
  - name: Stop stack
    icon: mdi:stop-circle-outline
    selector: {domain: switch, entity_pattern: switch.*_stack}
    state: ["on"]
    service: switch.turn_off
    confirm: Stop all containers in this stack?
```

Entity suffixes depend on your HA language and entity naming: use the actual
entities from your installation. `metrics` suffix mappings apply only to the
linked monitor entity. Selectors support `integration`, `domain`, `entity_pattern`
and `exclude` wildcard lists. A binding may also override `url` (HTTP(S) only).

- Availability and container state stay separate: 4/4 running does **not** mean
  the application is healthy. A down monitor is an error; partial container
  failure or a non-running stack is a warning even if the monitor is up.
- Missing monitor data is unknown, not healthy. Unlinked stacks say **No monitor**.
  Unknown latency/uptime values are omitted, not rendered as zero or `unknown ms`.
- Counts cover discovered, enabled, non-hidden container switches. Enable all
  constituent container entities to get a complete count. The whole-stack switch
  must be excluded from `containers`. Restored orphan entities are ignored;
  explicitly bound stacks remain visible during integration recovery.
- Clicking the main card only opens details. Container start/stop, stack actions
  and available updates require a second click within six seconds. Closing the
  sheet or a target state change cancels pending confirmation; request errors
  are shown. Read-only history links never toggle anything.
- Only configure operations actually exposed by your integration. In Komodo,
  deploying a stack is **not** a simple restart; a stack switch's ON action may
  redeploy it. No start/restart action is invented by this card.
- Monitor-only entities remain visible, optionally grouped with `monitor_groups`.
  Raw infrastructure update discovery can remain on an Operations view; the
  separate deployments list is no longer necessary.

See [interactive service examples](https://davidfarkas93.github.io/lovelace-luma/?path=/story/cards-services--unified),
including mobile, partial failure, missing data and detail-sheet scenarios.

### Entity grid exclusions

`luma-entity-grid-card` supports an optional `exclude` list of entity IDs or
`*` wildcard patterns. Exclusions take precedence over its inclusion filters.
Discovery stays dynamic, including stopped or unavailable entities unless a
state filter explicitly excludes them. For example, show individual Komodo
services without also showing whole-stack controls:

```yaml
type: custom:luma-entity-grid-card
integration: komodo
domain: switch
exclude:
  - switch.*_stack
columns: 2
mobile_columns: 1
tap_action:
  action: toggle
  confirmation:
    text: Change this service's state?
```

### Active entity filter rules

The home hero and active card use the same runtime filter language. Rules are
evaluated against the current Home Assistant state and entity registry, so no
rebuild is needed when the dashboard configuration changes.

```yaml
active:
  # Both default to true. Hidden or disabled registry entries are ignored.
  exclude_hidden: true
  exclude_disabled: true
  include:
    # Keep useful light groups as one item.
    - entity: light.sofa_lights
      state: "on"
      tap_action:
        action: toggle

    # Then add individual lights, without duplicating groups.
    - domain: light
      state: "on"
      exclude_groups: true

    - domain: media_player
      state_not: ["off", "idle", "standby", "unknown", "unavailable"]

    - domain: climate
      attribute: hvac_action
      state: ["heating", "cooling", "drying", "fan"]

    - entity_pattern: sensor.*_power
      above: 10
  exclude:
    - light.all_lights
    - light.*_bulb_*

  # Integrations such as Zigbee may expose overlapping groups without a
  # member list. Keep one semantic representation when several are active.
  collapse:
    - entities:
        - light.terrace_lights
        - light.outdoor_wall_lights
        - light.terrace_relay
      prefer: light.terrace_lights
```

An include rule accepts `entity`, `entity_pattern`, or `domain`, plus `state`,
`state_not`, `above`, `below`, `attribute`, `exclude_groups`, and an optional
`tap_action`. Use `display_as: light` for a relay that should use light styling
and behavior, and `area_name` to provide the secondary location label when an
integration entity or group has no area in Home Assistant's registry.
`exclude` accepts entity-id globs. Earlier matching rules win the
display order and duplicate entity IDs are collapsed. Each `collapse` entry
also accepts entity-id globs; if multiple listed entities are active, `prefer`
is retained (or the first displayed match when the preferred entity is absent).
This is useful for integration-level groups that do not expose
`attributes.entity_id`, where automatic member-based deduplication is not
possible in the browser.

Use the same block under `custom:luma-active-card`:

```yaml
type: custom:luma-active-card
name: Active now
active:
  exclude_hidden: true
  # Broad domain rules ignore switch-as-light wrappers by default. Override
  # this list, or include a specific entity explicitly, when one is intentional.
  exclude_platforms:
    - switch_as_x
  include:
    - domain: light
      state: "on"
      exclude_groups: true
```

When at least one displayed light is active, the card header also shows a
compact **Lights off** action. It turns off only entries presented as lights;
media players and climate devices are left untouched.

## Popup example

## Room example

Room cards fill their grid row height. Below 240px card width, built-in light and cover controls become full-width icon-and-state rows; their complete labels remain available to assistive technology and as tooltips. Custom quick-action names stay visible. Environment readings move below the room heading to avoid squeezing the title.

```yaml
type: custom:luma-room-card
name: Living room
icon: mdi:sofa-outline
path: /dashboard-rooms/living-area
temperature_entity: sensor.living_room_temperature
humidity_entity: sensor.living_room_humidity
items:
  - entity: light.living_room
    name: Light
    icon: mdi:lightbulb-outline
    tap_action:
      action: toggle
  - entity: media_player.living_room
    name: TV
    icon: mdi:television
    tap_action:
      action: more-info
  - entity: cover.living_room
    name: Shade
    icon: mdi:window-shutter
    tap_action:
      action: more-info
```

The environment entities and quick items are optional. Items use the shared
Luma condition, state mapping, color, and action fields, so the card also fits
utility rooms, outdoor areas, and media-focused spaces.

## Popup example

```yaml
type: custom:luma-popup-card
hash: "#active"
title: Active devices
icon: mdi:lightning-bolt-outline
max_width: 720
cards:
  - type: custom:luma-active-card
```

The popup has a scrim, a draggable dismiss handle, and an edit-mode preview so
it remains selectable in the Lovelace editor.

To show the Home Hero's activity notices in a separate full-width dashboard-grid row, set `banners_location: separate` on the summary and add a second `luma-home-hero-card` with `display: notices` in its own full-width grid item. Give both cards the same notice-related configuration (`waste_*`, irrigation, appliances and `banners`); the notice card uses the same visibility rules and actions. It hides itself and its grid row when no notice is active. The default remains `banners_location: inline`.

The dashboard grid accepts `mobile_columns`, per-item `mobile_span`, and optional `mobile_order`. Set an order for each item when rearranging the mobile view; lower values appear first, while tablet and desktop retain configuration order. A mobile two-column grid can combine full-width items with two compact cards using `mobile_span: 2` and `mobile_span: 1` respectively.

For the compact mobile home layout, set `mobile_home: true` on the home summary, comfort, gate group, room strip and navigation cards. Their compact styles apply only at narrow widths; existing installations keep their previous appearance unless enabled. The room strip retains its configured room actions, and the gate buttons retain their confirmation and detail behavior.

The Home Hero accepts optional `weather_advice_entity`, a sensor containing a short
forecast-based clothing suggestion. Home Insights 0.10 also publishes a bounded,
weather-only morning/afternoon/evening projection from today's remaining native
hourly forecast. The tip stays a plain inline paragraph below the weather data;
a small Details button opens the shared sheet with the tip and three readable
period descriptions, temperatures, precipitation chance and explicitly forecast
sunny hours. Missing, elapsed and partially sampled periods remain distinct.
No timing is inferred from the daily minimum/maximum or filled from tomorrow.
The renderer never claims observed weather or full-period coverage from sparse
points. Opening details makes no API/AI/service calls. Source, local day, restored
state and expiry are checked again in the browser; expired advice loses both its
text and its detail action. The previous sensor-only format shows an explicit
hourly-data empty state until refreshed. The generator uses the existing native
AI Task without tools; entity mappings and scheduling remain runtime config.

## Home hero example

The home hero keeps its animated weather backdrop while using compact state controls. Weather has its own keyboard-accessible action; the card background is not a navigation target. Notification status appears once, and critical alerts move ahead of routine controls. The alarm uses the shared bottom sheet and requires a second tap to confirm a mode change; failures remain visible for retry.

`wind_threshold` is measured in **km/h** and defaults to `20`; weather wind units are converted before testing the threshold. The wind reading and wind decoration appear only at or above that threshold. Explicit configured thresholds remain authoritative. Missing weather does not render a fictional sun or moon; missing optional clothing advice is hidden on the summary.

Use optional `active_label` for the noun phrase following the count (for example, `aktív világítás` when the configured active list counts lighting). The fallback is localized “active devices”. Activity banners retain their existing collapse threshold (default: three). Waste reminders more than one day away use a neutral tone.

```yaml
type: custom:luma-home-hero-card
weather_entity: weather.home
alarm_entity: alarm_control_panel.home
tap_action:
  action: navigate
  navigation_path: /lovelace/weather
active_action:
  action: navigate
  navigation_path: "#active"
alarm_action:
  action: navigate
  navigation_path: "#alarm"
waste_items:
  - entity: sensor.general_waste
    name: General
  - entity: sensor.plastic_waste
    name: Plastic
incidents:
  - entity_pattern: sensor.*_monitored_url
    state_not: Up
    message: "{count} monitored services unavailable"
    tone: error
    aggregate: true
    navigation_path: /dashboard-homelab/overview
```

Incident rules accept an exact `entity`, one `entity_pattern` glob, multiple
`entity_patterns`, or `device_classes`, together with `state`, `state_not`,
`above`, `below`, and `for_minutes`. `{name}` expands per entity and `{count}`
works with `aggregate: true`. A non-aggregated incident without a
`navigation_path` opens the matching entity's More Info dialog. Configuring an
input-text acknowledgement entity enables per-incident 7- or 30-day dismissal;
error incidents remain visible.

Incident rules can use `label` to limit wildcard matches to entities carrying a
specific Home Assistant label. Set `ack_scope: matches` when an aggregate warning
should reappear as soon as the matched entity set or an entity's `latest_version`
changes, while keeping a single combined acknowledgement action.

## Actions

Cards support `none`, `navigate`, `more-info`, `toggle`, `perform-action`, and
the legacy `call-service` action spelling.

## License

[MIT](LICENSE)


## Comfort and climate

Use `custom:luma-thermostat-list-card` to compare room thermostats in one panel.
Each room reads measured and target temperatures from its climate entity.
Heat demand uses the thermostat's `hvac_action`. Selecting a thermostat row opens
its Home Assistant controls. The optional `climate` entry uses the compact climate
control directly below its room. See **Cards / Thermostat List** in Storybook.

```yaml
type: custom:luma-thermostat-list-card
rooms:
  - entity: climate.living_room_thermostat
    name: Living room
    icon: mdi:sofa
    climate:
      entity: climate.living_room_ac
      name: Air conditioner
      modes:
        - mode: "off"
        - mode: cool
  - entity: climate.bedroom_thermostat
    name: Bedroom
```

The optional `name` sets the list title. Set `language` to pin the built-in labels
and temperature formatting to a locale. The default follows Home Assistant. Add `humidity_entity` to a room to show
its available humidity below the measured temperature. Use
`presentation: comfort` for unframed room rows with the target next to the heat
demand status, as in the Comfort detail sheet.
Set `show_heading: false` when a separate section heading already titles the list.

The generic `custom:luma-hero-card` can show a divided strip of live numeric
readings via `metrics`. Each item takes `entity`, optional `name`, and optional
`decimals` (default one). Tapping a reading opens its Home Assistant details.


`custom:luma-comfort-card` organizes indoor comfort into three levels, using the
same icon cell, title weight, radius and tonal controls as Room cards:

- Header: named summary and the same dot-and-text status treatment as Gate cards;
  an optional `tap_action` opens details
  from a keyboard-accessible header button.
- Measurements: temperature, humidity and optional PM2.5, each opening its source
  entity's More Info. Optional labels identify aggregate or room-specific sources.
  Deviations are marked at the affected value with a subtle tint and up/down
  indicator; its tooltip and accessible label name the cause. There is no separate
  warning row. Missing measurements remain labelled in their own slot. Outdoor temperature and active
  heating appear beneath as context, not as inputs to indoor comfort.
- Optional `climate`: active AC state, target and supported quick modes. This row
  disappears when the device is off; configure the header's details sheet with a
  Climate card for starting it. Unknown/unavailable/restored AC shows a compact
  data-status row and Settings, without command buttons or stale targets.

Comfortable measurements use a subtle green tint. Configured missing indoor
measurements prevent a comfortable verdict; known warnings/errors still win and
name partial data. Outdoor or HVAC availability does not change the indoor rating.
The existing temperature/humidity/PM2.5 thresholds and their source units are
unchanged. This is a configurable dashboard summary, not a health assessment.

```yaml
type: custom:luma-comfort-card
temperature_entity: sensor.indoor_temperature
temperature_label: Indoor average
humidity_entity: sensor.indoor_humidity
humidity_label: Average humidity
pm25_entity: sensor.living_room_pm25
pm25_label: PM2.5 · Living room
outdoor_temperature_entity: sensor.outdoor_temperature
heating_entity: sensor.heating_activity
tap_action:
  action: navigate
  navigation_path: '#environment'
climate:
  entity: climate.air_conditioner
  name: Living room AC
  modes:
    - mode: off
    - mode: cool
```

`temperature_entity` and `humidity_entity` are required. `climate` is opt-in; its
`entity` must belong to the climate domain. `modes` defaults to off/cool and accepts
`mode`, optional `name`, and optional `icon`. Only modes advertised by the entity's
`hvac_modes` are offered. Native 44px buttons call `climate.set_hvac_mode` on that
entity, block duplicate requests while sending, show failures and permit retry.
Selection follows the reported HA state, not an optimistic assumption. Settings
opens the native climate More Info for target temperature, fan and other options.
The header action and sensor actions never trigger a climate service.

`heating_entity` accepts a sensor reporting heat/heating, a binary sensor reporting
on, or a climate entity whose `hvac_action` is heating. A climate entity's heat mode
alone never counts as heating. The aggregate sensor must itself derive activity
from actual thermostat actions.

The existing optional `air_conditioner_entity` remains a read-only activity source
when `climate` is absent. `hvac_action` distinguishes heating/cooling/drying/fan/
defrosting; idle/off emits no chip. An enabled mode without action data only says
AC on. With integrated controls, AC status is shown once in the control row: a
mode is never presented as proof of compressor activity. Missing/restored activity
sources never appear active.

See **Cards / Comfort** for normal, warning, cooling, missing-data and Room
comparison stories. `scripts/check-comfort-ui.mjs` verifies layout and mocked
commands; `scripts/check-comfort.mjs` covers assessment and activity semantics.


## Thermostat summary

Use `variant: thermostat` on `custom:luma-climate-card` for a read-only room
tile with **Now**, **Target**, and the thermostat's heating status. The tile
grows with its content and hides the decorative icon on narrow cards. A thermostat
with `hvac_action: heating` displays **Requests heat** with a warm tint. A
missing action displays an unknown status. Missing, unavailable, and restored
entities display a dash for temperature. Readings use Home Assistant's
temperature unit and locale. Click the tile or activate it with the keyboard
to open the thermostat's native More Info controls.

```yaml
type: custom:luma-climate-card
variant: thermostat
entity: climate.room_thermostat
name: Heating
```

Hero chips can filter on an entity attribute with `attribute` plus `state`:

```yaml
chips:
  - entity: climate.room_thermostat
    attribute: hvac_action
    state: heating
    name: Heating active
    icon: mdi:fire
    show_state: false
    color: var(--warning-color)
    tap_action: { action: more-info }
```

The chip disappears when idle, off, missing, restored or unavailable, even if
HVAC mode remains `heat`. Attribute conditions also support `state_not`, `above`
and `below`; `state_map` still maps the displayed entity state, not the condition
attribute. Room quick-control pills likewise use actual HVAC action for their
active tint.


## History and activity intervals

Groups containing only history cards in `luma-layout-card` use equal-height rows.
Plot areas align at the bottom even when titles, legends, or activity labels wrap
differently; stacked mobile charts retain the same comparison height.

`luma-history-card` uses raw Recorder history for numeric states or a series'
optional `attribute`. Add `dashed: true` to distinguish a setpoint from a measured
value. Use `interpolation: step` on a series whose recorded state persists until
the next change, such as EV charging power. Both the line and its area hold the
previous value until the new measurement timestamp, then change vertically;
unavailable gaps remain gaps. The default is `linear`. For continuous
measurements like room temperature, use `interpolation: smooth` to curve through
the samples without introducing new highs or lows. Use
`ignore_spikes: { max_delta: 0.1, max_duration_seconds: 600 }` on a series to
hide excursions of up to 0.1 units that return to their baseline within ten
minutes. Only the plotted line changes. The readings popover reports
the last recorded value at the selected time. Tap or drag horizontally on a
touchscreen to keep it open. With a mouse, hover to preview and click to pin.
Focus the chart and use the arrow keys to move through time or Escape to close.

Attribute series require raw history rather than statistics. Use
`include_zero: false` to fit the vertical axis to room temperatures. For
°C and °F charts, vertical labels use round steps with at most one decimal.

Optional `state_bands` shade the plot for matching recorded states. Each band
accepts `entity` or `entities`, optional `attribute`, required `active_states`,
`name`, and optional `color`. With multiple entities the shaded interval is the
union: at least one source must explicitly match. Unknown, unavailable, restored
attribute data, and missing attributes never count as active. The tooltip shows the recorded activity at the selected time. For a group it
lists the active sources and identifies any sources without data.
Use optional `entity_names: { climate.room: Room name }` on a band to override
source labels; otherwise the entity’s friendly name is used.

```yaml
type: custom:luma-history-card
title: Room temperature and heating demand
unit: °C
decimals: 1
include_zero: false
series:
  - entity: climate.room
    attribute: current_temperature
    name: Measured
    color: '#e9a15b'
  - entity: climate.room
    attribute: temperature
    name: Target
    color: '#6ba9df'
    dashed: true
state_bands:
  - entity: climate.room
    attribute: hvac_action
    active_states: [heating]
    name: Thermostat heating demand
    color: '#e9a15b'
ranges:
  - label: 24 hours
    hours_to_show: 24
  - label: 3 days
    hours_to_show: 72
```

The shading reports the configured source, such as thermostat demand; it does not
establish boiler operation. Raw-history retention still applies to attributes.
Missing numeric data creates a gap, while recorded zero remains zero. A current
value is never used to invent an unrecorded historical interval.

Ranges accept `hours_to_show` / `days_to_show`, `period`, `statistic`, and
`chart_type`. `default_range` selects a zero-based initial range (default `0`).
Daily, weekly, and monthly bars use whole calendar buckets including the current
bucket, so a 14-day range has 14 slots. Tooltips stay inside the chart; narrow
charts omit colliding time-axis labels. Statistics `null` is missing, never zero.

## Weather at a glance

The weather hero shows current conditions, today's forecast minimum and maximum
when available, and a precipitation summary for the next 12 hours.
The compact hourly strip shows time, condition, temperature and rain probability;
it does not repeat those temperatures in a separate trend chart.
Forecast icons use consistent semantic accents: warm amber for sunshine,
slate for cloud/fog, blue for rain, indigo for a clear night, cyan for snow and
purple for storms. Daily rows show the minimum on the left and maximum on the
right, with temperature bands on a shared scale across the forecast. Incomplete
or inverted ranges have no band. Each row opens the existing daily detail sheet.
Every daily condition also has a text label, so color is never the only way to
read the outlook. Rain percentages represent probabilities, separate from
precipitation amounts. Missing measurements remain unknown, including a zero
degree temperature; incomplete rain data never implies a dry forecast.

## Shared attention policy

The home hero opens one notification panel: list → details → back. Search,
scroll position and row focus survive the return to the list; Escape, close,
backdrop and the sheet gesture close the panel. Related dashboards are explicit
secondary actions. Embedded attention lists drill down inside their containing
popup instead of opening another Luma modal.

Issue counts and **updatable component** counts use separate units. A host update
representing several packages is still one component; its release summary explains
the packages. Single updates retain their names and versions. Group details retain
all member names. Include both `marketplace` and `hacs` in an installation's
application platform group when the installation has migrated to Marketplace.

Runtime monitoring explicitly reads `config/entity_registry/list` before evaluating
labels/platforms, and separately tracks notification/Repair/integration request
readiness. A successful empty response, a pending response and a failed response
are different states. Loading never creates per-entity gaps or an all-clear.
Registry and adapter refreshes are shared per HA connection. Repairs use HA's
`frontend/get_translations` issue resources and placeholders (including fix-flow
explanations); missing translations have a readable fallback and retain technical
source codes. Integration-provided text can fall back to that integration's English.


Register an installation-owned policy in a separate dashboard module resource.
Entity IDs, thresholds, exceptions and routes belong here, outside the Luma bundle:

```js
window.lumaAttentionPolicies = {
  ...window.lumaAttentionPolicies,
  home: {
    version: 1,
    revision: "2026-11-01",
    acknowledgements_entity: "input_text.dashboard_snoozes",
    diagnostics_path: "/dashboard-system/operations#attention-coverage",
    ignore_labels: ["attention_ignore"],
    ignored: { "update.retired_device": "Retired duplicate" },
    platforms: { shelly: { scope: "homelab" } },
    rules: [{
      id: "rack_connection", entity: "binary_sensor.rack_connected",
      state: "off", for_minutes: 3, unavailable_after_minutes: 5,
      scope: "homelab", message: "Rack connection lost", dismissible: false
    }],
    problems: { enabled: true },
    updates: {
      enabled: true, path: "/dashboard-system/operations",
      groups: [{ id: "firmware", name: "Infrastructure firmware", platforms: ["shelly", "esphome"] }]
    },
    adapters: { notifications: true, repairs: true, integrations: true }
  }
};
window.dispatchEvent(new Event("luma-attention-policy-changed"));
```

All live `update.*` entities are discovered without a label allowlist. New vendors
appear under Other updates. Disabled, restored and explicitly excluded sources
remain explainable in coverage. Hiding an entity in HA is not a monitoring opt-out.
Automatic problem discovery covers binary `problem`, `safety` and `tamper` device
classes; connectivity and other application-specific meanings need explicit rules.

Rules use the existing incident selectors and conditions (`entity`, glob patterns,
device classes, label, state/state_not, above/below, grace and aggregation), plus
`platform`, `platforms`, `exclude_platforms`, `domain`, `unit`, `scope`, `category`,
`identity` (`state`, `version` or `condition`) and `unavailable_after_minutes`.
A task rule may explicitly link native notification channels and an existing
completion action:

```js
{
  id: "plants_due", entity: "input_boolean.plants_due", state: "on",
  message: "Check the indoor plants", dismissible: false,
  notification_ids: ["plants_watering_due"],
  completion: {
    label: "Watered",
    confirmation: "Record watering now and clear the reminder channels?",
    action: { action: "perform-action", perform_action: "input_button.press",
      target: { entity_id: "input_button.plants_watered" } }
  }
}
```

While the canonical task is active, linked messages enrich that task's context.
Identical text never merges unrelated IDs. An orphan notification remains visible
if its task is inactive. Completion requires inline confirmation and invokes the
configured action; only a subsequent source observation establishes recovery.
Native dismissal removes that channel only. Snoozing changes visibility only;
critical and non-dismissible rules do not offer it. Standalone policies do not
provide durable handling. Backend policies using Home Insights 0.3 provide the
audited seen/fix-claim/note/history workflow described above. "I fixed it" records
a user claim, not verified recovery; normality exceptions require the household editor.

Keep rule IDs stable. Unknown/missing data is distinct from an inactive condition;
missing or incompatible policies produce an explicit error.

Use `attention_policy: home` on Home and Homelab heroes and on discovery cards in
`homelab-incidents` or `infrastructure-updates` mode. Optional `attention_scope`
limits a surface to a scope; policy/metadata failures always remain visible.
Legacy inline rules continue to work when no policy is supplied. The coverage
component can also be placed directly in a view or popup:

```yaml
type: custom:luma-attention-card
policy: home
mode: diagnostics
```

Set `embedded: true` inside a Luma popup when the popup already supplies the
heading and surface. Discovery cards use this presentation automatically.
Nonzero summary pills provide quick status filters in diagnostics; source/rule
IDs and policy revision live in the detail sheet's expandable Technical details
section. Data gaps stay distinct from active alerts, including in empty states.

Use `mode: updates` for the standalone maintenance card. It shows the available
count and up to three updates, with installs in progress first. The full list
opens in a searchable sheet with status filters. Select an update to see its
release details and confirm installation where Home Assistant supports it.

Use `mode: monitoring` for a single card for active incidents and source coverage.
The card previews up to three incidents with critical ones first and links to a
sheet with Active, Data gaps and All sources views. All sources can be filtered
by monitoring state, including snoozed and excluded sources. Use `scope` to
limit both the card and the sheet while retaining system-wide source failures.
Set `embedded: true` to use the same list inside an existing hash-driven Luma
popup and preserve links to it from other dashboards.

Home Assistant persistent notifications have a native **Dismiss in Home Assistant**
action in the Home summary and detail sheet. It calls `persistent_notification.dismiss`
for that notification ID and refreshes the shared list immediately. These notices
do not offer the 7/30-day Luma snooze; deleting one removes it from HA as well.
If an integration creates a new notice afterward, it appears again. Service errors
leave the original notice visible and show feedback.

Rules can explain coded states with `state_labels` (a map from raw code to display
text; comma-separated codes are handled individually and unknown codes stay visible).
Use `{value}` in the rule message and disable `aggregate` when each host needs its
own meaningful subject. Optional `context` rows add supporting measurements:

```yaml
state_labels:
  ServerDisk: Disk space is running low
message: '{name}: {value}'
aggregate: false
context:
  - label: Disk usage
    entity_pattern: sensor.*_disk_usage
    states: [ServerDisk]
    decimals: 1
  - label: Capacity
    entity_pattern: sensor.*_disk_total
    states: [ServerDisk]
```

Each context item selects exactly one of `entity`, `entity_pattern`, or a static
`value`. Pattern matching is restricted to the alert source's HA device; missing
metadata or measurements show No data rather than borrowing a different server's
reading. Optional `source` limits a context item to one alert entity; `states`
limits it to the specified raw codes. Metric rows open their actual source's More
Info. Codes and raw source state remain available in Technical details. Live metric
changes do not create new snooze identities.

Its modes are `diagnostics` (searchable source/rule coverage and snooze restoration),
`incidents` (factual active conditions, including snoozed warnings) and `updates`
(grouped update cards). Optional fields are `title` and `scope`. Coverage separates
active, pending, unavailable, excluded, snoozed and informational event rows.
Unavailable rows are grouped by source, matching summary counts even when several
threshold rules depend on the same sensor. Their details retain all affected rule
IDs, and searching by any of those IDs still finds the source.
Operations discovery keeps the dedicated update cards even when embedded in the
shared policy view. The notification list opens its usual detail panel; update
details use the same update cards, including one card per group member. Installation
is available there too, without another Luma sheet. Completed members leave the
active group while the remaining updates stay accessible.

Only entities advertising HA's `INSTALL` capability, a known target version and
an available state offer installation. Informational/manual updates offer Details;
unknown/restored/installing states never allow a new install request. Installation
requires a second tap on that same update card. A changed entity/version requires
confirmation again, and busy/error/progress behavior is shared by both surfaces.
Native notifications and Repairs do not gain guessed install actions from their text.

Acknowledgements use a HA `input_text` helper with max length 255. Compact keys
include the affected members, error identity and version, so changed faults wake
the notice. Error/non-dismissible conditions cannot be snoozed. Dashboard deadlines
reevaluate every 15 seconds, even without a source state change. Numeric threshold
recoveries observed by an open dashboard start new locally persisted episodes;
recoveries and recurrences while every dashboard is closed require a future HA-side
incident registry for exact tracking.

Optional read-only adapters poll HA persistent notifications, Repairs and failed
integration setup at most once per 30 seconds per browser. Adapter failures are
reported as unavailable. `notification_exclude` accepts notification-ID globs, and
`events` accepts event entity IDs shown as historical information, never fabricated
active fault totals. This frontend policy does not replace independent phone/push
automations or create a browser-independent notification service.

### Notification interaction regression

With local Storybook running (`npm run docs`), run
`node scripts/check-attention-ui.mjs` in an environment with `playwright-core`.
`LUMA_PLAYWRIGHT_MODULE` can point to a separately installed module URL;
`LUMA_CHROME_PATH`, `LUMA_STORYBOOK_URL` and `LUMA_UI_OUTPUT` override defaults.
The check exercises 390/768/1280 px in English/Hungarian, list/detail return state,
focus, Escape, readiness failures and confirmed mock service calls. It never
connects to a live Home Assistant instance. The pure attention check also covers
12/24-hour formatting and nonbreaking AM/PM suffixes.

## Household knowledge

`custom:luma-household-context-card` reviews and edits an installation-owned,
durable household registry. Set `policy` to the shared attention policy; its
`household` binding supplies `entity`, `evaluate_script`, `manage_script` and
optional `path`. `embedded: true` reuses a containing popup's surface/header.

The entity exposes `schema_version: 1`, numeric `revision`, `rules` and the last
20 configuration changes in `history`. Each rule has a stable ID, title,
explanation, exact target entity IDs, target states, positive state conditions,
`enabled`, approval status and optional expiry/measurement freshness limit.
Native HA helpers can supply compound/numeric conditions as explicit states.

`context` adds an explanation; it never removes a measurement or alert.
`expected_unavailable` is limited to missing measurements and requires approved
evidence. Smoke/gas/CO/safety/tamper sources cannot be excluded. Active faults,
including explicit offline alarms, always remain active. An inactive appliance
program flag by itself is not evidence of electrical power-off.

The backend evaluator is a read-only script returning `schema_version`,
`revision`, `evaluated_at`, `status`, `evaluations` and `expected_unavailable`.
Each evaluation includes source/guard observations and its validity deadline.
Luma consumes this result; it does not implement a second household condition
engine. Changed observations, revisions, expiry or unavailable evidence invalidate
cached decisions immediately. A missing evaluator never creates an all-clear.
The daily collector must use this same evaluator and retain raw counts separately
from expected missing measurements. AI receives approved context as data only.

The configured manager script accepts `operation` (`upsert` or `set_enabled`),
`record`/`rule_id`, `approve`/`enabled`, `expected_revision` and explicit
`confirmed: true`, returning `{ok, revision}` or `{ok:false,error}`. The backend
must validate scope, protect safety sources, serialize writes and reject revision
conflicts. Editing a rule does not save it: an inline review confirms its exact
scope/effect. Drafts have no operational effect. Source strings remain data, never
executable templates. This rule change history is separate from the backend's durable
incident/acknowledgement journal.

Use `scripts/check-household-context-ui.mjs` with the same Playwright setup as the
attention UI check to exercise mobile/tablet/desktop edits, approvals, drafts,
conflicts and failed saves with mock services.

The targeted regression runner `scripts/check-maintenance-updates-ui.mjs` exercises
the actual discovery → policy → embedded path as well as notification group/single
updates at 390/768/1280 px in English/Hungarian. It captures mock service calls and
covers confirmation, capability gating, 0% progress, target changes, busy/failure
states and keeping remaining group members reachable. It never installs a live update.


### Minimal report heroes and focused interpretation (0.58)

Home Insights 0.11 supplies an optional `narrative.headline` independent of detail
sentence ordering. Embedded report heroes show this focus and Details, without a
second title, date, updated/attempt timestamp, quality badge or overnight meta row.
The previous-day scope is expressed naturally in the text. Full dates, attempts,
completion, data quality, coverage, sources, source-group observation counts and
since-midnight chronology remain in the existing shared sheet. An independent solar
forecast snapshot can show its recorded cutoff/value/source and the limits of
comparing different measurement definitions. Opening a panel invokes no AI/action.

Failure, missed/stalled runs, waiting and unavailable states still replace the
current focus explicitly. A previous success cannot masquerade as the current run.
The observed-scope qualifier remains part of a meaningful headline; hiding technical
metadata never turns missing observations into a claim of full-day health. Legacy
reports retain a sentence preview; standalone card presentation remains compatible.
Keyboard, focus return, account isolation and deferred More Info use the shared
sheet behavior. The hero focus wraps fully instead of clipping its final qualifier.

### Operational report context (0.59)

Home Insights 0.13 reports distinguish handled/closed signals (`no_action_needed`)
from an all-clear and from an unobserved or incomplete day. Install Luma 0.59 before
upgrading the backend. The existing detail sheet can show the observation limitation,
source-group handling/clearance counts, observer gaps versus incomplete source states,
and an earlier-day observation label. These optional fields remain inside the detail
view; embedded hero summaries keep only their concise focus and Details. Older backend
reports continue to render without invented counts. No dashboard binding change or
additional device action is required.

### Same-day energy planning (0.61)

With Home Insights 0.14 and an explicitly configured charging-planning profile, a
valid, dated forecast opportunity can take the energy hero's focus under **Today**.
The previous day's measured review remains separate in details. Forecast energy,
remaining energy, peak, charger minimum, freshness and the conditional suggestion's
limits are visible in the same read-only sheet. No charge-start or settings action
is added. Expired, wrong-day or insufficient advice cannot appear current; the hero
falls back to the retrospective focus. Existing reports without planning retain their
presentation. The profile owns the data sources and advisory thresholds.

### Explicit controls and keyboard interaction

Metric cards expose their configured main and secondary actions as separate native
buttons, with visible action cues and keyboard focus. An omitted action (or
`action: none`) remains informational. Long values wrap; at a card width of 200px
or less the icon moves above the text so operational states remain readable.

Room cards open their configured destination from the room header. Quick controls
are separate bordered buttons with at least 44px height; items configured with
`tap_action: {action: none}` are plain status labels. Their clicks do not activate
the room header. Navigation/details show a chevron; commands show an action cue.

Gate popovers focus their close button on opening; Escape or dismissal returns
focus to the summary. Gate commands require a second tap in both full and popover
modes. Sending disables repeat commands, failures allow retry, and unavailable
states use a neutral tone instead of a success color. Tests use mocked services.

### Measurement availability and locale

Metric, Comfort, Room and Home Hero update their built-in copy and number
formatting when the frontend language changes. Explicit labels/state maps win;
HA's translated entity state is used when available. Numeric zero remains a valid
measurement; blank, missing, unknown, unavailable and restored entity data do not
become zero. Restored values are labelled as awaiting fresh data. Independent HA
number-format overrides are not yet applied by these shared number helpers.

Comfort reports incomplete data if temperature, humidity or a configured PM2.5
source is missing. A known warning/error still takes priority and missing sources
remain listed. Optional outside temperature does not determine indoor comfort.
Source units are shown; configured thresholds are in those same units.

Metric's `format`, `absolute`, `positive_suffix` and `negative_suffix` apply to the
primary value only; secondary values use their own decimals/suffix. Time formatting
honors the frontend's 12/24-hour preference and preserves an explicit `time_locale`.
Room commands are disabled when their entity is unavailable/restored; More Info
remains available. Home Hero never displays stale weather attributes as current,
and labels missing alarm data explicitly rather than showing a success color.

### Refined surfaces and semantic colors

Metric, Room, Gate and Comfort share `lumaSurfaceStyles`: subtly tinted gradients,
one card radius/elevation, tonal control fills and inset keyboard focus. Room
identity colors appear on the icon and a restrained background gradient;
configured `accent_color`, `color` and `active_color` remain supported as accents.
Text uses the theme's primary/secondary contrast hierarchy instead of arbitrary
accent colors. Other cards have not yet migrated to this surface contract.

- Active operation uses the informational role; an on light is not a warning.
- Stationary open blinds use a quiet normal role; comfortable indoor measurements
  receive a restrained success tint.
  Explicitly closed gates have a restrained success tint; open gates retain an
  attention cue and moving gates use the active role.
- Comfort warnings/errors keep labeled tinted badges and icons. PM2.5 remains
  visible without a continuously animated particle background.
- Unknown/unavailable states remain distinct in text and do not become success.

See **Design system / Surfaces and meaning / State gallery** in Storybook.
`check-surfaces-ui.mjs` measures text and focus against both gradient endpoints,
compositing translucent controls in the reference light/dark themes at 390/768/1280px.
Labelled controls use subtle fills rather than permanently high-contrast borders.
The accepted comparison is in **Design review / Surface refinement**; see
[design rationale](docs/SURFACE-REFINEMENT-PREVIEW.md). It is a focused
regression check, not certification of arbitrary HA themes or the whole library.

### Comfort detail panel (v0.63.0)

Use `display: details` on `custom:luma-comfort-card` inside the existing
`custom:luma-popup-card`. Supply the **same measurement entities and thresholds**
as the summary; this variant explains the same assessment rather than calculating
a separate score. `temperature_label`, `humidity_label` and `pm25_label` identify
the measurement sources. The compact, unframed measurement strip keeps the configured comfort ranges visible even for highlighted deviations; arrows mark the direction and accessible labels explain the cause. Contextual readings use compact neutral tiles.

Optional detail configuration:

```yaml
display: details
rooms:
  - name: Living room
    icon: mdi:sofa
    temperature_entity: sensor.living_temperature
    humidity_entity: sensor.living_humidity
    climate_entity: climate.living_thermostat
context_entities:
  - entity: sensor.outside_temperature
    name: Outside temperature
    icon: mdi:thermometer
    decimals: 1
details_action:
  action: navigate
  navigation_path: /dashboard-climate/climate
```

Room rows open the thermostat's More Info (or the temperature source when no
thermostat is configured). Actual `hvac_action: heating` determines the heating
indicator; mode `heat` alone does not. Missing/restored thermostat data does not
claim inactivity or display a stale target. Room values and `context_entities`
are contextual, not extra assessment inputs. The optional `climate` controls
remain visible while off in details, allowing activation from the sheet.
See **Cards / Comfort / Details** and **Details Missing** for local previews.


The climate controls in Comfort details share a reusable control with
`custom:luma-climate-card` using `variant: compact`. This unframed variant can
also be placed in a room view or any existing popup, independently of Comfort:

```yaml
type: custom:luma-climate-card
variant: compact
entity: climate.living_room
name: Living room AC
modes:
  - mode: off
  - mode: cool
```

It stays visible while off, filters modes against the entity's `hvac_modes`,
shows actual activity separately from the selected mode, and shares guarded
commands, pending/error feedback and native settings with Comfort. Existing
`default` and `thermostat` variants retain their presentation.

Compact climate keeps the first two supported, configured modes directly visible
(order `off`, `cool` first to prioritize them). Additional modes appear in a
Luma-styled “More modes” popover. Its trigger highlights an active extra mode;
the state label still names the actual mode/activity. The menu supports arrow
keys, Escape and outside dismissal. Selection remains authoritative to HA.
Keyboard order follows direct modes → more modes → settings.

### Agenda preview

`custom:luma-agenda-card` displays the next event exposed by each entity in `calendar_entities` (at most two) and the incomplete-item count from `todo_entity`. `calendar_card` and `todo_card` supply the existing Lovelace cards used inside the detail sheet, so their full functionality is preserved. Missing entities display an unavailable message. The preview uses calendar entity state attributes; it is not a full event query.

### Climate flow

`custom:luma-climate-flow-card` shows current heating, cooling and domestic
hot water on one illustrated surface. Configure `boiler` with
`burner_entity`, `heating_entity`, `hot_water_entity` and an optional
`connection_entity`. Boiler circuit activity without a flame stays in
standby. When the boiler reports hot water production, the flame is attributed
to that circuit. An optional `climate_entities` list adds air conditioning based
on each climate entity's live `hvac_action`. Independent activities can appear
together. Missing readings are indicated, and motion can be paused or disabled
through the system's reduced-motion preference. The optional `readings` list
adds measured context under the illustration. Each reading takes an `entity`
and `name`, with optional `icon` and `decimals`. A thermostat list can use
`presentation: comfort` with `surface: true` to group its room rows on one card.

### Energy overview

The energy overview card pairs live readings with two stacked bars that use a
shared power scale. The supply bar shows solar production and any grid import.
The use bar shows measured household load and any grid export. Both sides use
their own measurements and can have different lengths. Missing values suppress
the affected bar. Use production, load, and grid sensors in W, kW, or MW.

```yaml
type: custom:luma-energy-overview-card
solar_entity: sensor.solar_power
load_entity: sensor.house_power
grid_entity: sensor.grid_power
grid_export_positive: false # Set this when positive grid values mean import.
grid_phase_entities: [sensor.grid_l1, sensor.grid_l2, sensor.grid_l3]
production_today_entity: sensor.solar_energy_today
consumption_today_entity: sensor.house_energy_today
forecast_today_entity: sensor.solar_forecast_today
```

The optional daily readings accept Wh, kWh, or MWh. If production and a positive
forecast are available, the forecast reading also shows the share reached so far.
Each reading opens native More Info for its source.

Use `display: dashboard` to give the grid import and export readings the main
position on the card. Particles travel along the active paths while power flows.
The motion control pauses the illustration. Static arrows remain visible when
motion is paused or reduced motion is enabled.
In a single direction the aggregate grid meter supplies
the total when available. With simultaneous import and export, the card shows
the measured totals in each direction across the phases. When all phases confirm
import and solar generation is zero, the dashboard shows one live import value.

The optional phase sensors let the card show total import and total export at the
same time. Provide all phases of the same grid meter for this calculation. They
use the grid sign convention by default. Set `grid_phase_export_positive` when
their convention differs. With incomplete or unconfigured phase data the header
labels its direction as net. The net grid entity remains the More Info target.

### Responsive home overview

Set `animate_weather: true` on the home heading or weather hero for a
continuously animated illustration of the current weather. The illustration follows the system's
reduced-motion preference and uses the ordinary icon for missing or unsupported
conditions.

A home overview can combine five reusable cards inside `custom:luma-dashboard-grid-card`.
Set `columns`, `tablet_columns` and `mobile_columns`, and supply `items` with
`card`, optional `span`, `tablet_span`, and `mobile_span` per item.
Use `gap: 14` and `mobile_gap: 8` for the standard dashboard gutters on both axes.
When `mobile_gap` is omitted, the mobile layout inherits the desktop `gap`.
Set `match_row_height: true` to align the visible surfaces of participating cards
within each row. The row follows the tallest card's content. Optional `bottom_padding`
reserves space for a fixed navigation bar. Spans are clamped
 to the available columns. `luma-home-heading-card` accepts `weather_entity`, optional
`name`, `weather_advice_entity` and `tap_action`. `luma-home-hero-card` supports
`display: summary` for a compact state overview.

`luma-gate-group-card` accepts `name` and a `gates` list using the individual gate
card's entity, state entity, name, kind and pedestrian entity. Tap a gate to
review the proposed opening or closing command, then tap it again to send it.
While a cover is opening, the shortcut offers Close. While it is closing, it
offers Open. The controller handles the requested direction change. The
adjacent details button opens a sheet with directional commands, Stop for
supported moving covers, optional pedestrian opening, and status history.
`luma-room-strip-card`
accepts `name`, `rooms` (room-card configurations), and an optional `tap_action`.
`luma-metric-group-card` accepts `name` and `items` (metric-card configurations).
Use `density: compact` for short rows such as a daily energy summary.
The metric card's `display: dashboard` can optionally show `comparison_visual: true`
when `secondary_entity` uses the same unit; it shows the actual percentage and caps
the bar at 100%. Missing or non-positive reference values hide the comparison.
Camera and tab cards also support `display: dashboard`. See **Design review /
Dashboard overview** for a complete example with synthetic data.

### Compact garden and system summaries (v0.64.0)

`custom:luma-metric-card` supports two optional presentation variants:

- `display: status`: device name first, followed by a shared dot/text status.
- `display: compact`: restrained numeric reading with a subordinate unit.

The default presentation remains available for existing dashboards. Optional
`warning_states` and `error_states` complement `active_states`; unavailable or
restored entities remain neutral and cannot inherit an apparently healthy
mapped state. `error_states` take precedence over warning and active states.
Configure mappings, entities and navigation in the dashboard, as before.

```yaml
type: custom:luma-metric-card
display: status
entity: lawn_mower.garden
name: Mower
active_states: [mowing, returning]
warning_states: [paused]
error_states: [error]
tap_action:
  action: more-info
```

Camera activity uses a quieter surface and labels its thumbnail as a recording,
with location, event age/type, separate live-view shortcuts and a timeline link.
Unavailable/restored timelines do not supply stale events or thumbnails; missing
activity data is distinguished from an available, empty event list.

See **Design review / Garden and camera** for proposed, active, missing-data,
empty-camera and main-page context stories. The illustrative camera image is a
local mock, not an actual surveillance image. `scripts/check-garden-ui.mjs`
checks responsive layout, state semantics and navigation using mocked data.

### Quick access sheets

For a quick-access bottom sheet, put `custom:luma-quick-access-card` inside
`custom:luma-popup-card`. Supply `scenes` using the regular control-group items
and optionally set `scenes_heading`. `active` uses the normal active-entity
rules for lights and explicitly included switches. `favorites` accepts
`source_entity`, `limit`, `exclude` and `empty_text` from favorite-lights
discovery. Frequent lights also link to a searchable, room-grouped list of all
lights in the same sheet. This list uses the same inclusion and exclusion
rules without the state filters, so off and unavailable lights remain visible.
The lighting views share a list of switch rows with a separate More Info target.
`lights_off` accepts an explicit `tap_action` and uses an
inline confirmation. Add supporting `sections` with `heading`, optional
`icon` and `cards`. Use `variant: row` for a shade group and `variant: link`
on a control card with a navigation action for a media remote.

The scene grid uses `embedded: true` on the control group to sit directly on
the sheet. `variant: inline` on an action card renders a compact button for a
section header.

### Tab container

`custom:luma-tab-card` wraps native or custom cards in a shared surface with compact tabs and content-driven height. Each entry in `tabs` takes `name`, optional `icon`, and a single `card` configuration; use a stack or layout card inside `card` for multiple children. `initial_tab` is a zero-based index (default `0`).

In `display: dashboard`, tab content scrolls within a bounded area on tablet and desktop so long lists do not stretch adjacent dashboard cards; on phones the page scrolls normally. Arrow keys, Home and End select tabs. Tab enters the labelled content panel. Switching tabs retains the child card instance and its local state. The wrapper supplies shared margins and transparent child-card background variables; child-specific appearance remains the responsibility of the embedded card's configuration.

On phones (below 768px), active media is represented by a 48px floating artwork/icon button above the navigation. One active player opens its configured remote directly; multiple players show a count and open a player chooser in the shared sheet. No playback command is sent when opening either surface. Off, unavailable and restored activity sources are excluded. Tablet and desktop retain the media dock. Grouped mobile navigation sits 6px above the device safe-area inset.
## Wall displays and vertical light faders

`custom:luma-wall-panel-card` is a compact, explicit-entity control surface for wall displays. Use a **panel view** and `fullscreen: true` for a kiosk: it fills the available viewport, with no polling, history queries, device discovery, backdrop blur or continuous animations. The existing Kiosk Mode resource controls the HA header/sidebar separately.

```yaml
type: custom:luma-wall-panel-card
name: Living room
fullscreen: true
lights:
  - entity: light.sofa
    name: Sofa
  - entity: light.spots
    name: Spots
metrics:
  - entity: sensor.room_temperature
    icon: mdi:thermometer
cover:
  entity: cover.room
  name: Shutters
scenes:
  - entity: scene.relax
    name: Relax
    icon: mdi:weather-night
    tap_action:
      action: perform-action
      perform_action: scene.turn_on
      target:
        entity_id: scene.relax
shortcuts:
  - entity: media_player.tv
    name: TV
    icon: mdi:television
    tap_action:
      action: more-info
```

- `lights`: 1–6 unique light entities, each with optional `name`, `subtitle`, and `icon`. Groups are explicit; label their scope when they overlap individual lights.
- `metrics`, `scenes`, `shortcuts`, and `cover` are optional. Action items accept standard Luma `tap_action`, including inline confirmation. The cover buttons honor its supported features.
- `fullscreen` defaults to `false` (680 px embedded demo). `viewport_offset` subtracts a nonnegative number of pixels when hosting under a visible header. Below the panel's minimum height it scrolls instead of clipping controls.
- Above 850 px of available width, lights share a single row; narrower panels use three columns. The reference six-light panel fits 1280×800 and 1024×600 landscape, 768×1024 portrait, and 390×844 mobile.

`custom:luma-light-fader-card` can also be used independently with `entity`, `name`, `subtitle`, and `icon`. Give its container a height; its standalone minimum is 220 px. Drag upward to brighten and downward to dim. Zero sends `light.turn_off`; other values send `light.turn_on` with `brightness_pct`. The power button toggles, and its long press or the detail button opens HA More Info. On/off-only lights keep their power button but disable brightness. Missing/unknown/unavailable states never become a numeric zero.

The fader caches geometry at gesture start and paints at most once per animation frame. Touch events have their own non-passive drag path; pointer drags keep document listeners until release even when a WebView drops pointer capture. Release commits the last tracked position, ignoring stale coordinates in the end event. It sends **one command on release**, none during dragging, and none on pointer cancellation. Arrow/Page/Home/End keys are supported; repeated keys coalesce into one command after 250 ms. Escape cancels a pending keyboard change. The requested value stays visible while HA sends delayed or intermediate device/group reports. Matching feedback must remain stable for 400 ms before the display follows HA again; after five seconds without confirmation, it returns to the reported state and labels the missing acknowledgement. Service errors restore the reported state with a visible error. Rapid releases are serialized with only the newest waiting target retained; a late response cannot roll back a newer gesture. Each fader watches its own entity; the panel watches only its configured entities. Unrelated HA traffic does not rerender either component.

Storybook → **Cards / Wall Panel / Interactive Demo** (or **Interactive Dark**) is a working simulation with local state updates. It never calls a live HA instance. Storybook uses simplified icon glyphs; live Home Assistant supplies Material Design Icons. Browser regressions: start `npm run docs`, then run `node scripts/check-wall-panel-browser.mjs` with Playwright available (or set `LUMA_PLAYWRIGHT_MODULE` to its module path). Optional `LUMA_CHROME`, `LUMA_STORYBOOK_URL`, and `LUMA_SCREENSHOT_DIR` select the browser, server, and screenshot output.

`node scripts/check-light-fader-races.mjs` uses the same browser setup to exercise slow continuous touch, touch-only input, lost pointer capture, intermediate HA feedback, queued releases, stale failures and acknowledgement timeouts. All service calls are mocked.

For displays with hardware buttons, `physical_buttons` replaces the touchscreen scene row with a visual legend spanning the panel height:

```yaml
physical_buttons:
  side: right # or left
  buttons: # top to bottom, 1–6 unique event entities
    - entity: event.wall_display_button_1
      name: Film
      icon: mdi:movie-open-outline
      event_type: single_push
    - entity: event.wall_display_button_2
      name: Relax
      icon: mdi:weather-night
      event_type: single_push
```

Configure the corresponding actions in **Home Assistant automations**, so the buttons work independently of the dashboard. The legend has no tap actions. A fresh matching event flashes its label for 750 ms; this acknowledges receipt of the button event, not scene completion or a persistent active scene. Initial, restored, stale and reconnection snapshots do not flash. It adds no polling or permanent timers. Physical-button layouts fit 1280×752 landscape and 768×1024 portrait; phones use two light columns and vertical scrolling.

**Cards / Wall Panel / Physical Buttons** provides a working mock with simulated hardware buttons below the display. `scripts/check-wall-buttons-browser.mjs` checks event filtering, repeated presses, timeout, stable fader instances, visual-only labels and both rail positions using the browser setup above.


### Horizontal wall-display controls

Set `light_orientation: horizontal` on `custom:luma-wall-panel-card` for two columns of wide light controls (one column on phones). The physical-button legend remains on its configured side. Standalone `custom:luma-light-fader-card` accepts `orientation: horizontal`; the default stays vertical for existing configurations.

For horizontal faders, opt-in `interaction: handle` uses a handle-only touch/mouse gesture recognizer modeled on Home Assistant's circular light control. On touch screens, hold the handle briefly (50 ms) before dragging; horizontal movement adjusts brightness while vertical movement is ignored, including outside the card. Only a completed release sends a command; cancellation and multi-touch send nothing. Keyboard controls remain available on the handle. Native range interaction remains the default. This experimental option requires verification on the target embedded browser; use it on an individual light entry or standalone fader before wider adoption.

Horizontal controls use an unrotated native range input: `input` only previews brightness, and `change` sends one command when the drag is released. Pointer/touch cancellation never commits. Native keyboard changes are supported. Pending requests retain the selected value through delayed HA feedback using the same serialized command queue as vertical faders.

This layout addresses Shelly Wall Display firmware intercepting vertical drags: both the custom vertical fader and a rotated native range were cancelled on the tested XL, while an unrotated horizontal native range completed normally. Committing cancellation or sending continuously while moving is deliberately not used as a workaround.

Storybook → **Cards / Wall Panel / Horizontal**. Run `scripts/check-horizontal-fader-browser.mjs` with the same browser environment variables as the other wall-panel checks. It verifies touch/mouse release-only commands, delayed feedback, cancellation, keyboard, unavailable state and responsive layouts with mock lights only.

### Wall display touch controls (v0.70.0)

Opt in with `touch_controls: true` on `custom:luma-wall-panel-card` together with
`light_orientation: horizontal`. This places a large, labelled power button before
each brightness range. Details and the power button's long press open a full-screen
Luma controller instead of HA More Info. Its shared dialog shell has no animations,
blur, or swipe-to-dismiss in this mode; close and Escape dismiss it.

Light details expose only supported controls: brightness, Kelvin white temperature,
and hue/saturation for color-capable lights. Sliders send on native release, never
on movement or cancellation. Light and cover controls make no polling or history requests. The controller
is mounted only while open and follows state updates for the selected entity.

For individual shutters, supply `cover_entities: [{entity: cover.example, name: Example}]`
alongside the existing `cover` group. The cover title opens the controller; a shortcut
with `entity` set to that cover and `tap_action: {action: more-info}` opens it too.
Supported controls are open/stop/close, position, and tilt position. Stop remains
available while another request is in flight. Unavailable devices disable commands.

Standalone faders accept `touch_controls: true` for the enlarged power control.
Their default detail behavior remains HA More Info; `details: event` emits
`luma-control-details` for a host controller, while `details: none` hides details.

Storybook: **Cards / Wall Panel / Touch Controls**. Mock-only browser regression:
`scripts/check-wall-touch-controls.mjs` (same browser environment variables as above).
Available since Luma v0.70.0.

The wall controller also supports TV, fan and humidifier detail groups. Configure
`detail_groups: [{entities: [...]}]`; each entry needs `entity` and optionally `name`.
A shortcut with that entity and `tap_action: {action: more-info}` opens its group.
Media entries can specify `remote_entity` (Android TV key commands), `apps` (named
runtime `tap_action` bindings), and `metrics` (explicit sensor entities and labels).
Fan/humidifier entries can supply `metrics` and optional `mode_labels` overrides.

TV controls expose supported power, playback, volume and input features; absolute
volume is omitted when unsupported. The optional remote adds a large direction pad,
Back/Home/Menu keys. No artwork downloads, playback timers or animations are used.
Air controls use the advertised modes, fan percentage step, and humidity bounds.
Missing sensor readings remain unknown; unavailable devices disable commands.

Mock browser test: `scripts/check-wall-device-controls.mjs`. Preview captures:
`scripts/preview-wall-touch.mjs` (same browser environment variables).


The wall header metrics also open the full-screen detail controller when touch controls
are enabled. Numeric sensors show their current value and an SVG history chart with
6/24-hour selection, true recorded min/max, and a manual Refresh button. One minimal
history request is made on opening, sensor/window change, or explicit refresh; live
state updates do not refetch the chart. Closing ignores in-flight responses. There
is no history polling, chart package, animation, or query while closed. The snapshot
end time is displayed. Unknown history stays disconnected, no pre-recording values
are invented, and rendered geometry has a fixed point budget.

Tests: `scripts/check-wall-history.mjs` (included in npm check) and
`scripts/check-wall-sensor-browser.mjs` (mock history only).

Wall detail views accept `details_idle_timeout` on `luma-wall-panel-card`, in seconds
(`0` or omitted disables automatic closing). For example, `details_idle_timeout: 30`
returns to the main panel after 30 seconds without interaction. Touch, pointer,
keyboard, and control changes restart the timer; holding a gesture pauses it until
release or cancellation. HA state updates do not extend the timeout. Tracking is
passive, with one timeout and no polling, and is removed when the view closes.

Set `show_color: false` on an entry in `lights` (or a light detail-group entry) to
hide hue/saturation while keeping brightness and advertised color temperature.
This is useful for white-spectrum bulbs that advertise XY to map color commands
to their nearest achievable white temperature. The default remains capability-based;
this presentation override does not alter the device or HA capabilities.

Storybook: **Cards / Wall Panel / Idle Details** demonstrates a 30-second timeout
and a white-spectrum kitchen light that advertises XY. Mock regression:
`scripts/check-wall-idle-browser.mjs`.

### Camera monitor and security heading

`custom:luma-camera-monitor-card` groups camera previews and their latest events in one card. Each entry in `cameras` takes a `name`, a low-resolution `preview_entity`, a `timeline_entity` with an `events` attribute, and a `live_card` configuration for the full-quality view. The camera-specific and combined timelines open in a shared viewer. The overview previews are released while that viewer is open. The live player owns its mute and fullscreen controls. Recordings use the browser video controls and start muted.

```yaml
type: custom:luma-camera-monitor-card
group_seconds: 30
max_events: 24
cameras:
  - name: Entrance
    preview_entity: camera.entrance_low
    timeline_entity: sensor.entrance_timeline
    live_card:
      type: custom:advanced-camera-card
      cameras:
        - camera_entity: camera.entrance_high
          live_provider: ha
          dimensions:
            layout:
              fit: contain
      view:
        default: live
      menu:
        style: overlay
        buttons:
          fullscreen:
            enabled: true
          mute:
            enabled: true
```

`custom:luma-security-heading-card` renders a flat page heading and live alarm state. Optional `doors` and `motion` lists accept `entity` and `name` pairs. Set `display: sensors` for the fixed rows and motion-sensor detail sheet. Pair it with `display: security` on a Luma alarm card in a dashboard grid using `match_row_height: true` to align the card boundaries. An active door or motion sensor adds a clickable summary, and unavailable sensors have a separate status.

```yaml
type: custom:luma-security-heading-card
alarm_entity: alarm_control_panel.home
doors:
  - entity: binary_sensor.front_door
    name: Front door
motion:
  - entity: binary_sensor.hall_motion
    name: Hall
```

### Maintenance overview

Use `custom:luma-maintenance-card` for a task-first home or equipment
maintenance view. It fits within 1060 px, shows up to three tasks on the page,
and opens longer lists and missing readings in the shared bottom sheet.

```yaml
type: custom:luma-maintenance-card
groups:
  - id: air
    title: Air care
    icon: mdi:air-purifier
    items:
      - entity: sensor.purifier_pre_filter
        name: Pre-filter
        summary: true
        format: number
        unit: h
        below: 24
        task: Clean the pre-filter
```

- A group has a unique `id`, a `title`, and an `icon`. Use `items` for
  individual readings, `list: { title, items }` for a numeric list ordered
  lowest first, or `batteries: { warning_below, critical_below }` to discover
  battery percentage sensors. Battery discovery accepts `exclude` entity IDs
  and `exclude_platforms` and ignores hidden or disabled entries.
- Use `summary: true` to show a group item on the page. A numeric list summarizes
  its lowest measured value. Group `links` accept `{ label, url }` and appear
  in the detail sheet.
- Use a `task` label with `due_states`, `above`, or `below` to surface an
  actionable reading. `critical_below` assigns the highest priority and
  `priority: planned` puts matching tasks after current work. Threshold
  comparisons are strict. Missing data remains inspectable.
- Items support `format: number` or `date`, `unit`, `decimals`, `states`,
  `note`, and a `url` for a relevant Home Assistant destination. For a service
  button use `action: { label, confirm, service, target }` with an entity ID as
  the target. Service actions require an inline confirmation.

Set a group’s optional `hash` to open its details from a dashboard link, such
as `/lovelace/maintenance#battery`. For bin collections, add `waste` to a
group with `hash`, `items: [{ entity, name, icon }]`, and an
`acknowledgement_entity` in the `input_boolean` domain. The item sensors
supply `daysTo`. `due_days` defaults to 1. The overview groups the nearest
collection types and offers a confirmed acknowledgement while they are due.

### Equipment operation

Use `custom:luma-operation-card` for current equipment state, measurements,
and actions on one surface. Set `name`, optionally `icon`, and supply
`states` in precedence order. A state can provide `label`, `note`,
`icon`, `tone`, and `moving`. Conditions in `when` all have to match.
Conditions use `entity` and state or numeric criteria. Use `missing: true`
for inaccessible entities.

`readings` accept an `entity`, `label`, optional `when`, `state_map`,
`decimals`, `unit`, or `format: date | time | duration`. Set `more_info`
to open source details or `control: select | fan-speed` for supported
option entities. Use `progress: { entity, when, label }` for a 0–100
measurement gated by real activity.

Each action has a `label`, optional `when` and `any` condition lists,
optional `requires` entity IDs, and a standard Lovelace `action`.
Use `confirm` for a second, inline confirmation. `visible_when` conditions
hide the whole card. Use `embedded: true` inside a popup. Irrigation zone
cards also accept `start_when` and `start_any`; those guards apply only
to starting a timed zone, so stopping remains reachable while it runs.

### Room cleaning

`custom:luma-vacuum-area-card` lets users choose one or more areas and a single
cleaning mode for the run. Set up the robot's area mapping in Home Assistant
first. Use Home Assistant area IDs for `areas`. A mapped area can include
several robot map segments. Each area also accepts `name` and `icon`.

```yaml
type: custom:luma-vacuum-area-card
entity: vacuum.robot
mode_entity: select.robot_cleaning_mode
areas:
  - area_id: living_room
    icon: mdi:sofa-outline
  - area_id: hallway
    icon: mdi:door
modes:
  - value: vacuum
    label: Vacuum
  - value: mop
    label: Mop
  - value: vac_and_mop
    label: Both
    summary: Vacuum and mop
confirmation_readings:
  - label: Suction
    entity: vacuum.robot
    attribute: fan_speed
    modes: [vacuum, vac_and_mop]
    state_map: { max: Maximum }
  - label: Water level
    entity: select.robot_mop_intensity
    modes: [mop, vac_and_mop]
```

The robot needs to support `vacuum.clean_area`. The current value of
`mode_entity` is preselected when it matches a configured mode. After
confirmation the card checks the robot's current area mapping and waits for
any mode change to be reported by Home Assistant before starting. Use
`ready_when` for additional equipment conditions such as a dock status sensor
and `waiting_message` to explain why the start action is disabled.

Optional `confirmation_readings` show live entity states or attributes under
the selected rooms and mode. Use `modes` to show a reading only when it applies
and `state_map` for custom labels. If a displayed value changes while preparing
the robot, the card shows the new values and asks for confirmation again.

### Luma Policy

`custom:luma-policy-card` shows the controller's effective readings, saved overrides, and
grouped setting editors. `policy_entity` is a sensor with `deploy`, `effective` and
`overrides` maps keyed by setting. It can expose `revision` and `last_error` for feedback.
The reset control is optional and requires a separate press to confirm.

```yaml
type: custom:luma-policy-card
policy_entity: sensor.charger_policy
reset_entity: button.charger_reset_policy
status:
  entity: sensor.charger_policy_state
  states:
    winter:
      label: Winter hybrid
      tone: warning
      detail: The learned solar window is short.
summary:
  - entity: sensor.charger_effective_import
    label: Effective import limit
details:
  - entity: sensor.charger_learned_days
    label: Days of data
groups:
  - name: Seasonal limits
    icon: mdi:solar-power
    sections:
      - title: Solar window
        fields:
          - key: low
            entity: number.charger_window_min
            label: Short window
          - key: high
            entity: number.charger_window_max
            label: Long window
limits:
  - lower: low
    upper: high
    strict: true
```

Fields use the Home Assistant number entity's range, step and unit, or a switch for
boolean values. Use optional `limits` to preserve ordering between fields during a
multi-setting save. Luma waits for the controller's effective value before applying the
next change and reports any partial save.

### Luma EV Solar Intelligence

`custom:luma-ev-solar-intelligence-card` combines the current charging decision,
learned solar window, remaining energy estimate, and the two start thresholds.
Configure `readiness_entity`, `window_start_entity`, `window_end_entity`,
`expected_charge_entity`, `pv_threshold_entity`, `start_confidence_entity`
and `start_confidence_threshold_entity`. Window endpoints are timestamp sensors;
the window is shown in Home Assistant's local time zone. The power threshold is
expressed in watts. Optional charger, controller, ownership and telemetry entities
provide live charging, fault, and availability states.

`history` accepts the settings of `custom:luma-history-card` and uses Recorder
measurements below the learned estimate. Set `diagnostics` to a list of groups with
`name` and `readings`. Each reading takes an `entity`, a `label` and an optional
`state_map`. The groups appear in the shared bottom sheet.
