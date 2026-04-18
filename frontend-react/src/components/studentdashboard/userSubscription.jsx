import {
  AlertTriangle,
  CalendarDays,
  CheckCircle,
  CreditCard,
  Repeat,
  XCircle,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { Link, useLocation } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import MyCourses from "./MyCourses";

export default function UserSubscription() {
  const [subscription, setSubscription] = useState(null);
  const [subscriptionUpdated, setSubscriptionUpdated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const location = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const session_id = params.get("session_id");

    // Check if we already called the API for this session
    const calledSessionId = sessionStorage.getItem(
      "lifetime_subscription_session_id"
    );

    if (session_id && calledSessionId !== session_id) {
      axiosInstance
        .post("/update-lifetime-subscription/", {
          payment_method: "stripe",
          session_id: session_id,
        })
        .then(() => {
          // Mark as called
          sessionStorage.setItem(
            "lifetime_subscription_session_id",
            session_id
          );

          // Optional: remove session_id from URL
          const newUrl = window.location.origin + window.location.pathname;
          window.history.replaceState({}, document.title, newUrl);
          setSubscriptionUpdated(true);
        })
        .catch(() => {
          // Optionally, handle errors silently or show a user-friendly message
        });
    } else {
      // No update needed, still allow fetching subscription
      setSubscriptionUpdated(true);
    }
  }, [location]);

  useEffect(() => {
    const fetchSubscription = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await axiosInstance.get("/user/subscription-detail/");
        if (response.data.subscription_active === true) {
          setSubscription(response.data);
        }
      } catch (err) {
        setError(
          err.response?.data?.message || err.message || "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchSubscription();
  }, [subscriptionUpdated]);

  const formatDate = (dateString) =>
    new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  const getPaymentMethod = (sub) => {
    if (sub?.stripe_customer_id) return "Stripe";
    if (sub?.razorpay_customer_id) return "Razorpay";
    return "Unknown";
  };

  const getStatusBadge = (sub) => {
    if (sub?.is_canceled)
      return <span className="badge bg-danger">Cancelled</span>;
    if (sub?.is_active) return <span className="badge bg-success">Active</span>;
    return <span className="badge bg-secondary">Inactive</span>;
  };

  const handleCancelSubscription = async (id) => {
    if (!confirm("Are you sure you want to cancel your subscription?")) return;
    
    try {
      const response = await axiosInstance.post("/cancel-subscription/", {
        subscription_id: id,
      });

      if (response.data.success) {
        alert(response.data.message);
        // Optionally refresh subscription state/UI here
        setSubscription((prev) => ({
          ...prev,
          auto_renew: false,
          is_canceled: true,
        }));
      } else {
        alert("Something went wrong. Please try again.");
      }
    } catch (error) {
      console.error("error", error);
      alert(error.response?.data?.error || "Failed to cancel subscription.");
    }
  };

  // if (loading) {
  //   return (
  //     <div className="loading-container vh-100">
  //       <img src={spinner} alt="Loading..." className="spinner" />
  //     </div>
  //   );
  // }

  if (!subscription) {
    return (
      <>
        <Helmet>
          <title>Subscription - Tech With Rathan</title>
        </Helmet>
        <p className="text-center text-muted mt-5">
          You don't have any subscription.
        </p>
      </>
    );
  }

  return (
    <>
      <div className="container mb-2">
        <div className="row justify-content-center">
          <div
            className="card  shadow-sm border-1"
            style={{ backgroundColor: "transparent" }}
          >
            <div className="card-body p-4">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h4 className="card-title d-flex align-items-center gap-2 mb-0">
                  <CheckCircle className="text-success" size={24} />
                  Current Subscription
                </h4>
                <Link
                  to="/subscription/history"
                  className="d-flex align-items-center gap-2 text-decoration-underline text-primary"
                >
                  <i className="bi bi-clock-history fa-fw" />
                  <span>Subscription History</span>
                </Link>
              </div>

              <hr />
             {/* Canceled Alert */}
              {subscription?.is_canceled && (
                <div className="bg-light border-start border-4 border-danger rounded px-3 py-2 d-flex align-items-start gap-2 mb-3">
                  <AlertTriangle size={18} className="text-danger" />
                  <small className="text-muted">
                    This subscription’s{" "}
                    <span className="fw-semibold text-warning">
                      auto-renewal is canceled
                    </span>
                    . It will expire on{" "}
                    <strong>{formatDate(subscription?.end_date)}</strong>
                    {subscription?.is_switched_plan && (
                      <>
                        {" "}and after that, your{" "}
                        <span className="fw-semibold text-success">yearly plan</span>{" "}
                        will start.
                      </>
                    )}
                  </small>
                </div>
              )}
              <div className="row g-4">
                {/* Plan */}
                <div className="col-6 d-flex justify-content-between align-items-center">
                  <span className="text-muted fw-medium">Plan</span>
                  <span className="fw-semibold">{subscription?.name}</span>
                </div>

                {/* Status */}
                <div className="col-6 d-flex justify-content-between align-items-center">
                  <span className="text-muted fw-medium">Status</span>
                  {getStatusBadge(subscription)}
                </div>

                {/* Payment Method */}
                <div className="col-6 d-flex justify-content-between align-items-center">
                  <span className="text-muted fw-medium d-flex align-items-center gap-1">
                    <CreditCard size={16} />
                    Payment Method
                  </span>
                  <span>{getPaymentMethod(subscription)}</span>
                </div>

                {/* Start Date */}
                <div className="col-6 d-flex justify-content-between align-items-center">
                  <span className="text-muted fw-medium d-flex align-items-center gap-1">
                    <CalendarDays size={16} />
                    Start Date
                  </span>
                  <span>{formatDate(subscription?.start_date)}</span>
                </div>

                {/* Auto Renew */}
                <div className="col-6 d-flex justify-content-between align-items-center">
                  <span className="text-muted fw-medium d-flex align-items-center gap-1">
                    <Repeat size={16} />
                    Auto Renew
                  </span>
                  <span
                    className={
                      subscription?.auto_renew ? "text-success" : "text-danger"
                    }
                  >
                    {subscription?.auto_renew ? "Enabled" : "Disabled"}
                  </span>
                </div>

                {/* End Date */}
                <div className="col-6 d-flex justify-content-between align-items-center">
                  <span className="text-muted fw-medium d-flex align-items-center gap-1">
                    <CalendarDays size={16} />
                    End Date
                  </span>
                  <span>
                    {subscription?.end_date
                      ? formatDate(subscription.end_date)
                      : "Lifetime"}
                  </span>
                </div>
              </div>

              {/* Cancel Subscription Button */}
              {subscription?.auto_renew && (
                <div className="mt-4 d-flex justify-content-end">
                  <button
                    type="button"
                    className="btn btn-outline-danger d-flex align-items-center gap-2"
                    onClick={() => handleCancelSubscription(subscription?.id)}
                  >
                    <XCircle size={18} />
                    Cancel Subscription
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <MyCourses
        fetchSubscriptionCourses={true}
        subscriptionUpdated={subscriptionUpdated}
      />
      <Helmet>
        <title>Subscription - Tech With Rathan</title>
      </Helmet>
    </>
  );
}
