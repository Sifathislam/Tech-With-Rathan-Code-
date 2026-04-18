import { Check, Lock, X, Zap,CreditCard } from "lucide-react";
import { useEffect, useState } from "react";
import useRazorpay from "react-razorpay";
import axiosInstance from "../../../axiosInstance";
import spinner from "../../../public/assets/images/loading-spinner-new.gif";
import useUserIP from "../../hooks/useUserIP";  
import { useUser } from "../../providers/UserContext";

const PaymentToast = ({
  isOpen,
  onClose,
  selectedPlan,
  subscriptionPayment,
}) => {
  const [autoRenew, setAutoRenew] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [Razorpay] = useRazorpay();
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );
  const { userData, setUserData } = useUser();
  const ip = useUserIP();
  const [subscription, setSubscription] = useState(null);

  useEffect(() => {
    const createAbandonedEmail = async () => {
      if (isLoggedIn && userData) {
        // run only if both conditions are true
        try {
          const response = await axiosInstance.post(
            "emails/create-abandoned-email/",
            {
              email: userData.email,
              sending_reason: "subscription",
            }
          );
        } catch (error) {
          console.error("Error creating abandoned email:", error);
        }
      }
    };

    createAbandonedEmail();
  }, []);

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

  const initiateRazorpaySubscription = (subscription_id = "") => {
    return new Promise((resolve, reject) => {
      const options = {
        key: import.meta.env.VITE_RZP_KEY,
        name: "Tech With Rathan",
        description: "Subscription Payment",
        // Use the subscription_id returned from backend
        subscription_id: subscription_id,

        handler: function (response) {
          // // Razorpay returns subscription and payment info here
          axiosInstance
            .post("/razorpay-subscription-verify/", {
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id: response.razorpay_subscription_id,
              razorpay_signature: response.razorpay_signature,
            })
            .then(() => {
              window.location.href = "/pending-activation";
              resolve();
            })
            .catch((error) => {
              window.location.href = "/subscribe"; // or dashboard
              reject(error);
            });
        },

        theme: {
          color: "#3399cc",
        },
      };

      const rzp = new Razorpay(options);
      rzp.on("payment.failed", function (response) {
        // console.log(response.error.code);
        // console.log(response.error.description);
        // console.log(response.error.source);
        // console.log(response.error.step);
        // console.log(response.error.reason);
        // console.log(response.error.metadata.order_id);
        // console.log(response.error.metadata.payment_id);
        // console.log(response);
        // console.log(import.meta.env.VITE_RZP_KEY);
        alert("Payment failed. Please try again.");
        window.location.href = "/subscribe"; // or dashboard
        setLoading(false);
      });
      setLoading(false);

      rzp.open();
    });
  };
  const handleSubscriptionSuccess = async (session_id) => {
    if (!session_id) return;

    try {
      const response = await axiosInstance.post(
        "/update-lifetime-subscription/",
        {
          payment_method: "stripe",
          session_id: session_id,
        }
      );

      // Optional: remove session_id from URL to prevent accidental re-call
      const newUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, newUrl);
    } catch (err) {
      // console.error("Error updating subscription:", err.response?.data || err);
    }
  };

  const reazorpayEnroll = (order_id, amount, user, Razorpay, currency) => {
    return new Promise((resolve, reject) => {
      if (!Razorpay) {
        reject(new Error("Razorpay SDK not loaded"));
        return;
      }

      const options = {
        key: import.meta.env.VITE_RZP_KEY,
        amount: amount,
        currency: currency,
        name: "Tech With Rathan",
        description: "Lifetime Subscription",
        order_id: order_id,
        handler: function (response) {
          axiosInstance
            .post("/update-lifetime-subscription/", {
              payment_id: response.razorpay_payment_id,
              order_id: response.razorpay_order_id,
              signature: response.razorpay_signature,
              payment_method: "RazorPay",
              total: amount / 100,
              payment_status: "Success",
              currency: currency,
            })
            .then(() => {
              window.location.href = "/subscription";
              resolve();
            })
            .catch((error) => reject(error));
        },
        prefill: {
          name: user?.full_name || "",
          email: user?.email || "",
        },
        theme: {
          color: "#3399cc",
        },
      };

      const rzp1 = new Razorpay(options);
      rzp1.on("payment.failed", function (response) {
        reject(new Error(response.error.description));
      });

      rzp1.open();
    });
  };

  const handlePayment = async (data) => {
    setLoading(true);

    try {
      if (subscriptionPayment === "lifetime") {
        // Payload for lifetime courses
        const payload = {
          payment_method: data.toLowerCase(),
        };

        const response = await axiosInstance.post(
          "/subscription-lifetime/",
          payload,
          { params: { ip: ip } }
        );

        if (data.toLowerCase() === "stripe") {
          if (response.data.checkout_url) {
            const { checkout_url, session_id } = response.data;
            if (session_id) {
              handleSubscriptionSuccess(session_id);
            }
            window.location.href = checkout_url;
          } else {
            alert("Unexpected response from server.");
          }
        } else if (
          data.toLowerCase() === "razorpay" &&
          response.data.order_id
        ) {
          await reazorpayEnroll(
            response.data.order_id,
            response.data.amount,
            response.data.user_info,
            Razorpay,
            response.data.currency
          );
        }
      } else {
        // Payload for subscription plans
        const payload = {
          plan_id: selectedPlan.id,
          payment_method: data.toLowerCase(),
          auto_renew: autoRenew,
        };

        const response = await axiosInstance.post(
          "/membership-subscription-api/",
          payload,
          { params: { ip: ip } }
        );

        if (data.toLowerCase() === "stripe") {
          if (response.data.checkout_url) {
            window.location.href = response.data.checkout_url;
          } else {
            alert("Unexpected response from server.");
          }
        } else if (
          data.toLowerCase() === "razorpay" &&
          response.data.subscription_id
        ) {
          await initiateRazorpaySubscription(response.data.subscription_id);
        }
      }
    } catch (error) {
      alert("Payment failed. Please try again.");
      setError("Payment failed. Please try again.");
      onClose();
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="payment-toast-overlay d-flex align-items-center justify-content-center">
      <div
        className="payment-toast-card rounded-3 p-4 shadow-lg text-white w-100"
        style={{ maxWidth: 470 }}
      >
        {loading && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              backgroundColor: "rgba(0, 0, 0, 0.5)",
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              borderRadius: "0.75rem",
              zIndex: 1000,
            }}
          >
            <img
              src={spinner}
              alt="Loading..."
              style={{ width: 60, height: 60, objectFit: "contain" }}
            />
          </div>
        )}
        <div className="d-flex justify-content-between align-items-center mb-1">
          <h4 className="m-0 fw-semibold">Confirm Your Payment</h4>
          <button
            onClick={onClose}
            className="btn btn-link text-white p-0"
            aria-label="Close"
            style={{ fontSize: "1.3rem", lineHeight: 1 }}
          >
            <X size={22} />
          </button>
        </div>
        <hr className="text-light mb-3 mb-0" />
        <div>
          <p className="mb-3 fs-5">
            <span className="fw-medium text-success">
              {selectedPlan?.country_price?.symbol}
            </span>
            {""}
            <span className="fw-semibold text-success">
              {parseFloat(selectedPlan?.country_price?.amount)}/
              {selectedPlan?.name === "Monthly Subscription"
                ? "month"
                : selectedPlan?.name === "Yearly"
                ? "year"
                : selectedPlan?.name}
            </span>
          </p>
          <div className="d-flex align-items-center justify-content-between ">
            <ul className="subs-card-feature-list">
              {selectedPlan?.subscription_data?.features?.map(
                (feature, idx) => (
                  <div key={idx}>
                    <li className="subs-card-feature-item">
                      <Check className="text-cyan-400" />
                      <div className="d-flex align-items-center justify-content-between w-100 me-1">
                        <span>{feature}</span>
                      </div>
                    </li>
                    <hr className="m-0 p-0 mb-1" />
                  </div>
                )
              )}
            </ul>
            {/* <label className="switch">
              <input
                type="checkbox"
                checked={autoRenew}
                onChange={() => setAutoRenew(!autoRenew)}
              />
              <span className="slider round"></span>
            </label> */}
          </div>

          <div className="d-flex flex-column gap-1">
            {/* {[1, 3976, 5400, 4019,6741,67,12112].includes(userData?.user_id) && ( */}
              <button
                className="btn btn-primary d-flex align-items-center justify-content-center"
                onClick={() => handlePayment("Stripe")}
              >
                <CreditCard size={18} className="me-2" /> Pay with Card/Netbanking (Stripe)
              </button>
            {/* )} */}
              {selectedPlan?.country_price?.country_code === "IN" &&
              (
                !subscription?.subscription_active ||
                subscription?.stripe_customer_id == null
              ) && (
                <button
                  className="btn btn-info d-flex align-items-center justify-content-center"
                  onClick={() => handlePayment("Razorpay")}
                  style={{ color: "white" }}
                >
                  <Lock size={18} className="me-2 mb-1" color="white" /> 
                  Pay with UPI (Razorpay)
                </button>
              )}
          </div>
        </div>

        <p className="text-center text-muted small mt-1">
          Your subscription will start immediately after payment. Cancel
          anytime.
        </p>
      </div>
    </div>
  );
};

export default PaymentToast;
