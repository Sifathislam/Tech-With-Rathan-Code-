import { Calendar, Film, Laptop, Mic, Video } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import CountdownDays from "../CountdownDays";

const LiveHeroSection = ({ liveClassData }) => {
  const navigate = useNavigate();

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

  // Format time to show "7:00 PM"
  const formatTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  return (
    <section className="py-5">
      <div className="container">
        <div className="row align-items-center g-4  flex-lg-row">
          {/* LEFT SIDE — Text Content */}
          <div className="col-lg-6 text-center text-lg-start">
            <h1 className="fw-bold mb-4 lh-sm display-6 display-lg-5">
              {liveClassData?.title && (
                <>
                  {/* First 3 words (same as before) */}
                  <span className="gradient-text">
                    {liveClassData?.title
                      .split(" ")
                      .slice(0, 5)
                      .map((word, index) => (
                        <span
                          key={index}
                          style={{
                            color:
                              word.toLowerCase() === "live" ? "red" : "inherit",
                          }}
                        >
                          {word}{" "}
                        </span>
                      ))}
                  </span>

                  {/* Remaining words (same as before) */}
                  <span>
                    {liveClassData?.title
                      .split(" ")
                      .slice(5)
                      .map((word, index) => (
                        <span
                          key={index}
                          style={{
                            color:
                              word.toLowerCase() === "live" ? "red" : "inherit",
                          }}
                        >
                          {word}{" "}
                        </span>
                      ))}
                  </span>
                </>
              )}
            </h1>
            <p
              className="lead mb-5 mx-auto mx-lg-0"
              style={{ color: "#9CA3AF", maxWidth: "550px" }}
            >
              {liveClassData?.description}
            </p>

            {/* Feature List */}
            <div className="mb-5 text-start">
              {[
                {
                  icon: <Calendar size={22} color="#00B7FF" />,
                  title: "Be pushed to stay consistent",
                  desc: "No procrastination — Stay disciplined, consistent, and focused till the end.",
                },
                {
                  icon: <Video size={22} color="#00B7FF" />,
                  title: "Structured Recorded Classes + Assignments",
                  desc: "Learn at your own pace — pause, rewind, replay anytime.",
                },
                //   {
                //   icon: <Video size={22} color="#00B7FF" />,
                //   title: "Live Classes + Assignments",
                //   desc: "Learn & code with me LIVE on weekends",
                // },
                {
                  icon: <Film size={22} color="#00B7FF" />,
                  title: "Instructor-Guided Path",
                  desc: "No confusion or guesswork — follow a proven roadmap from Day 1.",
                },   
                //  {
                //   icon: <Film size={22} color="#00B7FF" />,
                //   title: "Access recorded classes anytime",
                //   desc: "Learn at your own pace with recorded classes if you miss a session",
                // },
              ].map((item, index) => (
                <div
                  key={index}
                  className="d-flex align-items-start mb-3"
                  style={{ gap: "0.9rem" }}
                >
                  <div
                    className="p-2 rounded-circle flex-shrink-0"
                    style={{
                      background: "rgba(0,183,255,0.1)",
                      border: "1px solid rgba(0,183,255,0.2)",
                    }}
                  >
                    {item.icon}
                  </div>
                  <div>
                    <h6 className="fw-semibold text-white mb-1">
                      {item.title}
                    </h6>
                    <p
                      className="small mb-0"
                      style={{ color: "rgba(255,255,255,0.6)" }}
                    >
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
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
                  className="btn btn-gradient btn-lg px-4 py-3 w-100 w-md-auto"
                  onClick={() => navigate("/django-live/join")}
                >
                  🚀 JOIN NOW
                </button>
                <p
                  className="text-nowrap text-center text-lg-start "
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
              </>
            )}
          </div>

          {/* RIGHT SIDE — Live Session Preview */}
          <div className="col-lg-6">
            <div
              className="p-4 rounded-4 shadow-lg mx-auto"
              style={{
                background:
                  "linear-gradient(145deg, rgba(0,183,255,0.08), rgba(255,255,255,0.04))",
                border: "1px solid rgba(0,183,255,0.2)",
                backdropFilter: "blur(6px)",
                maxWidth: "480px",
              }}
            >
              {/* Header */}
              <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap text-center text-md-start">
                <h5 className="fw-semibold text-info mb-2 mb-md-0 w-100 w-md-auto">
                  Django and Django REST Framework & DRF
                </h5>
                <span
                  className="badge rounded-pill"
                  style={{
                    backgroundColor: "rgba(255,0,0,0.15)",
                    color: "#FF6B6B",
                  }}
                >
                  {/* 🔴 LIVE */}
                  🔴 Intensive

                </span>
              </div>

              {/* Live Content */}
              <div
                className="rounded-4 p-4 text-center mb-3"
                style={{
                  backgroundColor: "rgba(255,255,255,0.05)",
                  border: "1px solid rgba(0,183,255,0.1)",
                }}
              >
                <div className="d-flex justify-content-center align-items-center gap-4 mb-4 flex-wrap">
                  <Video size={36} color="#00B7FF" />
                  <Mic size={34} color="#00B7FF" />
                  <Laptop size={38} color="#00B7FF" />
                </div>

                <p
                  className="mb-0"
                  style={{ color: "#9CA3AF", fontSize: "0.95rem" }}
                >
                  <strong className="text-white">
                    Backend Development Program with Django & DRF
                  </strong>
                  <br />
                  <i>Instructor: Rathan Kumar</i>
                </p>
                <div className="alert alert-info mt-2 swipe-alert" role="alert">
                  Classes Starting on:{" "}
                  <span className="fw-bold">February 07, 2026.</span>
                </div>
              </div>

              {/* Stats */}
              <div
                className="p-4 rounded-4 d-grid gap-3"
                style={{
                  background:
                    "linear-gradient(135deg, rgba(0,183,255,0.12), rgba(255,255,255,0.05))",
                  border: "1px solid rgba(0,183,255,0.2)",
                  minWidth: "260px",
                  boxShadow: "0 0 15px rgba(0,183,255,0.15)",
                }}
              >
                <CountdownDays liveClassData={liveClassData} />
              </div>
            </div>

            {/* Bottom Highlight */}
            <div
              className="mt-4 py-2 rounded-pill text-center mx-auto fw-medium"
              style={{
                width: "90%",
                backgroundColor: "rgba(0,183,255,0.12)",
                border: "1px solid rgba(0,183,255,0.2)",
                color: "#00B7FF",
                fontSize: "0.9rem",
              }}
            >
              {activeBatch && liveClassData?.active ? (
                isExpired ? (
                  <>
                    ⚡ New batch starts on{" "}
                    <strong style={{ fontSize: "1.2rem" }}>
                      {new Date(
                        activeBatch.enrollment_start_date,
                      ).toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </strong>{" "}
                    — Batch size capped!
                  </>
                ) : notStarted ? (
                  <>
                    ⚡ Enrollment starts on{" "}
                    <strong style={{ fontSize: "1.2rem" }}>
                      {new Date(
                        activeBatch.enrollment_start_date,
                      ).toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </strong>{" "}
                    — Batch size capped!
                  </>
                ) : (
                  <>
                    🔥 Enrollment closes on{" "}
                    <strong style={{ fontSize: "1.2rem" }}>
                      {new Date(
                        activeBatch.enrollment_end_date,
                      ).toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </strong>{" "}
                    — Batch size capped!
                  </>
                )
              ) : (
                <>
                  ⚠ Enrollment is currently closed. Next batch starting very
                  soon!
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LiveHeroSection;
