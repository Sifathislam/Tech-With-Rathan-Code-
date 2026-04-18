import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import axiosInstance from "../../axiosInstance";
import { useUser } from "../providers/UserContext";
import { Helmet } from "react-helmet";

const MyProfile = () => {
  //* ================= All the states ============================ *//
  const { userData, setUserData, isLoggedIn } = useUser(); // Use UserContext
  const [formData, setFormData] = useState({
    full_name: "",
    phone_number: "",
    address_line_1: "",
    address_line_2: "",
    city: "",
    state: "",
    country: "",
    pin_code: "",
    about_me: "",
  });
  const [profilePictureFile, setProfilePictureFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [fullNameError, setFullNameError] = useState(null);

  // Initialize form data when userData is fetched
  useEffect(() => {
    if (userData) {
      setFormData({
        full_name: userData.full_name || "",
        phone_number: userData.phone_number || "",
        address_line_1: userData.address_line_1 || "",
        address_line_2: userData.address_line_2 || "",
        city: userData.city || "",
        state: userData.state || "",
        country: userData.country || "",
        pin_code: userData.pin_code || "",
        about_me: userData.about_me || "",
      });
    }
  }, [userData]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setProfilePictureFile(file);
      // Generate preview URL
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (
      !formData.full_name.trim().includes(" ") ||
      formData.full_name.trim().split(" ").length < 2
    ) {
      setFullNameError("Enter both your first name and last name");
      toast.error("Enter both your first name and last name.");
      return; // stop submission
    } else {
      setFullNameError(""); // clear error if valid
    }
    try {
      const formDataToSend = new FormData();

      // Append all form data fields
      Object.entries(formData).forEach(([key, value]) => {
        formDataToSend.append(key, value);
      });

      // Append profile picture if selected
      if (profilePictureFile) {
        formDataToSend.append("profile_picture", profilePictureFile);
      }

      const response = await axiosInstance.put(
        "/edit-user-details/",
        formDataToSend,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );

      // Update userData in Context
      setUserData((prev) => ({
        ...prev,
        ...response.data,
        profile_picture: response.data.profile_picture || prev.profile_picture,
        full_name: response.data.full_name,
      }));

      setPreviewUrl(null);
      setProfilePictureFile(null);
      toast.success("Profile updated successfully");
    } catch (error) {
      toast.error("Error updating profile");
    }
  };

  const handleRemovePicture = () => {
    setProfilePictureFile(null);
    setPreviewUrl(null);
    document.getElementById("uploadfile-1").value = "";
  };

  // Utility functions
  const getInitials = (name) => {
    const parts = name?.split(" ") || [];
    return parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || "")
      .join("");
  };

  const capitalizeName = (fullName) => {
    return (
      fullName
        ?.split(" ")
        .map(
          (name) => name.charAt(0).toUpperCase() + name.slice(1).toLowerCase()
        )
        .join(" ") || ""
    );
  };

  //*  =============== utils functions End ======================

  return (
    <div>
      <Helmet>
        <title>My Profile - Tech With Rathan</title>
      </Helmet>
      {/* <!-- Main content START --> */}
      {/* <!-- Edit profile START --> */}
      <div className="card bg-transparent border rounded-3">
        {/* <!-- Card header --> */}
        <div className="card-header bg-transparent border-bottom">
          <h3 className="card-header-title mb-0">Edit Profile</h3>
        </div>
        {/* <!-- Card body START --> */}
        <div className="card-body">
          {/* <!-- Form --> */}
          <form className="row g-4" onSubmit={handleSubmit}>
            {/* <!-- Profile picture --> */}
            <div className="col-12 justify-content-center align-items-center">
              <label className="form-label">Profile picture</label>
              <div className="d-flex align-items-center">
                <label
                  className="position-relative me-4"
                  htmlFor="uploadfile-1"
                  title="Replace this pic"
                >
                  <span className="avatar avatar-xl">
                    {previewUrl ? (
                      <img
                        src={previewUrl}
                        className="avatar-img rounded-circle border border-white border-3 shadow"
                        alt="Preview"
                      />
                    ) : userData?.profile_picture ? (
                      <img
                        src={
                          userData?.profile_picture?.startsWith("http") ||
                          userData?.profile_picture?.startsWith("https")
                            ? userData.profile_picture
                            : `${import.meta.env.VITE_BACKEND_ROOT_URL}${
                                userData?.profile_picture
                              }`
                        }
                        className="avatar-img rounded-circle border border-white border-3 shadow"
                        alt="Profile"
                      />
                    ) : (
                      <div className="avatar-img rounded-circle border border-white border-3 shadow d-flex align-items-center justify-content-center bg-warning">
                        <span className="fs-5 initials text-light">
                          {getInitials(userData?.full_name)}
                        </span>
                      </div>
                    )}
                  </span>
                  <button
                    type="button"
                    className="uploadremove"
                    onClick={handleRemovePicture}
                  >
                    <i className="bi bi-x text-white"></i>
                  </button>
                </label>
                <label
                  className="btn btn-primary-soft mb-0"
                  htmlFor="uploadfile-1"
                >
                  Change
                </label>
                <input
                  id="uploadfile-1"
                  className="form-control d-none"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                />
              </div>
            </div>

            {/* <!-- Full name --> */}
            <div className="col-12">
              <label className="form-label"></label>
              <div className="input-group">
                <input
                  type="text"
                  className="form-control"
                  name="full_name"
                  value={capitalizeName(formData.full_name)}
                  onChange={handleInputChange}
                  placeholder="Full Name"
                />
              </div>
              {fullNameError && (
                <div className="text-danger">{fullNameError}</div>
              )}
            </div>

            {/* <!-- Username --> */}
            <div className="col-md-6">
              <label className="form-label">Username</label>
              <div className="input-group">
                <span className="input-group-text">@</span>
                <input
                  type="text"
                  className="form-control"
                  value={userData ? userData.username : "User Name not found"}
                />
              </div>
            </div>

            {/* <!-- Email id --> */}
            <div className="col-md-6">
              <label className="form-label">Email id</label>
              <input
                className="form-control"
                type="email"
                value={userData ? userData.email : "Email not found"}
                placeholder="Email"
              />
            </div>

            {/* <!-- Phone number --> */}
            <div className="col-md-6">
              <label className="form-label">Phone number</label>
              <input
                type="phone_number"
                name="phone_number"
                className="form-control"
                value={formData.phone_number}
                onChange={handleInputChange}
                placeholder="Phone number"
              />
            </div>

            {/* <!-- Address Line 1 --> */}
            <div className="col-md-6">
              <label className="form-label">Address Line 1 </label>
              <input
                className="form-control"
                name="address_line_1"
                type="text"
                value={formData.address_line_1}
                onChange={handleInputChange}
              />
            </div>
            {/* <!-- Address Line 2  --> */}
            <div className="col-md-6">
              <label className="form-label">Address Line 2 </label>
              <input
                className="form-control"
                type="text"
                name="address_line_2"
                value={formData.address_line_2}
                onChange={handleInputChange}
              />
            </div>
            {/* <!-- City --> */}
            <div className="col-md-6">
              <label className="form-label">City</label>
              <input
                className="form-control"
                type="text"
                name="city"
                value={formData.city}
                onChange={handleInputChange}
              />
            </div>
            {/* <!-- State --> */}
            <div className="col-md-6">
              <label className="form-label">State</label>
              <input
                className="form-control"
                type="text"
                name="state"
                value={formData.state}
                onChange={handleInputChange}
              />
            </div>
            {/* <!-- Country --> */}
            <div className="col-md-6">
              <label className="form-label">Country</label>
              <input
                className="form-control"
                type="text"
                name="country"
                value={formData.country}
                onChange={handleInputChange}
              />
            </div>

            {/* <!-- Pin Code --> */}
            <div className="col-md-6">
              <label className="form-label">Pin Code</label>
              <input
                className="form-control"
                type="text"
                name="pin_code"
                value={formData.pin_code}
                onChange={handleInputChange}
              />
            </div>

            {/* <!-- About me --> */}
            <div className="col-12">
              <label className="form-label">About me</label>
              <textarea
                className="form-control"
                rows="6"
                name="about_me"
                value={formData.about_me}
                onChange={handleInputChange}
              ></textarea>
              <div className="form-text">
                Brief description for your profile.
              </div>
            </div>

            {/* <!-- Save button --> */}
            <div className="d-sm-flex justify-content-end">
              <button type="submit" className="btn btn-primary mb-0">
                Save changes
              </button>
            </div>
          </form>
        </div>
        {/* <!-- Card body END --> */}
      </div>
      {/* <!-- Edit profile END --> */}

      {/* 
                       =========  This code optional we can use if want in future ========== 


                        <div className="row g-4 mt-3">
                            <div className="col-lg-6">
                                <div className="card bg-transparent border rounded-3">
                                    <div className="card-header bg-transparent border-bottom">
                                        <h5 className="card-header-title mb-0">Linked account</h5>
                                    </div>
                                    <div className="card-body pb-0">
                                        <div className="position-relative mb-4 d-sm-flex bg-success bg-opacity-10 border border-success p-3 rounded">
                                            <h2 className="fs-1 mb-0 me-3"><i className="fab fa-google text-google-icon"></i></h2>
                                            <div>
                                                <div className="position-absolute top-0 start-100 translate-middle bg-white rounded-circle lh-1 h-20px">
                                                    <i className="bi bi-check-circle-fill text-success fs-5"></i>
                                                </div>
                                                    <h6 className="mb-1">Google</h6>
                                                    <p className="mb-1 small">You are successfully connected to your Google account</p>
                                                    <button type="button" className="btn btn-sm btn-danger mb-0">Invoke</button>
                                                    <a href="#" className="btn btn-sm btn-link text-body mb-0">Learn more</a>
                                            </div>
                                        </div>

                                        <div className="mb-4 d-sm-flex border p-3 rounded">
                                            <h2 className="fs-1 mb-0 me-3"><i className="fab fa-linkedin-in text-linkedin"></i></h2>
                                            <div>
                                                <h6 className="mb-1">Linkedin</h6>
                                                <p className="mb-1 small">Connect with Linkedin account for a personalized experience</p>
                                                <button type="button" className="btn btn-sm btn-primary mb-0">Connect Linkedin</button>
                                                <a href="#" className="btn btn-sm btn-link text-body mb-0">Learn more</a>
                                            </div>
                                        </div>

                                        <div className="mb-4 d-sm-flex border p-3 rounded">
                                            <h2 className="fs-1 mb-0 me-3"><i className="fab fa-facebook text-facebook"></i></h2>
                                            <div>
                                                <h6 className="mb-1">Facebook</h6>
                                                <p className="mb-1 small">Connect with Facebook account for a personalized experience</p>
                                                <button type="button" className="btn btn-sm btn-primary mb-0">Connect Facebook</button>
                                                <a href="#" className="btn btn-sm btn-link text-body mb-0">Learn more</a>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="col-lg-6">
                                <div className="card bg-transparent border rounded-3">
                                    <div className="card-header bg-transparent border-bottom">
                                        <h5 className="card-header-title mb-0">Social media profile</h5>
                                    </div>
                                    <div className="card-body">
                                        <div className="mb-3">
                                            <label className="form-label"><i className="fab fa-facebook text-facebook me-2"></i>Enter facebook username</label>
                                            <input className="form-control" type="text" value="loristev" placeholder="Enter username"/>
                                        </div>
                                        
                                        <div className="mb-3">
                                            <label className="form-label"><i className="bi bi-twitter text-twitter me-2"></i>Enter twitter username</label>
                                            <input className="form-control" type="text" value="loristev" placeholder="Enter username"/>
                                        </div>

                                        <div className="mb-3">
                                            <label className="form-label"><i className="fab fa-instagram text-instagram-gradient me-2"></i>Enter instagram username</label>
                                            <input className="form-control" type="text" value="loristev" placeholder="Enter username"/>
                                        </div>

                                        <div className="mb-3">
                                            <label className="form-label"><i className="fab fa-youtube text-youtube me-2"></i>Add your youtube profile URL</label>
                                            <input className="form-control" type="text" value="https://www.youtube.com/in/Eduport-05620abc" placeholder="Enter username"/>
                                        </div>

                                        <div className="d-flex justify-content-end mt-4">
                                            <button type="button" className="btn btn-primary mb-0">Save changes</button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="col-lg-6">
                                <div className="card bg-transparent border rounded-3">
                                    <div className="card-header bg-transparent border-bottom">
                                        <h5 className="card-header-title mb-0">Update email</h5>
                                    </div>
                                    <div className="card-body">
                                        <p>Your current email address is <span className="text-primary">example@gmail.com</span></p>
                                        <form>
                                            <label className="form-label">Enter your new email id</label>
                                            <input className="form-control" type="email" placeholder="Enter new email"/>
                                            <div className="d-flex justify-content-end mt-4">
                                                <button type="button" className="btn btn-primary mb-0">Update email</button>
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            </div>

                            <div className="col-lg-6">
                                <div className="card border bg-transparent rounded-3">
                                    <div className="card-header bg-transparent border-bottom">
                                        <h5 className="card-header-title mb-0">Update password</h5>
                                    </div>
                                    <div className="card-body">
                                        <div className="mb-3">
                                            <label className="form-label">Current password</label>
                                            <input className="form-control" type="password" placeholder="Enter current password"/>
                                        </div>
                                        <div className="mb-3">
                                            <label className="form-label"> Enter new password</label>
                                            <div className="input-group">
                                                <input className="form-control" type="password" placeholder="Enter new password"/>
                                                <span className="input-group-text p-0 bg-transparent">
                                                    <i className="far fa-eye cursor-pointer p-2 w-40px"></i>
                                                </span>
                                            </div>
                                            <div className="rounded mt-1" id="psw-strength"></div>
                                        </div>
                                        <div>
                                            <label className="form-label">Confirm new password</label>
                                            <input className="form-control" type="password" placeholder="Enter new password"/>
                                        </div>
                                        <div className="d-flex justify-content-end mt-4">
                                            <button type="button" className="btn btn-primary mb-0">Change password</button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                      
                      */}
      {/* <!-- Main content END --> */}
    </div>
  );
};

export default MyProfile;
