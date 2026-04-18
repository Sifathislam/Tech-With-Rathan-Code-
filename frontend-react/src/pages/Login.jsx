import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axiosInstance from "../../axiosInstance";
import SEO from "../components/SEO";
import TrackableButton from "../components/TrackableButton";
import GoogleLoginButton from "./GoogleLoginButton";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailError, setEmailError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const [errorMessage, setErrorMessage] = useState("");
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const status = queryParams.get("status");
  const action = queryParams.get("action");
  const [loading, setLoading] = useState(false);
  const redirectTo = queryParams.get("redirect") || "/";
  const planId = queryParams.get("plan_id");

  const handleSubmit = async (event) => {
    event.preventDefault();
    setEmailError("");
    setPasswordError("");

    if (!email) {
      setEmailError("Email is required.");
    }

    if (!password.trim()) {
      setPasswordError("Enter your password ");
      return;
    }
    const normalizedEmail = email.trim().toLowerCase();

    const formData = {
      email: normalizedEmail,
      password: password,
    };

    try {
      setLoading(true);
      const response = await axiosInstance.post("/token/", formData);
      localStorage.setItem("accessToken", response.data.access);
      localStorage.setItem("refreshToken", response.data.refresh);

      // Update axios instance with token
      axiosInstance.defaults.headers.common[
        "Authorization"
      ] = `Bearer ${response.data.access}`;
      navigate("/");
    } catch (error) {
      if (error.response) {
        if (error.response.status === 401) {
          setErrorMessage("Invalid credentials. Please try again.");
        } else {
          setErrorMessage("An error occurred. Please try again later.");
        }
      } else if (error.request) {
        setErrorMessage(
          "No response from the server. Check your network connection."
        );
      } else {
        setErrorMessage("An error occurred. Please try again later.");
      }
    } finally {
      setLoading(false);
    }
  };
  async function recaptchaOnChange(value) {
    setRecaptchaValue(value);

    try {
      const response = await axiosInstance.post("/verify-recaptcha/", {
        token: value,
      });

      if (response.data.success) {
        setIsRecaptchaVerified(true);
        setErrorMessage("");
      } else {
        setIsRecaptchaVerified(false);
        setErrorMessage("reCAPTCHA verification failed. Try again.");
      }
    } catch (error) {
      setIsRecaptchaVerified(false);
      setErrorMessage("Could not verify reCAPTCHA. Try again later.");
    }
  }
  return (
    <main>
      <SEO
        title="Login | Tech With Rathan"
        description="Login to Tech With Rathan and access your Python, Django, DRF, and Machine Learning courses. Continue your learning journey with your account."
        keywords="login, user login, student login, Tech With Rathan, course login, python login, django login"
        url="https://www.techwithrathan.com/login"
      />
      <section className="p-0 d-flex align-items-center position-relative overflow-hidden">
        <div className="container-fluid">
          {/* Logo */}
          <div className="row">
            {/* left */}

            <div className="col-12 col-lg-6 order-2 order-lg-1 d-md-flex align-items-center justify-content-center bg-primary bg-opacity-10 vh-lg-100">
              <div className="p-3 p-lg-5">
                {/* Title */}
                <div className="text-center">
                  <h2 className="fw-bold">Welcome to our largest community</h2>
                  <p className="mb-0 h6 fw-light">
                    Let's learn something new today!
                  </p>
                </div>
                {/* SVG Image */}
                <img
                  src="/assets/images/element/02.svg"
                  className="mt-5"
                  alt="login-page-img"
                />
                {/* Info */}
                <div className="d-sm-flex mt-5 align-items-center justify-content-center">
                  {/* Avatar group */}
                  <ul className="avatar-group mb-2 mb-sm-0">
                    <li className="avatar avatar-sm">
                      <img
                        className="avatar-img rounded-circle"
                        src="/assets/images/avatar/01.jpg"
                        alt="avatar"
                      />
                    </li>
                    <li className="avatar avatar-sm">
                      <img
                        className="avatar-img rounded-circle"
                        src="/assets/images/avatar/02.jpg"
                        alt="avatar"
                      />
                    </li>
                    <li className="avatar avatar-sm">
                      <img
                        className="avatar-img rounded-circle"
                        src="/assets/images/avatar/03.jpg"
                        alt="avatar"
                      />
                    </li>
                    <li className="avatar avatar-sm">
                      <img
                        className="avatar-img rounded-circle"
                        src="/assets/images/avatar/04.jpg"
                        alt="avatar"
                      />
                    </li>
                  </ul>
                  {/* Content */}
                  <p className="mb-0 h6 fw-light ms-0 ms-sm-3">
                    75k+ Students joined us, now it's your turn.
                  </p>
                </div>
              </div>
            </div>
            {/* Right */}
            <div className="col-12 col-lg-6 order-1 order-lg-2 m-auto">
              <div className="row my-5">
                <div className="col-sm-10 col-xl-8 m-auto">
                  {status === "success" && (
                    <div
                      className="alert alert-success d-flex justify-content-between align-items-center py-2 pe-2"
                      role="alert"
                    >
                      <div>
                        <i className="bi bi-check-circle-fill me-2" />
                        Congratulations! Your account has been activated.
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

                  {action === "verification" && (
                    <div
                      className="alert alert-warning d-flex justify-content-between align-items-center py-2 pe-2"
                      role="alert"
                    >
                      <div>
                        <i className="bi bi-exclamation-triangle-fill me-2" />
                        We've sent a verification email to your email address.
                        Please check your email and click the link to verify
                        your account.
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
                  {/* Title */}
                  <h1 className="fs-2">Login into Tech With Rathan</h1>
                  <p className="lead mb-4">
                    Nice to see you! Please log in with your account.
                  </p>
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
                      {emailError && (
                        <p className="text-danger">{emailError}</p>
                      )}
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
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="form-control border-0 bg-light rounded-end ps-1"
                          placeholder="Password"
                          id="inputPassword5"
                        />

                        <span
                          className="input-group-text bg-light border-0 text-secondary px-3"
                          onClick={() => setShowPassword((prev) => !prev)}
                          style={{ cursor: "pointer" }}
                        >
                          <i
                            className={`bi ${
                              showPassword ? "bi-eye-slash" : "bi-eye"
                            }`}
                          />
                        </span>
                      </div>
                      {passwordError && (
                        <p className="text-danger">{passwordError}</p>
                      )}
                    </div>
                    {/* Check box */}
                    <div className="mb-4 d-flex justify-content-end mb-4">
                      <div className="text-primary-hover">
                        <Link to="/forget/password">
                          <u>Forgot password?</u>
                        </Link>
                      </div>
                    </div>
                    {/* Display validation message */}
                    {errorMessage && (
                      <div className="alert alert-danger" role="alert">
                        {errorMessage}
                      </div>
                    )}
                    {/* Button */}

                    <div className="align-items-center mt-0">
                      <div className="d-grid">
                        {loading ? (
                          <button className="btn btn-primary mb-0" disabled>
                            <i className="fa fa-spinner fa-spin"></i> Signing
                            in...
                          </button>
                        ) : (
                          <TrackableButton
                            type="button"
                            htmlType="submit"
                            category="Form"
                            action="Login Click"
                            eventLabel="Login Button"
                            className="btn btn-primary mb-0"
                          >
                            Login
                          </TrackableButton>
                        )}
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
                      <GoogleLoginButton fromCheckout={false} />
                    </div>
                  </div>
                  {/* Sign up link */}
                  <div className="mt-4 text-center">
                    <span>
                      Don't have an account?{" "}
                      <Link to="/register">Signup here</Link>
                    </span>
                  </div>

                  <div className="mt-4 text-center">
                    <Link to="/" style={{ color: "#fff" }}>
                      <i className="fas fa-home"></i> Return to home
                    </Link>
                  </div>
                </div>
              </div>{" "}
              {/* Row END */}
            </div>
          </div>{" "}
          {/* Row END */}
        </div>
      </section>
    </main>
  );
};

export default Login;
