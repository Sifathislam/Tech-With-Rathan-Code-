
import { useCallback, useEffect, useRef, useState } from "react";
import { Dropdown } from "react-bootstrap";
import { Helmet } from "react-helmet";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import axiosInstance from "../../axiosInstance";
import spinner from "../../public/assets/images/loading-spinner-new.gif";
import "../assets/vendor/plyr/plyr.css";
import "../assets/vendor/plyr/plyr.js";
import LessonContent from "../components/lesson/LessonContent.jsx";
import LessonLecture from "../components/lesson/LessonLecture.jsx";
import LessonVideoPlayer from "../components/lesson/LessonVideoPlayer.jsx";
import LessonTabs from "./LessonTabs.jsx";
const Lesson = () => {
  {
    /*========= Important variables and states ==========   */
  }
  const [searchParams] = useSearchParams();
  const [activeLesson, setActiveLesson] = useState(null);
  const [Loading, setLoading] = useState(true);
  const lessonIdRef = useRef(null);
  const { slug, sectionUUID, lessonUUID } = useParams();
  const [courseData, setCourseData] = useState([]);
  const [courseMainData, setCourseMainData] = useState(null);
  const [videoSource, setVideoSource] = useState(null);
  const [lessonContent, setLessonContent] = useState("");
  const [premiumVideoDetect, setPremiumVideoDetect] = useState(false);
  const [allLessonsCompleted, setAllLessonsCompleted] = useState(false);
  const [certificateLoading, setCertificateLoading] = useState(false);
  const [certificateData, setCertificateData] = useState(null);
  const [lessonConetentTitle, setLessonConetentTitle] = useState("");
  const [lessonUploadedResouce, setLessonUploadedResouce] = useState("");

  const navigate = useNavigate();
  const modalRef = useRef(null);

  const createCertificate = async (courseId) => {
    setCertificateLoading(true);
    try {
      const response = await axiosInstance.post("/create/certificates/", {
        course: courseId,
      });
      setCertificateData(response.data);
    } catch (error) {
      console.error("Failed to create certificate:", error);
    } finally {
      setCertificateLoading(false);
    }
  };

  useEffect(() => {
    const fetchCourseData = async () => {
      try {
        const response = await axiosInstance
          .get(`/courses/${slug}/`)
          .then((response) => {
            const data = response.data;
            setCourseMainData(data);
            setCourseData(data.sections);

            let initialLesson = null;
            const params = new URLSearchParams(window.location.search);
            const urlLessonUUID = lessonUUID;

            // Check if there's a lessonUUID in the URL
            if (urlLessonUUID) {
              // Manually search through the fetched data
              for (const section of data.sections) {
                initialLesson = section.lessons.find(
                  (l) => l.uuid === urlLessonUUID
                );
                if (initialLesson) break;
              }
            } else {
              // Default to first lesson
              if (data.sections[0]?.lessons[0]) {
                initialLesson = data.sections[0].lessons[0];
              }
            }

            if (initialLesson) {
              setVideoSource(initialLesson.video_source || null);
              setLessonContent(initialLesson.lesson_content || "");
              setLessonConetentTitle(initialLesson.lesson_title || "");
              setActiveLesson(initialLesson.uuid);
              setLessonUploadedResouce(initialLesson.upload_resource);
              lessonIdRef.current = initialLesson.uuid;
            }

            setLoading(false);
          });
      } catch (error) {
        setLoading(false);
      }
    };
    fetchCourseData();
  }, [slug]);

  useEffect(() => {
    if (allLessonsCompleted && modalRef.current) {
      // Bootstrap 5: show modal using JS API
      const modal = new window.bootstrap.Modal(modalRef.current);
      modal.show();
    }
  }, [allLessonsCompleted]);


  const handleSetActiveLesson = (lessonId) => {
    setActiveLesson(lessonId);
    lessonIdRef.current = lessonId;
  };

  {
    /*========= Section For chnage the urls accoridng the video ==========   */
  }
  const findLessonByUUID = useCallback(
    (uuid) => {
      for (let section of courseData) {
        for (let lesson of section.lessons) {
          if (lesson.uuid === uuid) {
            return lesson;
          }
        }
      }
      return null;
    },
    [courseData]
  );

  useEffect(() => {
    const lesson = findLessonByUUID(lessonUUID);
    if (lesson) {
      setVideoSource(lesson.video_source || null);
      setLessonContent(lesson.lesson_content || "");
      setLessonConetentTitle(lesson.lesson_title || "");
      setActiveLesson(lesson.uuid);
      setLessonUploadedResouce(lesson.upload_resource);

      lessonIdRef.current = lesson.uuid;
    }
  }, [lessonUUID, courseData, findLessonByUUID]); // Add courseData to dependencies


const playNextVideoLesson = (currentLessonUUID) => {
  let nextLesson = null;

  outerLoop: for (let i = 0; i < courseData.length; i++) {
    const section = courseData[i];
    for (let j = 0; j < section.lessons.length; j++) {
      const lesson = section.lessons[j];

      if (lesson.uuid === currentLessonUUID) {
        // Find the next lesson (any type)
        for (let k = i; k < courseData.length; k++) {
          const nextSection = courseData[k];
          const startIndex = k === i ? j + 1 : 0;

          for (let m = startIndex; m < nextSection.lessons.length; m++) {
            nextLesson = nextSection.lessons[m];
            break outerLoop;
          }
        }
      }
    }
  }

  if (nextLesson) {
    if (nextLesson.lesson_type === "Article") {
      // Navigate to article page instead of playing video
      navigate(`/lesson/${slug}/${sectionUUID}/${nextLesson.uuid}`);
    } else {
      // Play video lesson
      setVideoSource(nextLesson.video_source || null);
      setLessonContent(nextLesson.lesson_content || "");
      setLessonConetentTitle(nextLesson.lesson_title || "");
      setLessonUploadedResouce(nextLesson.upload_resource || "");
      setActiveLesson(nextLesson.uuid);
      lessonIdRef.current = nextLesson.uuid;
    }
  } else {
    console.log("No next lesson available.");
  }
};

const handleLessonCompletion = async (lessonUUID) => {
  try {
    await axiosInstance.post("complete-lesson/", { lesson_uuid: lessonUUID });

    let completedLessonType = null;
    let isNewCompletion = false;

    // First, find the lesson type BEFORE updating state
    for (const section of courseData) {
      const lesson = section.lessons.find((l) => l.uuid === lessonUUID);
      if (lesson) {
        completedLessonType = lesson.lesson_type;
        isNewCompletion = !lesson.completed_status;
        break;
      }
    }

    // Update courseData
    setCourseData((prevSections) => {
      let totalLessons = 0;
      let completedLessons = 0;

      const updatedSections = prevSections.map((section) => {
        totalLessons += section.lessons.length;

        const updatedLessons = section.lessons.map((lesson) => {
          if (lesson.uuid === lessonUUID) {
            return { ...lesson, completed_status: true };
          }
          return lesson;
        });

        completedLessons += updatedLessons.filter(
          (l) => l.completed_status
        ).length;

        return {
          ...section,
          lessons: updatedLessons,
          completed_lessons: updatedLessons.filter((l) => l.completed_status)
            .length,
        };
      });

      // Trigger certificate creation if all lessons completed
      if (isNewCompletion && totalLessons === completedLessons) {
        if (courseMainData?.id && courseMainData?.course_type === "paid") {
          createCertificate(courseMainData.id);
        }
        setAllLessonsCompleted(true);
      }
      // Update completed count
      if (isNewCompletion) {
        setCourseMainData((prev) => ({
          ...prev,
          completed_total_lessons: prev.completed_total_lessons + 1,
        }));
      }

      return updatedSections;
    });

    // Only auto-play next video if current lesson is a Video (NOT an Article)
    if (completedLessonType === "Video") {
      setTimeout(() => {
        playNextVideoLesson(lessonUUID);
      }, 500);
    }
    // If it's an Article, do nothing - stay on the article
    
  } catch (error) {
    console.error("Completion failed:", error);
  }
};
  {
    /*========= Start Section of Main Return JSX ==========   */
  }
  if (Loading) {
    return (
      <div className="loading-screen">
        <img src={spinner} alt="Loading..." />
      </div>
    );
  }
  // utils/downloadCertificate.js
  const downloadCertificate = async (certificateUrl, courseTitle) => {
    try {
      const fileExtension = certificateUrl.split(".").pop(); // get extension
      const fileName = `${courseTitle.replace(
        /\s+/g,
        "_"
      )}_certificate.${fileExtension}`;

      const response = await fetch(certificateUrl);
      const blob = await response.blob();

      const link = document.createElement("a");
      link.href = window.URL.createObjectURL(blob);
      link.download = fileName;
      link.click();
      window.URL.revokeObjectURL(link.href);
    } catch (error) {
      console.error("Failed to download certificate:", error);
    }
  };
  // console.log("title", `${lessonConetentTitle} - Tech With Rathan`);

  return (
    <>
      <Helmet>
        <title>
          {lessonConetentTitle
            ? `${lessonConetentTitle} - Tech With Rathan`
            : "Lesson - Tech With Rathan"}
        </title>
      </Helmet>

      <div>
        {/*=========  Start Section of the Header and Title Part of the Course  ==========   */}
        <div className="p-2">
          <div className="container-fluid">
            <header className="d-flex align-items-center justify-content-between w-100 flex-wrap">
              {/* Logo Section */}
              <div className="d-flex align-items-center">
                <Link to="/dashboard/" className="navbar-brand">
                  <img
                    className="light-mode-item navbar-brand-item"
                    src="/assets/images/tech-with-rathan-yellow.svg"
                    alt="logo"
                    width={120}
                    height={60}
                  />
                  <img
                    className="dark-mode-item navbar-brand-item"
                    src="/assets/images/tech-with-rathan-yellow.svg"
                    alt="logo"
                    width={120}
                    height={60}
                  />
                </Link>

                {/* Divider */}
                <span className="mx-2 fs-4 d-none d-md-inline">|</span>

                {/* Course Title */}
                <div className="fs-6 text-white d-none d-md-inline">
                  {courseMainData && courseMainData.title
                    ? courseMainData.title
                    : ""}
                </div>
              </div>

              {/* Progress Section */}
            <div className="d-flex align-items-center gap-3">
                <ul className="navbar-nav d-flex flex-row align-items-center gap-2 mb-0">
                   {/* WhatsApp */}
                  <li className="nav-item">
                    <Link
                      to="https://whatsapp.com/channel/0029VbBCKkJ7T8bbFUOaXJ03"
                      target="_blank"
                      className="nav-link qa-btn d-flex align-items-center qa-link px-0"
                    >
                      <img
                        className="qa-image"
                        src="/assets/images/whatsapp-logo-whatsapp-icon-whatsapp-transparent-free-png.webp"
                        width={50}
                        height={50}
                        style={{width:"60px"}}

                      />
                    </Link>
                  </li>
                  {/* Discord */}
                  <li className="nav-item">
                    <Link
                      to="https://discord.gg/EZE8dKGK26"
                      target="_blank"
                      className="nav-link qa-btn d-flex align-items-center qa-link"
                    >
                      <img
                        className="qa-image"
                        src="/assets/images/discord-logo-discord-icon-transparent-free-png.png"
                        width={26}
                        height={26}
                      />
                      <span className="d-none d-md-inline ms-1 qa-span">Q&A</span>
                    </Link>
                  </li>
                </ul>

                {/* Progress Section */}

                <Dropdown>
                  <Dropdown.Toggle
                    as="div"
                    className="d-flex align-items-center bg-transparent border-0"
                  >
                    <span
                      className="d-inline-flex align-items-center justify-content-center fs-6"
                      style={{
                        width: "32px",
                        height: "32px",
                        cursor: "pointer",
                        position: "relative",
                      }}
                    >
                      {/* Circular Progress Background */}
                      <svg
                        width="32"
                        height="32"
                        viewBox="0 0 32 32"
                        style={{
                          position: "absolute",
                          top: 0,
                          left: 0,
                          transform: "rotate(-90deg)",
                        }}
                      >
                        {/* Track circle */}
                        <circle
                          cx="16"
                          cy="16"
                          r="14"
                          fill="none"
                          stroke="#595c73"
                          strokeWidth="2"
                        />
                        {/* Progress circle */}
                        <circle
                          cx="16"
                          cy="16"
                          r="14"
                          fill="none"
                          stroke="#22b5cd" // Progress color
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeDasharray={2 * Math.PI * 14}
                          strokeDashoffset={
                            2 *
                            Math.PI *
                            14 *
                            (1 -
                              (courseMainData?.completed_total_lessons || 0) /
                                (courseMainData?.total_lessons || 1))
                          }
                        />
                      </svg>
                      <i
                        className="bi bi-trophy"
                        style={{
                          fontWeight: "bold",
                          color: "#595c73",
                          position: "relative",
                          zIndex: 1,
                        }}
                      ></i>
                    </span>
                    <span
                      className="fs-6 fw-light mb-0 ms-2 d-none d-sm-inline"
                      style={{ cursor: "pointer" }}
                    >
                      Your Progress
                    </span>
                  </Dropdown.Toggle>
                  <Dropdown.Menu
                    className="py-4 px-3 mt-2 shadow-lg border-dark"
                    style={{ minWidth: "270px" }}
                  >
                    <strong>
                      {courseMainData?.completed_total_lessons} of{" "}
                      {courseMainData?.total_lessons} complete.
                    </strong>
                    <p className="mb-0 text-muted">
                      Finish course to get your certificate
                    </p>
                  </Dropdown.Menu>
                </Dropdown>
              </div>
            </header>
          </div>
        </div>

        <hr className="m-0 p-0" />

        {/*=========  Start Section of the Video and Content Part of the lesson  ==========   */}
        <>
          <div className="container-fluid">
            {/*========= Start Section of Video and Content ==========*/}
            <div className="row">
              {/*========= Lesson content Section ==========*/}
              <div className="col-lg-8 col-md-12 col-xs-12 col-sm-12 p-0">
                {!videoSource && lessonContent ? (
                  <LessonContent
                    lessonContent={lessonContent}
                    onComplete={handleLessonCompletion}
                    lessonUUID={activeLesson}
                    premiumVideoDetect={premiumVideoDetect}
                  />
                ) : (
                  <LessonVideoPlayer
                    videoSource={videoSource}
                    lessonIdRef={lessonIdRef}
                    onLessonComplete={handleLessonCompletion}
                    premiumVideoDetect={premiumVideoDetect}
                    allLessonsCompleted={allLessonsCompleted}
                  />
                )}

                <div>
                  <div>
                  
                    <LessonTabs
                      lessonNotes={lessonContent}
                      lessonResources={
                        lessonUploadedResouce
                          ? [
                              {
                                upload_resource: lessonUploadedResouce,
                                name: "Lesson Resource",
                                description: "Course materials",
                              },
                            ]
                          : null
                      }
                      discordLink="https://discord.com/invite/EZE8dKGK26"
                    />
                  </div>
                </div>
              </div>
              {/*========= Sidebar Content Section ==========*/}
              <div className="col-lg-4 col-md-12 col-xs-12 col-sm-12 mx-lg-0 px-4 px-lg-0">
                <div className="course-lesson-content-sidebar">
                  <div className="ps-3 ms-1 my-3 position-relative">
                    <span
                      className="text-white fw-bolder d-inline-block"
                      style={{
                        fontSize: "1.16rem",
                        lineHeight: "1.2",
                        letterSpacing: "0",
                        position: "relative",
                      }}
                    >
                      Course content
                    </span>
                    <div className="custom-underline"></div>
                    {/* <h2 className="fs-5">Ai asstent</h2> */}
                  </div>
                  <hr className="p-0 m-0" />
                  <div
                    className="course-lesson-accordion"
                    id="accordionPanelsStayOpenExample"
                  >
                    {courseData && courseData.length > 0 ? (
                      courseData.map((singleData, index) => (
                        <LessonLecture
                          key={index}
                          lecture_index={index}
                          data={singleData}
                          funcSetVideoSrc={setVideoSource}
                          funcSetResource={setLessonUploadedResouce}
                          activeLesson={activeLesson}
                          handleSetActiveLesson={handleSetActiveLesson}
                          funcSetLessonContent={setLessonContent}
                          status={courseMainData.course_status}
                          setPremiumVideoDetect={setPremiumVideoDetect}
                        />
                      ))
                    ) : (
                      <div className="course-lesson-loading-container">
                        <img
                          src={spinner}
                          alt="Loading..."
                          className="course-lesson-spinner"
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
            {/*========= End Section of Video and Content ==========*/}
          </div>
        </>
        {/*========= End Section of the Video and Content Part of the lesson  ==========   */}
      </div>

      {allLessonsCompleted && (
        <div
          className="modal fade"
          ref={modalRef}
          tabIndex="-1"
          aria-labelledby="completionModalLabel"
          aria-hidden="true"
        >
          <div className="modal-dialog modal-dialog-centered modal-lg">
            <div className="modal-content border-0 shadow-xl rounded-5 overflow-hidden">
              {/* Header */}
              <div
                className="modal-header justify-content-center p-4"
                style={{
                  background:
                    "linear-gradient(135deg, #22b5cd 0%, #1a9fb4 100%)",
                  borderBottom: "none",
                }}
              >
                <div className="text-center w-100">
                  <i
                    className="bi bi-trophy-fill fs-1 text-warning mb-2"
                    style={{ textShadow: "0 0 8px rgba(0,0,0,0.3)" }}
                  ></i>
                  <h5
                    className="modal-title fs-3 fw-bold text-white"
                    id="completionModalLabel"
                  >
                    🎉 Congratulations!
                  </h5>
                  <p className="text-white fw-light mb-0">
                    You’ve successfully completed the course
                  </p>
                </div>
                <button
                  type="button"
                  className="btn-close btn-close-white position-absolute top-0 end-0 m-3"
                  data-bs-dismiss="modal"
                  aria-label="Close"
                  disabled={certificateLoading} //disable when loading
                ></button>
              </div>

              {/* Body */}
              <div className="modal-body text-center p-5 bg-light">
                <p className="fs-6 text-muted mb-4">
                  {courseMainData?.course_type === "paid"
                    ? "You can now download your certificate or return to your dashboard."
                    : "Return to your dashboard to continue learning more courses."}
                </p>

                <div className="d-flex justify-content-center gap-3 flex-wrap">
                  {courseMainData?.course_type === "paid" && (
                    <button
                      className="btn btn-success btn-lg shadow-sm d-flex align-items-center"
                      style={{
                        background:
                          "linear-gradient(90deg, #22b5cd 0%, #1a9fb4 100%)",
                        border: "none",
                      }}
                      onClick={() =>
                        downloadCertificate(
                          certificateData.certificate_url,
                          courseMainData.title
                        )
                      }
                      disabled={certificateLoading} // disable while loading
                    >
                      {certificateLoading && (
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          role="status"
                          aria-hidden="true"
                        ></span>
                      )}
                      <i className="bi bi-download me-2"></i> Download
                      Certificate
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-lg shadow-sm"
                    onClick={() => navigate("/dashboard")}
                    data-bs-dismiss="modal"
                    disabled={certificateLoading} // disable when loading
                  >
                    <i className="bi bi-house-door me-2"></i> Go to Dashboard
                  </button>
                </div>
              </div>

              {/* Footer */}
              <div className="modal-footer justify-content-center bg-light border-0 pb-4">
                <small className="text-muted">
                  Keep learning and growing with Tech With Rathan! 🚀
                </small>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* {allLessonsCompleted &&
        document.getElementById("completionModal")?.classList.add("show")} */}
    </>
  );
};

export default Lesson;
