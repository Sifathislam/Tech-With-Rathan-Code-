import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../axiosInstance";
import { useLocation, useNavigate } from "react-router-dom";
import GoogleLoginButton from "./GoogleLoginButton";
import { Helmet } from "react-helmet";

const ForgetPassword = () => {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const islinkExpired = params.get("linkExpriedMassage");
    if (islinkExpired) {
      setError(islinkExpired);
    }
  }, [location.search, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");

    const normalizedEmail = email.trim().toLowerCase();

    try {
      const response = await axiosInstance.post("/forget-password-request/", {
        normalizedEmail,
      });
      setMessage(response.data.message);
      setEmail("");
      setLoading(false);
    } catch (err) {
      setError(
        err.response?.data?.error || "Something went wrong. Please try again."
      );
      setEmail("");
      setLoading(false);
    }
  };
  return (
    <div className="d-flex justify-content-center align-items-center vh-100 bg-light">
      <Helmet>
        <title>Forget Password</title>
      </Helmet>
      <div className="card shadow p-4" style={{ width: "400px" }}>
        {message && <div className="alert alert-success">{message}</div>}
        {error && <div className="alert alert-danger">{error}</div>}
        <h3 className="text-center mb-3">
          Reset <span className="fw-bold"> Your Password</span>
        </h3>
        <form onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="email" className="form-label">
              Email Address
            </label>
            <input
              type="email"
              className="form-control"
              id="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          {loading ? (
            <button
              className="btn w-100"
              style={{ backgroundColor: "#19a2b8", color: "#fff" }}
              disabled
            >
              <i className="fa fa-spinner fa-spin"></i> Please wait...
            </button>
          ) : (
            <button
              type="submit"
              className="btn w-100"
              style={{ backgroundColor: "#19a2b8", color: "#fff" }}
            >
              RESET PASSWORD
            </button>
          )}
        </form>
        <div className="d-flex align-items-center">
          <hr className="flex-grow-1 m-0" />
          <span className="mx-2">or</span>
          <hr className="flex-grow-1 m-0" />
        </div>
        {/* Social btn */}
        <div
          className="col-xxl-6 mt-2 d-grid"
          style={{ width: "350px", margin: "auto" }}
        >
          <GoogleLoginButton fromCheckout={false} />
        </div>
        <div className="text-center my-3">
          <Link
            to="/login"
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

export default ForgetPassword;
