// src/components/TrackableButton.jsx
import React from "react";
import { trackButton } from "../utils/analyticsButton";

/**
 * @param {string} category - GA category (default: "Button")
 * @param {string} action - GA action (default: "Click")
 * @param {string} eventLabel - Label for GA event
 * @param {string} type - optional type for payment buttons: one_time | checkout | subscription
 * @param {function} onClick - actual button logic
 */
export default function TrackableButton({
  type,         // GA type
  htmlType,     // HTML button type: submit/button/reset
  category = "Button",
  action = "Click",
  eventLabel,
  onClick,
  children,
  ...props
}) {
  const handleClick = (e) => {
    let label = eventLabel || "Unknown Button";
    let value = 0;

    if (type) {
      const typeLabelMap = {
        one_time: "One-time Purchase",
        checkout: "Normal Checkout",
        subscription: "Subscription Purchase",
      };
      label = label || typeLabelMap[type] || "Unknown Payment";
      value =
        type === "one_time" ? 1 :
        type === "checkout" ? 2 :
        type === "subscription" ? 3 : 0;
    }

    // Track GA event
    trackButton({ category, action, label, value });

    if (onClick) onClick(e);
  };

  return (
    <button type={htmlType || "button"} onClick={handleClick} {...props}>
      {children}
    </button>
  );
}
