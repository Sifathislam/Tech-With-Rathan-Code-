import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const PricingLiveCard = ({ liveClassData }) => {
  const navigate = useNavigate();
  const originalPrice = liveClassData?.country_price?.weekend_regular_amount;

  const discountedPrice = liveClassData?.country_price?.weekend_amount;
  const savePercentage =
    originalPrice && discountedPrice
      ? Math.round(((originalPrice - discountedPrice) / originalPrice) * 100)
      : 0;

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
  const activeBatch = liveClassData?.batches?.find((batch) => batch.active);
  const enrollment_start_date = activeBatch?.enrollment_start_date;
  const enrollment_end_date = activeBatch?.enrollment_end_date;
  const is_enrollment_open = liveClassData?.is_enrollment_open;

  const enrollment_start_date_time = enrollment_start_date
    ? `${enrollment_start_date}T00:00:00`
    : null;
  const enrollment_end_date_time = enrollment_end_date
    ? `${enrollment_end_date}T00:00:00`
    : null;

  const [isExpired, setIsExpired] = useState(false);
  const [notStarted, setNotStarted] = useState(false);

  useEffect(() => {
    if (!enrollment_start_date_time || !enrollment_end_date_time) {
      setIsExpired(true);
      return;
    }

    const checkStatus = () => {
      const now = new Date();
      const startDate = new Date(enrollment_start_date_time);
      const endDate = new Date(enrollment_end_date_time);

      // Check if enrollment has expired (past end date)
      if (now > endDate) {
        setIsExpired(true);
        setNotStarted(false);
        return;
      }

      // Check if enrollment hasn't started yet (before start date)
      if (now < startDate) {
        setNotStarted(true);
        setIsExpired(false);
        return;
      }
      if (!is_enrollment_open) {
        setNotStarted(true);
        setIsExpired(false);
        return;
      }

      // Enrollment is active
      setIsExpired(false);
      setNotStarted(false);
    };

    checkStatus();

    // Recheck every minute
    const interval = setInterval(checkStatus, 60000);

    return () => clearInterval(interval);
  }, [enrollment_start_date_time, enrollment_end_date_time]);

  const formatDateWithSuffix = (dateString) => {
    if (!dateString) return "";

    const date = new Date(dateString);
    const day = date.getDate();

    // Day suffix
    let suffix = "th";
    if (day < 11 || day > 13) {
      switch (day % 10) {
        case 1:
          suffix = "st";
          break;
        case 2:
          suffix = "nd";
          break;
        case 3:
          suffix = "rd";
          break;
      }
    }

    const month = date.toLocaleString("en-US", { month: "short" });

    return `${day}${suffix} ${month}`;
  };

  return (
    <div className="row justify-content-center">
      <div className="col-lg-8">
        <div
          className="card-custom border text-center"
          style={{
            border: "2px solid var(--accent-teal)",
            background:
              "linear-gradient(180deg, var(--card-bg) 0%, rgba(0, 217, 255, 0.05) 100%)",
          }}
        >
          <div className="mb-4">
            <h3 className="fw-bold mb-3">
              Backend Development Program with Django & DRF
            </h3>
            <div className="d-flex align-items-center justify-content-center mb-2">
              {notStarted ? (
                <h4 className="gradient-text">
                  Launching on {formatDateWithSuffix(enrollment_start_date)}.
                  Stay tuned!
                </h4>
              ) : (
                <span className="display-3 fw-bold gradient-text">
                  {liveClassData?.country_price?.symbol}
                  {formatPrice(discountedPrice)}
                </span>
              )}
            </div>

            {/* <div className="alert alert-success" role="alert">
              Original Price: {liveClassData?.country_price?.symbol}
              {formatPrice(originalPrice)} for 8 weeks. Save {savePercentage}%.
            </div> */}
          </div>

          <div className="mb-4">
            <div className="row text-start text-white">
              <div className="col-md-6 mb-3">
                <div className="d-flex align-items-start">
                  <Check
                    size={20}
                    color="#00D9FF"
                    className="me-2 mt-1 flex-shrink-0"
                  />
                  <span>8 weeks of intensive training</span>
                </div>
              </div>
              <div className="col-md-6 mb-3">
                <div className="d-flex align-items-start">
                  <Check
                    size={20}
                    color="#00D9FF"
                    className="me-2 mt-1 flex-shrink-0"
                  />
                  <span>Lifetime access to recordings</span>
                </div>
              </div>
              <div className="col-md-6 mb-3">
                <div className="d-flex align-items-start">
                  <Check
                    size={20}
                    color="#00D9FF"
                    className="me-2 mt-1 flex-shrink-0"
                  />
                  <span>Weekly assignments & projects</span>
                </div>
              </div>
              <div className="col-md-6 mb-3">
                <div className="d-flex align-items-start">
                  <Check
                    size={20}
                    color="#00D9FF"
                    className="me-2 mt-1 flex-shrink-0"
                  />
                  <span>2 recorded sessions every week</span>
                </div>
              </div>
              <div className="col-md-6 mb-3">
                <div className="d-flex align-items-start">
                  <Check
                    size={20}
                    color="#00D9FF"
                    className="me-2 mt-1 flex-shrink-0"
                  />
                  <span>Certificate of completion</span>
                </div>
              </div>
              <div className="col-md-6 mb-3">
                <div className="d-flex align-items-start">
                  <Check
                    size={20}
                    color="#00D9FF"
                    className="me-2 mt-1 flex-shrink-0"
                  />
                  <span>Community access & support</span>
                </div>
              </div>
            </div>
          </div>
          {isExpired || notStarted ? (
            <button
              className="btn btn-gradient btn-lg px-4 py-3 w-100 w-md-auto"
              onClick={() =>
                window.open("https://forms.gle/5JJoJvPxrv9XnzAQ9", "_blank")
              }
            >
              🚀 JOIN THE WAITLIST
            </button>
          ) : (
            <>
              <button
                className="btn btn-gradient btn-lg w-100"
                onClick={() => navigate("/django-live/join")}
              >
                JOIN NOW
              </button>
              <p
                className="text-nowrap text-center text-lg-start"
                style={{
                  fontSize: "clamp(10px, 3.2vw, 14px)",
                  width: "100%",
                  overflow: "hidden",
                }}
              >
                ⭐ Trusted by 10,000+ backend learners | 4.8⭐
              </p>
              <div className="w-100 w-md-75 mx-auto mx-lg-0">
                <button
                  className="btn btn-lg px-2 py-3 w-100 d-flex align-items-center justify-content-center"
                  style={{
                    fontSize: "0.95rem",
                    backgroundColor: "rgba(37, 211, 102, 0.08)",
                    lineHeight: "1",
                    border: "1px dashed #25D366",
                    color: "#25D366",
                    borderRadius: "8px",
                    transition: "all 0.3s ease",
                    gap: "10px",
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor =
                      "rgba(37, 211, 102, 0.15)";
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor =
                      "rgba(37, 211, 102, 0.08)";
                  }}
                  onClick={() =>
                    window.open(
                      "https://wa.me/919987401506?text=Hi%20Rathan,%0AI%20came%20from%20your%20Live%20Backend%20Developer%20Program%20page.%0AI%20want%20to%20understand%20if%20this%20program%20is%20right%20for%20me.",
                      "_blank",
                    )
                  }
                >
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 448 512"
                    fill="#25D366"
                    xmlns="http://www.w3.org/2000/svg"
                    style={{ display: "block", flexShrink: 0 }}
                  >
                    <path d="M380.9 97.1C339 55.1 283.2 32 223.9 32c-122.4 0-222 99.6-222 222 0 39.1 10.2 77.3 29.6 111L0 480l117.7-30.9c32.4 17.7 68.9 27 106.1 27h.1c122.3 0 224.1-99.6 224.1-222 0-59.3-25.2-115-67.1-157zm-157 341.6c-33.2 0-65.7-8.9-94-25.7l-6.7-4-69.8 18.3L72 359.2l-4.4-7c-18.5-29.4-28.2-63.3-28.2-98.2 0-101.7 82.8-184.5 184.6-184.5 49.3 0 95.6 19.2 130.4 54.1 34.8 34.9 56.2 81.2 56.1 130.5 0 101.8-84.9 184.6-186.6 184.6zm101.2-138.2c-5.5-2.8-32.8-16.2-37.9-18-5.1-1.9-8.8-2.8-12.5 2.8-3.7 5.6-14.3 18-17.6 21.8-3.2 3.7-6.5 4.2-12 1.4-5.5-2.8-23.2-8.5-44.2-27.1-16.4-14.6-27.4-32.7-30.6-38.2-3.2-5.6-.3-8.6 2.4-11.4 2.5-2.5 5.5-6.5 8.3-9.8 2.8-3.2 3.7-5.5 5.5-9.2 1.9-3.7.9-6.9-.5-9.7-1.4-2.8-12.5-30.1-17.1-41.2-4.5-10.8-9.1-9.3-12.5-9.5-3.2-.2-6.9-.2-10.6-.2-3.7 0-9.7 1.4-14.8 6.9-5.1 5.6-19.4 19-19.4 46.3 0 27.3 19.9 53.7 22.6 57.4 2.8 3.7 39.1 59.7 94.8 83.8 13.2 5.8 23.5 9.2 31.6 11.8 13.3 4.2 25.4 3.6 35 2.2 10.7-1.6 32.8-13.4 37.4-26.4 4.6-13 4.6-24.1 3.2-26.4-1.3-2.5-5-3.9-10.5-6.6z" />
                  </svg>

                  <span
                    className="d-none d-md-inline"
                    style={{ marginTop: "2px" }}
                  >
                    Not sure if this program is right for you? Chat with me.
                  </span>

                  <span
                    className="d-inline d-md-none"
                    style={{ marginTop: "2px" }}
                  >
                    Not sure? Chat with me
                  </span>
                </button>
                <p
                  className="text-nowrap"
                  style={{
                    fontSize: "clamp(10px, 3.2vw, 14px)",
                    minFontSize: "10px",
                  }}
                >
                  <span>🔒</span> No spam. This is a 1-to-1 chat with me.
                </p>
              </div>
              <p
                className="mt-3 mb-0"
                style={{ color: "var(--text-muted)", fontSize: "1.5rem" }}
              >
                <i className="bi bi-clock-fill me-2"></i>
                Limited seats available • Secure your spot today
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default PricingLiveCard;
