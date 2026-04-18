import { ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import useRazorpay from "react-razorpay";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import useUserIP from "../../hooks/useUserIP";
import JoinList from "../JoinList";
import SEO from "../SEO";
import LoginModal from "../subscription/LoginModal";
import MakeAPromise from "./MakePromise";
import LiveClassTab from "../studentdashboard/LiveClass";
import { act } from "react";

const CheckoutLive = () => {
  const [liveClassData, setLiveClassData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [addons, setAddons] = useState([]);
  const [selectedAddons, setSelectedAddons] = useState(new Set());
  const [paymentMethod, setPaymentMethod] = useState("");
  const [alreadyEnrolled, setAlreadyEnrolled] = useState(false);
  const [Razorpay] = useRazorpay();
  const ip = useUserIP();
  const [currentOrderId, setCurrentOrderId] = useState(null);
  const [paymentButtonLoading, setpaymentButtonLoading] = useState(false);
  const [selectedPromiseId, setSelectedPromiseId] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    batch: "",
  });
  const [formDataError, setFormdataError] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );
  const [couponCode, setCouponCode] = useState("");
  const [discountPercent, setDiscountPercent] = useState(0);
  const [couponMessage, setCouponMessage] = useState("");
  const [couponError, setCouponError] = useState("");
  const [isCouponApplied, setIsCouponApplied] = useState(false);
  const [isPromiseSelected, setIsPromiseSelected] = useState(false);

  const navigate = useNavigate();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const handleShowLogin = () => setShowLoginModal(true);
  const today = new Date();
  const activeBatch = liveClassData?.batches?.find((batch) => {
  return batch.active 
  });
  const enrollment_start_date = activeBatch?.enrollment_start_date;
  const enrollment_end_date = activeBatch?.enrollment_end_date;
  const enrollment_start_date_time = `${enrollment_start_date}T00:00:00`;
  const enrollment_end_date_time = `${enrollment_end_date}T00:00:00`;
  const [isExpired, setIsExpired] = useState(false);

  useEffect(() => {
    const end_date_target = new Date(enrollment_end_date_time);
    if (end_date_target < today) {
      setIsExpired(true);
    }
  }, [today,enrollment_end_date_time]);


  const handleCloseLogin = () => {
    setShowLoginModal(false);
    setpaymentButtonLoading(false);
  };
  const handleLoginSuccess = (userData) => {
    setIsLoggedIn(true);
  };

  useEffect(() => {
    const fetchLiveClasses = async () => {
      try {
        if (!ip) return;
        setLoading(true);
        setError(null);
        const response = await axiosInstance.get(`live-classes/?ip=${ip}`);
        const data = response.data;
        setLiveClassData(data);
        setAddons(data.addons || []);
      } catch (err) {
        setError(err.response?.data?.detail || "Failed to fetch live classes.");
      } finally {
        setLoading(false);
      }
    };

    fetchLiveClasses();
  }, [ip]);

  useEffect(() => {
    const fetchUserDetails = async () => {
      try {
        const response = await axiosInstance.get("/user-details/");
        const user = response.data;

        if (user && user.is_live_class_enrollment == true) {
          setAlreadyEnrolled(true);
        }
        setFormData((prev) => ({
          ...prev,
          name: user.full_name || "",
          email: user.email || "",
          phone: user.phone_number || "",
        }));
      } catch (error) {
        console.error("Failed to fetch user details:", error);
      }
    };

    if (isLoggedIn) {
      fetchUserDetails();
    }
  }, [isLoggedIn]);

  const validateForm = () => {
    const errors = {};
    if (!formData.name.trim()) {
      errors.name = "Full name is required.";
    }
    if (!formData.email.trim()) {
      errors.email = "Email address is required.";
    }
    if (!formData.phone.trim()) {
      errors.phone = "Phone number is required.";
    }
    setFormdataError(errors);
    return Object.keys(errors).length === 0;
  };

  const handleAddonToggle = (addonId) => {
    const newSelected = new Set(selectedAddons);
    if (newSelected.has(addonId)) {
      newSelected.delete(addonId);
    } else {
      newSelected.add(addonId);
    }
    setSelectedAddons(newSelected);
  };

  // --- Price Calculations ---
  const getBasePrice = () => {
    if (!liveClassData?.country_price) return 0;
    const { weekday_amount, weekend_amount } = liveClassData.country_price;
    return formData.batch === "weekday"
      ? parseFloat(weekday_amount || 0)
      : parseFloat(weekend_amount || 0);
  };

  const calculateSubtotal = () => {
    const base = getBasePrice();
    const addonsTotal = [...selectedAddons].reduce((sum, id) => {
      const addon = addons.find((a) => a.id === id);
      return sum + (addon ? parseFloat(addon.country_price.amount) : 0);
    }, 0);
    return base + addonsTotal;
  };

  const calculateDiscountAmount = () => {
    if (discountPercent <= 0) return 0;
    return (calculateSubtotal() * discountPercent) / 100;
  };

  const calculateFinalTotal = () => {
    return calculateSubtotal() - calculateDiscountAmount();
  };

  // NEW: Helper function to notify backend of payment failure
  const notifyPaymentFailure = async (orderId, transactionId = "N/A") => {
    try {
      await axiosInstance.post("live-classes/payment/failure/", {
        order_id: orderId,
        payment_method: paymentMethod.toLowerCase(),
        transaction_id: transactionId,
        ip: ip,
      });
    } catch (error) {
      console.error("Failed to notify payment failure:", error);
    }
  };

  // Updated Razorpay Payment Function
  const initiateRazorpayPayment = (rzp_order, amount, currency, orderData) => {
    return new Promise((resolve, reject) => {
      const options = {
        key: import.meta.env.VITE_RZP_KEY,
        amount: amount * 100,
        currency: currency,
        name: "Tech With Rathan",
        description: "Live Class Enrollment",
        image:
          "https://rathank.com/wp-content/uploads/2024/02/rathan-kumar-logo-blue-trans.svg",
        order_id: rzp_order.id,
        handler: function (response) {
          axiosInstance
            .post("live-classes/payment/verify/", {
              payment_method: "razorpay",
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_signature: response.razorpay_signature,
              ip: ip,
            })
            .then((res) => {
              navigate("/django-live/enroll/success/", {
                state: {
                  payment_method: "razorpay",
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_signature: response.razorpay_signature,
                },
              });
              resolve(res.data);
            })
            .catch((error) => {
              console.error("Error verifying payment:", error);
              reject(error);
            });
        },
        prefill: {
          name: orderData.name,
          email: orderData.email,
          contact: orderData.phone,
        },
        notes: {
          order_id: orderData.order_id,
        },
        theme: {
          color: "#3399cc",
        },
        modal: {
          ondismiss: async function () {
            // Notify backend about cancellation
            await notifyPaymentFailure(orderData.order_id, "User cancelled");
            navigate("/django-live/enroll/failed");
          },
        },
      };

      const rzp1 = new Razorpay(options);

      rzp1.on("payment.failed", async function (response) {
        console.error("Razorpay payment failed:", response.error);
        // Notify backend about failure
        await notifyPaymentFailure(
          orderData.order_id,
          response.error.metadata?.payment_id || "Payment failed"
        );
        navigate("/django-live/enroll/failed");
        reject(new Error(`Payment failed: ${response.error.description}`));
      });

      rzp1.open();
    });
  };

  // Updated Stripe Payment Function
  const initiateStripePayment = (sessionId, orderId) => {
    const stripe = window.Stripe(import.meta.env.VITE_PUBLISHABLE_KEY);

    stripe
      .redirectToCheckout({
        sessionId: sessionId,
      })
      .then((result) => {
        if (result.error) {
          // Stripe checkout failed to redirect
          notifyPaymentFailure(orderId, "Stripe redirect failed");
          alert(result.error.message);

          navigate("/django-live/enroll/failed");
        }
      });
  };

  // Updated handleSubmit Function
  const handleSubmit = async (e) => {
    e.preventDefault();
    setpaymentButtonLoading(true);

    if (!isLoggedIn) {
      setShowLoginModal(true);
      return;
    }

    if (!validateForm()) {
      setpaymentButtonLoading(false);
      return;
    }

    if (!paymentMethod) {
      alert("Please select a payment method");
      return;
    }
    if (!isPromiseSelected || !selectedPromiseId) {
      alert("Please select your promise before proceeding");
      setpaymentButtonLoading(false);
      return;
    }

    try {
      const selectedBatchType = formData.batch;
      const selectedBatch = liveClassData.batches.find(
        (batch) => batch.batch_type === selectedBatchType
      );

      if (!selectedBatch) {
        alert("Selected batch not found");
        return;
      }

      const payload = {
        live_class_id: liveClassData.id,
        batch_id: selectedBatch.id,
        addon: Array.from(selectedAddons),
        payment_method: paymentMethod.toLowerCase(),
        ip: ip,
        coupon_code: isCouponApplied ? couponCode : null,
        promise_option_id: selectedPromiseId,
      };

      const response = await axiosInstance.post(
        "live-classes/order/create/",
        payload
      );

      const orderData = response.data;
      setCurrentOrderId(orderData.order_id);

      if (paymentMethod === "stripe") {
        initiateStripePayment(orderData.stripe_session_id, orderData.order_id);
      } else if (paymentMethod === "razorpay") {
        await initiateRazorpayPayment(
          orderData.rzp_order,
          orderData.total,
          liveClassData.country_price.currency_code,
          {
            order_id: orderData.order_id,
            name: formData.name,
            email: formData.email,
            phone: formData.phone,
          }
        );
      }
    } catch (error) {
      console.error("Order creation failed:", error);
      navigate("/django-live/enroll/failed");
    } finally {
      setpaymentButtonLoading(false);
    }
  };
  // useEffect(() => {
  //   if (liveClassData && availableBatches.length > 0) {
  //     // Set default batch to the first available one if not already set
  //     if (!formData.batch) {
  //       setFormData(prev => ({
  //         ...prev,
  //         batch: availableBatches[0].value
  //       }));
  //     }
  //   }
  // }, [liveClassData]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    setFormData(prev => ({
      ...prev,
      [name]: value,
    }));

    setFormdataError((prev) => ({ ...prev, [name]: "" }));
  };
  const handleCoupon = async () => {
    if (!couponCode.trim()) return;
    try {
      const response = await axiosInstance.post("/live-classes/coupon/", {
        coupon_code: couponCode,
      });
      const { discount_percentage, message } = response.data;
      setDiscountPercent(discount_percentage);
      setCouponMessage(message);
      setCouponError("");
      setIsCouponApplied(true);
    } catch (error) {
      const errMsg = error.response.data.errors || "Invalid or expired coupon.";
      setCouponError(errMsg);
      setCouponMessage("");
      setDiscountPercent(0);
    }
  };

  const handleRemoveCoupon = () => {
    setCouponCode("");
    setDiscountPercent(0);
    setCouponMessage("");
    setCouponError("");
    setIsCouponApplied(false);
  };
  const formatPrice = (amount) => {
    if (amount == null) return "";
    const num = Number(amount);
    if (num % 1 === 0) {
      return num.toLocaleString("en-US");
    } else {
      return num.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
    }
  };
