import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

const CourseCurriculum = ({
  sections,
  setSelectedPreviewVideo,
  setselectedPreviewVideoLessonName,
}) => {
  const navigate = useNavigate();
  const { slug } = useParams();

  // Track which section is currently open
  const [openSectionId, setOpenSectionId] = useState(
    sections?.[0]?.id || null
  );

  const toggleSection = (sectionId) => {
    setOpenSectionId((prevId) => (prevId === sectionId ? null : sectionId));
  };

  const handleLessonClick = (sectionuId, lessonuId) => {
    navigate(`/lesson/${slug}/${sectionuId}/${lessonuId}/`);
  };

  return (
    <div id="course-curriculum" className="pt-5">
      <div className="d-flex justify-content-between">
        <h5>Course Curriculum</h5>
      </div>

      <div className="accordion accordion-icon accordion-bg-light" id="accordionExample2">
        {sections &&
          sections.map((section) => (
            <div key={section.id} className="accordion-item mb-3">
              <h6
                className="accordion-header font-base"
                id={`heading-${section.id}`}
              >
                <button
                  className={`accordion-button fw-bold rounded d-sm-flex d-inline-block ${
                    openSectionId === section.id ? "" : "collapsed"
                  }`}
                  type="button"
                  onClick={() => toggleSection(section.id)}
                >
                  {section.title}{" "}
                  <span className="small ms-0 ms-sm-2">
                    ({section.lessons?.length || 0} Lectures)
                  </span>
                </button>
              </h6>

              {openSectionId === section.id && (
                <div className="accordion-body mt-3">
                  {section.lessons &&
                    section.lessons.map((lesson, lessonIndex) => (
                      <div key={lesson.id}>
                        <div className="d-flex justify-content-between align-items-center">
                          <div className="position-relative d-flex align-items-center">
                            <button
                              onClick={() =>
                                handleLessonClick(section.uuid, lesson.uuid)
                              }
                              className="btn btn-danger-soft btn-round btn-sm mb-0"
                            >
                              <i className="fas fa-play me-0" />
                            </button>

                            <div className="row g-sm-0 align-items-center">
                              <div className="col-sm-6">
                                <span className="d-inline-block text-truncate ms-2 mb-0 h6 fw-light w-100px w-md-400px">
                                  {lesson.lesson_title}
                                </span>
                              </div>
                            </div>

                            <div>
                              {!lesson.enable_preview ? (
                                <span
                                  className="badge text-bg-orange ms-2 ms-md-0"
                                  style={{ cursor: "pointer" }}
                                  onClick={() =>
                                    navigate(
                                      `/lesson/${slug}/${section.uuid}/${lesson.uuid}`
                                    )
                                  }
                                >
                                  <i className="fas fa-lock fa-fw me-1" />
                                  Premium
                                </span>
                              ) : (
                                <span
                                  className="badge text-bg-success ms-2 ms-md-0"
                                  style={{ cursor: "pointer" }}
                                  onClick={() => {
                                    setSelectedPreviewVideo(lesson.video_source);
                                    setselectedPreviewVideoLessonName(
                                      lesson.lesson_title
                                    );
                                  }}
                                  data-bs-toggle="modal"
                                  data-bs-target="#lessonPreviewModal"
                                >
                                  <i className="fas fa-eye fa-fw me-1" />
                                  Free Preview
                                </span>
                              )}
                            </div>
                          </div>

                          <p className="mb-0 d-inline-block text-truncate w-70px w-sm-60px">
                            {lesson.video_playback_time}
                          </p>
                        </div>
                        {lessonIndex < section.lessons.length - 1 && <hr />}
                      </div>
                    ))}
                </div>
              )}
            </div>
          ))}
      </div>
    </div>
  );
};

export default CourseCurriculum;
