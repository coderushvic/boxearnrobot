import React from "react";
import { createRoot } from "react-dom/client";
import App, { CreatorCreditsPopup } from "./App.jsx";
import "./styles.css";

// Mount the creator popup in its own React root so app loading, authentication,
// onboarding, or an unrelated App render error cannot prevent it from appearing.
const creatorPopupHost = document.createElement("div");
creatorPopupHost.id = "creator-credits-root";
document.body.appendChild(creatorPopupHost);

createRoot(creatorPopupHost).render(
  <React.StrictMode>
    <CreatorCreditsPopup />
  </React.StrictMode>
);

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
