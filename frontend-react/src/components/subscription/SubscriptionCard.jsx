import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import LoginModal from "../subscription/LoginModal";
import TrackableButton from "../TrackableButton";
import SubscriptionCardSkeleton from "./SubscribeCardSkeleton";

const communityIcons = [
  <img
    key="python"
    src="/assets/images/python_logo.webp"
    alt="Python"
    className="subs-card-community-icon w-8 h-8 object-contain glow-animate"
    style={{ height: "20px", width: "20px" }}
  />,
  <img
    key="django"
    src="/assets/images/django_logo.png"
    alt="Django"
    className="subs-card-community-icon w-8 h-8 object-contain"
    style={{ height: "24px", width: "24px" }}
  />,
  <img
    key="react"
    src="/assets/images/react_logo.png"
    alt="React"
    className="subs-card-community-icon w-8 h-8 object-contain"
    style={{ height: "22px", width: "22px" }}
  />,
  <img
    key="tensorflow"
    src="/assets/images/tensorflow-logo.png"
    alt="TensorFlow"
    className="subs-card-community-icon w-8 h-8 object-contain"
    style={{ height: "22px", width: "22px" }}
  />,
  <img
    key="postgresql"
    src="/assets/images/postgresql.png"
    alt="PostgreSQL"
    className="subs-card-community-icon w-8 h-8 object-contain"
    style={{ height: "22px", width: "22px" }}
  />,
];

const SubscriptionCard = ({
  plans = [],
  onSubscribe,
  onSubscriptionPayment,
  planLoading,
}) => {
  const [selectedType, setSelectedType] = useState("monthly");
  const [subscription, setSubscription] = useState(null); 
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );
  const navigate = useNavigate();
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
  }, []);
 

  const handleSubscribe = (plan) => {
    if (isLoggedIn) {
      onSubscribe(plan);
      onSubscriptionPayment(selectedType);
    } else {
      handleShowLogin();
    }
  };

  const monthlyPlan = plans.find((p) => p.plan_type === "monthly");
  const yearlyPlan = plans.find((p) => p.plan_type === "yearly");
  const selectedPlan = selectedType === "yearly" ? yearlyPlan : monthlyPlan;

  const today = new Date();
  const endDate = subscription?.end_date
    ? new Date(subscription.end_date)
    : null;
  const isExpired = endDate ? endDate < today : true;
  const daysLeft = endDate
    ? Math.max(0, Math.ceil((endDate - today) / (1000 * 60 * 60 * 24)))
    : 0;

  let buttonText = "Get Started Now";
  if (  subscription?.name?.toLowerCase() === "one-time purchase" || !isExpired && (subscription?.razorpay_customer_id && (subscription?.name === "Yearly" || subscription?.name ==="Monthly Subscription") ) || !isExpired && subscription?.name === "Yearly") {
    buttonText = "Already Subscribed";
  } else if (
    !isExpired &&
    subscription?.name?.toLowerCase() === selectedPlan?.name?.toLowerCase()
  ) {
    buttonText = `${daysLeft} day${daysLeft !== 1 ? "s" : ""} remaining`;
  } else if (subscription?.after_subscription) {
    buttonText = `Starts in ${daysLeft} day${daysLeft !== 1 ? "s" : ""}`;
  }



  return (
    <>
      {(loading || planLoading || plans?.length === 0) ? (
        <SubscriptionCardSkeleton number={8} />
      ) : (
        <div className="subs-card w-full position-relative ">
          <div className="box_shadow_for_subsbar">
            <div className="box_shadow_for_subsbar_inner_blur" />
          </div>

          <p
            className="intro-price-text position-absolute"
            style={{ color: "#FFD700" }}
          >
            Access all future courses at no extra cost.
          </p>

          <div className="subs-card-content new-price-section">
            {/* Plan Toggle */}
            <div className="subs-card-toggle-wrapper">
              {/* Monthly Plan */}
              <div
                onClick={() => setSelectedType("monthly")}
                className={`subs-card-plan-box ${
                  selectedType === "monthly" ? "active" : ""
                }`}
              >
                <div
                  className={`radio-button ${
                    selectedType === "monthly" ? "active" : ""
                  }`}
                ></div>
                <div className="subs-card-price">
                  {monthlyPlan?.country_price?.symbol}
                  {Number(monthlyPlan?.country_price?.amount) % 1 === 0
                    ? Number(monthlyPlan?.country_price?.amount).toFixed(0)
                    : monthlyPlan?.country_price?.amount}
                  /<span>Month</span>
                </div>
                <div className="subs-card-subtitle">
                  Monthly | Cancel anytime
                </div>
              </div>

              {/* Yearly Plan */}
              <div
                onClick={() => setSelectedType("yearly")}
                className={`subs-card-plan-box ${
                  selectedType === "yearly" ? "active" : ""
                }`}
              >
                <div
                  className={`radio-button ${
                    selectedType === "yearly" ? "active" : ""
                  }`}
                ></div>
                <div className="subs-card-price">
                  {yearlyPlan?.country_price?.symbol}
                  {Number(yearlyPlan?.country_price?.amount) % 1 === 0
                    ? Number(yearlyPlan?.country_price?.amount).toFixed(0)
                    : yearlyPlan?.country_price?.amount}
                  /<span>Year</span>
                </div>
                <div className="subs-card-subtitle">
                  Yearly (Save 35%) | Cancel anytime
                </div>
              </div>
            </div>

            {/* Ultimate Promptbook & Community */}

            <div className="subs-card-promptbook mb-3">
              <span>ULTIMATE EBOOK & COMMUNITY ACCESS</span>
            </div>

            {/* Features */}
            <ul className="subs-card-feature-list">
              {selectedPlan?.subscription_data?.features?.map(
                (feature, idx) => (
                  <div key={idx}>
                    <li className="subs-card-feature-item">
                      <Check className="text-cyan-400" />
                      <div className="d-flex align-items-center justify-content-between w-100 me-1">
                        <span>{feature}</span>
                        {idx === 0 && (
                          <span className="flex gap-2 ml-2">
                            {communityIcons}
                          </span>
                        )}
                      </div>
                    </li>
                    <hr className="m-0 p-0 mb-1" />
                  </div>
                )
              )}
            </ul>

            {/* Subscribe Button */}
            <TrackableButton
              className="subs-card-btn"
              disabled={
                subscription?.name?.toLowerCase() === "one-time purchase" || !isExpired && (subscription?.razorpay_customer_id && (subscription?.name === "Yearly" || subscription?.name ==="Monthly Subscription")) || !isExpired && subscription?.name === "Yearly"|| 
                (!isExpired &&
                  subscription?.name?.toLowerCase() ===
                    selectedPlan?.name?.toLowerCase()) ||
                !!subscription?.after_subscription
              }
              type="subscription"
              eventLabel={
                selectedType === "yearly"
                  ? "Yearly Subscription"
                  : "Monthly Subscription"
              }
              action="Subscribe Click"
              category="Subscription"
              onClick={() => handleSubscribe(selectedPlan)}
            >
              {buttonText}
            </TrackableButton>
            <span>
              <span className="mb-1">🔒</span> Payments are securely processed
              via Razorpay with 256-bit encryption.
            </span>
          </div>
          {/* Add LoginModal at the end */}
        </div>
      )}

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

export default SubscriptionCard;
