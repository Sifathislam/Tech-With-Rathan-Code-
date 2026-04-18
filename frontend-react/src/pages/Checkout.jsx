import { useCallback, useEffect, useRef, useState } from "react";
import useRazorpay from "react-razorpay";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axiosInstance from "../../axiosInstance";
import { useCart } from "../CartContext";
// import 'bootstrap/dist/css/bootstrap.min.css';
import { loadStripe } from "@stripe/stripe-js";
import Cookies from "js-cookie";
import { Modal } from "react-bootstrap";
import { v4 as uuidv4 } from "uuid";
import TrackableButton from "../components/TrackableButton";
import useUserIP from "../hooks/useUserIP";
import { useUser } from "../providers/UserContext";
import GoogleLoginButton from "./GoogleLoginButton";
import { Helmet } from "react-helmet";

const Checkout = () => {
  const [cartItems, setCartItems] = useState([]);
  const [cartId, setCartId] = useState("");
  const baseURL = import.meta.env.VITE_BACKEND_ROOT_URL;
  const [totalPrice, setTotalPrice] = useState(0);
  const { setCartItemsCount } = useCart();
  const [errors, setErrors] = useState({});
  const [Razorpay] = useRazorpay();
  const [enrollNowBtn, setEnrollNowBtn] = useState("Enroll Now");
  const [show, setShow] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState("Full_Discount");
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );
  const isProcessing = useRef(false);


  // * =============== Start Code for Fetch Country and States =======================

  const [countries, setCountries] = useState([]);
  const [selectedCountry, setSelectedCountry] = useState("");
  const [states, setStates] = useState([]);
  const [couponCode, setCouponCode] = useState("");
  const [couponApplied, setCouponApplied] = useState(false);
  const [couponMessage, setCouponMessage] = useState("");
  const [discountAmount, setDiscountAmount] = useState(0);
  const [finalPrice, setFinalPrice] = useState(totalPrice);
  const [discountCurrency, setDiscountCurrency] = useState("");
  const [discountPercentage, setDiscountPercentage] = useState(0);
  const [loggedInUserEmail, setLoggedInUserEmail] = useState("");
  const [countryCode, setCountryCode] = useState("");

  const [userData, setUserData] = useState({
    full_name: "",
    email: "",
    phone_number: "",
    address_line_1: "",
    country: "",
    state: "",
    city: "",
    pin_code: "",
  });
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const { userData: currentUser, userId } = useUser();
  const navigate = useNavigate();
  const ip = useUserIP();
  const recaptchaRef = useRef(null);
  const handleShow = () => {
    setShow(true);
    setErrorMessage("");
  };
  const handleClose = () => {
    setShow(false);
    setErrorMessage("");
  };



  // unauthenticated user when type valid email then save it
  const isValidEmail = (email) => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  useEffect(() => {
    const email = userData.email;

    if (!email || !isValidEmail(email)) return; // Skip if invalid or empty

    const courseIds = cartItems.map((item) => ({
      course_id: item.course_id,
    }));

    if (courseIds.length === 0) return; // Skip if no courses
    if (isLoggedIn) return;

    // Set a timeout to call API after 5 seconds
    const timer = setTimeout(async () => {
      try {
        await axiosInstance.post("emails/create-abandoned-email/", {
          email: email,
          sending_reason: "add_to_cart",
          course_items: courseIds,
        });
        // console.log("Abandoned email API called");
      } catch (error) {
        // console.error("Error creating abandoned email:", error);
      }
    }, 7000);

    // Cleanup: clear the timeout if user types again
    return () => clearTimeout(timer);
  }, [userData.email, cartItems]);

  useEffect(() => {
    if (userData?.country) {
      setSelectedCountry(userData.country);
    }
  }, [userData]);

  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const response = await axiosInstance.get("/fetchCountries/");
        const items = response.data.countries || [];
        setCountries(items);
      } catch (error) {
        // console.error("Error fetching countries:", error);
      }
    };

    fetchCountries();
  }, []);

  useEffect(() => {
    const fetchStates = async () => {
      if (!selectedCountry) return;

      try {
        const response = await axiosInstance.get(
          `/fetchStates/${selectedCountry}`
        );
        const items = response.data.states || [];
        setStates(items);
      } catch (error) {
        // console.error("Error fetching states:", error);
      }
    };

    fetchStates();
  }, [selectedCountry]);

  const handleCountryChange = (e) => {
    setSelectedCountry(e.target.value);
    setStates([]);
    handleChange(e, "country");
  };

  // * =============== End Code for Fetch Country and States =======================

  const handleBillingFormSubmit = async (e) => {
    e.preventDefault();
    const requiredFields = [
      "full_name",
      "email",
      "phone_number",
      "address_line_1",
      "country",
      "state",
      "city",
      "pin_code",
    ];

    // Include password for guest users
    if (!isLoggedIn) {
      requiredFields.push("password");
    }

    // Validate required fields
    const newErrors = {};
    for (let field of requiredFields) {
      const value =
        field === "password"
          ? e.target.password?.value?.trim()
          : userData[field]?.trim();

      if (!value) {
        newErrors[field] = ["This field is required."];
      }
    }

    // Extra validation (example: email format)
    if (userData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(userData.email)) {
      newErrors.email = ["Please enter a valid email address."];
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }
    const formData = new FormData(e.target);

    if (couponCode && couponApplied) {
      formData.append("coupon_code", couponCode);
    }
    setEnrollNowBtn("Please wait");
    try {
      const response = await axiosInstance.post("create-order/", formData, {
        params: { ip: ip },
      });

      if (response.status === 201) {
        if (response.data.tokens) {
          localStorage.setItem("accessToken", response.data.tokens.access);
          localStorage.setItem("refreshToken", response.data.tokens.refresh);
        } else {
          // console.log("tokens not present");
        }
        if (response && response.data.order.payment_method == "Full_Discount") {
          await handleCheckEnrolledCourses();
          navigate(
            `/order/success/?order_no=${response.data.order.order_number}`
          );
        } else if (
          response &&
          response.data.order.payment_method == "RazorPay"
        ) {
          const rzp_order = response.data.rzp_order;
          const order = response.data.order;

          // create abandoned email
          const courseIds = cartItems.map((item) => ({
            course_id: item.course_id,
          }));

          // Send abandoned cart email
          try {
            await axiosInstance.post("emails/create-abandoned-email/", {
              email: currentUser.email,
              sending_reason: "add_to_cart",
              course_items: courseIds,
            });
          } catch (error) {
            // console.error("Error creating abandoned email:", error);
          }

          try {
            await initiateRazorpayPayment(
              rzp_order.id,
              rzp_order.amount,
              order,
              order.currency
            );
          } catch (error) {
            setEnrollNowBtn("Enroll Now");
            // console.error("Error initiating payment", error);
          }
        } else if (response && response.data.order.payment_method == "Stripe") {
          // create abandoned email
          const courseIds = cartItems.map((item) => ({
            course_id: item.course_id,
          }));

          try {
            await axiosInstance.post("emails/create-abandoned-email/", {
              email: currentUser.email,
              sending_reason: "checkout",
              course_items: courseIds,
            });
          } catch (error) {
            // console.error("Error creating abandoned email:", error);
          }

          try {
            if (response.data.stripe_session_id) {
              const stripe = await loadStripe(
                import.meta.env.VITE_PUBLISHABLE_KEY
              );
              stripe.redirectToCheckout({
                sessionId: response.data.stripe_session_id,
              });
            }
          } catch (error) {
            setEnrollNowBtn("Enroll Now");
            // console.error("Error initiating payment", error);
          }
        }
      }
    } catch (error) {
      setEnrollNowBtn("Enroll Now");
      setErrors(error.response.data);
    } finally {
      setEnrollNowBtn("Enroll Now");
    }
  };

  useEffect(() => {
    const storedCartId = localStorage.getItem("cartId");
    if (storedCartId) {
      setCartId(storedCartId);
    } else {
      const newCartId = uuidv4();
      localStorage.setItem("cartId", newCartId);
      setCartId(newCartId);
    }
  }, []);

  useEffect(() => {
    const fetchCartItems = async () => {
      if (!cartId) return;
      try {
        if (!ip) return;
        const response = await axiosInstance.get(
          `/get-cart-items/${cartId}/?ip=${ip}`
        );
        const items = response.data.items || [];
        const symbol = [
          ...new Set(items.map((item) => item.country_price.symbol)),
        ];
        setDiscountCurrency(symbol[0] || null);
        const country = [
          ...new Set(items.map((item) => item.country_price.country)),
        ];
        setCountryCode(country[0] || null);

        setCartItems(
          items.map((item) => {
            // const parsedCourseData = JSON.parse(item.course)[0].fields;
            return {
              ...item,
              course: {
                id: item.item_id,
                title: item.title,
                image: `${baseURL}/${item.course_image}`,
                regular_price: item.country_price.regular_amount,
                sale_price: item.country_price.amount,
                currency_code: item.country_price.currency,
                country_code: item.country_price?.country ?? null,
                symbol: item.country_price.symbol,
              },
            };
          })
        );
      } catch (error) {
        // console.error("Error fetching course:", error);
      }
    };
    fetchCartItems();
  }, [cartId, ip]);

  useEffect(() => {
    const createAbandonedEmail = async () => {
      if (isLoggedIn && currentUser && cartItems.length > 0) {
        // Transform cart items to array of objects with course_id
        const courseIds = cartItems.map((item) => ({
          course_id: item.course_id,
        }));

        try {
          const response = await axiosInstance.post(
            "emails/create-abandoned-email/",
            {
              email: currentUser.email,
              sending_reason: "add_to_cart",
              course_items: courseIds,
            }
          );
        } catch (error) {
          // console.error("Error creating abandoned email:", error);
        }
      }
    };

    createAbandonedEmail();
  }, [isLoggedIn, currentUser, cartItems]);

  
  // Delete cart item
  const deleteCartItem = async (item) => {
    const itemId = item.item_id;
    try {
      // Delete the cart item from backend
      const response = await axiosInstance.delete(`/cart-items/${itemId}/`, {
        data: { cart_item_id: itemId }, // must wrap in `data` for DELETE
      });

      // Update state locally
      const updatedCartItems = cartItems.filter(
        (item) => item.item_id !== itemId
      );
      setCartItems(updatedCartItems);
      setCartItemsCount((prevCount) => Math.max(prevCount - 1, 0));

      //  Fetch/update abandoned cart after removing an item
      await axiosInstance.delete(`/emails/delete-abandoned-emails/`, {
        data: {
          email: currentUser.email,
          sending_reason: "add_to_cart",
          course_id: item.course_id, // use from API if returned
        },
      });
    } catch (error) {
      // console.error("Could not delete the cart item", error);
    }
  };

  const fetchTotalPrice = async () => {
    if (!Array.isArray(cartItems) || !cartItems.length) {
      setTotalPrice(0);
      setFinalPrice(0);
      setDiscountAmount(0);
      return;
    }
    const ip = Cookies.get("user_ip");
    try {
      const response = await axiosInstance.get("/calculate-total/", {
        params: {
          cart_items: cartItems.map((item) => item.item_id).join(","),
          ip: ip,
        },
      });

      const newTotal = response.data.total;
      setTotalPrice(newTotal);

      if (couponApplied) {
        const discount = (newTotal * discountPercentage) / 100;
        setDiscountAmount(discount);
        const discounted = newTotal - discount;
        setFinalPrice(discounted >= 0 ? discounted : 0);
      } else {
        setFinalPrice(newTotal);
      }
    } catch (error) {
      // console.error("Failed to fetch total price", error);
    }
  };

  
  useEffect(() => {
    fetchTotalPrice();
  }, [cartItems]);

  const handleChange = (event, fieldName) => {
    const { value } = event.target;
    setUserData((prevUserData) => ({
      ...prevUserData,
      [fieldName]: value,
    }));

    if (errors[fieldName]) {
      setErrors((prevErrors) => ({
        ...prevErrors,
        [fieldName]: undefined,
      }));
    }
  };

  const initiateRazorpayPayment = (order_id, amount, order, currency) => {
    return new Promise(
      (resolve, reject) => {
        const options = {
          key: import.meta.env.VITE_RZP_KEY,
          amount: amount,
          currency: currency,
          name: "Tech With Rathan",
          description: "Course Purchase",
          image:
            "https://rathank.com/wp-content/uploads/2024/02/rathan-kumar-logo-blue-trans.svg",
          order_id: order_id, // Use the passed order_id instead of rzp_order.id
          handler: function (response) {
            // Send API request to DRF to update the payment status and enroll the student.
            axiosInstance
              .post("/payments/update/", {
                payment_id: response.razorpay_payment_id,
                order_id: response.razorpay_order_id,
                signature: response.razorpay_signature,
                payment_method: "RazorPay",
                total: amount / 100,
                payment_status: "Success",
                currency: currency,
                order_number: order.order_number,
              })
              .then(() => {
                localStorage.removeItem("cartId");
                setCartItemsCount(0);
                const url = `/order/success/?payment_id=${response.razorpay_payment_id}&order_id=${response.razorpay_order_id}&signature=${response.razorpay_signature}&order_no=${order.order_number}`;
                window.location.href = url;
                resolve(); // Resolve the promise on successful payment
              })
              .catch((error) => {
                // console.error("Error updating payment:", error);
                reject(error);
              });
          },
          prefill: {
            name: order.full_name,
            email: order.email,
            contact: order.phone_number,
          },
          notes: {
            address: order.address,
          },
          theme: {
            color: "#3399cc",
          },
          modal: {
            ondismiss: function () {
              // User closed Razorpay without completing payment
              setEnrollNowBtn("Enroll Now"); // Reset button
            },
          },
        };

        const rzp1 = new Razorpay(options);

        rzp1.on("payment.failed", function (response) {
          // Send API request to DRF to update the payment status and enroll the student.
          axiosInstance
            .post("/payments/update/", {
              payment_id: response.error.metadata.payment_id,
              order_id: response.error.metadata.order_id,
              payment_method: "RazorPay",
              total: amount / 100,
              payment_status: "Failed",
              currency: currency,
              order_number: order.order_number,
            })
            .then(() => {
              const url = `/order/failure/?code=${
                response.error.code
              }&description=${encodeURIComponent(
                response.error.description
              )}&source=${response.error.source}&step=${
                response.error.step
              }&reason=${encodeURIComponent(response.error.reason)}&order_id=${
                response.error.metadata.order_id
              }&payment_id=${response.error.metadata.payment_id}`;
              window.location.href = url;
              reject(
                new Error(`Payment failed: ${response.error.description}`)
              ); // Reject the promise on payment failure
            })
            .catch((error) => {
              // console.error("Error updating payment:", error);
              reject(error);
            });
        });

        rzp1.open();
      },
      [Razorpay]
    );
  };

  useEffect(() => {
    if (isLoggedIn) {
      axiosInstance.get("/user-details/").then((response) => {
        const sanitizedData = {
          ...response.data,
          city: response.data.city ?? "",
          pin_code: response.data.pin_code ?? "",
          address_line_1: response.data.address_line_1 ?? "",
        };
        setUserData((prevState) => ({
          ...prevState,
          ...sanitizedData,
        }));
        setLoggedInUserEmail(response.data.email ?? "");
      });
      // .catch((error) => console.error("Error fetching user data:", error));
    }
  }, []);

  //   This function is newly create for remove the already enrolled coures

  const handleCheckEnrolledCourses = useCallback(async () => {
    if (isLoggedIn && cartItems.length > 0) {
      try {
        const response = await axiosInstance.get(`student/courses/${userId}/`);

        const enrolledCourseIds = response.data.map(
          (enrolled_course) => enrolled_course.course.id
        );

        const itemsToRemove = cartItems.filter((item) =>
          enrolledCourseIds.includes(item.course_id)
        );

        if (itemsToRemove.length > 0) {
          const itemIdsToRemove = itemsToRemove.map((item) => item.item_id);

          const updatedCartItems = cartItems.filter(
            (item) => !itemIdsToRemove.includes(item.item_id)
          );
          setCartItems(updatedCartItems);
          setCartItemsCount((prev) => prev - itemsToRemove.length);

          for (const itemId of itemIdsToRemove) {
            try {
              await axiosInstance.delete(`/cart-items/${itemId}/`);
            } catch (error) {
              // console.error("Delete failed for item:", itemId, error);
            }
          }
        }
      } catch (error) {
        // console.error("Error checking enrolled courses:", error);
      }
    }
  }, [isLoggedIn, cartItems, userData.user_id]);

  useEffect(() => {
    handleCheckEnrolledCourses(); //  Memoized, safe
  }, [handleCheckEnrolledCourses]); // Add to dependencies

  const handleSubmit = async (event) => {
    event.preventDefault();

    const formData = {
      email: email,
      password: password,
    };

    try {
      const response = await axiosInstance.post("/token/", formData);
      localStorage.setItem("accessToken", response.data.access);
      localStorage.setItem("refreshToken", response.data.refresh);

      // Update axios instance with token
      axiosInstance.defaults.headers.common[
        "Authorization"
      ] = `Bearer ${response.data.access}`;
      // Close modal
      handleClose();
      window.location.reload();
    } catch (error) {
      if (error.response) {
        if (error.response.status === 401) {
          setErrorMessage("Invalid credentials. Please try again.");
          toast.error("Invalid credentials");
        } else {
          setErrorMessage("An error occurred. Please try again later.");
          toast.error("An error occurred. Please try again later.");
        }
      } else if (error.request) {
        setErrorMessage(
          "No response from the server. Check your network connection."
        );
        toast.error(
          "No response from the server. Check your network connection."
        );
      } else {
        setErrorMessage("An error occurred. Please try again later.");
        toast.error("An error occurred. Please try again later.");
      }
    }
  };

  const applyCoupon = async () => {
    try {
      const item = cartItems[0]; // safe when length === 1

      //  Block coupon TWR26 if conditions are not met
      if (
        couponCode === "TWR26" &&
        !(cartItems.length === 1 && item?.course_id === 10)
      ) {
        setCouponMessage("This coupon is only valid for Build a Stock Prediction Portal – Django, React & Machine Learning Course");
        setDiscountAmount(0);
        setFinalPrice(totalPrice);
        return;
      }

      const response = await axiosInstance.post("coupon/", {
        coupon_code: couponCode,
      });
      const data = response.data;

      const discountPercentage = data.discount_percentage;

      // Calculate discount and final price
      const discount = (totalPrice * discountPercentage) / 100;
      const final = totalPrice - discount;

      setCouponMessage(data.message);
      setDiscountPercentage(data.discount_percentage);
      setDiscountAmount(discount.toFixed(2));
      setFinalPrice(final.toFixed(2));
      setCouponApplied(true);
    } catch (error) {
      const errorData = error.response?.data;

      if (errorData?.errors?.length > 0) {
        setCouponMessage(errorData.errors[0]);
      } else {
        setCouponMessage("Invalid or expired coupon");
      }

      setDiscountAmount(0);
      setFinalPrice(totalPrice);
    }
  };

  const removeCoupon = () => {
    setCouponCode("");
    setCouponMessage("");
    setDiscountAmount(0);
    setFinalPrice(totalPrice); // Reset to original total
    setCouponApplied(false);
  };
  
  return (
    <main>
      <Helmet>
        <title>Checkout</title>
      </Helmet>
      <section className="py-0">
        <div className="container">
          <div className="row">
            <div className="col-12">
              <div className="card p-4 text-center rounded-3">
                <h1 className="m-0">Checkout</h1>
                {/* Breadcrumb */}
                <div className="d-flex justify-content-center">
                  <nav aria-label="breadcrumb">
                    <ol className="breadcrumb breadcrumb-dots mb-0">
                      <li className="breadcrumb-item">
                        <Link to="/">Home</Link>
                      </li>
                      <li className="breadcrumb-item">
                        <Link to="/courses">Courses</Link>
                      </li>
                      <li className="breadcrumb-item" aria-current="page">
                        <Link to="#">Checkout</Link>
                      </li>
                    </ol>
                  </nav>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="pt-5">
        <div className="container">
          <form className="g-3 mt-0" onSubmit={handleBillingFormSubmit}>
            <div className="row g-4 g-sm-5 mt-0">
              {/* Main content START */}
              <div className="col-xl-7 mb-4 mb-sm-0">
                {/* Login for registered users */}
                {!isLoggedIn ? (
                  <div
                    className="alert alert-info alert-dismissible d-flex justify-content-between align-items-center fade show py-2 pe-2"
                    role="alert"
                  >
                    <div>
                      <i className="bi bi-exclamation-octagon-fill me-2" />
                      Already have an account?{" "}
                      <a
                        className="text-reset mb-0 fw-bold text-decoration-underline"
                        onClick={handleShow}
                        style={{ cursor: "pointer" }}
                      >
                        Log in
                      </a>
                    </div>
                    <button
                      type="button"
                      className="btn btn-link mb-0 text-primary-hover text-end"
                      data-bs-dismiss="alert"
                      aria-label="Close"
                    >
                      <i className="bi bi-x-lg" />
                    </button>
                  </div>
                ) : (
                  <div
                    className="alert alert-success d-flex justify-content-between align-items-center py-2 pe-2"
                    role="alert"
                  >
                    <div>
                      <i className="bi bi-check-circle-fill me-2" />
                      You are logged in as <strong>{loggedInUserEmail}</strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-link mb-0 text-primary-hover text-end"
                      data-bs-dismiss="alert"
                      aria-label="Close"
                    >
                      <i className="bi bi-x-lg" />
                    </button>
                  </div>
                )}

                {/* Personal info START */}
                <div className="card card-body shadow p-4 billing-form">
                  {/* Title */}
                  <h5 className="mb-0">Personal Details</h5>

                  <div className="row">
                    <div className="col-md-12">
                      <label htmlFor="full_name" className="form-label">
                        Your name <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="full_name"
                        placeholder="Name"
                        value={userData.full_name}
                        onChange={(e) => handleChange(e, "full_name")}
                      />
                      {errors.full_name && (
                        <small className="text-danger">
                          {errors.full_name[0]}
                        </small>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6 ">
                      <label htmlFor="email" className="form-label">
                        Email address <span className="text-danger">*</span>
                      </label>
                      <input
                        type="email"
                        className="form-control"
                        name="email"
                        placeholder="Email"
                        value={userData.email}
                        onChange={(e) => handleChange(e, "email")}
                      />
                      {errors.email && (
                        <small className="text-danger">{errors.email[0]}</small>
                      )}
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="phone_number" className="form-label">
                        Phone number <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="phone_number"
                        placeholder="Phone number"
                        value={userData.phone_number}
                        onChange={(e) => handleChange(e, "phone_number")}
                      />
                      {errors.phone_number && (
                        <small className="text-danger">
                          {errors.phone_number[0]}
                        </small>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-12">
                      <label htmlFor="address" className="form-label">
                        Billing Address <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="address"
                        placeholder="Billing Address"
                        value={userData.address_line_1}
                        onChange={(e) => handleChange(e, "address_line_1")}
                      />
                      {errors.address_line_1 && (
                        <small className="text-danger">
                          {errors.address_line_1[0]}
                        </small>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6">
                      <label htmlFor="country" className="form-label">
                        Select country <span className="text-danger">*</span>
                      </label>
                      <select
                        className="form-select cart-select js-choice"
                        name="country"
                        aria-label=".form-select-lg"
                        value={selectedCountry}
                        onChange={handleCountryChange}
                      >
                        <option value="">Select country</option>
                        {countries.map((country, index) => (
                          <option key={index}>{country.country_name}</option>
                        ))}
                      </select>
                      {errors.country && (
                        <small className="text-danger">
                          {errors.country[0]}
                        </small>
                      )}
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="state" className="form-label">
                        Select state <span className="text-danger">*</span>
                      </label>
                      <select
                        className="form-select cart-select js-choice"
                        name="state"
                        aria-label=".form-select-lg"
                        value={userData.state || ""}
                        onChange={(e) => handleChange(e, "state")}
                      >
                        <option value="">Select state</option>
                        {states.map((state, index) => (
                          <option key={index}>{state.state_name}</option>
                        ))}
                      </select>
                      {errors.state && (
                        <small className="text-danger">{errors.state[0]}</small>
                      )}
                    </div>
                  </div>

                  <div className="row">
                    <div className="col-md-6">
                      <label htmlFor="city" className="form-label">
                        City <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="city"
                        placeholder="City"
                        value={userData.city}
                        onChange={(e) => handleChange(e, "city")}
                      />
                      {errors.city && (
                        <small className="text-danger">{errors.city[0]}</small>
                      )}
                    </div>
                    <div className="col-md-6">
                      <label htmlFor="pin_code" className="form-label">
                        Postal code <span className="text-danger">*</span>
                      </label>
                      <input
                        type="text"
                        className="form-control"
                        name="pin_code"
                        placeholder="PIN code"
                        value={userData.pin_code}
                        onChange={(e) => handleChange(e, "pin_code")}
                      />
                      {errors.pin_code && (
                        <small className="text-danger">
                          {errors.pin_code[0]}
                        </small>
                      )}
                    </div>
                  </div>

                  {!isLoggedIn && (
                    <div className="row">
                      <div className="col-md-12">
                        <label htmlFor="password" className="form-label">
                          Create a new password{" "}
                          <span className="text-danger">*</span>
                        </label>
                        <br />
                        <input
                          type="password"
                          className="form-control"
                          name="password"
                          placeholder="Create password"
                        />
                        <small>
                          If you are new to Tech With Rathan, this will create a
                          new account for you.
                        </small>
                        <br />
                        {errors.password && (
                          <small className="text-danger">
                            {errors.password[0]}
                          </small>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Payment method selection */}
                </div>
                {/* Personal info END */}
              </div>

              {/* Right sidebar START */}
              <div className="col-xl-5">
                <div className="row mb-0">
                  <div className="col-md-6 col-xl-12">
                    {/* Order summary START */}
                    <div className="card card-body shadow p-4 mb-4">
                      {/* Title */}
                      <h4 className="mb-4">Order Summary</h4>
                      {/* Coupon START */}
                      <div className="mb-3">
                        <div className="d-flex justify-content-between align-items-center">
                          <span>Have a coupon?</span>
                        </div>

                        <div className="input-group mt-2">
                          <input
                            className="form-control"
                            placeholder="COUPON CODE"
                            value={couponCode}
                            onChange={(e) => setCouponCode(e.target.value)}
                            disabled={couponApplied}
                          />
                          {!couponApplied ? (
                            <button
                              type="button"
                              className="btn btn-success"
                              onClick={applyCoupon}
                            >
                              Apply
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-danger"
                              onClick={removeCoupon}
                            >
                              Remove
                            </button>
                          )}
                        </div>

                        {couponMessage && (
                          <div className="text-info mt-2">{couponMessage}</div>
                        )}
                      </div>
                      <hr />
                      {/* Coupon END */}
                      {/* Course item START */}
                      {cartItems.length === 0 ? (
                        <p className="text-danger m-0 text-center">
                          Your cart is empty.
                        </p>
                      ) : (
                        cartItems.map((item, index) => (
                          <div key={item.item_id}>
                            <div className="row g-3">
                              <div className="col-sm-4">
                                <img
                                  className="rounded"
                                  src={item.course.image}
                                  alt={item.course.image}
                                />
                              </div>
                              <div className="col-sm-8">
                                <h6 className="mb-0">
                                  <a href="#">{item.course.title}</a>
                                </h6>
                                <div className="d-flex justify-content-between align-items-center mt-3">
                                  <span className="text-success">
                                    {item.course.symbol}
                                    {item.course.sale_price}
                                  </span>

                                  <div className="text-primary-hover">
                                    <a
                                      href="#"
                                      onClick={(e) => {
                                        e.preventDefault();
                                        deleteCartItem(item);
                                      }}
                                      className="text-body me-2"
                                    >
                                      <i className="bi bi-trash me-1" />
                                    </a>
                                  </div>
                                </div>
                              </div>
                              <input
                                type="hidden"
                                name="courses"
                                value={item.course_id}
                              />
                            </div>
                            {index < cartItems.length - 1 && <hr />}
                          </div>
                        ))
                      )}
                      <hr /> {/* Divider */}
                      {/* Price and detail */}
                      <ul className="list-group list-group-borderless mb-2">
                        <li className="list-group-item px-0 d-flex justify-content-between">
                          <span className="h6 fw-light mb-0">
                            Coupon Discount
                          </span>
                          <span className="text-success">
                            - {discountCurrency}
                            {discountAmount}
                          </span>
                        </li>
                        <li className="list-group-item px-0 d-flex justify-content-between">
                          <span className="h5 mb-0">Total</span>
                          <span className="h5 mb-0">
                            {discountCurrency}
                            {couponApplied ? finalPrice : totalPrice}
                          </span>
                          <input
                            type="hidden"
                            name="total"
                            value={couponApplied ? finalPrice : totalPrice}
                          />
                        </li>
                      </ul>
                      {discountPercentage === 100 ? null : (
                        <>
                          {/*  Select Payment Method  */}
                          <h6>SELECT PAYMENT METHOD</h6>
                          <div className="payment-method flex items-center gap-4 mb-3">
                      {/* {[1, 3976, 5400, 4019,6741,67,12112].includes(userId) && ( */}
                            <label className="flex items-center gap-2 cursor-pointer mx-3">
                              <input
                                type="radio"
                                name="payment_method"
                                value="Stripe"
                                checked={selectedPayment === "Stripe" || countryCode !== "IN"}
                                onChange={() => setSelectedPayment("Stripe")}
                              />
                              <img
                                src="/assets/images/stripe_logo.png"
                                className="ms-2"
                                alt="Stripe"
                                width="60"
                              />
                            </label> 
                            {/* )} */}
                            {countryCode === "IN" && (
                              <label className="flex items-center gap-2 cursor-pointer me-4">
                                <input
                                  type="radio"
                                  name="payment_method"
                                  value="RazorPay"
                                  checked={selectedPayment === "RazorPay"}
                                  onChange={() => setSelectedPayment("RazorPay")}
                                />
                                <img
                                  src="/assets/images/razorpay_logo.png"
                                  alt="RazorPay"
                                  className="ms-2"
                                  width="110"
                                />
                              </label>
                            )}
                          </div>
                        </>
                      )}
                      {errors.payment_method && (
                        <small className="text-danger m-2 ps-1">
                          {errors.payment_method}
                        </small>
                      )}
                      {errorMessage && (
                        <small className="text-danger mt-0 pt-0 mb-2 pb-2">
                          {errorMessage}
                        </small>
                      )}
                      {/* Button */}
                      <div className="d-grid">
                        {cartItems.length !== 0 &&
                          enrollNowBtn === "Enroll Now" && (
                            <TrackableButton
                              type="checkout" // GA type
                              htmlType="submit"
                              className="btn btn-lg btn-info"
                              label="Normal Checkout"
                              action="Pay with Razorpay"
                              category="Payment"
                              eventLabel="Normal Checkout Button"
                              // onChange={() => setSelectedPayment("RazorPay")}
                            >
                              Enroll Now
                            </TrackableButton>
                          )}

                        {enrollNowBtn === "Please wait" && (
                          <button
                            type="button"
                            className="btn btn-lg btn-info"
                            disabled
                          >
                            <i className="fa fa-spinner fa-spin"></i>
                          </button>
                        )}
                      </div>
                      {/* Content */}
                      <p className="small mb-0 mt-2 text-center">
                        By completing your purchase, you agree to these{" "}
                        <a href="#">
                          <strong>Terms of Service</strong>
                        </a>
                      </p>
                    </div>
                    {/* Order summary END */}
                  </div>
                  {/* <div className="col-md-6 col-xl-12">
                    <div
                      className="card bg-blue p-3 position-relative overflow-hidden"
                      style={{
                        background:
                          "url(assets/images/pattern/05.png) no-repeat center center",
                        backgroundSize: "cover",
                      }}
                    >
                      <figure className="position-absolute bottom-0 end-0 mb-n4 d-none d-md-block">
                        <svg width="92.6px" height="135.2px">
                          <path
                            className="fill-white"
                            d="M71.5,131.4c0.2,0.1,0.4,0.1,0.6-0.1c0,0,0.6-0.7,1.6-1.9c0.2-0.2,0.1-0.5-0.1-0.7c-0.2-0.2-0.5-0.1-0.7,0.1 c-1,1.2-1.6,1.8-1.6,1.8c-0.2,0.2-0.2,0.5,0,0.7C71.4,131.3,71.4,131.4,71.5,131.4z"
                          />
                          <path
                            className="fill-white"
                            d="M76,125.5c-0.2-0.2-0.3-0.5-0.1-0.7c1-1.4,1.9-2.8,2.8-4.2c0.1-0.2,0.4-0.3,0.7-0.2c0.2,0.1,0.3,0.4,0.2,0.7 c-0.9,1.4-1.8,2.9-2.8,4.2C76.6,125.6,76.3,125.6,76,125.5C76.1,125.5,76.1,125.5,76,125.5z M81.4,116.9 c-0.2-0.1-0.3-0.4-0.2-0.7c0.2-0.5,0.5-0.9,0.7-1.4c0.5-1.1,1-2.1,1.5-3.2c0.1-0.3,0.4-0.4,0.6-0.3c0.3,0.1,0.4,0.4,0.3,0.6 c-0.5,1.1-1,2.1-1.5,3.2c-0.2,0.5-0.5,0.9-0.7,1.4C81.9,117,81.6,117,81.4,116.9C81.4,116.9,81.4,116.9,81.4,116.9z M85.1,107.1 c0.5-1.6,1-3.2,1.3-4.8c0.1-0.3,0.3-0.4,0.6-0.4c0.3,0.1,0.4,0.3,0.4,0.6c-0.4,1.6-0.8,3.3-1.3,4.9c-0.1,0.3-0.4,0.4-0.6,0.3 c0,0,0,0-0.1,0C85.1,107.6,85,107.3,85.1,107.1z M47.3,83c-1.5-1.1-2.5-2.5-3.1-4.2c-0.1-0.3,0-0.5,0.3-0.6 c0.3-0.1,0.5,0,0.6,0.3c0.5,1.5,1.5,2.7,2.8,3.7c0.2,0.2,0.3,0.5,0.1,0.7C47.9,83.1,47.6,83.1,47.3,83C47.4,83,47.4,83,47.3,83z  M51.7,84.6c0-0.3,0.3-0.5,0.5-0.4c1.4,0.2,2.9-0.3,4.3-1.4c0.2-0.2,0.5-0.1,0.7,0.1c0.2,0.2,0.1,0.5-0.1,0.7 c-1.6,1.2-3.4,1.8-5,1.6c-0.1,0-0.1,0-0.2,0C51.8,85,51.7,84.8,51.7,84.6z M87.2,97.4c0.2-1.7,0.2-3.3,0.2-5 c0-0.3,0.2-0.5,0.5-0.5c0.3,0,0.5,0.2,0.5,0.5c0.1,1.7,0,3.4-0.2,5.1c0,0.3-0.3,0.5-0.5,0.4c-0.1,0-0.1,0-0.2,0 C87.3,97.8,87.1,97.6,87.2,97.4z M43.7,73.6c0.2-1.6,0.7-3.2,1.5-4.8l0.1-0.1c0.1-0.2,0.4-0.3,0.7-0.2c0,0,0,0,0,0 c0.2,0.1,0.3,0.4,0.2,0.7l-0.1,0.1c-0.7,1.5-1.2,3-1.4,4.5c0,0.3-0.3,0.5-0.6,0.4c-0.1,0-0.1,0-0.2,0 C43.8,74,43.7,73.8,43.7,73.6z M60,79.8c-0.2-0.1-0.3-0.5-0.1-0.7c0.4-0.6,0.8-1.3,1.1-2c0.4-0.8,0.7-1.6,1-2.4 c0.1-0.3,0.4-0.4,0.6-0.3c0.3,0.1,0.4,0.4,0.3,0.6c-0.3,0.9-0.7,1.7-1.1,2.5c-0.4,0.7-0.8,1.4-1.2,2.1C60.5,79.9,60.2,80,60,79.8 C60,79.9,60,79.8,60,79.8z M86.8,87.5c-0.3-1.6-0.7-3.2-1.2-4.8c-0.1-0.3,0.1-0.5,0.3-0.6c0.3-0.1,0.5,0.1,0.6,0.3 c0.5,1.6,1,3.3,1.2,4.9c0,0.3-0.1,0.5-0.4,0.6c-0.1,0-0.2,0-0.3,0C87,87.7,86.9,87.6,86.8,87.5z M48.2,65.1 c-0.2-0.2-0.2-0.5,0-0.7c1.2-1.3,2.5-2.4,3.9-3.4c0.2-0.1,0.5-0.1,0.7,0.1c0.1,0.2,0.1,0.5-0.1,0.7c-1.4,0.9-2.6,2-3.7,3.2 c-0.2,0.2-0.4,0.2-0.6,0.1C48.3,65.2,48.3,65.1,48.2,65.1z M63.3,70c0.3-1.6,0.5-3.3,0.5-4.9c0-0.3,0.2-0.5,0.5-0.5 c0.3,0,0.5,0.2,0.5,0.5c-0.1,1.7-0.2,3.4-0.5,5.1c0,0.3-0.3,0.4-0.6,0.4c0,0-0.1,0-0.1,0C63.3,70.4,63.2,70.2,63.3,70z M83.8,78 c-0.7-1.5-1.5-3-2.4-4.3c-0.1-0.2-0.1-0.5,0.1-0.7c0.2-0.1,0.5-0.1,0.7,0.2c0.9,1.4,1.7,2.9,2.5,4.4c0.1,0.2,0,0.5-0.2,0.7 c-0.1,0.1-0.3,0.1-0.4,0C83.9,78.2,83.8,78.1,83.8,78z M56.5,59.6c-0.1-0.3,0.1-0.5,0.4-0.6c1.7-0.4,3.4-0.5,5.2-0.3 c0.3,0,0.5,0.3,0.4,0.5c0,0.3-0.3,0.5-0.5,0.4c-1.7-0.2-3.3-0.1-4.8,0.3c-0.1,0-0.2,0-0.3,0C56.6,59.8,56.5,59.7,56.5,59.6z  M78.4,69.7c-1.1-1.3-2.2-2.5-3.4-3.6c-0.2-0.2-0.2-0.5,0-0.7c0.2-0.2,0.5-0.2,0.7,0c1.2,1.1,2.4,2.4,3.5,3.7 c0.2,0.2,0.1,0.5-0.1,0.7c-0.2,0.1-0.4,0.1-0.5,0.1C78.5,69.8,78.4,69.7,78.4,69.7z M63.6,60.1c-0.2-1.6-0.4-3.3-0.8-4.9 c-0.1-0.3,0.1-0.5,0.4-0.6c0.3-0.1,0.5,0.1,0.6,0.4c0.4,1.7,0.7,3.4,0.8,5c0,0.3-0.2,0.5-0.4,0.5c-0.1,0-0.2,0-0.3,0 C63.7,60.4,63.6,60.2,63.6,60.1z M71,63.1c-1.4-0.9-2.9-1.7-4.4-2.3c-0.3-0.1-0.4-0.4-0.3-0.6c0.1-0.3,0.4-0.4,0.6-0.3 c1.5,0.6,3.1,1.4,4.6,2.3c0.2,0.1,0.3,0.5,0.1,0.7C71.6,63.1,71.3,63.2,71,63.1C71.1,63.1,71.1,63.1,71,63.1z M61.3,50.4 c-0.6-1.5-1.3-3-2.1-4.5c-0.1-0.2-0.1-0.5,0.2-0.7c0.2-0.1,0.5-0.1,0.7,0.2c0.9,1.5,1.6,3.1,2.2,4.6c0.1,0.3,0,0.5-0.3,0.6 c-0.1,0.1-0.3,0-0.4,0C61.5,50.6,61.4,50.5,61.3,50.4z M56.5,41.8c-1-1.3-2.1-2.6-3.2-3.8c-0.2-0.2-0.2-0.5,0-0.7 c0.2-0.2,0.5-0.2,0.7,0c1.2,1.3,2.3,2.6,3.3,3.9c0.2,0.2,0.1,0.5-0.1,0.7c-0.2,0.1-0.4,0.1-0.5,0C56.6,41.9,56.5,41.8,56.5,41.8z  M49.7,34.5c-1.2-1.1-2.5-2.1-3.9-3.2c-0.2-0.2-0.3-0.5-0.1-0.7c0.2-0.2,0.5-0.3,0.7-0.1c1.4,1,2.7,2.1,3.9,3.2 c0.2,0.2,0.2,0.5,0,0.7c-0.2,0.2-0.4,0.2-0.6,0.1C49.7,34.6,49.7,34.5,49.7,34.5z M41.7,28.5c-1.4-0.9-2.8-1.8-4.3-2.6 c-0.2-0.1-0.3-0.4-0.2-0.7c0.1-0.2,0.4-0.3,0.7-0.2c1.5,0.8,2.9,1.7,4.3,2.6c0.2,0.1,0.3,0.5,0.1,0.7 C42.2,28.6,42,28.6,41.7,28.5C41.7,28.5,41.7,28.5,41.7,28.5z"
                          />
                          <path
                            className="fill-white"
                            d="M30.7,22.6C30.7,22.6,30.7,22.6,30.7,22.6c0,0,0.9,0.4,2.3,1c0.2,0.1,0.5,0,0.7-0.2c0.1-0.2,0-0.5-0.2-0.7 c0,0,0,0,0,0c-1.4-0.7-2.2-1-2.3-1c-0.3-0.1-0.5,0-0.6,0.3C30.3,22.2,30.4,22.5,30.7,22.6z"
                          />
                          <path
                            className="fill-warning"
                            d="M22.6,23.6l-1.1-4.1c0,0-11.7-7.5-11.9-7.6c-0.1-0.2-4.9-6.5-4.9-6.5l8.2,3.5l12.2,8.4L22.6,23.6z"
                          />
                          <polygon
                            className="fill-warning opacity-6"
                            points="31.2,12.3 4.7,5.4 25.1,17.2"
                          />
                          <polygon
                            className="fill-warning opacity-6"
                            points="21.5,19.5 15,24.8 4.7,5.4 "
                          />
                        </svg>
                      </figure>

                      <div className="card-body">
                        <h5 className="card-title text-white mb-2">
                          Access 25K Online courses from 120 institutions, Start
                          today!
                        </h5>
                        <p className="text-white text-opacity-75">
                          Here is the description of premium features which will
                          allow users to get benefits and save a lot of money
                        </p>

                        <a href="#" className="btn btn-sm btn-warning mb-0">
                          Purchase Premium
                        </a>
                      </div>
                    </div>
                  </div> */}
                </div>
                {/* Row End */}
              </div>
              {/* Right sidebar END */}
            </div>
          </form>
        </div>

        <Modal show={show} centered onHide={handleClose}>
          <Modal.Header closeButton>
            <Modal.Title>Login for a quick checkout</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="col-12 col-lg-12 m-auto">
              <div className="row my-3">
                <div className="col-sm-12 col-xl-12 m-auto">
                  {/* Title */}

                  {/* Form START */}
                  <form onSubmit={handleSubmit}>
                    {/* Email */}
                    <div className="mb-4">
                      <label
                        htmlFor="exampleInputEmail1"
                        className="form-label"
                      >
                        Email address *
                      </label>
                      <div className="input-group input-group-lg">
                        <span className="input-group-text bg-light rounded-start border-0 text-secondary px-3">
                          <i className="bi bi-envelope-fill" />
                        </span>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className="form-control border-0 bg-light rounded-end ps-1"
                          placeholder="Enter email address"
                          required
                        />
                      </div>
                    </div>
                    {/* Password */}
                    <div className="mb-4">
                      <label htmlFor="inputPassword5" className="form-label">
                        Password *
                      </label>
                      <div className="input-group input-group-lg">
                        <span className="input-group-text bg-light rounded-start border-0 text-secondary px-3">
                          <i className="fas fa-lock" />
                        </span>
                        <input
                          type="password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="form-control border-0 bg-light rounded-end ps-1"
                          placeholder="Password"
                          id="inputPassword5"
                        />
                      </div>
                    </div>
                    {/* Check box */}
                    <div className="mb-4 d-flex justify-content-between mb-4">
                      <div className="text-primary-hover">
                        <Link to="/forget/password">
                          <u>Forgot password?</u>
                        </Link>
                      </div>
                    </div>

                    {errorMessage && (
                      <div className="alert alert-danger" role="alert">
                        {errorMessage}
                      </div>
                    )}

                    {/* Button */}
                    <div className="align-items-center mt-0">
                      <div className="d-grid">
                        <button className="btn btn-info mb-0" type="submit">
                          Login
                        </button>
                      </div>
                    </div>
                  </form>
                  {/* Form END */}
                  {/* Social buttons and divider */}
                  <div className="row">
                    {/* Divider with text */}
                    <div className="position-relative my-4">
                      <hr />
                      <p className="small position-absolute top-50 start-50 translate-middle bg-body px-5">
                        Or
                      </p>
                    </div>
                    {/* Social btn */}
                    <div
                      className="col-xxl-6 d-grid"
                      style={{ width: "320px", margin: "auto" }}
                    >
                      <GoogleLoginButton fromCheckout={true} />
                    </div>
                  </div>
                </div>
              </div>{" "}
              {/* Row END */}
            </div>
          </Modal.Body>
        </Modal>
      </section>
    </main>
  );
};

export default Checkout;