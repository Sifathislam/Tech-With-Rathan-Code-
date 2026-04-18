import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import LoginModal from "../subscription/LoginModal";
import TrackableButton from "../TrackableButton";
import SubscriptionCardSkeleton from "./SubscribeCardSkeleton";

const OnetimePurchaseCard = ({
  plan,
  isPopular = false,
  onSubscribe,
  onSubscriptionPayment,
  discount_for_lifetime = 0,
  planLoading,
}) => {
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );
  const [showLoginModal, setShowLoginModal] = useState(false);
  const handleShowLogin = () => setShowLoginModal(true);
  const handleCloseLogin = () => setShowLoginModal(false);

  const handleLoginSuccess = (userData) => {
    setIsLoggedIn(true);
  };

  useEffect(() => {
    if (isLoggedIn) {
      const fetchSubscription = async () => {
        setLoading(true);
        setError(null);
        try {
          const response = await axiosInstance.get(
            "/user/subscription-detail/"
          );
          setSubscription(response.data);
        } catch (err) {
          setError(
            err.response?.data?.message || err.message || "Something went wrong"
          );
        } finally {
          setLoading(false);
        }
      };

      fetchSubscription();
    }
  }, [isLoggedIn]);

  const navigate = useNavigate();
  const handleSubscribe = (type) => {
    if (isLoggedIn) {
      onSubscribe(plan);
      onSubscriptionPayment(type);
    } else {
      handleShowLogin();
    }
  };

  return (
    <>
      {(loading || planLoading || plan?.length === 0) ? (
        <SubscriptionCardSkeleton number={6} />
      ) : (
        <div className="position-relative subscription-card">
          <div className="p-4 rounded-3 border bg-glass">
            {/* Title & Description */}
            <div className="text-center mb-4">
              <h3 className="h4 fw-bold text-white mb-2">{plan?.name}</h3>
              <p
                className="text-light mb-3"
                style={{
                  fontSize: "0.95rem",
                  lineHeight: "1.2rem", // height of one line
                  minHeight: "2.4rem", // ensures at least 2 lines
                }}
              >
                {plan?.subscription_data?.description}
              </p>

              {/* Pricing */}
              <div className="mb-3">
                <div className="d-flex align-items-center justify-content-center mb-2">
                  <span className="h2 fw-bold text-white">
                    {plan?.country_price?.symbol}
                    {parseFloat(plan?.country_price?.amount)}
                  </span>
                  {plan?.country_price?.regular_amount && (
                    <span className="h5 text-muted text-decoration-line-through ms-2">
                      {plan?.country_price?.symbol}
                      {parseFloat(plan?.country_price?.regular_amount)}
                    </span>
                  )}
                </div>
                {plan?.plan_type === "lifetime" ? (
                  <p className="fw-medium text-info mb-0">LifeTime Access</p>
                ) : (
                  <p className="fw-medium text-info mb-0">per month</p>
                )}
              </div>
            </div>

            {/* Features */}
            <ul
              className="list-unstyled mb-4"
              style={{
                minHeight: `${1.2 * 13}rem`, // minimum height for  lines
                maxHeight: `${1.2 * 22}rem`, // maximum height for  lines
                overflow: "hidden", // hides extra content
              }}
            >
              {plan?.subscription_data?.features.map((feature, index) => (
                <li
                  key={index}
                  className="d-flex align-items-start mb-2 feature-item-list"
                >
                  <Check size={18} className="me-2 mt-1 text-success" />
                  <span className="text-light">{feature}</span>
                </li>
              ))}
            </ul>

            {/* Subscribe Button */}
            <TrackableButton
              onClick={() => handleSubscribe(plan?.plan_type)}
              className="btn btn-lg w-100 fw-semibold text-white solid-btn"
              disabled={subscription?.name?.toLowerCase() === "one-time purchase"}
              style={
                subscription?.name?.toLowerCase() === "one-time purchase"
                  ? {
                      backgroundColor: "#22d3ee",
                      opacity: 0.7,
                      cursor: "not-allowed",
                      color: "#ffff",
                      boxShadow: "none",
                    }
                  : {}
              }
              type="onetime"
              category="Purchase"
              action="One-Time Purchase Click"
              eventLabel={plan?.name || "One-Time Plan"}
            >
              {subscription?.name?.toLowerCase() === "one-time purchase"
                ? "Already Subscribed"
                : `Subscribe Now${
                    discount_for_lifetime > 0
                      ? ` (Save ${discount_for_lifetime}%)`
                      : ""
                  }`}
            </TrackableButton>

            {/* {!subscription?.is_active && (
            <p className="text-center text-muted small mt-3 mb-0">
              Cancel anytime • 30-day money-back guarantee
            </p>
          )} */}
          </div>
        </div>
      )}

      {/* Add LoginModal at the end */}
      <LoginModal
        show={showLoginModal}
        onHide={handleCloseLogin}
        onLoginSuccess={handleLoginSuccess}
        title="Login to Subscribe"
        fromCheckout={true}
      />
    </>
  );
};

export default OnetimePurchaseCard;
