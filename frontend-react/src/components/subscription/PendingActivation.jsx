import { useEffect, useState } from "react";
import axiosInstance from "../../../axiosInstance";
import spinner from "../../../public/assets/images/loading-spinner-new.gif";


export default function PendingActivation() {
  const [active, setActive] = useState(false);
  const [plan, setPlan] = useState("");
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await axiosInstance.get("/user/subscription_finder/");
        if (res.data.subscription_active) {
          setActive(true);
          setPlan(res.data.name);
          setChecking(false);
          clearInterval(interval);
          setTimeout(() => {
            window.location.href = "/subscription"; // or dashboard
          }, 1750);
        }
      } catch (error) {}
      finally {
        setChecking(false);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  if (active)
    return (
      <div className="pending-activation text-center py-4">
        <div className="activated-check mb-2">
          <svg width="52" height="52" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="34" fill="#e6fcf4" stroke="#10b981" strokeWidth="3"/>
            <polyline points="28,42 38,52 54,34" fill="none" stroke="#10b981" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h2 className="text-success mb-1 fw-semibold" style={{ fontSize: "1.25rem", letterSpacing: "0.5px" }}>Subscription Activated</h2>
        <p className="mb-1" style={{ fontSize: "1rem", color: "#333" }}>Plan: <b>{plan}</b></p>
        <div className="redirecting-bar mt-3 mb-2" style={{ height: "6px" }}>
          <div className="redirecting-indicator"></div>
        </div>
        <p className="text-muted small" style={{ fontSize: "0.92rem" }}>Redirecting you now...</p>
      </div>
    );

  return (
    <div className="pending-activation text-center py-4">
       <div className="loader-title mb-3">
       <img src={spinner} alt="Loading..." style={{ width: 60, height: 60, objectFit: "contain" }}/>
      </div>
      <h2 className="mb-1 fw-semibold" style={{ color: "#22d3ee", fontSize: "1.15rem" }}>Processing Payment</h2>
      <p className="mb-2" style={{ fontSize: "0.98rem", color: "#444" }}>Your payment is received. Your subscription will be activated shortly.</p>
      <p className="text-muted mb-3" style={{ fontSize: "0.92rem" }}>Please do not leave this page.</p>
      {checking}
    </div>
  );
}