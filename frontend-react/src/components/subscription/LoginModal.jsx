import React, { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Modal } from "react-bootstrap";
import axiosInstance from "../../../axiosInstance";
import GoogleLoginButton from "../../pages/GoogleLoginButton"; 

const LoginModal = ({ 
  show, 
  onHide, 
  onLoginSuccess, 
  title = "Login for a quick checkout",
  fromCheckout = false 
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    const formData = {
      email: email,
      password: password,
    };

    try {
      const response = await axiosInstance.post("/token/", formData);
      
      // Store tokens
      localStorage.setItem("accessToken", response.data.access);
      localStorage.setItem("refreshToken", response.data.refresh);

      // Update axios instance with token
      axiosInstance.defaults.headers.common[
        "Authorization"
      ] = `Bearer ${response.data.access}`;

      // Clear form
      setEmail("");
      setPassword("");
      setErrorMessage("");

      // Call success callback if provided
      if (onLoginSuccess) {
        onLoginSuccess(response.data);
      }

      // Close modal
      onHide();

      // Show success message
      toast.success("Login successful!");

      // Reload page (you might want to make this optional)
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
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    // Clear form when closing
    setEmail("");
    setPassword("");
    setErrorMessage("");
    onHide();
  };
 
  return (
    <Modal show={show} centered onHide={handleClose}>
      <Modal.Header closeButton>
        <Modal.Title>{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <div className="col-12 col-lg-12 m-auto">
          <div className="row my-3">
            <div className="col-sm-12 col-xl-12 m-auto">
              {/* Form START */}
              <form onSubmit={handleSubmit}>
                {/* Email */}
                <div className="mb-4">
                  <label htmlFor="exampleInputEmail1" className="form-label">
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
                      disabled={isLoading}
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
                      required
                      disabled={isLoading}
                    />
                  </div>
                </div>
                
                {/* Forgot password link */}
                <div className="mb-4 d-flex justify-content-between mb-4">
                  <div className="text-primary-hover">
                    <Link to="/forget/password">
                      <u>Forgot password?</u>
                    </Link>
                  </div>
                </div>
                {/* Error message */}
                {errorMessage && (
                  <div className="alert alert-danger" role="alert">
                    {errorMessage}
                  </div>
                )}

                {/* Submit Button */}
                <div className="align-items-center mt-0">
                  <div className="d-grid">
                    <button 
                      className="btn btn-info mb-0" 
                      type="submit"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <i className="fa fa-spinner fa-spin me-2"></i>
                          Logging in...
                        </>
                      ) : (
                        "Login"
                      )}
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
                  <GoogleLoginButton fromCheckout={fromCheckout} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </Modal.Body>
    </Modal>
  );
};

export default LoginModal;