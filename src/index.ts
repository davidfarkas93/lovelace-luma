import "./cards/luma-hero-card";
import "./cards/luma-home-hero-card";
import "./cards/luma-home-heading-card";
import "./cards/luma-control-card";
import "./cards/luma-light-fader-card";
import "./cards/luma-wall-panel-card";
import "./cards/luma-control-group-card";
import "./cards/luma-metric-card";
import "./cards/luma-metric-group-card";
import "./cards/luma-maintenance-card";
import "./cards/luma-operation-card";
import "./cards/luma-vacuum-area-card";
import "./cards/luma-room-card";
import "./cards/luma-room-strip-card";
import "./cards/luma-comfort-card";
import "./cards/luma-thermostat-list-card";
import "./cards/luma-climate-card";
import "./cards/luma-climate-flow-card";
import "./cards/luma-tab-card";
import "./cards/luma-agenda-card";
import "./cards/luma-active-card";
import "./cards/luma-popup-card";
import "./cards/luma-alarm-card";
import "./cards/luma-heading-card";
import "./cards/luma-sensor-grid-card";
import "./cards/luma-remote-card";
import "./cards/luma-gate-card";
import "./cards/luma-gate-group-card";
import "./cards/luma-cover-card";
import "./cards/luma-cover-group-card";
import "./cards/luma-temperature-card";
import "./cards/luma-disclosure-card";
import "./cards/luma-energy-flow-card";
import "./cards/luma-energy-overview-card";
import "./cards/luma-energy-mix-card";
import "./cards/luma-navigation-card";
import "./cards/luma-navbar-card";
import "./cards/luma-route-tabs-card";
import "./cards/luma-history-card";
import "./cards/luma-homelab-hero-card";
import "./cards/luma-rack-cooling-card";
import "./cards/luma-irrigation-hero-card";
import "./cards/luma-irrigation-schedule-card";
import "./cards/luma-irrigation-zone-card";
import "./cards/luma-irrigation-program-card";
import "./cards/luma-logbook-card";
import "./cards/luma-update-card";
import "./cards/luma-timeline-card";
import "./cards/luma-camera-activity-card";
import "./cards/luma-camera-monitor-card";
import "./cards/luma-security-heading-card";
import "./cards/luma-action-card";
import "./cards/luma-weather-hero-card";
import "./cards/luma-weather-forecast-card";
import "./cards/luma-weather-hourly-card";
import "./cards/luma-weather-details-card";
import "./cards/luma-iframe-card";
import "./cards/luma-waste-card";
import "./cards/luma-lawn-card";
import "./cards/luma-battery-card";
import "./cards/luma-layout-card";
import "./cards/luma-dashboard-grid-card";
import "./cards/luma-appliance-card";
import "./cards/luma-entity-grid-card";
import "./cards/luma-service-grid-card";
import "./cards/luma-storage-card";
import "./cards/luma-discovery-card";
import "./cards/luma-attention-card";
import "./cards/luma-quick-access-card";
import "./cards/luma-household-context-card";
import "./cards/luma-daily-report-card";
import "./cards/luma-period-stats-card";
import "./cards/luma-session-browser-card";
import "./cards/luma-ev-control-card";
import "./cards/luma-ev-mode-card";
import "./cards/luma-ev-overview-card";
import "./cards/luma-ev-solar-readiness-card";
import "./cards/luma-ev-solar-intelligence-card";
import "./cards/luma-policy-card";

