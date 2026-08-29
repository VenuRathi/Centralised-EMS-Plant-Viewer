export const APP_META = {
  systemName: "FFPL Industrial Energy Monitoring",
  productName: "Central Plant LAN View",
  version: import.meta.env.VITE_APP_VERSION || "Plant LAN v0.1.0",
  deploymentMode: "Central read-only dashboard",
} as const;
