import { createApp } from "vue";
import "@fontsource-variable/inter/opsz.css";
import "./styles/tokens.css";
import "./styles/designs";
import "./styles/base.css";
import App from "./App.vue";
import { initAppearance } from "./state/appearance";
import { boot } from "./state/app";

initAppearance();
createApp(App).mount("#app");
void boot();

// Offline nutzbar: Service Worker aus vite-plugin-pwa, nur im Build
if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol) && !import.meta.env.DEV) {
  void import("virtual:pwa-register").then(({ registerSW }) => registerSW({ immediate: true }));
}
