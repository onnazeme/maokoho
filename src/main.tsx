import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { I18nProvider } from "./i18n";
import { DeveloperTextRegistryProvider } from "./developer-text/registry";
import "@fontsource-variable/noto-sans-jp/wght.css";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <I18nProvider>
      <DeveloperTextRegistryProvider>
        <App />
      </DeveloperTextRegistryProvider>
    </I18nProvider>
  </StrictMode>,
);