const getAvailableBatches = () => {
  if (!liveClassData) return [];

  const today = new Date();
  const batches = [];

  // Format date → "Dec 08, 2025"
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  // Helper: find active + valid batch by type
  const findValidBatch = (type) => {
    return liveClassData?.batches?.find((b) => {
      const endDate = new Date(b.enrollment_end_date);
      return (
        b.batch_type === type &&
        b.active === true &&
        endDate >= today
      );
    });
  };

  // Weekday batch
  if (liveClassData.weekday) {
    const weekdayBatch = findValidBatch("weekday");

    if (weekdayBatch) {
      batches.push({
        value: "weekday",
        label: `Weekday Batch (Mon, Wed) - Starting ${formatDate(
          weekdayBatch.start_date
        )}`,
        data: weekdayBatch,
      });
    }
  }

  // Weekend batch
  if (liveClassData.weekend) {
    const weekendBatch = findValidBatch("weekend");

    if (weekendBatch) {
      batches.push({
        value: "weekend",
        label: `Weekend Batch (Sat, Sun) - Starting ${formatDate(
          weekendBatch.start_date
        )}`,
        data: weekendBatch,
      });
    }
  }

  return batches;
};

const availableBatches = getAvailableBatches();
useEffect(() => {
  if (availableBatches.length > 0 && !formData.batch) {
    // Find weekend batch first, otherwise use the first available batch
    const weekendBatch = availableBatches.find(batch => batch.value === "weekend");
    const defaultBatch = weekendBatch ? "weekend" : availableBatches[0].value;
    
    setFormData(prev => ({
      ...prev,
      batch: defaultBatch
    }));
  }
}, [availableBatches.length]);
  return (
    <>
      <SEO
        title="Enroll in the 8-Week Live Backend Developer Program | Start Your Journey Today"
        description="Secure your spot in our 8-week live backend developer program! Learn Python, Django, and APIs with hands-on projects and expert mentorship. Join now and take the first step toward becoming a professional backend developer."
        keywords="enroll backend developer course, join backend live classes, python django training, backend developer bootcamp, live programming classes"
        url="https://www.techwithrathan.com/django-live/join"
      />

      <section
        id="checkout-section"
        className="py-lg-5 py-3"
        style={{ background: "var(--bg-darker)" }}
      >
        <div className="container py-lg-5">
          <div className="row g-4">
            {/* LEFT SIDE */}
            <div className="col-lg-7 mt-0">
              <div className="mb-4">
                <MakeAPromise
                  setIsPromiseSelected={setIsPromiseSelected}
                  setSelectedPromiseId={setSelectedPromiseId}
                />
              </div>
              <div className="card-custom mb-4">
                <h3 className="mb-4">Your Information</h3>
                <form onSubmit={handleSubmit}>
                  {/* Name */}
                  <div className="mb-3">
                    <label htmlFor="name" className="form-label text-white">
                      Full Name <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className={`form-control ${
                        formDataError.name ? "is-invalid" : ""
                      }`}
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      style={{
                        background: "var(--bg-dark)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                      }}
                    />
                    {formDataError.name && (
                      <div className="invalid-feedback d-block">
                        {formDataError.name}
                      </div>
                    )}
                  </div>

                  {/* Email */}
                  <div className="mb-3">
                    <label htmlFor="email" className="form-label text-white">
                      Email Address <span className="text-danger">*</span>
                    </label>
                    <input
                      type="email"
                      className={`form-control ${
                        formDataError.email ? "is-invalid" : ""
                      }`}
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleInputChange}
                      style={{
                        background: "var(--bg-dark)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                      }}
                    />
                    {formDataError.email && (
                      <div className="invalid-feedback d-block">
                        {formDataError.email}
                      </div>
                    )}
                  </div>

                  {/* Phone */}
                  <div className="mb-3">
                    <label htmlFor="phone" className="form-label text-white">
                      Phone Number <span className="text-danger">*</span>
                    </label>
                    <input
                      type="tel"
                      className={`form-control ${
                        formDataError.phone ? "is-invalid" : ""
                      }`}
                      id="phone"
                      name="phone"
                      value={formData.phone}
                      onChange={handleInputChange}
                      style={{
                        background: "var(--bg-dark)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                      }}
                    />
                    {formDataError.phone && (
                      <div className="invalid-feedback d-block">
                        {formDataError.phone}
                      </div>
                    )}
                  </div>

                  {/* Batch Select */}
                  <div className="mb-4">
                    <label htmlFor="batch" className="form-label text-white">
                      Batch <span className="text-danger">*</span>
                    </label>
                    <select
                      className="form-select text-white"
                      id="batch"
                      name="batch"
                      value={formData.batch}
                      onChange={handleInputChange}
                      style={{
                        background: "#161b22",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                      }}
                      required
                    >
                      <option value="">Select a batch</option>
                      {availableBatches.map((batch) => (
                        <option key={batch.data?.id || batch.value} value={batch.value}>
                          {batch.label} 
                        </option>
                      ))}
                    </select>
                  </div>
                </form>
              </div>

              {/* Addons Section */}
              <div
                className="card-custom"
                style={{ border: "2px dashed #f7de2ef5" }}
              >
                <h3 className="mb-4">Enhance Your Learning</h3>
                <p className="mb-4" style={{ color: "var(--text-muted)" }}>
                  Select optional add-ons to supercharge your learning journey
                </p>

                {addons.map((addon) => (
                  <div
                    key={addon.id}
                    className="mb-3 p-3 rounded"
                    style={{
                      background: selectedAddons.has(addon.id)
                        ? "rgba(0, 217, 255, 0.1)"
                        : "var(--bg-dark)",
                      border: selectedAddons.has(addon.id)
                        ? "2px solid var(--accent-teal)"
                        : "1px solid rgba(255, 255, 255, 0.1)",
                      cursor: "pointer",
                      transition: "all 0.3s ease",
                    }}
                    onClick={() => handleAddonToggle(addon.id)}
                  >
                    <div className="d-flex align-items-start">
                      <div className="form-check me-3">
                        <input
                          className="form-check-input"
                          type="checkbox"
                          checked={selectedAddons.has(addon.id)}
                          readOnly
                        />
                      </div>
                      <div className="flex-grow-1">
                        <div className="d-flex justify-content-between align-items-start mb-2">
                          <h5 className="mb-0" style={{ maxWidth: "500px" }}>
                            {addon.title}
                          </h5>
                          <span className="fw-bold gradient-text">
                            + {addon.country_price?.symbol}
                            {formatPrice(addon.country_price?.amount)}
                          </span>
                        </div>
                        <p
                          className="mb-0"
                          style={{
                            color: "var(--text-muted)",
                            fontSize: "0.9rem",
                          }}
                        >
                          {addon.description}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* RIGHT SIDE */}
            {isExpired ? (
              <div className={`col-lg-5`}>
                <JoinList />
              </div>
            ) : (
              <div className={`col-lg-5`}>
                <div
                  className="card-custom position-sticky"
                  style={{
                    top: "20px",
                    border: "2px solid var(--accent-teal)",
                  }}
                >
                  {alreadyEnrolled ? (
                    // Already Enrolled UI
                    <div className="text-center p-4">
                      <div className="d-flex align-items-center justify-content-center mb-4">
                        <div className="icon-feature me-3">
                          <ShoppingCart size={24} color="white" />
                        </div>
                        <h3 className="mb-0">Already Enrolled</h3>
                      </div>

                      <p
                        className="text-white mb-4"
                        style={{ fontSize: "1rem" }}
                      >
                        You have already enrolled in this live class batch.
                        <br />
                        Access your class materials and schedule in your
                        dashboard.
                      </p>

                      <button
                        onClick={() => navigate("/live-class")}
                        className="btn btn-gradient w-100 btn-lg"
                        style={{
                          color: "#fff",
                          border: "1px solid var(--accent-teal)",
                        }}
                      >
                        Go to Dashboard
                      </button>
                    </div>
                  ) : (
                    // 🧾 Show Order Summary if not enrolled
                    <>
                      <div className="d-flex align-items-center mb-4">
                        <div className="icon-feature me-3">
                          <ShoppingCart size={24} color="white" />
                        </div>
                        <h3 className="mb-0">Order Summary</h3>
                      </div>
                      <div className="mb-4">
                        <div className="d-flex gap-2">
                          <input
                            type="text"
                            id="coupon"
                            className="form-control"
                            placeholder="Enter coupon code"
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value)}
                            disabled={isCouponApplied}
                            style={{
                              background: "var(--bg-dark)",
                              border: "1px solid rgba(255, 255, 255, 0.1)",
                            }}
                          />

                          {!isCouponApplied ? (
                            <button
                              type="button"
                              className="btn btn-sm live-class-coupon live-class-button text-white"
                              onClick={handleCoupon}
                              disabled={!couponCode.trim()}
                            >
                              Apply
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn live-class-coupon btn-sm btn-danger"
                              onClick={handleRemoveCoupon}
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        {couponMessage && (
                          <p className="mt-2 text-success fw-semibold">
                            {couponMessage}
                          </p>
                        )}
                        {couponError && (
                          <p className="mt-2 text-danger fw-semibold">
                            {couponError}
                          </p>
                        )}
                      </div>

                      <div className="mb-4 text-white">
                        <div
                          className="d-flex justify-content-between mb-3 pb-3"
                          style={{
                            borderBottom: "1px solid rgba(255, 255, 255, 0.1)",
                          }}
                        >
                          <div>
                            <p className="mb-1 fw-semibold">
                              {liveClassData?.title}
                            </p>
                          </div>
                          <span className="fw-bold">
                            {liveClassData?.country_price?.symbol}
                            {formatPrice(getBasePrice())}
                          </span>
                        </div>

                        {selectedAddons?.size > 0 && (
                          <div className="mb-3">
                            <p
                              className="fw-semibold mb-2"
                              style={{ color: "var(--accent-teal)" }}
                            >
                              Selected Add-ons:
                            </p>
                            {Array.from(selectedAddons)?.map((addonId) => {
                              const addon = addons.find(
                                (a) => a.id === addonId
                              );
                              return addon ? (
                                <div
                                  key={addon.id}
                                  className="d-flex justify-content-between mb-2"
                                >
                                  <span style={{ fontSize: "0.9rem" }}>
                                    {addon.title}
                                  </span>
                                  <span>
                                    {" "}
                                    {addon.country_price.symbol}
                                    {formatPrice(addon.country_price.amount)}
                                  </span>
                                </div>
                              ) : null;
                            })}
                          </div>
                        )}
                      </div>

                      <div
                        className="p-3 rounded mb-4"
                        style={{
                          background:
                            "linear-gradient(135deg, rgba(0, 217, 255, 0.1) 0%, rgba(9, 105, 218, 0.1) 100%)",
                          border: "1px solid var(--accent-teal)",
                        }}
                      >
                        <div className="d-flex justify-content-between mb-2">
                          <span className="fw-semibold text-white">
                            Subtotal
                          </span>
                          <span className="fw-semibold text-white">
                            {liveClassData?.country_price?.symbol}
                            {formatPrice(calculateSubtotal())}
                          </span>
                        </div>

                        {discountPercent > 0 && (
                          <div className="d-flex justify-content-between mb-2 text-success fw-semibold">
                            <span>Coupon Discount ({discountPercent}%)</span>
                            <span>
                              - {liveClassData?.country_price?.symbol}
                              {formatPrice(calculateDiscountAmount())}
                            </span>
                          </div>
                        )}

                        <hr
                          style={{ borderColor: "rgba(255, 255, 255, 0.1)" }}
                        />

                        <div className="d-flex justify-content-between align-items-center">
                          <span
                            className="fw-bold text-white"
                            style={{ fontSize: "1.25rem" }}
                          >
                            Total Payable
                          </span>
                          <h4 className=" fw-bold gradient-text">
                            {liveClassData?.country_price?.symbol}
                            {formatPrice(calculateFinalTotal())}
                          </h4>
                        </div>
                      </div>

                      {/* Payment Method Selection */}
                      <div className="mb-4">
                        <div className="d-flex align-items-center gap-4">
                          {/* Stripe */}
                          <div
                            className="d-flex align-items-center"
                            style={{ cursor: "pointer" }}
                            onClick={() => setPaymentMethod("stripe")}
                          >
                            <input
                              type="radio"
                              name="paymentMethod"
                              value="stripe"
                              checked={paymentMethod === "stripe"}
                              readOnly
                            />
                            <img
                              src="/assets/images/stripe_logo.png"
                              className="ms-2"
                              alt="Stripe"
                              width="60"
                            />
                          </div>

                          {/* Razorpay */}
                          <div
                            className="d-flex align-items-center"
                            style={{ cursor: "pointer" }}
                            onClick={() => setPaymentMethod("razorpay")}
                          >
                            <input
                              type="radio"
                              name="paymentMethod"
                              value="razorpay"
                              checked={paymentMethod === "razorpay"}
                              readOnly
                            />
                            <img
                              src="/assets/images/razorpay_logo.png"
                              alt="RazorPay"
                              className="ms-2"
                              width="110"
                            />
                          </div>
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="btn btn-gradient w-100 btn-lg mb-3"
                        onClick={handleSubmit}
                        disabled={
                          !paymentMethod ||
                          paymentButtonLoading ||
                          !isPromiseSelected
                        }
                        style={{
                          opacity:
                            !paymentMethod ||
                            paymentButtonLoading ||
                            !isPromiseSelected
                              ? 0.6
                              : 1,
                          cursor:
                            !paymentMethod ||
                            paymentButtonLoading ||
                            !isPromiseSelected
                              ? "not-allowed"
                              : "pointer",
                          color: "#fff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        {paymentButtonLoading ? (
                          <>
                            <span className="payment-spinner"></span>
                            Payment Processing...
                          </>
                        ) : (
                          "Proceed to Payment"
                        )}
                      </button>
                      <div className="text-center">
                        <div className="d-flex align-items-center justify-content-center mb-2">
                          <span
                            style={{
                              fontSize: "0.875rem",
                              color: "var(--text-muted)",
                            }}
                          >
                            🔒 Payments are securely processed with 256-bit
                            encryption.
                          </span>
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
      <LoginModal
        show={showLoginModal}
        onHide={handleCloseLogin}
        onLoginSuccess={handleLoginSuccess}
        title="Login to Checkout Live Class"
        fromCheckout={true}
      />
    </>
  );
};

export default CheckoutLive;
