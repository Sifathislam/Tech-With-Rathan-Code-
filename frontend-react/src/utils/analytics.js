// src/utils/analytics.js
import ReactGA from "react-ga4";

const GA_ID = import.meta.env.VITE_GOOGLE_ANALYTICS; 

export function initGA() {
  ReactGA.initialize(GA_ID);
  console.log(ReactGA.initialize(GA_ID))
}

export function trackPage(path) {
  ReactGA.send({
    hitType: "pageview",
    page: path,
  });
}

export function trackButton(label) {
  ReactGA.event({
    category: "Button",
    action: "Click",
    label: label,
  });
}

export function trackAPI(label, isError = false) {
  ReactGA.event({
    category: "API",
    action: isError ? "Error" : "Call",
    label,
  });
}
