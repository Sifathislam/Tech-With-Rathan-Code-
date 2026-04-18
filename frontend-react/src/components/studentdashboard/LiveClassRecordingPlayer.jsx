// LiveClassRecordingPlayer.jsx
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import AssignmentModal from "./AssignmentModal";
import { Helmet } from "react-helmet";

// Resource Icon Component
const ResourceIcon = ({ type }) => {
  switch (type) {
    case "url":
      return <i className="bi bi-link-45deg" style={{ fontSize: "1.2rem" }}></i>;
    case "file":
      return <i className="bi bi-download" style={{ fontSize: "1rem" }}></i>;
    default:
      return <i className="bi bi-file-earmark" style={{ fontSize: "1rem" }}></i>;
  }
};

const LiveClassRecordingPlayer = () => {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const playerRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [recordingData, setRecordingData] = useState(null);
  const [selectedAssignment, setSelectedAssignment] = useState(null);
  const [showAssignmentModal, setShowAssignmentModal] = useState(false);

  const stateData = location.state?.recording;

  const getYouTubeVideoId = (url) => {
    const regExp =
      /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11 ? match[2] : null;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
    });
  };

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
          const urlParts = resource.file_url.split('.');
          const urlExt = urlParts[urlParts.length - 1].split('?')[0]; // Remove query params
          if (urlExt && urlExt.length <= 5) {
            return urlExt;
          }
        }
        
        // Try to get extension from title
        if (resource.title && resource.title.includes('.')) {
          const titleParts = resource.title.split('.');
          const titleExt = titleParts[titleParts.length - 1];
          if (titleExt && titleExt.length <= 5) {
            return titleExt;
          }
        }
        
        // Default based on resource type or blob type
        const mimeToExt = {
          'application/pdf': 'pdf',
          'application/zip': 'zip',
          'application/x-zip-compressed': 'zip',
          'text/plain': 'txt',
          'text/javascript': 'js',
          'application/javascript': 'js',
          'text/x-python': 'py',
          'application/x-python-code': 'py',
          'text/x-java-source': 'java',
          'application/java': 'java',
          'text/html': 'html',
          'text/css': 'css',
          'application/json': 'json',
          'application/xml': 'xml',
          'text/xml': 'xml',
          'image/jpeg': 'jpg',
          'image/png': 'png',
          'image/gif': 'gif',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
        };
        
        return mimeToExt[blob.type] || 'bin';
      };

      const extension = getFileExtension();
      
      // Generate filename
      let filename = resource.title || `resource-${resource.id}`;
      
      // Add extension if not present
      if (!filename.includes('.')) {
        filename = `${filename}.${extension}`;
      }

      // Create blob URL
      const blobUrl = window.URL.createObjectURL(blob);

      // Create temporary anchor element
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      link.style.display = 'none';
      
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

  const handleViewAssignment = (assignment) => {
    setSelectedAssignment(assignment);
    setShowAssignmentModal(true);
  };

  const handleCloseModal = () => {
    setShowAssignmentModal(false);
    setSelectedAssignment(null);
  };

  const handleSubmitSuccess = (submissionData) => {
    // Refresh recording data to get updated submission status
    fetchRecordingData();
  };

  const fetchRecordingData = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get(
        `live-classes/lessons/recording/${lessonId}`
      );
      setRecordingData(response.data);
    } catch (err) {
      console.error("Error fetching recording:", err);
      setError("Failed to load recording. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecordingData();
  }, [lessonId]);

  useEffect(() => {
    if (!recordingData?.video_url) return;

    const videoId = getYouTubeVideoId(recordingData.video_url);

    if (playerRef.current && typeof playerRef.current.destroy === "function") {
      playerRef.current.destroy();
      playerRef.current = null;
    }

    if (!window.YT) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      document.body.appendChild(tag);
    }

    const onYouTubeIframeAPIReady = () => {
      playerRef.current = new window.YT.Player("live-class-recording-player", {
        videoId: videoId,
        playerVars: {
          autoplay: 1,
          modestbranding: 1,
          rel: 0,
          controls: 1,
        },
      });
    };

    if (window.YT && window.YT.Player) {
      onYouTubeIframeAPIReady();
    } else {
      window.onYouTubeIframeAPIReady = onYouTubeIframeAPIReady;
    }

    return () => {
      if (
        playerRef.current &&
        typeof playerRef.current.destroy === "function"
      ) {
        playerRef.current.destroy();
      }
    };
  }, [recordingData]);

  if (loading) {
    return (
      <div className="container text-light mt-5">
        <div className="text-center">
          <div className="spinner-border text-info" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3">Loading recording...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container text-light mt-5">
        <div className="alert alert-danger" role="alert">
          {error}
        </div>
        <button
          className="btn btn-info"
          onClick={() => navigate("/live-class")}
        >
          Back to Live Classes
        </button>
      </div>
    );
  }

  if (!recordingData) {
    return (
      <div className="container text-light mt-5">
        <div className="alert alert-warning" role="alert">
          Recording not found or not available yet.
        </div>
        <button
          className="btn btn-info"
          onClick={() => navigate("/live-class")}
        >
          Back to Live Classes
        </button>
      </div>
    );
  }

  return (
    <>
     <Helmet>
        <title>Recording Classes - Tech With Rathan</title>
      </Helmet>
      <div className="container text-light py-4">
        {/* Video Player Section */}
        <div className="row">
          <div className="col-lg-9 col-md-8 mb-4">
            <div
              className="rounded-2 overflow-hidden"
              style={{ backgroundColor: "#1c2433" }}
            >
              <div
                id="live-class-recording-player"
                className="d-flex justify-content-center align-items-center"
                style={{
                  width: "100%",
                  aspectRatio: "16 / 9",
                  backgroundColor: "#000",
                  overflow: "hidden",
                }}
              >
                <video
                  src={recordingData.video_url}
                  controls
                  style={{
                    width: "auto",
                    height: "100%",
                    maxWidth: "100%",
                    objectFit: "contain",
                  }}
                ></video>
              </div>
            </div>
          </div>

          {/* Sidebar Info */}
          <div className="col-lg-3 col-md-4">
            <div
              className="p-4 rounded-2"
              style={{ backgroundColor: "#1c2433" }}
            >
              <h5 className="text-info fw-bold mb-3">Class Details</h5>

              <div className="mb-3">
                <h6 className="text-light mb-2">{recordingData.class_name}</h6>
              </div>

              <div className="mb-3">
                <small className="text-muted d-block mb-1">Duration</small>
                <p className="text-light mb-0">
                  {recordingData.duration_minutes} minutes
                </p>
              </div>

              <div className="mb-3">
                <small className="text-muted d-block mb-1">Uploaded On</small>
                <p className="text-light mb-0">
                  {formatDate(recordingData.uploaded_at)}
                </p>
              </div>

              {recordingData.instructor && (
                <div className="mb-3">
                  <small className="text-muted d-block mb-1">Instructor</small>
                  <p className="text-light mb-0">{recordingData.instructor}</p>
                </div>
              )}

              {/* Resources Section */}
              {recordingData.resources &&
                recordingData.resources.length > 0 && (
                  <div className="mt-4">
                    <h6 className="text-info fw-bold mb-3">
                      📚 Class Resources
                    </h6>
                    {recordingData.resources.map((resource) => (
                      <div
                        key={resource.id}
                        className="d-flex justify-content-between align-items-center p-2 mb-2 rounded"
                        style={{
                          backgroundColor: "#242e42",
                          transition: "background-color 0.2s",
                        }}
                      >
                        <div className="flex-grow-1">
                          <small className="text-info d-block">
                            {resource.resource_type.toUpperCase()}
                          </small>
                          <p className="mb-0 small text-light">
                            {resource.title}
                          </p>
                        </div>
                        <button
                          onClick={() => handleDownloadResource(resource)}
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
                          <ResourceIcon type={resource.resource_type} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

              {/* Assignments Section */}
              {recordingData.assignments &&
                recordingData.assignments.length > 0 && (
                  <div className="mt-4">
                    <h6 className="text-warning fw-bold mb-3">
                      📘 Assignments
                    </h6>
                    {recordingData.assignments.map((assignment) => {
                      const hasSubmitted = assignment.user_submission !== null;
                      const isOverdue = assignment.is_overdue;

                      return (
                        <div
                          key={assignment.id}
                          className="p-3 mb-2 rounded position-relative"
                          style={{
                            backgroundColor: "#242e42",
                            border: `1px solid ${
                              hasSubmitted ? "#28a745" : "#00bcd4"
                            }`,
                          }}
                        >
                          {hasSubmitted && (
                            <span
                              className="badge bg-success position-absolute top-0 end-0 m-2"
                              style={{ fontSize: "0.65rem" }}
                            >
                              ✓ Submitted
                            </span>
                          )}
                          <div className="mt-2">
                            <p className="mb-1 fw-semibold text-light">
                              {assignment.name}
                            </p>
                            <small className="text-muted d-block mb-1">
                              Due: {formatDate(assignment.due_date)}
                            </small>
                            {isOverdue && !hasSubmitted && (
                              <span
                                className="badge bg-danger mb-2"
                                style={{ fontSize: "0.65rem" }}
                              >
                                Overdue
                              </span>
                            )}
                            <button
                              className={`btn btn-sm w-100 mt-2 ${
                                hasSubmitted
                                  ? "btn-outline-success"
                                  : "btn-outline-warning"
                              }`}
                              onClick={() => handleViewAssignment(assignment)}
                            >
                              {hasSubmitted
                                ? "View Submission"
                                : "View & Submit"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
            </div>
          </div>
        </div>

        {/* Description Section (if available) */}
        {recordingData.description && (
          <div className="row mt-4">
            <div className="col-12">
              <div
                className="p-4 rounded-2"
                style={{ backgroundColor: "#1c2433" }}
              >
                <h5 className="text-info fw-bold mb-3">About This Class</h5>
                <p className="text-light">{recordingData.description}</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Assignment Modal */}
      {showAssignmentModal && (
        <AssignmentModal
          assignment={selectedAssignment}
          onClose={handleCloseModal}
          onSubmitSuccess={handleSubmitSuccess}
        />
      )}
    </>
  );
};

export default LiveClassRecordingPlayer;