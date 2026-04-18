import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import live_circle from "../../public/assets/images/Red_circle.gif";
import JoinList from "../components/JoinList";
import useLiveClasses from "../hooks/useLiveClasses";

const LessonTabs = ({
  lessonNotes = "",
  lessonResources = [],
  discordLink = "#",
}) => {
  const [activeTab, setActiveTab] = useState("notes");
  const [visibleContent, setVisibleContent] = useState(true);
  const { liveClassData } = useLiveClasses();


  const today = new Date();
  const activeBatch = liveClassData?.batches?.find((batch) => {
  const endDate = new Date(batch.enrollment_end_date);
  return batch.active && endDate >= today;
  });



  const navigate = useNavigate();

  const tabs = [
    { id: "notes", label: "Notes", icon: "bi-journal-text" },
    { id: "resources", label: "Resources", icon: "bi-folder" },
    { id: "qa", label: "Q&A", icon: "bi-chat-dots" },
    // { id: "accessAll", label: "Access All courses", icon: "bi-box-seam" },
    { id: "liveClass", label: "Live Classes", icon: "live_circle" },
  ];
  const handleTabClick = (tabId) => {
    if (activeTab === tabId) {
      // if the same tab is clicked again, toggle visibility
      setVisibleContent((prev) => !prev);
    } else {
      // switch to new tab and make sure content is visible
      setActiveTab(tabId);
      setVisibleContent(true);
    }
  };
  // Process images in HTML content
  const processImagesInHTML = (html) => {
    if (!html) return html;

    const div = document.createElement("div");
    div.innerHTML = html;

    const images = div.querySelectorAll("img");
    images.forEach((img) => {
      img.onerror = function () {
        this.style.display = "none";
        const placeholder = document.createElement("div");
        placeholder.className = "image-placeholder text-center p-3 mb-3";
        placeholder.innerHTML = `
          <i class="bi bi-image fs-1 text-muted d-block mb-2"></i>
          <small class="text-muted">Image unavailable</small>
        `;
        this.parentNode.replaceChild(placeholder, this);
      };

      img.style.maxWidth = "100%";
      img.style.height = "auto";
      img.style.borderRadius = "8px";
      img.style.marginTop = "1rem";
      img.style.marginBottom = "1rem";
      img.loading = "lazy";

      const src = img.getAttribute("src");
      if (src && !src.startsWith("http") && !src.startsWith("data:")) {
        const baseURL = window.location.origin;
        img.src = baseURL + (src.startsWith("/") ? src : "/" + src);
      }
    });

    return div.innerHTML;
  };

  const handleDownload = async (fileUrl, fileName) => {
    try {
      const response = await fetch(fileUrl);
      const blob = await response.blob();
      const link = document.createElement("a");
      link.href = window.URL.createObjectURL(blob);
      link.download = fileName || fileUrl.split("/").pop();
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Download failed:", error);
      // Fallback: open in new tab
      window.open(fileUrl, "_blank");
    }
  };

  const getFileIcon = (fileName) => {
    const ext = fileName?.split(".").pop().toLowerCase();
    switch (ext) {
      case "pdf":
        return "bi-file-pdf text-danger";
      case "doc":
      case "docx":
        return "bi-file-word text-primary";
      case "xls":
      case "xlsx":
        return "bi-file-excel text-success";
      case "ppt":
      case "pptx":
        return "bi-file-ppt text-warning";
      case "zip":
      case "rar":
        return "bi-file-zip text-info";
      case "jpg":
      case "jpeg":
      case "png":
      case "gif":
        return "bi-file-image text-purple";
      default:
        return "bi-file-earmark text-muted";
    }
  };

  const getFileSize = (url) => {
    return "File";
  };

  const renderContent = () => {
    switch (activeTab) {
      case "notes":
        return (
          <div className="tab-content-section p-4">
            {lessonNotes && lessonNotes !== "<p>&nbsp;</p>" ? (
              <div
                className="lesson-notes text-muted"
                dangerouslySetInnerHTML={{
                  __html: processImagesInHTML(lessonNotes),
                }}
              />
            ) : (
              <div className="text-center py-5">
                <i className="bi bi-journal-text fs-1 text-muted mb-3 d-block"></i>
                <p className="text-muted">No notes available for this lesson</p>
              </div>
            )}
          </div>
        );

      case "qa":
        return (
          <div className="tab-content-section p-4 text-center">
            <div className="py-5">
              <i
                className="bi bi-discord fs-1 mb-3 d-block"
                style={{ color: "#5865F2" }}
              ></i>
              <h5 className="mb-3">Join our Discord Community</h5>
              <p className="text-muted mb-4">
                Have questions? Connect with fellow students and instructors on
                our Discord server.
              </p>
              <a
                href={discordLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary px-4 py-2"
                style={{
                  background:
                    "linear-gradient(90deg, #5865F2 0%, #4752C4 100%)",
                  border: "none",
                }}
              >
                <i className="bi bi-discord me-2"></i>
                Open Discord
              </a>
            </div>
          </div>
        );

      case "resources":
        return (
          <div className="tab-content-section p-4">
            {lessonResources && lessonResources.length > 0 ? (
              <div className="resources-list">
                {lessonResources.map((resource, index) => {
                  const fileName =
                    resource.name ||
                    resource.upload_resource?.split("/").pop() ||
                    `Resource ${index + 1}`;
                  const fileUrl = resource.upload_resource || resource.url;

                  return (
                    <div
                      key={index}
                      className="resource-item d-flex align-items-center justify-content-between p-3 mb-3 rounded"
                      style={{
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                        transition: "all 0.3s ease",
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background =
                          "rgba(255, 255, 255, 0.08)";
                        e.currentTarget.style.borderColor = "#22b5cd";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background =
                          "rgba(255, 255, 255, 0.05)";
                        e.currentTarget.style.borderColor =
                          "rgba(255, 255, 255, 0.1)";
                      }}
                    >
                      <div className="d-flex align-items-center flex-grow-1">
                        <div
                          className="resource-icon d-flex align-items-center justify-content-center me-3"
                          style={{
                            width: "45px",
                            height: "45px",
                            background: "rgba(34, 181, 205, 0.15)",
                            borderRadius: "8px",
                          }}
                        >
                          <i className={`${getFileIcon(fileName)} fs-4`}></i>
                        </div>
                        <div className="resource-info">
                          <h6 className="mb-0 text-white fw-semibold">
                            {fileName}
                          </h6>
                          <small className="text-muted">
                            {resource.description || getFileSize(fileUrl)}
                          </small>
                        </div>
                      </div>
                      <button
                        className="btn btn-sm px-3 py-2"
                        style={{
                          background:
                            "linear-gradient(90deg, #22b5cd 0%, #1a9fb4 100%)",
                          border: "none",
                          color: "white",
                          fontWeight: "500",
                          transition: "transform 0.2s ease",
                        }}
                        onClick={() => handleDownload(fileUrl, fileName)}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.transform = "scale(1.05)";
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.transform = "scale(1)";
                        }}
                      >
                        <i className="bi bi-download me-2"></i>
                        Download
                      </button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-5">
                <i className="bi bi-folder fs-1 text-muted mb-3 d-block"></i>
                <p className="text-muted">
                  No resources available for this lesson.
                </p>
              </div>
            )}
          </div>
        );
      case "liveClass":
        return (
          // <div className="tab-content-section p-5 text-center">
          //   <i className="bi bi-box-seam fs-1 text-info mb-3 d-block"></i>
          //   <h4 className="fw-semibold mb-3">
          //     I hope you're enjoying this course!
          //   </h4>
          //   <p className="text-muted mb-4">
          //     If you want to access our full collection of premium courses,
          //     click below to join and continue learning with us.
          //   </p>
          //   <button
          //     href="https://techwithrathan.com/all-courses" // replace with your real URL
          //     target="_blank"
          //     // rel="noopener noreferrer"
          //     className="btn btn-lg px-5 py-3"
          //     style={{
          //       background: "linear-gradient(90deg, #22b5cd 0%, #1a9fb4 100%)",
          //       color: "white",
          //       border: "none",
          //       fontWeight: "600",
          //       borderRadius: "8px",
          //     }}
          //     onClick={() =>
          //       navigate("/subscribe", {
          //         state: { scrollTo: "subscribeplans" },
          //       })
          //     }
          //   >
          //     JOIN TECH WITH RATHAN
          //   </button>
          // </div>
          <div className="tab-content-section p-5">
            <JoinList />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="lesson-tabs-container text-white rounded">
      {/* Tabs header */}
      <div
        className="tabs-header d-flex flex-wrap flex-md-nowrap border-bottom border-secondary overflow-auto"
        style={{ scrollbarWidth: "none", WebkitOverflowScrolling: "touch" }}
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => handleTabClick(tab.id)}
            className={`tab-button flex-fill py-3 px-3 bg-transparent border-0 text-center position-relative ${
              activeTab === tab.id ? "active text-white" : "text-muted"
            }`}
            style={{
              flex: "1 0 auto",
              fontSize: "0.9rem",
              minWidth: "120px",
              fontWeight: activeTab === tab.id ? "600" : "400",
              transition: "all 0.3s ease",
            }}
          >
            {tab.icon === "live_circle" ? (
              <img
                src={live_circle}
                alt={tab.label}
                style={{ width: "20px", height: "20px", marginRight: "8px" }}
              />
            ) : (
              <i className={`${tab.icon} me-1 me-sm-2`}></i>
            )}
            {tab.label}
            {activeTab === tab.id && visibleContent && (
              <div
                className="position-absolute bottom-0 start-0 w-100"
                style={{
                  height: "3px",
                  background:
                    "linear-gradient(90deg, #22b5cd 0%, #1a9fb4 100%)",
                }}
              ></div>
            )}
          </button>
        ))}
      </div>
      {/* Tab content */}
      {visibleContent && (
        <div
          className="tabs-content"
          style={{
            overflowX: "hidden",
            overflowY: "auto",
            maxHeight: "70vh",
            scrollBehavior: "smooth",
          }}
        >
          {renderContent()}
        </div>
      )}
    </div>
  );
};

export default LessonTabs;
