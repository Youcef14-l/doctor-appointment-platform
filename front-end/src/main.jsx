import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { DemoProvider } from "./context/demo-context";
import App from "./App";
import "@/styles/globals.css";
import "@/styles/pages.css";

// The router and demo data are shared by every page.
createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <DemoProvider>
        <App />
      </DemoProvider>
    </BrowserRouter>
  </React.StrictMode>,
);
