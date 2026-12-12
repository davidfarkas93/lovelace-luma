export const energyPreviewTabs = {
  type: "custom:luma-route-tabs-card",
  name: "Energia",
  routes: [
    { url: "#overview", label: "Áttekintés", icon: "mdi:lightning-bolt-outline" },
    { url: "#solar", label: "Napenergia", icon: "mdi:solar-power" },
    { url: "#grid", label: "Hálózat", icon: "mdi:transmission-tower" },
    { url: "#charging", label: "Autótöltés", icon: "mdi:ev-station" },
    { url: "#simulation", label: "Akkuszimulátor", icon: "mdi:solar-battery" },
  ],
};
