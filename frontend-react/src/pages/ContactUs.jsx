import {
  Briefcase,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  User,
} from "lucide-react";
import { useEffect, useState } from "react";
import ReCAPTCHA from "react-google-recaptcha";
import axiosInstance from "../../axiosInstance";
import SEO from "../components/SEO";
import TrackableButton from "../components/TrackableButton";

const ContactUs = () => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    role: "",
    specify: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [success, setSuccess] = useState(null);
  const [recaptchaValue, setRecaptchaValue] = useState(null);
  const [isRecaptchaVerified, setIsRecaptchaVerified] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  };

  const validate = () => {
    const newErrors = {};
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!formData.name.trim()) newErrors.name = "Name is required";

    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!emailRegex.test(formData.email)) {
      newErrors.email = "Enter a valid email address";
    }

    if (!formData.role.trim()) newErrors.role = "Please select a role";

    if (formData.role === "Student" && !formData.message.trim()) {
      newErrors.message = "Message is required";
    }
    if (
      formData.role === "Client / Business Owner" &&
      !formData.message.trim()
    ) {
      newErrors.message = "Please describe your project or idea";
    }
    if (formData.role === "Other") {
      if (!formData.specify.trim()) newErrors.specify = "Please specify";
      if (!formData.message.trim()) newErrors.message = "Message is required";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    if (!recaptchaValue) {
      setErrors({ recaptcha: "Please complete the reCAPTCHA verification." });
      return;
    }

    setLoading(true);
    setSuccess(null);
    setErrors({});

    const payload = {
      name: formData.name,
      email: formData.email,
      role: formData.role.toLowerCase(),
      specify: formData.role === "Other" ? formData.specify : "",
      message: formData.message,
    };

    try {
      const res = await axiosInstance.post("contact/", payload);
      if (res.status === 200) {
        setSuccess("Message sent successfully!");
        setFormData({
          name: "",
          email: "",
          role: "",
          specify: "",
          message: "",
        });
      } else {
        setErrors({ general: "Something went wrong. Please try again." });
      }
    } catch (error) {
      if (error.response?.data) {
        setErrors(error.response.data);
      } else {
        setErrors({ general: "Failed to send message." });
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
    <div>
      <SEO
        title="Contact"
        description="Get in touch with Tech With Rathan for support, course details, or mentorship inquiries."
        keywords="contact, support, Tech With Rathan, email, course help"
        url="https://www.techwithrathan.com/contact"
      />
      <main>
        <section className="mb-7">
          <div className="container">
            <div className="row">
              <div className="col-lg-8 col-xl-6 text-center mx-auto">
                <h1 className="mb-2">I'm here to help!</h1>
                <p>
                  Have a question or a project in mind? Let’s talk — get free
                  tips and guidance.
                </p>
              </div>
            </div>
          </div>

          <div className="container pt-5">
            <div className="row g-4 g-lg-0">
              {/* Left Side */}

              {/* Right Side Form */}
              <div className="col-md-6">
                <form onSubmit={(e) => e.preventDefault()}>
                  {success && (
                    <div className="alert alert-success">{success}</div>
                  )}

                  {/* Name */}
                  <div className="mb-4 bg-light-input">
                    <label
                      htmlFor="name"
                      className="form-label d-flex align-items-center gap-1"
                    >
                      <User size={18} /> Your name *
                    </label>
                    <input
                      type="text"
                      className="form-control form-control-lg"
                      id="name"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                    />
                    {errors.name && (
                      <small className="text-danger">{errors.name}</small>
                    )}
                  </div>

                  {/* Email */}
                  <div className="mb-4 bg-light-input">
                    <label
                      htmlFor="email"
                      className="form-label d-flex align-items-center gap-1"
                    >
                      <Mail size={18} /> Email address *
                    </label>
                    <input
                      type="email"
                      className="form-control form-control-lg"
                      id="email"
                      name="email"
                      value={formData.email}
                      onChange={handleChange}
                    />
                    {errors.email && (
                      <small className="text-danger">{errors.email}</small>
                    )}
                  </div>

                  {/* Role */}
                  <div className="mb-4 bg-light-input">
                    <label
                      htmlFor="role"
                      className="form-label d-flex align-items-center gap-1"
                    >
                      <Briefcase size={18} /> I'm a __*
                    </label>
                    <select
                      className="form-control form-control-lg"
                      id="role"
                      name="role"
                      value={formData.role}
                      onChange={handleChange}
                    >
                      <option value="">Select</option>
                      <option value="Student">Student</option>
                      <option value="Client">Client / Business Owner</option>
                      <option value="Other">Other</option>
                    </select>
                    {errors.role && (
                      <small className="text-danger">{errors.role}</small>
                    )}
                  </div>

                  {/* Specify if Other */}
                  {formData.role === "Other" && (
                    <div className="mb-4 bg-light-input">
                      <label
                        htmlFor="specify"
                        className="form-label d-flex align-items-center gap-1"
                      >
                        <Briefcase size={18} /> Please specify *
                      </label>
                      <input
                        type="text"
                        className="form-control form-control-lg"
                        id="specify"
                        name="specify"
                        value={formData.specify}
                        onChange={handleChange}
                      />
                      {errors.specify && (
                        <small className="text-danger">{errors.specify}</small>
                      )}
                    </div>
                  )}

                  {/* Message */}
                  {(formData.role === "Student" ||
                    formData.role === "Client" ||
                    formData.role === "Other") && (
                    <div className="mb-4 bg-light-input">
                      <label
                        htmlFor="message"
                        className="form-label d-flex align-items-center gap-1"
                      >
                        <MessageCircle size={18} />
                        {formData.role === "Student" &&
                          "How may I help you today? *"}
                        {formData.role === "Client" &&
                          "Briefly describe your project or idea *"}
                        {formData.role === "Other" &&
                          "How may I help you today? *"}
                      </label>
                      <textarea
                        className="form-control"
                        id="message"
                        name="message"
                        rows="4"
                        value={formData.message}
                        onChange={handleChange}
                      ></textarea>
                      {errors.message && (
                        <small className="text-danger">{errors.message}</small>
                      )}
                    </div>
                  )}
                  <div className="mb-3">
                    <ReCAPTCHA
                      sitekey={import.meta.env.VITE_RECAPTCHA_SITE_ID}
                      onChange={recaptchaOnChange}
                      theme="dark"
                      className="mb-1"
                      size="normal"
                    />
                    {errors.recaptcha && (
                      <small className="text-danger mt-0 pt-0 mb-2 pb-2">
                        {errors.recaptcha}
                      </small>
                    )}
                  </div>
                  {/* Submit */}
                  <div className="d-grid">
                    <TrackableButton
                      type="button" // GA type (generic button)
                      htmlType="button"
                      category="Form"
                      action="Contact Form Submit Click"
                      eventLabel="Contact Us Submit Button"
                      className="btn btn-lg contact-btn mb-0 d-flex align-items-center justify-content-center gap-2"
                      onClick={handleSubmit}
                      disabled={loading}
                    >
                      {loading ? (
                        <Loader2 className="spin" size={20} />
                      ) : (
                        <Send size={20} />
                      )}
                      {loading ? "Sending..." : "Send Message"}
                    </TrackableButton>
                  </div>
                </form>
              </div>

              <div className="col-md-6 text-center">
                <img
                  src="/assets/images/avatar/rathan-full.webp"
                  style={{ borderRadius: "10px", maxHeight: "400px" }}
                  alt="Contact"
                />
                <div className="d-sm-flex align-items-center justify-content-center mt-2 mt-sm-4">
                  <h5 className="mb-0">Follow me on:</h5>
                  <ul className="list-inline mb-0 ms-sm-2">
                    <li className="list-inline-item">
                      <a
                        className="fs-5 me-1 text-facebook"
                        href="https://www.facebook.com/rathan.kumar492"
                      >
                        <i className="fab fa-facebook-square"></i>
                      </a>
                    </li>
                    <li className="list-inline-item">
                      <a
                        className="fs-5 me-1 text-instagram"
                        href="https://www.instagram.com/beyond_rathan/"
                      >
                        <i className="fab fa-instagram"></i>
                      </a>
                    </li>
                    <li className="list-inline-item">
                      <a
                        className="fs-5 me-1 text-github"
                        href="https://github.com/dev-rathankumar/"
                      >
                        <i className="fab fa-github"></i>
                      </a>
                    </li>
                    <li className="list-inline-item">
                      <a
                        className="fs-5 me-1 text-linkedin"
                        href="https://www.linkedin.com/in/rathan-kumar492/"
                      >
                        <i className="fab fa-linkedin-in"></i>
                      </a>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Spinner CSS */}
      <style>{`
        .spin {
          animation: spin 1s linear infinite;
        }
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }
      `}</style>
    </div>
  );
};

export default ContactUs;
