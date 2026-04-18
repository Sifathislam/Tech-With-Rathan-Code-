import {
  ArrowRight,
  Calendar,
  CheckCircle,
  Download,
  Gift,
  Mail,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import useUserIP from "../../hooks/useUserIP";
import FailureLiveClass from "./FailureLiveClass";
import spinner from "/assets/images/loading-spinner-new.gif";

const LiveClassSuccess = () => {
  const location = useLocation();
  const {
    payment_method,
    razorpay_payment_id,
    razorpay_order_id,
    razorpay_signature,
  } = location.state || {};
  const [data, setData] = useState();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const navigate = useNavigate();
  const ip = useUserIP();

  useEffect(() => {
    const verifyPayment = async () => {
      setLoading(true);
      try {
        // Case 1: Razorpay verification (from location.state)
        if (payment_method === "razorpay") {
          const response = await axiosInstance.post(
            "live-classes/payment/verify/",
            {
              payment_method: "razorpay",
              razorpay_payment_id,
              razorpay_order_id,
              razorpay_signature,
              ip: ip,
            }
          );

          setData(response.data);
        }
        //  Case 2: Stripe verification (from URL param)
        else {
          const urlParams = new URLSearchParams(window.location.search);
          const sessionId = urlParams.get("session_id");

          if (sessionId) {
            const response = await axiosInstance.post(
              "live-classes/payment/verify/",
              {
                payment_method: "stripe",
                session_id: sessionId,
                ip: ip, // make sure `ip` is defined or fetched earlier
              }
            );

            setData(response.data);
          }
        }
      } catch (err) {
        console.error("Error verifying payment:", err);
        setError(true);
      } finally {
        setLoading(false);
      }
    };

    verifyPayment();
  }, [
    payment_method,
    razorpay_payment_id,
    razorpay_order_id,
    razorpay_signature,
  ]);

  function formatDateFormalFull(dateString) {
    if (!dateString) return "";
    const date = new Date(dateString);
    const day = date.getDate();
    const month = date.toLocaleString("default", { month: "long" });
    const year = date.getFullYear();

    const suffix =
      day % 10 === 1 && day !== 11
        ? "st"
        : day % 10 === 2 && day !== 12
        ? "nd"
        : day % 10 === 3 && day !== 13
        ? "rd"
        : "th";

    return `${day}${suffix} ${month} ${year}`;
  }

  const baseAmount = data?.amount_paid || 0;

  // Handle addons (may or may not exist)
  const addonsTotal = data?.addons?.length
    ? data.addons.reduce((sum, addon) => sum + parseFloat(addon.price || 0), 0)
    : 0;

  // Calculate total
  const totalAmount = parseFloat((baseAmount - addonsTotal).toFixed(2));

  return (
    <>
      {error ? (
        <FailureLiveClass />
      ) : (
        <div className="container py-4">
          {loading && (
            <div
              style={{
                position: "fixed", // FIXED to viewport
                top: 0,
                left: 0,
                width: "100vw",
                height: "100vh",
                backgroundColor: "rgba(0, 0, 0, 0.2)", // light overlay
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                zIndex: 9999,
                pointerEvents: "none", // optional: allows clicks to pass through if needed
              }}
            >
              <img
                src={spinner}
                alt="Loading..."
                style={{ width: 60, height: 60, objectFit: "contain" }}
              />
            </div>
          )}
          <div className="row justify-content-center py-3">
            <div className="col-lg-9">
              <div className="text-center mb-4">
                <div
                  className="d-inline-flex align-items-center justify-content-center mb-3"
                  style={{
                    width: "80px",
                    height: "80px",
                    background:
                      "linear-gradient(135deg, #00d9ff 0%, #0969da 100%)",
                    borderRadius: "50%",
                    boxShadow: "0 6px 20px rgba(0, 217, 255, 0.3)",
                  }}
                >
                  <CheckCircle size={45} color="white" strokeWidth={2.2} />
                </div>

                <h2
                  className="fw-bold mb-2"
                  style={{ color: "white", fontSize: "1.8rem" }}
                >
                  Payment Successful!
                </h2>
                <p
                  className="mb-2"
                  style={{ color: "rgba(255,255,255,0.7)", fontSize: "1rem" }}
                >
                  Welcome to Tech With Rathan Live Classes 🎉
                </p>
                <div
                  className="d-inline-block px-3 py-1 rounded-pill"
                  style={{
                    background: "rgba(0, 217, 255, 0.1)",
                    border: "1px solid rgba(0, 217, 255, 0.3)",
                  }}
                >
                  <span style={{ color: "#00d9ff", fontWeight: "600" }}>
                    Order ID: {data?.order_id}
                  </span>
                </div>
              </div>

              <div className="row g-3 mb-4">
                {/* Left Section */}
                <div className="col-lg-8">
                  <div
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      borderRadius: "16px",
                      padding: "1.25rem",
                      border: "1px solid rgba(255,255,255,0.1)",
                      minHeight:"513px"
                    }}
                  >
                    <div className="d-flex align-items-center mb-3">
                      <div
                        style={{
                          width: "40px",
                          height: "40px",
                          background:
                            "linear-gradient(135deg, #00d9ff 0%, #0969da 100%)",
                          borderRadius: "10px",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          marginRight: "0.75rem",
                        }}
                      >
                        <Gift size={20} color="white" />
                      </div>
                      <h4 className="mb-0" style={{ color: "white" }}>
                        Enrollment Details
                      </h4>
                    </div>

                    <div className="row g-2 mb-3">
                      <InfoCard label="Student Name" value={data?.name} />
                      <InfoCard label="Email Address" value={data?.email} />
                      <InfoCard
                        label="Selected Batch"
                        value={data?.batch?.name}
                        highlight
                      />
                      <InfoCard
                        label="Start Date"
                        value={formatDateFormalFull(data?.batch?.start_date)}
                        highlight
                      />
                    </div>

                    <div
                      style={{
                        background: "rgba(0,217,255,0.08)",
                        borderRadius: "12px",
                        padding: "1rem",
                        border: "1px solid rgba(0,217,255,0.3)",
                      }}
                    >
                      <div className="d-flex justify-content-between align-items-center mb-1">
                        <span style={{ color: "rgba(255,255,255,0.7)" }}>
                          Base Program
                        </span>
                        <span style={{ color: "white", fontWeight: "600" }}>
                          {data?.symbol}
                          {totalAmount}
                        </span>
                      </div>
                      {data?.addons &&
                        data?.addons?.map((addon) => (
                          <div
                            key={addon?.id}
                            className="d-flex justify-content-between align-items-center mb-1"
                          >
                            <span style={{ color: "white" }}>
                              {addon?.title}
                            </span>
                            <span
                              style={{ color: "#00d9ff", fontWeight: "600" }}
                            >
                              {addon?.currency === "USD" ? "$" : "₹"}
                              {addon?.price}
                            </span>
                          </div>
                        ))}
                      {data?.discount_amount > 0 && (
                        <div className="d-flex justify-content-between mb-2 text-danger fw-semibold">
                          <span>
                            Coupon Discount ({data?.discount_percentage}%)
                          </span>
                          <span>
                            - {data?.symbol}
                            {data?.discount_amount}
                          </span>
                        </div>
                      )}

                      <hr style={{ borderColor: "rgba(255,255,255,0.1)" }} />
                      <div className="d-flex justify-content-between align-items-center pt-1 mt-1">
                        <span
                          style={{
                            color: "white",
                            fontSize: "1rem",
                            fontWeight: "600",
                          }}
                        >
                          Total Paid
                        </span>
                        <span
                          style={{
                            color: "#00d9ff",
                            fontSize: "1.4rem",
                            fontWeight: "700",
                          }}
                        >
                          {data?.symbol}
                          {data?.amount_paid}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Section */}
                <div className="col-lg-4">
                  <div
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      borderRadius: "16px",
                      padding: "1.25rem",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <h5 className="mb-3" style={{ color: "white" }}>
                      What's Next?
                    </h5>

                    <NextStep
                      icon={<Mail size={16} color="white" />}
                      title="Check Your Email"
                      desc="Email sent to your inbox"
                    />
                    <NextStep
                      icon={<Download size={16} color="white" />}
                      title="Join Discord"
                      desc="Connect with mentors & students"
                    />
                    <NextStep
                      icon={<Calendar size={16} color="white" />}
                      title="Save the Date"
                      desc={`Classes begin ${formatDateFormalFull(
                        data?.batch?.start_date
                      )} `}
                    />
                  </div>



                  <div
                    className="mt-3"
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      borderRadius: "16px",
                      padding: "8px",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                      <ul className="list-inline mb-0 mt-2 text-center">
                        <li className="list-inline-item" style={{fontSize:"24px"}}> <a className="shadow px-2 text-secondary" target='blank' href="https://github.com/dev-rathankumar/"><i className="fab fa-fw fa-github" /></a> </li>
                        <li className="list-inline-item" style={{fontSize:"24px"}}> <a className="px-2 text-youtube" target='blank' href="https://www.youtube.com/@rathankumar"><i className="fab fa-fw fa-youtube" /></a> </li>
                        <li className="list-inline-item" style={{fontSize:"24px"}}> <a className="shadow px-2 text-linkedin" target='blank' href="https://www.linkedin.com/in/rathan-kumar492/"><i className="fab fa-fw fa-linkedin-in" /></a> </li>
                        <li className="list-inline-item" style={{fontSize:"24px"}}> <a className="shadow px-2 text-instagram" target='blank' href="https://www.instagram.com/beyond_rathan/"><i className="fab fa-fw fa-instagram" /></a> </li>
                    </ul>
                  </div>













                  <div
                    className="mt-3"
                    style={{
                      background: "rgba(255,255,255,0.03)",
                      borderRadius: "16px",
                      padding: "1rem",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <h6 style={{ color: "white" }}>Share Your Journey</h6>
                    <p
                      style={{
                        color: "rgba(255,255,255,0.6)",
                        fontSize: "0.875rem",
                      }}
                    >
                      Excited about learning? Share with your friends!
                    </p>
                    <button
                      onClick={() => navigate("/")}
                      style={{
                        width: "100%",
                        background: "rgba(255,255,255,0.1)",
                        color: "white",
                        border: "none",
                        padding: "10px 18px",
                        borderRadius: "8px",
                        fontWeight: "600",
                      }}
                    >
                      Back to Home{" "}
                      <ArrowRight size={16} style={{ marginLeft: "6px" }} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

const InfoCard = ({ label, value, highlight }) => (
  <div className="col-md-6">
    <div
      style={{
        background: "rgba(0,0,0,0.3)",
        borderRadius: "10px",
        padding: "0.9rem",
        border: "1px solid rgba(255,255,255,0.05)",
      }}
    >
      <p
        style={{
          color: "rgba(255,255,255,0.5)",
          fontSize: "0.8rem",
          textTransform: "uppercase",
          letterSpacing: "0.5px",
        }}
      >
        {label}
      </p>
      <p
        style={{ color: highlight ? "#00d9ff" : "white", fontSize: "0.95rem" }}
      >
        {value}
      </p>
    </div>
  </div>
);

const NextStep = ({ icon, title, desc }) => (
  <div className="d-flex align-items-start mb-3">
    <div
      style={{
        width: "32px",
        height: "32px",
        background: "linear-gradient(135deg, #00d9ff 0%, #0969da 100%)",
        borderRadius: "8px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        marginRight: "0.75rem",
      }}
    >
      {icon}
    </div>
    <div>
      <h6 className="mb-1" style={{ color: "white", fontSize: "0.95rem" }}>
        {title}
      </h6>
      <p
        className="mb-0"
        style={{ color: "rgba(255,255,255,0.6)", fontSize: "0.8rem" }}
      >
        {desc}
      </p>
    </div>
  </div>
);

export default LiveClassSuccess;
