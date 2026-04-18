import { useEffect, useState } from "react";
import SingleLectureLessons from "./SingleLectureLessons";

const LessonLecture = ({
  lecture_index,
  data,
  funcSetVideoSrc,
  funcSetResource,
  handleSetActiveLesson,
  activeLesson,
  funcSetLessonContent,
  status,
  setPremiumVideoDetect,
}) => {
  // Initially open the section if it contains the active lesson
  const [isOpen, setIsOpen] = useState(
    data.lessons.some((lesson) => lesson.uuid === activeLesson)
  );

  // Update open/close when activeLesson changes
  useEffect(() => {
    const shouldBeOpen = data.lessons.some(
      (lesson) => lesson.uuid === activeLesson
    );
    setIsOpen(shouldBeOpen);
  }, [activeLesson, data.lessons]);

  // Custom toggle (replaces Bootstrap's JS)
  const toggleAccordion = () => setIsOpen((prev) => !prev);

  return (
    <div className="accordion-item pe-2" key={lecture_index}>
      <button
        onClick={toggleAccordion}
        className={`accordion-button ${isOpen ? "" : "collapsed"}`}
        type="button"
        aria-expanded={isOpen}
        aria-controls={`panel-${lecture_index}`}
      >
        <div
          className="accordion-header lecture-section"
          id={`heading-${lecture_index}`}
        >
          <h2 className="fs-6">
            Section {lecture_index + 1}: {data.title}
          </h2>
          <span>
            {data.completed_lessons}/{data.total_lessons}
          </span>{" "}
          |<span>{data.total_section_video_playback}</span>
        </div>
        <div>
          <span className="d-inline pe-2 mt-n2" onClick={toggleAccordion}>
            {isOpen ? (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                style={{ marginBottom: 40 }}
              >
                <path
                  d="M4 16L12 8L20 16"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            ) : (
              <svg
                width="17"
                height="17"
                viewBox="0 0 24 24"
                fill="none"
                style={{ marginBottom: 40 }}
              >
                <path
                  d="M4 8L12 16L20 8"
                  stroke="white"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </span>
        </div>
      </button>

      <hr className="m-0 p-0" />

      {/* Custom collapse logic */}
      <div
        id={`panel-${lecture_index}`}
        className={`accordion-collapse ${isOpen ? "show" : "collapse"} bg-dark`}
        aria-labelledby={`heading-${lecture_index}`}
      >
        <div className="accordion-body p-0">
          {data.lessons.map((single_lesson, index) => (
            <SingleLectureLessons
              key={index}
              lessonIndex={single_lesson.id}
              lessonData={single_lesson}
              funcSetVideoSrc={funcSetVideoSrc}
              funcSetResource={funcSetResource}
              isActive={activeLesson === single_lesson.uuid}
              setActiveLesson={() => handleSetActiveLesson(single_lesson.uuid)}
              setLessonContent={funcSetLessonContent}
              course_status={status}
              setPremiumVideoDetect={setPremiumVideoDetect}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default LessonLecture;
