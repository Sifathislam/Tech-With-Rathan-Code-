import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axiosInstance from "../../axiosInstance";
import TrackableButton from "../components/TrackableButton";
import { Helmet } from "react-helmet";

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

  return "";
};

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [uid, setUid] = useState("");
  const [token, setToken] = useState("");

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const uidParam = params.get("uid");
    const tokenParam = params.get("token");
    if (uidParam) {
      setUid(uidParam);
    } else {
      navigate("/forget/password"); // Redirect to /forget/password if uid is not found
    }
    if (tokenParam) {
      setToken(tokenParam);
    }
  }, [location.search, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setPasswordError("");
    setConfirmPasswordError("");

    // Validate password
    // const passwordValidation = validatePassword(password);
   const passwordValidation = validatePassword(password);
    if (passwordValidation) {
      setPasswordError(passwordValidation);
      return;
    }

    if (password !== confirmPassword) {
      setConfirmPasswordError("Passwords do not match");
      return;
    }

    try {
      const response = await axiosInstance.post("/reset-password/", {
        uid,
        token,
        password,
        confirmPassword,
      });
      setMessage(response.data.message);
      setConfirmPassword("");
      setPassword("");
      navigate("/login");
    } catch (err) {
      if (err.response?.data?.status === "expired") {
        navigate(
          `/forget/password?status=${
            err.response?.data?.status
          }&linkExpriedMassage=${encodeURIComponent(err.response?.data?.error)}`
        );
      } else {
        setError(
          err.response?.data?.error || "Something went wrong. Please try again."
        );
      }
    }
  };

  return (
    <div className="d-flex justify-content-center align-items-center vh-100 bg-light">
      <Helmet>
        <title>Reset Password</title>
      </Helmet>
      <div className="card shadow p-4" style={{ width: "400px" }}>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-danger">{error}</div>}
        <h3 className="text-center mb-3">
          Reset <span className="fw-bold">Password</span>
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <input
              type="password"
              className={`form-control ${passwordError ? "is-invalid" : ""}`}
              placeholder="Create Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            {passwordError && (
              <div className="invalid-feedback">{passwordError}</div>
            )}
          </div>
          <div className="mb-3">
            <input
              type="password"
              className={`form-control ${
                confirmPasswordError ? "is-invalid" : ""
              }`}
              placeholder="Confirm Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
            {confirmPasswordError && (
              <div className="invalid-feedback">{confirmPasswordError}</div>
            )}
          </div>
          <TrackableButton
            type="button"
            htmlType="submit"
            category="Form"
            action="Reset Password Click"
            eventLabel="Reset Password Button"
            className="btn w-100"
            style={{ backgroundColor: "#19a2b8", color: "#fff" }}
          >
            Reset
          </TrackableButton>
        </form>
        <div className="text-center mt-3">
          <Link
            to="/"
            className="text-decoration-none"
            style={{ color: "#19a2b8" }}
          >
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
