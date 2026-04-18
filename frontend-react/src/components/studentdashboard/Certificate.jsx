import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { useNavigate } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";

const Certificate = () => {
  const [studentCoursesData, setStudentCoursesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const handleDownloadCertificate = async (certificateFile, courseTitle) => {
    try {
      // Fetch the file (PDF or Image)
      const response = await axiosInstance.get(certificateFile, {
        responseType: "blob",
      });

      // Extract extension from URL (e.g. .pdf, .jpg, .png)
      const fileExtension = certificateFile.split(".").pop().toLowerCase();

      // Create download URL
      const url = window.URL.createObjectURL(new Blob([response.data]));

      // Create download link
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `${courseTitle.replace(/\s+/g, "_")}_certificate.${fileExtension}`
      );
      document.body.appendChild(link);

      // Trigger download
      link.click();
      link.remove();

      // Cleanup
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download failed:", error);
    }
  };

  useEffect(() => {
    const fetchCertificates = async () => {
      try {
        const response = await axiosInstance.get("/certificates/");
        setStudentCoursesData(response.data);
      } catch (error) {
        console.error("Failed to fetch certificates:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchCertificates();
  }, []);

  if (loading) {
    return (
      <div
        className="d-flex flex-column align-items-center justify-content-center"
        style={{ minHeight: "60vh" }}
      >
        <h2 className="mb-2">Loading Certificates...</h2>
      </div>
    );
  }

  if (!studentCoursesData || studentCoursesData.length === 0) {
    return (
      <>
        <Helmet>
          <title>Download Certificate - Tech With Rathan</title>
        </Helmet>
        <div
          className="d-flex flex-column align-items-center justify-content-center"
          style={{ minHeight: "30vh" }}
        >
          <h2 className="mb-2">My Certificates</h2>
          <p className="text-muted mb-3">
            You do not have any certificates at the moment. Complete a premium
            course to earn a certificate.
          </p>
          <button
            className="btn btn-primary"
            onClick={() => {
              // Navigate to courses page
              navigate("/courses");
            }}
          >
            Start Courses
          </button>
        </div>
      </>
    );
  }

  return (
    <div className="container">
      <Helmet>
        <title>Download Certificate - Tech With Rathan</title>
      </Helmet>
      <div
        className="card  shadow-sm border-1"
        style={{ backgroundColor: "transparent" }}
      >
        <div className="table-responsive">
          <div className=" mt-4 mb-4 text-center">
            <h2 className="fw-bold">My Certificates</h2>
            <p className="text-muted">
              Here are all the courses you have completed and earned
              certificates for.
            </p>
          </div>
          <table className="table table-dark-gray align-middle table-hover rounded shadow-sm">
            <thead className="">
              <tr>
                <th className="">Course</th>
                <th className="text-center">Certificate</th>
              </tr>
            </thead>
            <tbody>
              {studentCoursesData.map((course) => {
                const isCompleted = !!course.certificate_pdf;

                // Format date & time
                const issuedDate = new Date(
                  course.issued_at
                ).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                });
                const issuedTime = new Date(
                  course.issued_at
                ).toLocaleTimeString("en-US", {
                  hour: "2-digit",
                  minute: "2-digit",
                });

                return (
                  <tr key={course.id} className="align-middle">
                    <td>
                      <div className="d-flex align-items-center">
                        <div
                          style={{
                            width: "120px",
                            height: "60px",
                            overflow: "hidden",
                            borderRadius: "4px",
                          }}
                        >
                          <img
                            src={course.course_image}
                            alt={course.course_title}
                            className="img-fluid"
                            style={{
                              objectFit: "cover",
                              width: "100%",
                              height: "100%",
                            }}
                          />
                        </div>
                        <div className="ms-3">
                          <h6 className="mb-0 fw-semibold">
                            {course.course_title}
                          </h6>
                          <small className="text-muted">
                            {issuedDate} at {issuedTime}
                          </small>
                        </div>
                      </div>
                    </td>
                    <td className="text-center">
                      {isCompleted ? (
                        <button
                          onClick={() =>
                            handleDownloadCertificate(
                              course.certificate_pdf,
                              course.course_title
                            )
                          }
                          className="btn btn-success btn-sm px-4 py-2 shadow-sm"
                        >
                          <i className="bi bi-download me-2" />
                          Download
                        </button>
                      ) : (
                        <span className="text-muted">Not Available</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Certificate;
