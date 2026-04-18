import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import { Link } from "react-router-dom";
import axiosInstance from "../../axiosInstance";
import spinner from "../../public/assets/images/loading-spinner-new.gif";

const OrderHistory = () => {
  //* ================= All the states ============================ *//
  const [isLoading, setIsLoading] = useState(false);
  const [orderHistoryData, setOrderHistory] = useState([]);
  const [search, setSearch] = useState("");
  const [userData, setUserData] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );

  //* ================= Order History Info Fetch Function start  ============================ *//
  useEffect(() => {
    if (isLoggedIn) {
      axiosInstance
        .get("/user-details/")
        .then((response) => {
          setUserData(response.data);
        })
        .catch((error) => console.error("Error fetching user data:", error));
    }
  }, [isLoggedIn]);

  //* ================= Order History Info Fetch Function End  ============================ *//

  useEffect(() => {
    const fetchOrderHistory = async () => {
      if (userData) {
        setIsLoading(true);
        try {
          const response = await axiosInstance.get(
            `/order-history/${userData.user_id}/`,
            { params: { search: search } }
          );

          setOrderHistory(response.data);
        } catch (error) {
          // console.error('Something went wrong', error);
        } finally {
          setIsLoading(false);
        }
      }
    };

    fetchOrderHistory();
  }, [userData, search]);

  //* ================= Order History Course Fetch Function start  ============================ *//

  //* ================= Student Course Fetch Function End  ============================ *//

  return (
    <div>
      <Helmet>
        <title>Order History - Tech With Rathan</title>
      </Helmet>
      {/* <!-- Card START --> */}
      <div className="card border bg-transparent rounded-3 mb-6">
        {/* <!-- Card header START --> */}
        <div className="card-header bg-transparent border-bottom">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <h3 className="mb-0">Order List</h3>
            <Link
              to="/subscription/history"
              className="d-flex align-items-center gap-2 text-decoration-underline text-primary"
            >
              <i className="bi bi-clock-history fa-fw" />
              <span>Subscription History</span>
            </Link>
          </div>
        </div>
        {/* <!-- Card header END --> */}

        {/* <!-- Card body START --> */}
        <div className="card-body">
          {/* <!-- Search and select START --> */}
          <div className="row g-3 align-items-center justify-content-between mb-4">
            {/* <!-- Search --> */}
            <div className="col-md-8">
              <form
                className="rounded position-relative"
                onSubmit={(e) => e.preventDefault()}
              >
                <input
                  className="form-control pe-5 bg-transparent"
                  type="search"
                  id="SearchBar"
                  placeholder="Search"
                  aria-label="Search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                <button
                  className="bg-transparent p-2 position-absolute top-50 end-0 translate-middle-y border-0 text-primary-hover text-reset"
                  type="submit"
                >
                  <i className="fas fa-search fs-6" />
                </button>
              </form>
            </div>

            {/* <!-- Select option --> */}
            {/* <!-- Short by filter --> */}
            {/* <div className="col-md-3">
								<form>
									<select className="form-select js-choice border-0 z-index-9 bg-transparent" aria-label=".form-select-sm">
										<option value="">Sort by</option>
										<option>Free</option>
										<option>Newest</option>
										<option>Oldest</option>
									</select>
								</form>
							</div> */}
          </div>
          {/* <!-- Search and select END --> */}
          {/*<!-- Order list table START --> */}
          <div className="table-responsive border-0">
            {/* <!-- Table START --> */}
            <table className="table table-dark-gray align-middle p-4 mb-0 table-hover">
              {/* <!-- Table head --> */}
              <thead>
                <tr>
                  <th scope="col" className="border-0 rounded-start px-lg-0">
                    Order ID
                  </th>
                  <th scope="col" className="border-0 ps-lg-4">
                    Course name
                  </th>
                  <th scope="col" className="border-0">
                    Date
                  </th>
                  <th scope="col" className="border-0">
                    Amount
                  </th>
                  <th scope="col" className="border-0 rounded-end">
                    Status
                  </th>
                  <th scope="col" className="border-0 rounded-end">
                    Payment
                  </th>
                </tr>
              </thead>

              {/* <!-- Table body START --> */}
              <tbody>
                {/* <!-- Table item--> */}
                {isLoading ? (
                  <tr>
                    <td colSpan="100%">
                      <div
                        className="d-flex justify-content-center align-items-center"
                        style={{ height: "200px" }} // Adjust height as needed
                      >
                        <img
                          src={spinner}
                          alt="Loading..."
                          className="spinner"
                        />
                      </div>
                    </td>
                  </tr>
                ) : orderHistoryData.length === 0 ? (
                  <tr>
                    <td colSpan={12} className="text-center py-4">
                      You have no order history yet.
                    </td>
                  </tr>
                ) : (
                  orderHistoryData.map((singleOrderData, index) => (
                    <tr key={index}>
                      {/* <!-- Table data --> */}
                      <td className="text-center text-sm-start text-primary-hover py-lg-4">
                        <Link
                          to={`/order/details/${singleOrderData.order_number}`}
                          className="text-body"
                        >
                          <u>#{singleOrderData.order_number}</u>
                        </Link>
                      </td>
                      {/* <!-- Table data --> */}
                      <td className="py-lg-4">
                        {singleOrderData.order_items.length > 1 ? (
                          <h6 className="table-responsive-title mt-2 mt-lg-0 mb-0 ps-lg-3">
                            <Link
                              to={`/order/details/${singleOrderData.order_number}`}
                            >
                              {singleOrderData.order_items[0]?.course?.title}{" "}
                              And More
                            </Link>
                          </h6>
                        ) : (
                          <h6 className="table-responsive-title mt-2 mt-lg-0 mb-0 ps-lg-3">
                            <Link
                              to={`/order/details/${singleOrderData.order_number}`}
                            >
                              {singleOrderData.order_items[0]?.course?.title}
                            </Link>
                          </h6>
                        )}
                      </td>

                      {/* <!-- Table data --> */}
                      <td className="py-lg-4">{singleOrderData.order_date}</td>

                      {/* <!-- Table data --> */}
                      <td className="py-lg-4">
                        {singleOrderData?.currency?.toUpperCase()}{" "}
                        {singleOrderData.total}
                      </td>

                      {/* <!-- Table data --> */}
                      <td className="py-lg-4">
                        {singleOrderData.order_status}
                      </td>

                      <td className="py-lg-4">
                        {singleOrderData.payment_method}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {/* <!-- Table body END --> */}
            </table>
            {/* <!-- Table END --> */}
          </div>
          {/* <!-- Order list table END --> */}

          {/* <!-- Pagination START --> */}
          {/* <!-- Content --> */}
          {/* <!-- Pagination --> */}
          {/* <div className="d-sm-flex justify-content-sm-between align-items-sm-center mt-4 mt-sm-3">
							<p className="mb-0 text-center text-sm-start">Showing 1 to 8 of 20 entries</p>
							<nav className="d-flex justify-content-center mb-0" aria-label="navigation">
								<ul className="pagination pagination-sm pagination-primary-soft d-inline-block d-md-flex rounded mb-0">
									<li className="page-item mb-0"><a className="page-link" href="#" tabIndex="-1"><i className="fas fa-angle-left"></i></a></li>
									<li className="page-item mb-0"><a className="page-link" href="#">1</a></li>
									<li className="page-item mb-0 active"><a className="page-link" href="#">2</a></li>
									<li className="page-item mb-0"><a className="page-link" href="#">3</a></li>
									<li className="page-item mb-0"><a className="page-link" href="#"><i className="fas fa-angle-right"></i></a></li>
								</ul>
							</nav>
						</div> */}
        </div>
      </div>
      {/* <!-- Card body START --> */}
      {/* <!-- Pagination END --> */}
      {/* <!--Card END  --> */}
    </div>
  );
};

export default OrderHistory;
