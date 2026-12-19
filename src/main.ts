import "@fontsource-variable/schibsted-grotesk";
import "./styles/app.css";
import { mount } from "axiomjs";
import { router } from "./router";
import { preferences, ui } from "./state/app";
import { savePreferences } from "./state/preferences";

// Restores at once, before the first render, so that the theme never flashes.
savePreferences(preferences);

const tell = () => ui.notify({ id: crypto.randomUUID(), tone: "error", message: "Something went wrong. If the page looks wrong, reload it." });

mount(router.outlet(), document.querySelector("#app"), {
  onError(error) {
    console.error(error);
    tell();
  },
});

// `onError` does not receive rejections of asynchronous event handlers. The browser logs them itself.
addEventListener("unhandledrejection", tell);
