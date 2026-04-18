import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const SingleLectureLessons = ({
  lessonIndex,
  lessonData,
  funcSetVideoSrc,
  funcSetResource,
  isActive,
  setActiveLesson,
  setLessonContent,
  course_status,
  setPremiumVideoDetect,
}) => {
  const navigate = useNavigate();
  const { slug, sectionUUID, lessonUUID } = useParams();
  const [showResources, setShowResources] = useState(false);

  //* =============== > This fucntion is for captilize the words < ===============



  useEffect(() => {
    if (
      sectionUUID === lessonData.section_uuid &&
      lessonUUID === lessonData.uuid
    ) {
      if (
        !lessonData.enable_preview &&
        (!course_status || course_status === "not enrolled")
      ) {
        setPremiumVideoDetect(true);
      } else {
        setPremiumVideoDetect(false);
      }
    }
  }, [sectionUUID, lessonUUID, lessonData, course_status]);

  const capitalizeWords = (str) => {
    return str.replace(/\b\w/g, (char) => char.toUpperCase());
  };

  //* =============== > This fucntion is for dowolod the  resoruce file < ===============
  const handleDownload = (file) => {
    const link = document.createElement("a");
    link.href = file;
    link.download = file;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div
      className={`btn-dark-soft ${
        isActive ? "bg-body-secondary" : ""
      } c_custom_design ${
        !lessonData.enable_preview &&
        (!course_status || course_status === "not enrolled")
          ? "disabled-lesson"
          : ""
      }`}
      onClick={() => {
        if (
          !lessonData.enable_preview &&
          (!course_status || course_status === "not enrolled")
        ) {
          setPremiumVideoDetect(true);
          return;
        }
        setPremiumVideoDetect(false);
        funcSetVideoSrc(lessonData.video_source);
        setActiveLesson(lessonData.uuid);
        funcSetResource(lessonData.upload_resource)
        navigate(
          `/lesson/${slug}/${lessonData.section_uuid}/${lessonData.uuid}/`,
          { replace: true }
        );
        {
          lessonData.lesson_content && lessonData.lesson_type == "Article"
            ? setLessonContent(lessonData.lesson_content)
            : setLessonContent(null);
        }
      }}
    >
      <div className="form-check w-100 ms-2 pt-2 ps-4 pb-1 text-light">
        <input
          className="form-check-input"
          type="checkbox"
          checked={lessonData.completed_status}
          readOnly
          id={`flexCheck${lessonIndex}`}
        />
        <label style={{ cursor: "pointer" }}>
          {capitalizeWords(
            `Lesson ${lessonData.global_order}: ${lessonData.lesson_title}`
          )}
        </label>

        {lessonData.video_playback_time && (
          <div className="d-flex justify-content-between">
            <p className="p-2 pt-2 pb-0 mb-1">
              <a className="btn btn-danger-soft btn-round btn-sm mb-0 me-2 position-static">
                <i className="fas fa-play me-0"></i>
              </a>
              {lessonData.video_playback_time}
            </p>
            {!lessonData.enable_preview &&
              (!course_status || course_status === "not enrolled") && (
                <div className="p-2 pt-2 pb-0 mb-1">
                  <span className="badge text-bg-orange ms-2 ms-md-0">
                    <i className="fas fa-lock fa-fw me-1" />
                    Premium
                  </span>
                </div>
              )}
          </div>
        )}
      </div>

      {/* Resources Dropdown */}
      {lessonData.upload_resource && lessonData.upload_resource.length > 0 && (
        <div className="position-relative">
          <button
            className="btn btn-outline-info"
            onClick={(e) => {
              e.stopPropagation(); // Prevent triggering lesson click
              setShowResources(!showResources);
            }}
          >
            Resources <i className="fas fa-folder"></i>
          </button>
          {showResources && (
            <div
              className="dropdown-menu show position-absolute mt-1 bg-body-secondary"
              style={{ minWidth: "200px", right: "0px" }}
            >
              {lessonData.upload_resource ? (
                <button
                  className="btn btn-info text-white m-0 py-0 dropdown-item"
                  onClick={() => handleDownload(lessonData.upload_resource)}
                >
                  <i className="fas fa-download me-2"></i>Download File
                </button>
              ) : (
                ""
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SingleLectureLessons;
