// LiveClassView.jsx
import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { useNavigate, useLocation } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import AssignmentModal from "./AssignmentModal";
import ResourceIcon from "./ResourceIcon";

const SkeletonLoader = () => {
  return (
    <div className="container text-light">
      {/* Course Info Skeleton */}
      <div
        className="p-4 mb-4 rounded-2 shadow-lg"
        style={{ backgroundColor: "#050608ff" }}
      >
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-0 w-100">
          <div className="flex-grow-1" style={{ maxWidth: "640px" }}>
            <div
              className="skeleton-box mb-2"
              style={{
                height: "40px",
                width: "80%",
                backgroundColor: "#1c2433",
                borderRadius: "8px",
                animation: "pulse 1.5s ease-in-out infinite",
              }}
            ></div>
          </div>
          <div style={{ minWidth: "200px", flexShrink: 0, maxWidth: "255px" }}>
            <div
              className="skeleton-box mb-2"
              style={{
                height: "40px",
                width: "100%",
                backgroundColor: "#1c2433",
                borderRadius: "25px",
                animation: "pulse 1.5s ease-in-out infinite",
              }}
            ></div>
            <div
              className="skeleton-box"
              style={{
                height: "16px",
                width: "100%",
                backgroundColor: "#1c2433",
                borderRadius: "4px",
                animation: "pulse 1.5s ease-in-out infinite",
              }}
            ></div>
          </div>
        </div>

        <div
          className="skeleton-box mb-1 mt-3"
          style={{
            height: "20px",
            width: "200px",
            backgroundColor: "#1c2433",
            borderRadius: "4px",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        ></div>
        <div
          className="skeleton-box mb-1"
          style={{
            height: "20px",
            width: "180px",
            backgroundColor: "#1c2433",
            borderRadius: "4px",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        ></div>
        <div
          className="skeleton-box mb-1"
          style={{
            height: "20px",
            width: "300px",
            backgroundColor: "#1c2433",
            borderRadius: "4px",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        ></div>
        <div
          className="skeleton-box mb-3"
          style={{
            height: "20px",
            width: "250px",
            backgroundColor: "#1c2433",
            borderRadius: "4px",
            animation: "pulse 1.5s ease-in-out infinite",
          }}
        ></div>
      </div>

      {/* Weekly Schedule Skeleton */}
      <div
        className="skeleton-box mb-3"
        style={{
          height: "32px",
          width: "200px",
          backgroundColor: "#1c2433",
          borderRadius: "8px",
          animation: "pulse 1.5s ease-in-out infinite",
        }}
      ></div>

      <div className="accordion" id="weekAccordionSkeleton">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="accordion-item mb-2"
            style={{
              backgroundColor: "#1c2433",
              border: "1px solid #2b3550",
              borderRadius: "8px",
            }}
          >
            <div className="p-3">
              <div
                className="skeleton-box"
                style={{
                  height: "24px",
                  width: "100px",
                  backgroundColor: "#242e42",
                  borderRadius: "4px",
                  animation: "pulse 1.5s ease-in-out infinite",
                }}
              ></div>
            </div>
          </div>
        ))}
      </div>

      <style>
        {`
          @keyframes pulse {
            0%, 100% {
              opacity: 1;
            }
            50% {
              opacity: 0.5;
            }
          }
        `}
      </style>
    </div>
  );
};

export default function LiveClassView() {
  const [allLessons, setAllLessons] = useState([]);
  const [todayLessons, setTodayLessons] = useState([]);
  const [loadingAll, setLoadingAll] = useState(true);
  const [loadingToday, setLoadingToday] = useState(true);
  const [errorAll, setErrorAll] = useState(null);
  const [errorToday, setErrorToday] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const batch_id = location.state?.batch_id;

  // Helper functions
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

  const formatTime = (dateTimeString) => {
    if (!dateTimeString) return "7:00 PM";

    const date = new Date(dateTimeString);
    if (isNaN(date.getTime())) return "7:00 PM";

    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Asia/Kolkata",
    });
  };

  const formatTimeOnly = (timeString) => {
    const [hours, minutes] = timeString.split(":");
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? "PM" : "AM";
    const hour12 = hour % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  // Function to get the latest available recorded class
  const getLatestRecordedClass = () => {
    const weeks = allLessons[0]?.weeks || [];

    // Flatten all lessons from all weeks and days
    const allLessonsFlat = weeks.flatMap((week) =>
      week.days.flatMap((day) => day.lessons)
    );

    // Filter lessons that have available recordings
    const lessonsWithRecordings = allLessonsFlat.filter(
      (lesson) =>
        lesson.recorded_class &&
        lesson.recorded_class.is_available &&
        lesson.recorded_class.video_url
    );

    // Sort by class_date descending (most recent first)
    const sortedLessons = lessonsWithRecordings.sort(
      (a, b) => new Date(b.class_date) - new Date(a.class_date)
    );

    // Return the most recent one
    return sortedLessons[0] || null;
  };

  const handleViewRecording = (lesson) => {
    navigate(`/live-classes/recording/${lesson.slug}`, {
      state: {
        recording: {
          ...lesson.recorded_class,
          resources: lesson.resources,
          assignments: lesson.assignments,
        },
      },
    });
  };

  const handleViewAssignment = (assignment) => {
    setSelectedAssignment(assignment);
    setShowAssignmentModal(true);
  };

  const handleCloseModal = () => {
    setShowAssignmentModal(false);
    setSelectedAssignment(null);
  };

  const handleSubmitSuccess = () => {
    fetchAllLessons();
  };

  const fetchAllLessons = async () => {
    try {
      setLoadingAll(true);
      const response = await axiosInstance.get("/live-classes/lessons/all/", {
        params: { batch_id },
      });
      setAllLessons(response.data.data || []);
    } catch (error) {
      console.error("Error fetching all lessons:", error);
      setErrorAll(error.message || "Failed to fetch all lessons");
    } finally {
      setLoadingAll(false);
    }
  };

  useEffect(() => {
    fetchAllLessons();
  }, []);

  useEffect(() => {
    const fetchTodayLessons = async () => {
      try {
        setLoadingToday(true);
        const response = await axiosInstance.get(
          "/live-classes/lessons/upcoming/",
          { params: { batch_id } }
        );
        setTodayLessons(response.data);
      } catch (error) {
        console.error("Error fetching today's lessons:", error);
        setErrorToday(error.message || "Failed to fetch today's lessons");
      } finally {
        setLoadingToday(false);
      }
    };
    fetchTodayLessons();
  }, []);

  const batchInfo = allLessons[0]?.batch;
  const weeks = allLessons[0]?.weeks || [];
  const order_number = allLessons[0]?.order_number || "";
  const userAddons = batchInfo?.user_addons || [];
  const isliveClassRecordType = batchInfo?.is_recorded_class;
  console.log(typeof isliveClassRecordType)
  const getClassTimeRange = () => {
    if (weeks.length > 0 && weeks[0].days?.[0]?.lessons?.[0]) {
      const firstLesson = weeks[0].days[0].lessons[0];
      const startTime = formatTime(firstLesson.class_start_time);
      const endTime = formatTimeOnly(firstLesson.class_end_time);
      return { startTime, endTime };
    }
    return { startTime: "7:00 PM", endTime: "10:00 PM" };
  };

  const { startTime: CLASS_START_TIME, endTime: CLASS_END_TIME } =
    getClassTimeRange();

  const upCommingClassStartTime = formatTime(
    todayLessons?.data?.[0]?.weeks?.[0]?.lessons?.[0]?.class_start_time
  );
  const upCommingClassStartDate = formatDate(
    todayLessons?.data?.[0]?.weeks?.[0]?.lessons?.[0]?.class_start_time
  );

  const getUpcomingClassLink = () => {
    if (todayLessons?.data?.[0]?.weeks?.[0]?.lessons?.[0]) {
      let link = todayLessons.data[0].weeks[0].lessons[0].class_link;
      if (link && !link.startsWith("http")) {
        link = "https://" + link;
      }
      return link;
    }
    return null;
  };

  const upcomingLink = getUpcomingClassLink();

  const isJoinableLesson = (lesson) => {
    const today = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
    );

    const lessonDate = new Date(
      new Date(lesson.class_date).toLocaleString("en-US", {
        timeZone: "Asia/Kolkata",
      })
    );

    const isToday =
      today.getFullYear() === lessonDate.getFullYear() &&
      today.getMonth() === lessonDate.getMonth() &&
      today.getDate() === lessonDate.getDate();

    if (!isToday) return false;

    const [endHour, endMinute] = lesson.class_end_time.split(":").map(Number);
    const lessonEnd = new Date(lessonDate);
    lessonEnd.setHours(endHour, endMinute, 0, 0);

    return today <= lessonEnd;
  };

  const isLiveClassJoinable = (todayLessons) => {
    if (!todayLessons?.data?.[0]?.weeks?.[0]?.lessons?.[0]) return false;

    const lesson = todayLessons.data[0].weeks[0].lessons[0];

    const today = new Date(
      new Date().toLocaleString("en-US", { timeZone: "Asia/Kolkata" })
    );
    const lessonDate = new Date(
      new Date(lesson.class_date).toLocaleString("en-US", {
        timeZone: "Asia/Kolkata",
      })
    );

    const isToday =
      today.getFullYear() === lessonDate.getFullYear() &&
      today.getMonth() === lessonDate.getMonth() &&
      today.getDate() === lessonDate.getDate();

    if (!isToday) return false;

    const [endHour, endMinute] = lesson.class_end_time.split(":").map(Number);
    const lessonEnd = new Date(lessonDate);
    lessonEnd.setHours(endHour, endMinute, 0, 0);

    return today <= lessonEnd;
  };

  const isUpcommingClassActive =
    todayLessons?.data?.[0]?.weeks?.[0]?.lessons?.[0]?.active_class;
  const isUpcommingClassLink =
    todayLessons?.data?.[0]?.weeks?.[0]?.lessons?.[0]?.class_link;

  // Enhanced download function that handles all file types
  const handleDownloadResource = async (resource) => {
    // If it's a URL type, open in new tab
    if (resource.resource_type === "url" && resource.url) {
      window.open(resource.url, "_blank", "noopener,noreferrer");
      return;
    }

    // For file types, download with proper extension
    try {
      // Fetch the file as a blob
      const response = await fetch(resource.file_url);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const blob = await response.blob();

      // Get the file extension from the URL or title
      const getFileExtension = () => {
        // Try to get extension from file_url
        if (resource.file_url) {
          const urlParts = resource.file_url.split(".");
          const urlExt = urlParts[urlParts.length - 1].split("?")[0]; // Remove query params
          if (urlExt && urlExt.length <= 5) {
            return urlExt;
          }
        }

        // Try to get extension from title
        if (resource.title && resource.title.includes(".")) {
          const titleParts = resource.title.split(".");
          const titleExt = titleParts[titleParts.length - 1];
          if (titleExt && titleExt.length <= 5) {
            return titleExt;
          }
        }

        // Default based on resource type or blob type
        const mimeToExt = {
          "application/pdf": "pdf",
          "application/zip": "zip",
          "application/x-zip-compressed": "zip",
          "text/plain": "txt",
          "text/javascript": "js",
          "application/javascript": "js",
          "text/x-python": "py",
          "application/x-python-code": "py",
          "text/x-java-source": "java",
          "application/java": "java",
          "text/html": "html",
          "text/css": "css",
          "application/json": "json",
          "application/xml": "xml",
          "text/xml": "xml",
          "image/jpeg": "jpg",
          "image/png": "png",
          "image/gif": "gif",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
            "docx",
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet":
            "xlsx",
          "application/vnd.openxmlformats-officedocument.presentationml.presentation":
            "pptx",
        };

        return mimeToExt[blob.type] || "bin";
      };

      const extension = getFileExtension();

      // Generate filename
      let filename = resource.title || `resource-${resource.id}`;

      // Add extension if not present
      if (!filename.includes(".")) {
        filename = `${filename}.${extension}`;
      }

      // Create blob URL
      const blobUrl = window.URL.createObjectURL(blob);

      // Create temporary anchor element
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      link.style.display = "none";

      document.body.appendChild(link);
      link.click();

      // Cleanup
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
      }, 100);
    } catch (err) {
      console.error("Error downloading resource:", err);

      // Fallback: open in new tab if download fails
      try {
        window.open(resource.file_url, "_blank", "noopener,noreferrer");
      } catch (fallbackErr) {
        console.error("Fallback also failed:", fallbackErr);
        alert("Failed to download the resource. Please try again later.");
      }
    }
  };

  // Show skeleton while loading
  if (loadingAll || loadingToday) {
    return (
      <>
        <Helmet>
          <title>View Classes - Tech With Rathan</title>
        </Helmet>
        <SkeletonLoader />
      </>
    );
  }

  // Get the latest recorded class
  const latestRecordedClass = getLatestRecordedClass();

  return (
    <>
      <Helmet>
        <title>View Classes - Tech With Rathan</title>
      </Helmet>
      <div className="container text-light">
        {/* Course Info Section */}
        <div
          className="p-4 mb-4 rounded-2 shadow-lg"
          style={{ backgroundColor: "#050608ff" }}
        >
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3 mb-0 w-100">
            <h2
              className="fw-bold mb-2 flex-grow-1 gradient-text"
              style={{
                fontSize: "clamp(1.25rem, 4vw, 2rem)",
                minWidth: "0",
                maxWidth: "630px",
              }}
            >
              {batchInfo?.live_class_title || "8 Week Backend Program"}
            </h2>

            {/* FIXED: Properly separated Live Class vs Recorded Class buttons */}
            {isliveClassRecordType === 'False' ? (
              // LIVE CLASS MODE
              todayLessons.is_today &&
              isLiveClassJoinable(todayLessons) &&
              isUpcommingClassActive &&
              isUpcommingClassLink ? (
                <div
                  className="d-flex flex-column align-items-lg-center justify-content-lg-center text-lg-center pt-lg-3"
                  style={{
                    minWidth: "200px",
                    flexShrink: 0,
                    maxWidth: "255px",
                  }}
                >
                  <a
                    href={upcomingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn px-4 py-2 mb-2 rounded-pill text-white text-decoration-none text-nowrap"
                    style={{
                      background: "linear-gradient(90deg, #007bff, #00bcd4)",
                      border: "none",
                      fontSize: "clamp(0.875rem, 2vw, 1rem)",
                    }}
                  >
                    Join Live Class
                  </a>
                  <span
                    className="small text-muted"
                    style={{
                      fontSize: "clamp(0.75rem, 1.5vw, 0.875rem)",
                    }}
                  >
                    Starts at: {upCommingClassStartTime} |{" "}
                    {upCommingClassStartDate}
                  </span>
                </div>
              ) : (
                <div
                  className="d-flex flex-column align-items-lg-center justify-content-lg-center text-lg-center pt-lg-3"
                  style={{
                    minWidth: "200px",
                    flexShrink: 0,
                    maxWidth: "255px",
                  }}
                >
                  <button
                    className="btn px-4 py-2 mb-2 rounded-pill text-white text-nowrap"
                    disabled
                    style={{
                      background: "linear-gradient(90deg, #007bff, #00bcd4)",
                      border: "none",
                      fontSize: "clamp(0.875rem, 2vw, 1rem)",
                      opacity: 0.6,
                    }}
                  >
                    Join Live Class
                  </button>
                  <span
                    className="small text-muted"
                    style={{
                      fontSize: "clamp(0.75rem, 1.5vw, 0.875rem)",
                    }}
                  >
                    {upCommingClassStartTime && upCommingClassStartDate
                      ? `Starts at: ${upCommingClassStartTime} | ${upCommingClassStartDate}`
                      : "No upcoming classes"}
                  </span>
                </div>
              )
            ) : (
              // RECORDED CLASS MODE
              <div
                className="d-flex flex-column align-items-lg-center justify-content-lg-center text-lg-center pt-lg-3"
                style={{ minWidth: "200px", flexShrink: 0, maxWidth: "255px" }}
              >
                {latestRecordedClass ? (
                  <button
                    onClick={() => handleViewRecording(latestRecordedClass)}
                    className="btn px-4 py-2 mb-2 rounded-pill text-white text-decoration-none text-nowrap"
                    style={{
                      background: "linear-gradient(90deg, #007bff, #00bcd4)",
                      border: "none",
                      fontSize: "clamp(0.875rem, 2vw, 1rem)",
                    }}
                  >
                    Watch Latest Session
                  </button>
                ) : (
                  <button
                    className="btn px-4 py-2 mb-2 rounded-pill text-white text-nowrap"
                    disabled
                    style={{
                      background: "linear-gradient(90deg, #007bff, #00bcd4)",
                      border: "none",
                      fontSize: "clamp(0.875rem, 2vw, 1rem)",
                      opacity: 0.5,
                    }}
                  >
                    Watch Latest Session
                  </button>
                )}
                <span
                  className="small text-muted"
                  style={{
                    fontSize: "clamp(0.75rem, 1.5vw, 0.875rem)",
                  }}
                >
                  {latestRecordedClass
                    ? `Latest: ${formatDate(latestRecordedClass.class_date)}`
                    : "Sessions will be available soon."}
                </span>
              </div>
            )}
          </div>

          <p className="mb-1">
            <strong>Instructor:</strong> Rathan Kumar
          </p>
          <p className="mb-1">
            <strong>Batch:</strong> {batchInfo?.name || ""}
          </p>
          <p className="mb-1">
            <strong>Duration:</strong>{" "}
            {batchInfo?.start_date && batchInfo?.end_date
              ? `${formatDate(batchInfo.start_date)} – ${formatDate(
                  batchInfo.end_date
                )}`
              : ""}
          </p>
          {/* Only show time for live classes */}
          {isliveClassRecordType === 'False' && (
            <p className="mb-1">
              <strong>Time:</strong> {CLASS_START_TIME} – {CLASS_END_TIME}
            </p>
          )}

          {/* User Addons Section */}
          {userAddons.length > 0 && (
            <div>
              <hr />
              <h6 className="fw-bold mb-3">Your Addons:</h6>
              <div className="row g-3">
                {userAddons.map((addon) => (
                  <div key={addon.id} className="col-md-12">
                    <div
                      className="p-3 rounded-2 h-100"
                      style={{
                        backgroundColor: "#1c2433",
                        border: "1px solid #2b3550",
                      }}
                    >
                      <div className="d-flex align-items-start justify-content-between gap-3 flex-wrap">
                        <div className="d-flex align-items-start gap-2 flex-grow-1">
                          <span className="text-success fs-5">✓</span>
                          <div>
                            <h6 className="text-info mb-1 fw-semibold">
                              {addon.title}
                            </h6>
                            {addon.description && (
                              <p className="mb-0 small text-muted">
                                {addon.description}
                              </p>
                            )}
                            {addon.type === "whatsapp_mentorship" && (
                              <p className="mb-0 small text-success fst-italic">
                                Send a message with your order #{order_number}.
                                Mon-Fri | 24 hrs response time.
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Conditional Button based on addon type */}
                        <div className="flex-shrink-0">
                          {addon.type === "whatsapp_mentorship" && (
                            <a
                              href="https://wa.me/919987401506?text=Order%20Number%3A%20%3Center-your-order-number%3E"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn btn-success btn-sm text-decoration-none d-flex align-items-center gap-2"
                            >
                              <svg
                                width="16"
                                height="16"
                                fill="currentColor"
                                viewBox="0 0 16 16"
                              >
                                <path d="M13.601 2.326A7.854 7.854 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.933 7.933 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.898 7.898 0 0 0 13.6 2.326zM7.994 14.521a6.573 6.573 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.557 6.557 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592zm3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.729.729 0 0 0-.529.247c-.182.198-.691.677-.691 1.654 0 .977.71 1.916.81 2.049.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232z" />
                              </svg>
                              Ask on WhatsApp
                            </a>
                          )}

                          {addon.type === "django_qa_pdf" && (
                            <a
                              href="\Tech With Rathan - Django Backend Developer Interview Questions.pdf"
                              download
                              className="btn btn-primary btn-sm text-decoration-none d-flex align-items-center gap-2 centered-text"
                            >
                              <svg
                                width="16"
                                height="16"
                                fill="currentColor"
                                viewBox="0 0 16 16"
                                style={{ marginRight: "5px" }}
                              >
                                <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z" />
                                <path d="M7.646 11.854a.5.5 0 0 0 .708 0l3-3a.5.5 0 0 0-.708-.708L8.5 10.293V1.5a.5.5 0 0 0-1 0v8.793L5.354 8.146a.5.5 0 1 0-.708.708l3 3z" />
                              </svg>
                              Download PDF
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Weekly Breakdown */}
        <h4 className="fw-bold gradient-text mb-3">Weekly Schedule</h4>

        <div className="accordion" id="weekAccordion">
          {[...weeks]
            .sort((a, b) => a.week_number - b.week_number)
            .map((week, i) => (
              <div
                className="accordion-item"
                key={i}
                style={{
                  backgroundColor: "#1c2433",
                  border: "1px solid #2b3550",
                }}
              >
                <h2 className="accordion-header" id={`heading${i}`}>
                  <button
                    className="accordion-button collapsed text-light"
                    type="button"
                    data-bs-toggle="collapse"
                    data-bs-target={`#collapse${i}`}
                    aria-expanded="false"
                    aria-controls={`collapse${i}`}
                    style={{
                      backgroundColor: "#1c2433",
                      border: "none",
                      boxShadow: "none",
                    }}
                  >
                    Week {week.week_number}
                  </button>
                </h2>

                <div
                  id={`collapse${i}`}
                  className="accordion-collapse collapse"
                  aria-labelledby={`heading${i}`}
                  data-bs-parent="#weekAccordion"
                >
                  <div className="accordion-body">
                    {week.days.map((day, j) => (
                      <div key={j}>
                        {day.lessons.map((lesson, k) => (
                          <div
                            key={k}
                            className="d-flex justify-content-between align-items-start p-3 mb-3 rounded-2 flex-wrap"
                            style={{
                              backgroundColor: "#242e42",
                            }}
                          >
                            <div className="mb-2 flex-grow-1">
                              <h6 className="mb-1 text-info fw-bold">
                                {lesson.title} • {day.day_name}
                              </h6>
                              <p className="mb-1 text-light">
                                {formatDate(lesson.class_date)}
                              </p>
                              {/* FIXED: Only show time for live classes */}
                              {isliveClassRecordType === 'False' && (
                                <small className="text-secondary">
                                  ⏰ {formatTime(lesson.class_start_time)} –{" "}
                                  {formatTimeOnly(lesson.class_end_time)}
                                </small>
                              )}

                              {/* Resources Section */}
                              {lesson.resources &&
                                lesson.resources.length > 0 && (
                                  <div className="mt-2">
                                    <span className="text-muted d-block mb-1">
                                      Resources:
                                    </span>
                                    {lesson.resources.map((resource, idx) => (
                                      <div
                                        key={idx}
                                        className="d-flex align-items-start justify-content-start g-3 gap-3 py-1"
                                        style={{ fontSize: "0.85rem" }}
                                      >
                                        <span className="text-light">
                                          {resource.title}
                                        </span>
                                        <button
                                          onClick={() =>
                                            handleDownloadResource(resource)
                                          }
                                          className="btn btn-link p-0 ms-2 text-decoration-none"
                                          style={{
                                            color: "#00bcd4",
                                            minWidth: "20px",
                                          }}
                                          title={
                                            resource.resource_type === "url"
                                              ? "Open URL"
                                              : "Download"
                                          }
                                        >
                                          <ResourceIcon
                                            type={resource.resource_type}
                                          />
                                        </button>
                                      </div>
                                    ))}
                                  </div>
                                )}
                            </div>

                            <div className="d-flex flex-column align-items-end gap-2">
                              <div className="d-flex flex-wrap gap-2">
                                {/* FIXED: Show "Join Class" button ONLY for live classes */}
                                {isliveClassRecordType === 'False' &&
                                  isJoinableLesson(lesson) && (
                                    <>
                                      {lesson.active_class &&
                                      lesson.class_link ? (
                                        <a
                                          href={
                                            lesson.class_link.startsWith("http")
                                              ? lesson.class_link
                                              : "https://" + lesson.class_link
                                          }
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="btn btn-sm text-decoration-none text-white"
                                          style={{
                                            background:
                                              "linear-gradient(90deg, #007bff, #00bcd4)",
                                            border: "none",
                                          }}
                                        >
                                          Join Class
                                        </a>
                                      ) : (
                                        <button
                                          className="btn btn-sm text-decoration-none text-white"
                                          disabled
                                          style={{
                                            background:
                                              "linear-gradient(90deg, #007bff, #00bcd4)",
                                            border: "none",
                                            opacity: 0.6,
                                          }}
                                        >
                                          Join Class
                                        </button>
                                      )}
                                    </>
                                  )}

                                {/* Show recordings when available */}
                                {lesson.recorded_class &&
                                  lesson.recorded_class.is_available &&
                                  lesson.recorded_class.video_url && (
                                    <button
                                      className="btn btn-info btn-sm"
                                      onClick={() =>
                                        handleViewRecording(lesson)
                                      }
                                    >
                                      {isliveClassRecordType === 'False'
                                        ? "View Class Recording"
                                        : "Start Learning"}
                                    </button>
                                  )}
                              </div>

                              {/* FIXED: Show "recording will be available" message ONLY for live classes */}
                              {isliveClassRecordType === 'False' && (() => {
                                const today = new Date(
                                  new Date().toLocaleString("en-US", {
                                    timeZone: "Asia/Kolkata",
                                  })
                                );
                                const lessonDate = new Date(
                                  new Date(lesson.class_date).toLocaleString(
                                    "en-US",
                                    {
                                      timeZone: "Asia/Kolkata",
                                    }
                                  )
                                );

                                const isCurrentOrPast = lessonDate <= today;

                                return (
                                  isCurrentOrPast &&
                                  (!lesson.recorded_class ||
                                    !lesson.recorded_class.is_available ||
                                    !lesson.recorded_class.video_url) && (
                                    <small className="text-muted fst-italic">
                                      Recording will be available soon
                                    </small>
                                  )
                                );
                              })()}
                            </div>
                          </div>
                        ))}
                      </div>
                    ))}

                    {week.assignments && week.assignments.length > 0 && (
                      <div
                        className="mt-3 p-3 rounded-2"
                        style={{
                          backgroundColor: "#2b3550",
                          border: "1px dashed #00bcd4",
                        }}
                      >
                        <h6 className="text-warning mb-3">
                          📘 Week {week.week_number} Assignments
                        </h6>
                        {week.assignments.map((assignment) => (
                          <div
                            key={assignment.id}
                            className="d-flex justify-content-between align-items-center mb-2 p-2 rounded"
                            style={{ backgroundColor: "#1c2433" }}
                          >
                            <div>
                              <p className="mb-0 text-light fw-semibold">
                                {assignment.name}
                              </p>
                              <small className="text-muted">
                                Due: {formatDate(assignment.due_date)}
                              </small>
                            </div>
                            <button
                              className="btn btn-outline-warning btn-sm"
                              onClick={() => handleViewAssignment(assignment)}
                            >
                              View Assignment
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
        </div>
      </div>

      {showAssignmentModal && (
        <AssignmentModal
          assignment={selectedAssignment}
          onClose={handleCloseModal}
          onSubmitSuccess={handleSubmitSuccess}
        />
      )}
    </>
  );
}