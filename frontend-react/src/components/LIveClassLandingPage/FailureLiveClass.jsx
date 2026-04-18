import { Home, Mail, RefreshCw, XCircle } from "lucide-react";
import { useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import useUserIP from "../../hooks/useUserIP";

const FailureLiveClass = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const ip = useUserIP();

  // Send failure notification when component mounts (optional fallback)
  useEffect(() => {
    const sendFailureNotification = async () => {
      // Get order_id from location state if available
      const orderId = location.state?.order_id;
      const paymentMethod = location.state?.payment_method;

      if (orderId && paymentMethod) {
        try {
          await axiosInstance.post("live-classes/payment/failure/", {
            order_id: orderId,
            payment_method: paymentMethod.toLowerCase(),
            transaction_id: location.state?.transaction_id || 'Payment failed',
            ip: ip,
          });
          console.log("Payment failure notification sent");
        } catch (error) {
          console.error("Failed to send failure notification:", error);
        }
      }
    };

    sendFailureNotification();
  }, [location.state, ip]);

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg-dark)" }}>
      <div className="container py-4">
        <div className="row justify-content-center py-4">
          <div className="col-lg-6 text-center">
            <div
              className="d-inline-flex align-items-center justify-content-center mb-3"
              style={{
                width: "70px",
                height: "70px",
                background: "linear-gradient(135deg, #EF4444 0%, #DC2626 100%)",
                borderRadius: "50%",
              }}
            >
              <XCircle size={42} color="white" />
            </div>

            <h3 className="fw-bold mb-1">
              Payment <span style={{ color: "#EF4444" }}>Failed</span>
            </h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
              Something went wrong. Please try again.
            </p>

            <div className="card-custom text-start my-3 p-3">
              <h6 className="mb-2">Possible Issues</h6>
              {[
                "Insufficient funds",
                "Wrong card details",
                "Bank declined payment",
                "Network error",
              ].map((reason, i) => (
                <p
                  key={i}
                  className="mb-1"
                  style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}
                >
                  • {reason}
                </p>
              ))}
            </div>

            <div className="card-custom text-start mb-3 p-3">
              <h6 className="mb-2">What to Do</h6>
              {[
                {
                  icon: <RefreshCw size={18} color="white" />,
                  title: "Retry Payment",
                },
                {
                  icon: <Mail size={18} color="white" />,
                  title: "Use Another Method",
                },
                {
                  icon: <Mail size={18} color="white" />,
                  title: "Contact Bank",
                },
                {
                  icon: <Mail size={18} color="white" />,
                  title:
                    "If you are making payment from out of India, make sure your card is authorized to make international payments.",
                },
              ].map((item, i) => (
                <div className="d-flex align-items-center mb-2" key={i}>
                  <div
                    style={{
                      width: "32px",
                      height: "32px",
                      background:
                        "linear-gradient(135deg, var(--accent-teal) 0%, var(--accent-blue) 100%)",
                      borderRadius: "6px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginRight: "0.75rem",
                    }}
                  >
                    {item.icon}
                  </div>
                  <span style={{ fontSize: "0.9rem" }}>{item.title}</span>
                </div>
              ))}
            </div>

            <div className="row g-2">
              <div className="col-6">
                <button
                  onClick={() => navigate("/django-live/join")}
                  className="btn btn-gradient w-100 py-2"
                >
                  <RefreshCw size={16} className="me-1" /> Try Again
                </button>
              </div>
              <div className="col-6">
                <button
                  onClick={() => navigate("/")}
                  className="btn w-100 py-2"
                  style={{
                    border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: "6px",
                    fontWeight: "600",
                    color: "white"
                  }}
                >
                  <Home size={16} className="me-1" /> Home
                </button>
              </div>
            </div>

            <div
              className="card-custom text-center mt-3 p-3"
              style={{
                background:
                  "linear-gradient(135deg, rgba(0,217,255,0.05) 0%, rgba(9,105,218,0.05) 100%)",
                border: "1px solid var(--accent-teal)",
              }}
            >
              <p
                className="mb-2"
                style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}
              >
                Need help? Contact our support team.
              </p>
              <a
                onClick={() => navigate("/contact")}
                className="btn btn-gradient btn-sm"
              >
                Contact Support
              </a>
            </div>

            <p
              className="text-center mt-3"
              style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}
            >
              No amount was charged. Pending payments will be auto-reversed.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FailureLiveClass;