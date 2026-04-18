// AssignmentModal.jsx
import { useEffect, useState } from "react";
import axiosInstance from "../../../axiosInstance";

const AssignmentModal = ({ assignment, onClose, onSubmitSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [submissionText, setSubmissionText] = useState("");
  const [error, setError] = useState(null);
  const [assignmentDetails, setAssignmentDetails] = useState(null);

  useEffect(() => {
    if (assignment?.id) {
      fetchAssignmentDetails();
    }
  }, [assignment?.id]);

  const handleDownloadResource = async (url, filename = "downloaded-file") => {
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Network response was not ok");

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();

      document.body.removeChild(link);
      window.URL.revokeObjectURL(blobUrl);
    } catch (err) {
      console.error("Error downloading resource:", err);
      // fallback: open in new tab if direct download fails
      window.open(url, "_blank");
    }
  };
  const fetchAssignmentDetails = async () => {
    try {
      setLoading(true);
      const response = await axiosInstance.get(
        `/live-classes/assignments/${assignment.id}/`
      );
      setAssignmentDetails(response.data);
    } catch (err) {
      console.error("Error fetching assignment details:", err);
      setError("Failed to load assignment details");
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "2-digit",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setError("File size should not exceed 10MB");
        return;
      }
      setSelectedFile(file);
      setError(null);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!selectedFile && !submissionText.trim()) {
      setError("Please provide either a file or text submission");
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const formData = new FormData();
      if (selectedFile) {
        formData.append("submission_file", selectedFile);
      }
      if (submissionText.trim()) {
        formData.append("submission_text", submissionText);
      }

      const response = await axiosInstance.post(
        `/live-classes/assignments/${assignment.id}/submit/`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (onSubmitSuccess) {
        onSubmitSuccess(response.data);
      }
      onClose();
    } catch (err) {
      console.error("Error submitting assignment:", err);
      setError(
        err.response?.data?.error ||
          "Failed to submit assignment. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (!assignment) return null;

  const details = assignmentDetails || assignment;
  const isOverdue = details.is_overdue;
  const hasSubmitted =
    details.user_submission !== null && details.user_submission !== undefined;

const formatMarks = (marks) => {
  if (marks == null) return "";
  const num = parseFloat(marks);
  return Number.isInteger(num) ? num.toString() : num.toFixed(2);
};



  return (
    <div
      className="modal fade show d-block"
      style={{
        backgroundColor: "rgba(0, 0, 0, 0.85)",
        backdropFilter: "blur(4px)",
      }}
      onClick={onClose}
    >
      <div
        className="modal-dialog modal-dialog-centered modal-dialog-scrollable modal-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="modal-content border-0 shadow-lg"
          style={{
            background:
              "linear-gradient(145deg, #0d1117 0%, #141c27 60%, #0f1722 100%)",
            border: "1px solid #00bcd4",
            color: "#fff",
            borderRadius: "18px",
          }}
        >
          {/* Header */}
          <div
            className="modal-header border-bottom"
            style={{ borderColor: "#2b3550 !important" }}
          >
            <div className="w-100">
              <div className="d-flex justify-content-ent">
                <h5 className="modal-title text-light fw-bold mb-2">
                  {details.name}
                </h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={onClose}
                ></button>
              </div>
              <div className="d-flex flex-wrap gap-2 align-items-center">
              <span
                className={`badge ${
                  details?.user_submission?.is_late
                    ? "bg-warning text-dark"
                    : isOverdue && !hasSubmitted
                    ? "bg-danger"
                    : "bg-success"
                } px-3 py-2`}
              >
                {
                  details?.user_submission?.is_late
                    ? "⏳ Late Submission"
                    : isOverdue && !hasSubmitted
                    ? "⏰ Overdue"
                    : "✓ On Time"
                }
              </span>

                {details.is_mandatory && (
                  <span className="badge bg-warning text-dark px-3 py-2">
                    📌 Mandatory
                  </span>
                )}
                <span className="badge bg-info px-3 py-2">
                  📊 {formatMarks(details.total_marks)} Marks
                </span>
                {hasSubmitted && (
                  <span className="badge bg-success px-3 py-2">
                    ✓ Submitted
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Body */}
          <div
            className="modal-body"
            style={{ maxHeight: "60vh", overflowY: "auto" }}
          >
            {loading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-info" role="status">
                  <span className="visually-hidden">Loading...</span>
                </div>
              </div>
            ) : (
              <>
                {/* Due Date */}
                <div
                  className="alert mb-4"
                  style={{
                    backgroundColor:
                      details?.user_submission?.is_late
                        ? "rgba(255, 193, 7, 0.15)"               // yellow
                        : isOverdue && !hasSubmitted
                        ? "rgba(220, 53, 69, 0.1)"                // red
                        : "rgba(0, 188, 212, 0.1)",               // default cyan
                    border: `1px solid ${
                      details?.user_submission?.is_late
                        ? "#ffc107"                               // yellow border
                        : isOverdue && !hasSubmitted
                        ? "#dc3545"                               // red border
                        : "rgba(0, 188, 212, 0.5)"
                    }`,
                    borderRadius: "12px",
                  }}
                >
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <small className="text-muted d-block">Due Date</small>
                      <strong className="text-light">
                        {formatDate(details.due_date)}
                      </strong>
                    </div>

                    {/* Badge Logic */}
                    {details?.user_submission?.is_late ? (
                      <span className="badge bg-warning text-dark">⏳ Late Submission</span>
                    ) : isOverdue && !hasSubmitted ? (
                      <span className="badge bg-danger">⏰ Past Due</span>
                    ) : null}
                  </div>
                </div>

                {/* Assignment Details */}
                <div className="mb-4">
                  <h6 className="text-info fw-bold mb-2">
                    📝 Assignment Description
                  </h6>
                  <div
                    className="p-3 rounded-3 text-light"
                    style={{
                      background: "rgba(36, 46, 66, 0.6)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      boxShadow: "inset 0 0 12px rgba(0,0,0,0.2)",
                    }}
                    dangerouslySetInnerHTML={{ __html: details.details }}
                  />
                </div>

                {/* Attachment Download */}
                {details.attachment_url && (
                  <div className="mb-4">
                    <h6 className="text-info fw-bold mb-2">📎 Attachments</h6>
                    <a
                      href={details.attachment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn w-100 py-2 fw-semibold"
                      onClick={(e) => {
                        e.preventDefault();
                        handleDownloadResource(
                          details.attachment_url,
                          "assignment-file"
                        );
                      }}
                      style={{
                        background: "linear-gradient(90deg, #00bcd4, #007bff)",
                        color: "#fff",
                        border: "none",
                        borderRadius: "10px",
                      }}
                      download
                    >
                      <i className="bi bi-download me-2"></i> Download
                      Assignment
                    </a>
                  </div>
                )}

                {/* Previous Submission */}
                {hasSubmitted && details.user_submission && (
                  <div className="mb-4">
                    <h6 className="text-success fw-bold mb-3">
                      ✓ Your Submission
                    </h6>
                    <div
                      className="p-3 rounded-2"
                      style={{
                        backgroundColor: "#1f3a2f",
                        border: "1px solid #28a745",
                      }}
                    >
                      <div className="mb-2">
                        <small className="text-muted">Submitted on</small>
                        <p className="text-light mb-0">
                          {formatDate(details.user_submission.submitted_at)}
                        </p>
                      </div>
                      {details.user_submission.is_late && (
                        <span className="badge bg-warning text-dark mb-2">
                          Late Submission
                        </span>
                      )}
                      {details.user_submission.submission_file_url && (
                        <a
                          href={details.user_submission.submission_file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn btn-sm btn-success w-100 mb-2"
                          onClick={(e) => {
                            e.preventDefault();
                            handleDownloadResource(
                              details.user_submission.submission_file_url,
                              "your-submission"
                            );
                          }}
                          download
                        >
                          <i className="bi bi-download me-2"></i>
                          Download Your Submission
                        </a>
                      )}
                      {details.user_submission.submission_text && (
                        <div className="mt-2">
                          <small className="text-muted">Your Text:</small>
                          <div
                            className="text-light mt-1"
                            dangerouslySetInnerHTML={{
                              __html: details.user_submission.submission_text,
                            }}
                          />
                        </div>
                      )}
                      {details.user_submission.marks_obtained !== null && (
                        <div className="mt-3 pt-3 border-top border-secondary">
                          <h6 className="text-info">Grade</h6>
                          <p className="text-light fs-5 mb-0">
                            <strong>
                              {formatMarks(details.user_submission.marks_obtained)} /{" "}
                              {details.total_marks}
                            </strong>
                          </p>
                          {details.user_submission.feedback && (
                            <div className="mt-2">
                              <small className="text-muted">Feedback:</small>
                              <div
                                className="text-light mt-1"
                                dangerouslySetInnerHTML={{
                                  __html: details.user_submission.feedback,
                                }}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Submission Form */}
                {!hasSubmitted && (
                  <form onSubmit={handleSubmit}>
                    <h6 className="text-info fw-bold mb-3">
                      📤 Submit Your Work
                    </h6>

                    {error && (
                      <div className="alert alert-danger" role="alert">
                        {error}
                      </div>
                    )}

                    {/* File Upload */}
                    <div className="mb-3">
                      <label className="form-label text-light">
                        Upload File
                      </label>
                      <input
                        type="file"
                        className="form-control"
                        onChange={handleFileChange}
                        required
                        style={{
                          backgroundColor: "#242e42",
                          border: "1px solid #2b3550",
                          color: "#fff",
                        }}
                        accept=".pdf,.doc,.docx,.zip,.rar"
                      />
                      <small className="text-muted">
                        Max file size: 10MB. Accepted formats: PDF, DOC, DOCX,
                        ZIP, RAR
                      </small>
                      {selectedFile && (
                        <div className="mt-2">
                          <span className="badge bg-info">
                            Selected: {selectedFile.name}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Text Submission */}
                    <div className="mb-3">
                      <label className="form-label text-light">
                        Comments, URLs (Optional)
                      </label>
                      <textarea
                        className="form-control"
                        rows="5"
                        value={submissionText}
                        onChange={(e) => setSubmissionText(e.target.value)}
                        placeholder="Enter your comments, urls etc"
                        style={{
                          backgroundColor: "#242e42",
                          border: "1px solid #2b3550",
                          color: "#fff",
                        }}
                      />
                    </div>

                    {/* Submit Button */}
                    <div className="d-flex justify-content-end">
                      <button
                        type="submit"
                        className="btn btn-primary  py-2"
                        disabled={submitting}
                        style={{
                          background:
                            "linear-gradient(90deg, #007bff, #00bcd4)",
                          border: "none",
                          fontWeight: 600,
                          color: "#fff",
                          borderRadius: "4px",
                        }}
                      >
                        {submitting ? (
                          <>
                            <span
                              className="spinner-border spinner-border-sm me-2"
                              role="status"
                            ></span>
                            Submitting...
                          </>
                        ) : (
                          <>
                            <i className="bi bi-send me-2"></i>
                            Submit Assignment
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AssignmentModal;
