import { useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../axiosInstance";
import GoogleLoginButton from "./GoogleLoginButton";
import TrackableButton from "../components/TrackableButton";
import ReCAPTCHA from "react-google-recaptcha";
import SEO from "../components/SEO";

const validatePassword = (password) => {
  if (password.length < 8) {
    return "Your password is too short. For your security, it must be at least 8 characters long. Try adding a mix of letters, numbers, and symbols!";
  }

  if (!/[A-Z]/.test(password)) {
    return "Include at least one uppercase letter to make your password stronger.";
  }

  if (!/[a-z]/.test(password)) {
    return "Add some lowercase letters to your password for better security.";
  }

  if (!/[0-9]/.test(password)) {
    return "Try including numbers in your password to make it harder to guess.";
  }

  if (!/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return "Adding symbols like !@#$%^&* will help keep your account safe.";
  }

  // If all checks pass
  return "";
};



const Register = () => {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [errors, setErrors] = useState({
    fullName: "",
    email: "",
    password: "",
    general: "",
  });
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [recaptchaValue, setRecaptchaValue] = useState(null);
  const [isRecaptchaVerified, setIsRecaptchaVerified] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrors({ fullName: "", email: "", password: "", general: "" });

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setErrors((prev) => ({ ...prev, fullName: "Enter your full name." }));
    } else {
      const parts = trimmedName.split(/\s+/);
      if (parts.length === 1) {
        setErrors((prev) => ({
          ...prev,
          fullName: "Enter both your first name and last name.",
        }));
      }
    }

    if (!email) {
      setErrors((prev) => ({ ...prev, email: "Enter a valid email address." }));
    }
    const normalizedEmail = email.trim().toLowerCase();

    const passwordError = validatePassword(password);
    if (passwordError) {
      setErrors((prev) => ({ ...prev, password: passwordError }));
      return; // stop submission if invalid
    }
    if (!recaptchaValue) {
      setErrors({general:"Please complete the reCAPTCHA verification."});
      return;
    }
    const formData = {
      full_name: fullName,
      email: normalizedEmail,
      password: password,
    };

    // Send form data to the backend
    try {
      setLoading(true);
      const response = await axiosInstance.post("/register/", formData);
      window.location = "/login/?action=verification";
    } catch (error) {
      if (error.response.data.email) {
        setErrors((prev) => ({ ...prev, email: error.response.data.email }));
        setLoading(false);
        return;
      }
    } finally {
      setLoading(false);
    }
  };

  const togglePasswordVisibility = () => {
    setShowPassword((prev) => !prev);
  };
  async function recaptchaOnChange(value) {
  setRecaptchaValue(value);

  try {
    const response = await axiosInstance.post("/verify-recaptcha/", {
      token: value,
    });

    if (response.data.success) {
      setIsRecaptchaVerified(true);
      setErrors("");
    } else {
      setIsRecaptchaVerified(false);
      setErrors("reCAPTCHA verification failed. Try again.");
    }
  } catch (error) {
    setIsRecaptchaVerified(false);
    setErrors("Could not verify reCAPTCHA. Try again later.");
  }
}
  return (
    <main>
            <SEO
        title="Sign Up | Tech With Rathan"
        description="Create your free Tech With Rathan account and start learning Python, Django, Django REST Framework, and Machine Learning through project-based courses."
        keywords="signup, register, create account, join now, Tech With Rathan signup, python signup, django signup, ml signup"
        url="https://www.techwithrathan.com/register"
      />
      <section className="p-0 d-flex align-items-center position-relative overflow-hidden">
        <div className="container-fluid">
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
                  alt="Registration Image"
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
                  {/* Title */}
                  <h1 className="fs-2">Get Started</h1>
                  <p className="lead mb-4">
                    Sign Up with Tech With Rathan for Real-World Experience{" "}
                  </p>
                  {/* Form START */}
                  <form onSubmit={handleSubmit}>
                    <div className="mb-3">
                      <label htmlFor="nameInput" className="form-label">
                        Name *
                      </label>
                      <div className="input-group input-group-lg">
                        <span className="input-group-text bg-light rounded-start border-0 text-secondary px-3">
                          <i className="bi bi-person-fill" />
                        </span>
                        <input
                          type="text"
                          className={`form-control border-0 bg-light rounded-end ps-1 ${
    errors.fullName && !isFocused ? "is-invalid" : ""
  }`}
                          placeholder="Full Name"
                          id="nameInput"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                        />
                      </div>
                      {errors.fullName && (
                        <div className="text-danger mt-1">
                          {errors.fullName}
                        </div>
                      )}
                    </div>

                    <div className="mb-3">
                      <label htmlFor="emailInput" className="form-label">
                        Email address *
                      </label>
                      <div className="input-group input-group-lg">
                        <span className="input-group-text bg-light rounded-start border-0 text-secondary px-3">
                          <i className="bi bi-envelope-fill" />
                        </span>
                        <input
                          type="email"
                          className={`form-control border-0 bg-light rounded-end ps-1 ${
                            errors.email ? "is-invalid" : ""
                          }`}
                          placeholder="E-mail"
                          id="emailInput"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                      {errors.email && (
                        <div className="text-danger mt-1">{errors.email}</div>
                      )}
                    </div>

                    <div className="mb-3">
                      <label htmlFor="passwordInput" className="form-label">
                        Password *
                      </label>
                      <div className="input-group input-group-lg">
                        <span className="input-group-text bg-light rounded-start border-0 text-secondary px-3">
                          <i className="fas fa-lock" />
                        </span>
                        <input
                          type={showPassword ? "text" : "password"}
                          className="form-control border-0 bg-light rounded-end ps-1"
                          placeholder="Password"
                          id="passwordInput"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                        />
                        <span
                          className="input-group-text bg-light border-0 text-secondary px-3 cursor-pointer"
                          onClick={togglePasswordVisibility}
                          style={{ cursor: "pointer" }}
                        >
                          <i
                            className={`bi ${
                              showPassword ? "bi-eye-slash" : "bi-eye"
                            }`}
                          />
                        </span>
                      </div>
                      <div id="passwordHelpBlock" className="form-text">
                        Use 8+ characters with uppercase, lowercase, number &
                        symbol.
                      </div>
                      {errors.password && (
                        <div className="text-danger mt-1">
                          {errors.password}
                        </div>
                      )}
                    </div>
                    <ReCAPTCHA
                      sitekey={import.meta.env.VITE_RECAPTCHA_SITE_ID}
                      onChange={recaptchaOnChange}
                      theme="dark"
                      className="mb-3 g-recaptcha"
                      size="normal"
                    />
                    {/* Display validation message */}
                    {errors.general && (
                      <div className="alert alert-danger" role="alert">
                        {errors.general}
                      </div>
                    )}

                    <div className="align-items-center mt-0">
                      <div className="d-grid">
                        {loading ? (
                          <button className="btn btn-primary mb-0" disabled>
                            <i className="fa fa-spinner fa-spin"></i> Please
                            wait...
                          </button>
                        ) : (
                          <TrackableButton
                            className="btn btn-primary mb-0"
                            type="button"
                            htmlType="submit"  
                            category="Form"
                            action="Register Click"
                            eventLabel="Register Button"
                          >
                            Register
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
                      Already got an account?{" "}
                      <Link to="/login">Login here</Link>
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

export default Register;
