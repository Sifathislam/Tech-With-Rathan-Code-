import { useEffect, useRef, useState } from "react";
import { Col, Container, Row } from "react-bootstrap";
import apiDevelopment from "../../public/assets/course_image/api-development.webp";
import buildPractical from "../../public/assets/course_image/django-blog-course.webp";
import pythonBasic from "../../public/assets/course_image/python-django-basic.png";
import learnPython from "../../public/assets/course_image/python-for-beginners-yt.webp";
import "../../public/assets/css/roadmap.css";
import rocket from "../../public/assets/images/rocket.png";

import { useNavigate } from "react-router-dom";
import boringStuff from "../../public/assets/course_image/boring-stuff.jpg";
import djangoEcomerce from "../../public/assets/course_image/django-ecommerce-course.webp";
import foodOnline from "../../public/assets/course_image/foodonline-cover_1.webp";
import prediction from "../../public/assets/course_image/stock-prediction-portal-.webp";
import graduation from "../../public/assets/images/Graduate.png";
import { Helmet } from "react-helmet";
import SEO from "../components/SEO";

const roadmapData = [
  {
    left: {
      type: "card",
      image: learnPython,
      courseLinK: "learn-python-programming-fast-with-assignments",
      title:
        "Learn Python Programming Fast - With Assignments | Learn Python Fundamentals",
      level: "For Beginners",
      description:
        "Beginner-friendly Python course with hands-on assignments and AI-powered support to quickly master core concepts.",
    },
    right: {
      type: "text",
      content: "1–2 weeks if you are new | 2 hours a day",
      bio: "Skip this phase if you already know Python programming.",
    },
  },
  {
    left: {
      type: "text",
      content: "2 weeks, with practice | 2 hours a day",
      bio: "Skip to the next phase if you already have a basic knowledge of Django Web Framework.",
    },
    right: {
      type: "card",
      image: pythonBasic,
      courseLinK: "python-django-basics-develop-2-practical-projects",
      title: "Python Django Basics | Develop 2 Practical Projects",
      level: "For Beginners",
      description:
        "Learn Django fundamentals by building real projects (Employee Directory, To-Do app) and master CRUD, MVC, and ORM.",
    },
  },
  {
    left: {
      type: "card",
      image: apiDevelopment,
      courseLinK: "api-development-with-django-rest-framework",
      title: "API Development with Django REST Framework",
      level: "For Beginners",
      description:
        "Build robust and scalable APIs from scratch using Django REST Framework. Perfect for anyone with basic Python and Django knowledge.",
    },
    right: {
      type: "text",
      content: "3 weeks, with practice | 3 hours a day.",
      bio: "Skip to the next phase if you want to focus on logic building for now — you can always come back to this later.",
    },
  },
  {
    left: {
      type: "text",
      content: "4 weeks, with practice & debugging | 3 hours a day",
      bio: "If you already have basic Django knowledge, you can skip the first 4 hours of this course.",
    },
    right: {
      type: "card",
      image: buildPractical,
      courseLinK:
        "build-3-practical-python-django-projects-a-complete-blog-application",
      title:
        "Build 3 Practical Python Django Projects: A Complete Blog Application",
      level: "For mastering Django framework & logic building",
      description:
        "Build real-world Django projects, master CRUD & ORM, and gain hands-on web development experience.",
    },
  },
  {
    left: {
      type: "card",
      image: djangoEcomerce,
      courseLinK:
        "python-django-ecommerce-advanced-django-web-application-from-basics",
      title: "Python Django Ecommerce | Advanced Django Web App From Basic",
      level: "For mastering Django framework & logic building",
      description:
        "Project-based course to build a full-featured eCommerce site, implement advanced functionalities, and deploy on AWS.",
    },
    right: {
      type: "text",
      content: "6 weeks, with practice & debugging | 3 hours a day",
      bio: "By the time you complete this course, you’ll already be thinking like a software developer.",
    },
  },
  {
    left: {
      type: "text",
      content: "8 weeks, with practice & debugging | 3.5 hours a day",
      bio: "By the end of this course, you’ll have the depth of knowledge to handle complex, real-world Django projects.",
    },
    right: {
      type: "card",
      image: foodOnline,
      courseLinK: "django-in-real-life-build-complex-restaurant-platform",
      title: "Django In Real Life - Build Complex Restaurant Platform",
      level: "For mastering Django framework & logic building",
      description:
        "Learn Django ORM, implement authentication & authorization, ensure data security, and optimize performance for scalable applications.",
    },
  },
  {
    left: {
      type: "card",
      image: boringStuff,
      courseLinK: "automate-the-boring-stuff-with-python-django",
      title: "Automate the Boring Stuff with Django",
      level: "To build complex software tools",
      description:
        "Hands-on course to automate tasks, build six practical tools, and master web scraping, email systems, and stock analysis.",
    },
    right: {
      type: "text",
      content: "4 weeks, with practice & debugging | 3 hours a day",
      bio: "Not urgent, but highly recommended if you want a stronger GitHub presence.",
    },
  },
  {
    left: {
      type: "text",
      content: "4 weeks, with practice & debugging | 3 hours a day",
      bio: "For those who want to go the full-stack + machine learning route — combine Django, React, and ML into a real project.",
    },
    right: {
      type: "card",
      image: prediction,
      courseLinK: "stock-prediction-portal-django-react-machine-learning",
      title:
        "Build a Stock Prediction Portal – Django, React & Machine Learning",
      level: "To go the machine learning way",
      description:
        "Full-stack course to build a stock prediction portal using Django REST, React.js, and LSTM-based ML, including API development and data analysis.",
    },
  },
];

