// src/utils/analyticsButton.js
import ReactGA from "react-ga4";

/**
 * Send GA event for any button
 * @param {string} category - GA category
 * @param {string} action - GA action
 * @param {string} label - GA label
 * @param {number} value - optional value
 */
export function trackButton({ category, action, label, value = 0 }) {
  ReactGA.event({
    category,
    action,
    label,
    value,
    nonInteraction: false,
  });
}
