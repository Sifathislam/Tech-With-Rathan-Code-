import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../../../axiosInstance";
import { useUser } from "../../providers/UserContext";
import DashboardNameSkeleton from "./skeletons/DashboardNameSkeleton";

const Header = () => {
  const [studentCoursesData, setCourses] = useState([]);

  const { userData, isLoggedIn } = useUser(); // Use UserContext

  useEffect(() => {
    if (userData) {
      axiosInstance
        .get(`/student/courses/${userData.user_id}/?course_status=completed`)
        .then((response) => {
          setCourses(response.data);
        })
        .catch((error) =>
          console.error("Error fetching student courses:", error)
        );
    }
  }, [userData]);

  const getInitials = (name = "") => {
    const parts = name.trim().split(/\s+/); // split by spaces safely
    if (parts.length === 0) return ""; // empty string case
    if (parts.length === 1) {
      return parts[0][0].toUpperCase(); // only one word
    }
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    // takes first + last word
  };

  return (
    <>
      <section className="pt-0 dashboard-header">
        <div className="container-fluid px-0">
          <div
            className="card bg-blue h-100px h-md-200px rounded-0"
            style={{
              background:
                "url(/assets/images/pattern/04.png) no-repeat center center",
              backgroundSize: "cover",
            }}
          ></div>
        </div>
        <div className="container mt-n4">
          <div className="row">
            <div className="col-12">
              {userData ? (
                <div className="card bg-transparent card-body pb-0 px-0 mt-2 mt-sm-0">
                  <div className="row d-sm-flex justify-sm-content-between mt-2 mt-md-0">
                    {/* Avatar */}
                    <div className="col-auto">
                      <div className="avatar avatar-xxl position-relative mt-n3">
                        {userData.profile_picture ? (
                          <img
                            className="avatar-img rounded-circle border border-white border-3 shadow"
                            src={
                              userData?.profile_picture?.startsWith("http") ||
                              userData?.profile_picture?.startsWith("https")
                                ? userData.profile_picture
                                : `${import.meta.env.VITE_BACKEND_ROOT_URL}${
                                    userData?.profile_picture
                                  }`
                            }
                          />
                        ) : (
                          <div className="avatar-img rounded-circle border border-white border-3 shadow d-flex align-items-center justify-content-center bg-warning">
                            <span className="initials text-light">
                              {getInitials(userData.full_name)}
                            </span>
                          </div>
                        )}
                        {userData.is_subscriber && (
                          <span className="badge text-bg-success rounded-pill position-absolute top-50 start-100 translate-middle mt-4 mt-md-5 ms-n3 px-md-3">
                            Pro
                          </span>
                        )}
                      </div>
                    </div>
                    {/* Profile info */}
                    <div className="col d-sm-flex justify-content-between align-items-center">
                      <div>
                        <h1 className="my-1 fs-4">{userData.full_name}</h1>
                        <ul className="list-inline mb-0">
                          <li className="list-inline-item me-3 mb-1 mb-sm-0">
                            <span className="text-body fw-light">
                              {userData.email}
                            </span>
                          </li>
                          <li className="list-inline-item me-3 mb-1 mb-sm-0">
                            <span className="h6">
                              {studentCoursesData.length}
                            </span>
                            <span className="text-body fw-light">
                              {" "}
                              Completed courses
                            </span>
                          </li>
                        </ul>
                      </div>
                      {/* Button */}
                      <div className="mt-2 mt-sm-0">
                        <Link
                          to={"/enrolled-courses/"}
                          className="btn btn-outline-primary mb-0"
                        >
                          View my courses
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <DashboardNameSkeleton />
              )}

              {/* Advanced filter responsive toggler START */}
              {/* Divider */}
              <hr className="d-xl-none" />
              <div className="col-12 col-xl-3 d-flex justify-content-between align-items-center">
                <a className="h6 mb-0 fw-bold d-xl-none" href="#">
                  Menu
                </a>
                <button
                  className="btn btn-primary d-xl-none"
                  type="button"
                  data-bs-toggle="offcanvas"
                  data-bs-target="#offcanvasSidebar"
                  aria-controls="offcanvasSidebar"
                >
                  <i className="fas fa-sliders-h" />
                </button>
              </div>
              {/* Advanced filter responsive toggler END */}
            </div>
          </div>
        </div>
      </section>
    </>
  );
};

export default Header;