const cards = [
  { type:"luma-agenda-card", name:"Luma Agenda", description:"Compact next calendar events and shopping-list count with configurable detail cards." },
  { type:"luma-vacuum-area-card", name:"Luma Vacuum Area", description:"Choose rooms, review the cleaning settings and confirm one run." },
  { type:"luma-operation-card", name:"Luma Operation", description:"A live device state, readings and guarded actions on one surface." },
  { type:"luma-maintenance-card", name:"Luma Maintenance", description:"A task-first maintenance page with live readings and detail sheets." },
  { type:"luma-metric-group-card", name:"Luma Metric Group", description:"A compact shared surface for related, independently navigable metrics." },
  { type:"luma-home-heading-card", name:"Luma Home Heading", description:"A compact responsive greeting, current weather and optional clothing advice." },
  { type:"luma-dashboard-grid-card", name:"Luma Dashboard Grid", description:"Responsive dashboard grid with per-card spans at desktop, tablet and mobile widths." },
  { type:"luma-gate-group-card", name:"Luma Gate Group", description:"Compact gate status with inline confirmation and a separate control sheet." },
  { type:"luma-room-strip-card", name:"Luma Room Strip", description:"A responsive shared surface for room summaries and existing room controls." },
  { type:"luma-light-fader-card", name:"Luma Light Fader", description:"Vertical touch brightness control with local drag feedback and one service call on release." },
  { type:"luma-wall-panel-card", name:"Luma Wall Panel", description:"Viewport-filling wall display with vertical light faders, scenes, shutter controls and shortcuts. Explicit-entity updates, no polling." },
  { type:"luma-daily-report-card", name:"Luma Daily Report", description:"Focused previous-day interpretation with a minimal hero presentation and full metadata, evidence and chronology in the shared detail sheet." },
  { type:"luma-household-context-card", name:"Luma Household Context", description:"Review and approve durable household knowledge, conditional exceptions and rule change history." },
  { type:"luma-attention-card", name:"Luma Attention", description:"Compact system alerts and updates, with searchable views for alerts and monitoring sources." },
  { type:"luma-quick-access-card", name:"Luma Quick Access", description:"Flat sheet sections for scenes, active and frequently used lights, and related controls." },
  { type:"luma-ev-overview-card", name:"Luma EV Overview", description:"Context-aware EV charging state, Solar opportunity and live charging-source overview." },
  { type:"luma-ev-solar-readiness-card", name:"Luma EV Solar Readiness", description:"Canonical EV Solar recommendation with operational overrides and the current or next useful charging window." },
  { type:"luma-ev-solar-intelligence-card", name:"Luma EV Solar Intelligence", description:"Charging decision, learned solar window, measured history, and grouped diagnostics." },
  { type:"luma-policy-card", name:"Luma Policy", description:"Live controller policy, active overrides, and guarded settings sheets." },
  { type:"luma-ev-mode-card", name:"Luma EV Mode", description:"Persistent EV charging strategy selector with confirmed mode changes." },
  { type:"luma-ev-control-card", name:"Luma EV Control", description:"Temporary Charge Now override with lifecycle-aware handoff to the persistent base mode." },
  { type:"luma-session-browser-card", name:"Luma Session Browser", description:"Swipeable Recorder-backed completed-session history with a retained recent-session fallback." },
  { type:"luma-period-stats-card", name:"Luma Period Stats", description:"Compact swipeable day, month and year energy statistics with source attribution." },
  { type:"luma-storage-card", name:"Luma Storage", description:"Unified disk capacity, temperature and SMART health with configurable state/attribute sources." },
  { type:"luma-service-grid-card", name:"Luma Services", description:"Unified application availability, container counts and confirmed stack operations with runtime discovery." },
  { type:"luma-discovery-card", name:"Luma Discovery", description:"Fast runtime discovery for favorites, incidents, infrastructure updates, and Komodo deployments." },
  { type:"luma-navbar-card", name:"Luma Navbar", description:"Consistent primary navigation, a grouped menu and an active-media dock with dashboard-independent controls." },
  { type:"luma-route-tabs-card", name:"Luma Route Tabs", description:"Accessible, scrollable section-page links with active-route matching." },
  { type:"luma-security-heading-card", name:"Luma Security Heading", description:"Compact alarm status with open-door and motion indicators." },
  { type:"luma-camera-monitor-card", name:"Luma Camera Monitor", description:"Low-resolution previews and a shared camera and recording viewer." },
  { type:"luma-camera-activity-card", name:"Luma Camera Activity", description:"Latest recorded camera event with quiet context and distinct live-view shortcuts." },
  { type:"luma-layout-card", name:"Luma Layout", description:"A responsive card grid with independent desktop, tablet and mobile columns and an optional shared background." },
  { type:"luma-appliance-card", name:"Luma Appliance", description:"A contextual appliance status card with remaining time and progress." },
  { type:"luma-entity-grid-card", name:"Luma Entity Grid", description:"A fast runtime-filtered responsive entity collection without auto-entities templates." },
  { type:"luma-battery-hero-card", name:"Luma Battery Hero", description:"A dynamic low-battery overview with critical and warning counts." },
  { type:"luma-battery-grid-card", name:"Luma Battery Grid", description:"Runtime-discovered and sorted battery entities without auto-entities templates." },
  { type:"luma-lawn-hero-card", name:"Luma Lawn Hero", description:"A contextual robot mower hero with live state, battery and progress." },
  { type:"luma-lawn-control-card", name:"Luma Lawn Control", description:"A confirmed start, resume and stop controller with live task progress." },
  { type:"luma-waste-hero-card", name:"Luma Waste Hero", description:"A contextual collection overview with urgency and acknowledgement state." },
  { type:"luma-waste-collection-card", name:"Luma Waste Collection", description:"A polished next-collection card for waste schedule sensors." },
  { type:"luma-waste-ack-card", name:"Luma Waste Acknowledgement", description:"A confirmed collection preparation acknowledgement." },
  { type:"luma-weather-hero-card", name:"Luma Weather Hero", description:"Current conditions with an optional weather overview and interactive 24-hour chart." },
  { type:"luma-weather-forecast-card", name:"Luma Weather Forecast", description:"A responsive daily outlook with aligned conditions, shared temperature bands and accessible detail sheets." },
  { type:"luma-weather-hourly-card", name:"Luma Weather Hourly", description:"A scrollable 24-hour temperature, rain and wind outlook." },
  { type:"luma-weather-details-card", name:"Luma Weather Details", description:"A compact current weather, sun and recent precipitation panel." },
  { type:"luma-iframe-card", name:"Luma Iframe", description:"A polished responsive frame for maps and embedded dashboards." },
  { type:"luma-action-card", name:"Luma Action", description:"A compact reusable action, scene, or navigation card with optional confirmation." },
  { type:"luma-timeline-card", name:"Luma Timeline", description:"A responsive camera timeline with related-event grouping and authenticated video playback." },
  { type:"luma-update-card", name:"Luma Update", description:"An update installer with confirmation and live installation progress." },
  { type:"luma-logbook-card", name:"Luma Logbook", description:"A recorder-backed, grouped and collapsible event timeline." },
  { type:"luma-irrigation-program-card", name:"Luma Irrigation Program", description:"A confirmed irrigation program launcher with live progress." },
  { type:"luma-irrigation-zone-card", name:"Luma Irrigation Zone", description:"An adjustable timed zone controller with confirmation and live progress." },
  { type:"luma-irrigation-schedule-card", name:"Luma Irrigation Schedule", description:"A persistent weekday or every-N-days schedule controller with next-run preview." },
  { type:"luma-irrigation-hero-card", name:"Luma Irrigation Hero", description:"A contextual irrigation system header." },
  { type:"luma-rack-cooling-card", name:"Luma Rack Cooling", description:"A responsive rack thermal and fan controller summary." },
  { type:"luma-homelab-hero-card", name:"Luma Homelab Hero", description:"A dynamic Homelab health hero aggregating Kuma, Komodo and infrastructure incidents." },
  { type:"luma-history-card", name:"Luma History", description:"Recorder history and calendar statistics with attribute series, activity shading, range selection and touch inspection." },
  { type:"luma-energy-flow-card", name:"Luma Energy Flow", description:"Live solar, home and grid power flow." },
  { type:"luma-climate-flow-card", name:"Luma Climate Flow", description:"Live heating, cooling and hot water activity from the boiler and climate equipment." },
  { type:"luma-energy-overview-card", name:"Luma Energy Overview", description:"Measured solar, home and grid balance with a compact daily summary." },
  { type:"luma-energy-mix-card", name:"Luma Energy Mix", description:"A polished live or session energy-source split with totals and percentages." },
  { type:"luma-navigation-card", name:"Luma Navigation", description:"A polished contextual navigation card." },
  { type:"luma-disclosure-card", name:"Luma Disclosure", description:"A compact expandable container for related controls." },
  { type:"luma-temperature-card", name:"Luma Temperature", description:"A visual room-temperature comparison with comfort-aware color and scale." },
  { type:"luma-cover-card", name:"Luma Cover", description:"A responsive cover controller with position, motion state, progress and confirmation." },
  { type:"luma-cover-group-card", name:"Luma Cover Group", description:"A room or whole-home shutter control with live position and a shortcut to its details sheet." },
  { type:"luma-gate-card", name:"Luma Gate", description:"A confirmed gate and garage controller." },
  { type:"luma-remote-card", name:"Luma Remote", description:"A compact Android TV remote controller." },
  { type:"luma-sensor-grid-card", name:"Luma Sensor Grid", description:"A responsive sensor summary with collapsible normal states and visible exceptions." },
  { type:"luma-heading-card", name:"Luma Heading", description:"A compact section heading with an optional active count and lights-off button." },
  {
    type:"luma-alarm-card",name:"Luma Alarm",description:"A contextual alarm status and arming-mode controller.",
  },
  {
    type:"luma-popup-card",name:"Luma Popup",description:"A responsive Material 3 inspired hash-driven bottom sheet.",
  },
  {
    type:"luma-active-card",name:"Luma Active",description:"A dynamic active-entity list driven by reusable runtime rules.",
  },
  {
    type:"luma-tab-card",name:"Luma Tabs",description:"A compact tab container with keyboard navigation for native and custom Lovelace cards.",
  },
  {
    type:"luma-climate-card",name:"Luma Climate",description:"Climate controls and a thermostat summary with current/target temperatures and actual heating activity.",
  },
  {
    type:"luma-comfort-card",name:"Luma Comfort",description:"Indoor comfort summary and detail views with room activity and integrated climate controls.",
  },
  {
    type:"luma-thermostat-list-card",name:"Luma Thermostat List",description:"Comparable room thermostats with measured and target temperatures, heat demand and optional adjacent climate controls.",
  },
  {
    type:"luma-room-card",name:"Luma Room",description:"A contextual room card with environment and quick controls.",
  },
  {
    type:"luma-metric-card",name:"Luma Metric",description:"Primary and secondary measurements with optional compact reading or device-status presentation.",
  },
  {
    type: "luma-control-group-card",
    name: "Luma Control Group",
    description: "Responsive entity controls with an optional compact icon-and-name mode for scene selectors.",
  },
  {
    type: "luma-control-card",
    name: "Luma Control",
    description: "A responsive entity control with mapped state, contextual accent, and actions.",
  },
  {
    type: "luma-home-hero-card",
    name: "Luma Home Hero",
    description: "A weather-aware home hero with notifications, compact clothing advice and hourly weather details.",
  },
  {
    type: "luma-hero-card",
    name: "Luma Hero",
    description: "A responsive hero with live state, chips, banners and optional daily summaries opening shared report details.",
  },
];

window.customCards = window.customCards || [];
for (const card of cards) {
  if (!window.customCards.some((registered) => registered.type === card.type)) {
    window.customCards.push({
      ...card,
      preview: true,
      documentationURL: "https://github.com/davidfarkas93/lovelace-luma",
    });
  }
}

console.info(
  "%c LUMA %c 0.97.0 ",
  "color: white; background: #6d78c5; font-weight: 700; border-radius: 4px 0 0 4px; padding: 2px 5px;",
  "color: #6d78c5; background: #eef0ff; border-radius: 0 4px 4px 0; padding: 2px 5px;",
);