const Roadmap = () => {
  const itemsRef = useRef([]);
  const [scrollProgress, setScrollProgress] = useState(0);
  const containerRef = useRef(null);
  const progressRef = useRef(null);
  const [scrollDirection, setScrollDirection] = useState("down");
  const navigate = useNavigate();

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const updateScrollDir = () => {
      const scrollY = window.scrollY;
      if (scrollY > lastScrollY) {
        setScrollDirection("down"); // scrolling down
      } else if (scrollY < lastScrollY) {
        setScrollDirection("up"); // scrolling up
      }
      lastScrollY = scrollY > 0 ? scrollY : 0;
    };

    window.addEventListener("scroll", updateScrollDir);
    return () => window.removeEventListener("scroll", updateScrollDir);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      itemsRef.current.forEach((el) => {
        if (!el) return;

        // If element already shown, skip
        if (el.classList.contains("show")) return;

        const rect = el.getBoundingClientRect();
        const windowHeight = window.innerHeight;

        const topOffset = 150;
        const bottomOffset = 150;

        // Animate only when scrolling down and element enters viewport
        if (
          rect.top <= windowHeight - bottomOffset &&
          rect.bottom >= topOffset
        ) {
          el.classList.add("show");
        }
      });
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll(); // initial check

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current || !progressRef.current) return;

      const container = containerRef.current;
      const containerTop = container.offsetTop;
      const containerHeight = container.offsetHeight;
      const scrollTop = window.scrollY;
      const windowHeight = window.innerHeight;

      const startPoint = containerTop - windowHeight * 0.5;
      const endPoint = containerTop + containerHeight - windowHeight * 0.5;

      let progress = 0;
      if (scrollTop > startPoint) {
        progress = Math.min(
          (scrollTop - startPoint) / (endPoint - startPoint),
          1
        );
      }

      setScrollProgress(progress);
      progressRef.current.style.height = `${progress * 100}%`;
    };

    window.addEventListener("scroll", handleScroll);
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <div className="text-light">
     <SEO
        title="The Complete Roadmap To Become a Full-Stack Python Developer"
        description="Follow our structured learning roadmap to go from beginner to advanced full-stack developer"
        keywords="learning roadmap, python roadmap, django roadmap, ml roadmap, programming learning path"
        url="https://www.techwithrathan.com/roadmap"
      />
      <Container>
        <div className="text-center py-5">
          <h3 className=" mb-3">
            Become a Job‑Ready Full‑Stack Python/Django Developer
          </h3>
          <p className="lead text-muted">
            A step-by-step journey with portfolio-ready projects and
            industry-relevant skills — learn at your own pace, all in one place.
          </p>
        </div>

        <div
          className="timeline-container position-relative"
          ref={containerRef}
        >
          <div className="timeline-progress-bg"></div>
          <div className="timeline-progress " ref={progressRef}></div>
          <img
            className="timeline-progress-rocket"
            src={rocket}
            alt="rocket"
            style={{
              top: `${scrollProgress * 100}%`,
              transform: `translate(-50%, -50%) rotate(${
                scrollDirection === "up" ? "0deg" : "-180deg"
              })`,
            }}
          />

          {roadmapData.map((step, index) => (
            <div
              className="roadmap-item mb-4 text-center"
              key={index}
              ref={(el) => (itemsRef.current[index] = el)}
            >
              {/* Timeline Dot */}
              <div className="timeline-dot"></div>

              <Row className="align-items-center justify-content-center">
                {/* Left Side */}
                <Col md={6} className="roadmap-left mb-4 mb-md-0">
                  {step.left.type === "card" ? (
                    <div className="d-flex align-items-center gap-4 my-4">
                      {/* Left Side - Image */}
                      <div className="roadmap-image-box flex-shrink-0">
                        <img
                          src={step.left.image}
                          alt={step.left.title}
                          className="rounded-4"
                          style={{
                            width: "180px",
                            height: "150px",
                          }}
                        />
                      </div>

                      {/* Left Side - Text */}
                      <div className="roadmap-text-box text-start">
                        <h5 className="fw-bold text-light mb-2">
                          <a
                            href={`/courses/${step.left.courseLinK}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-decoration-none text-light"
                          >
                            {step.left.title}
                          </a>
                        </h5>
                        <p className="text-light-emphasis mb-2">
                          {step.left.description}
                        </p>
                        <p className="text-success font-weight-400 fst-italic">
                          {step.left.level}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="roadmap-text-one p-3 text-end fst-italic">
                      <div>
                        <span className="d-block  text-secondary ">
                          {step.left?.content}
                        </span>
                        <span className="d-block text-secondary">
                          {step.left?.bio}
                        </span>
                      </div>
                    </div>
                  )}
                </Col>

                {/* Right Side */}
                <Col md={6} className="roadmap-right mb-4 mb-md-0">
                  {step.right.type === "card" ? (
                    <div className="d-flex align-items-center gap-4 my-4 flex-row-reverse">
                      <div className="roadmap-text-box text-start">
                        <h5 className="fw-bold text-light mb-2">
                          <a
                            href={`/courses/${step.right.courseLinK}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-decoration-none text-light"
                          >
                            {step.right.title}
                          </a>
                        </h5>
                        <p className="text-light-emphasis mb-2">
                          {step.right.description}
                        </p>
                        <p className="text-success font-weight-400 fst-italic">
                          {step.right.level}
                        </p>
                      </div>
                      {/* Right Side - Image */}
                      <div className="roadmap-image-box flex-shrink-0">
                        <img
                          src={step.right.image}
                          alt={step.right.title}
                          className="rounded-4"
                          style={{
                            width: "180px",
                            height: "150px",
                          }}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="roadmap-text p-3 text-start fst-italic">
                      <div>
                        <span className="d-block text-secondary">
                          {step.right?.content}
                        </span>
                        <span className="d-block mt-1 text-secondary">
                          {step.right?.bio}
                        </span>
                      </div>
                    </div>
                  )}
                </Col>
              </Row>
            </div>
          ))}
        </div>

        <div className="text-center py-5 mt-4">
          <div className="d-flex flex-column justify-content-center align-items-center mb-3">
            <img
              src={graduation}
              alt=""
              style={{
                width: "100px",
                height: "100px",
                objectFit: "contain",
                marginBottom: "10px",
              }}
            />
            <h3 className="h4 text-center text-light mb-0">
              Ready to Start Your Journey?
            </h3>
          </div>

          <p className="text-muted">
            Follow this roadmap to build a solid foundation for your future.
          </p>
          <div>
            <div className="d-flex flex-column flex-sm-row gap-3 justify-content-center">
              <a
                onClick={() =>
                  navigate("/subscribe", {
                    state: { scrollTo: "subscribeplans" },
                  })
                }
              >
                <button className="btn-start-project btn btn-lg px-4 py-2 fw-semibold shadow-sm">
                  JOIN TECH WITH RATHAN
                </button>
              </a>
            </div>
          </div>
        </div>
      </Container>
    </div>
  );
};

export default Roadmap;
