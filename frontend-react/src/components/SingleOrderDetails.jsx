import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import axiosInstance from "../../axiosInstance";
import spinner from "../../public/assets/images/loading-spinner-new.gif";

const SingleOrderDetails = () => {
  //* ================= All the states ============================ *//
  const [isLoading, setIsLoading] = useState(true);
  const [orderHistoryData, setOrderHistory] = useState([]);
  const [search, setSearch] = useState("");
  const [userData, setUserData] = useState(null);
  const [isLoggedIn, setIsLoggedIn] = useState(
    !!localStorage.getItem("accessToken")
  );
  const { id } = useParams();
  console.log(orderHistoryData)

  const [currencyCode, setCurrencyCode] = useState("");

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

  //* ================= Order History Course Fetch Function start  ============================ *//
  useEffect(() => {
    const fetchOrderHistory = async () => {
      if (userData) {
        try {
          const response = await axiosInstance.get(
            `/order-history/${userData.user_id}/`,
            { params: { order_id: id } }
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
  }, [userData, search, id]);

  useEffect(() => {
    if (
      orderHistoryData.length > 0 &&
      orderHistoryData[0].order_items.length > 0
    ) {
      const firstCurrency =
        orderHistoryData[0].order_items[0]?.course?.currency_code;
      setCurrencyCode(firstCurrency);
    }
  }, [orderHistoryData]);

  // if (isLoading) {
  //   return <div>Loading...</div>;
  // }

  return (
    <>
      {isLoading ? (
        <div
          className="d-flex justify-content-center align-items-center"
          style={{ minHeight: "300px" }}
        >
          <img src={spinner} alt="Loading..." className="spinner" />
        </div>
      ) : (
        <div className="container">
          <div className="justify-content-center row">
            <div className="col-md-12">
              <div className="bg-dark border rounded-3 px-4 pt-4">
                <img
                  src="/assets/images/tech-with-rathan-blue.svg"
                  alt="Logo"
                  width="150"
                />
                <div className="row">
                  <div className="col-md-6">
                    <h4 className="mt-5 mb-5 fs-5">
                      Thank you for your order.
                    </h4>
                  </div>
                  <div className="col-md-6 text-end">
                    <p className="mb-0">{orderHistoryData[0]?.full_name}</p>
                    <p className="mb-0">{orderHistoryData[0]?.address} </p>
                    <p className="mb-0">{orderHistoryData[0]?.phone_number}</p>
                    <p className="mb-0">{orderHistoryData[0]?.email}</p>
                  </div>
                </div>
                <h6>Hello {userData.full_name},</h6>
                <span>Review your order details below.</span>

                <hr />
                <div className="d-flex justify-content-between">
                  <div>
                    <span>Order Date: {orderHistoryData[0]?.order_date}</span>
                  </div>
                  <div>
                    <span>Order #{orderHistoryData[0]?.order_number} </span>
                  </div>
                  <div>
                    <span>
                      Payment Method: {orderHistoryData[0]?.payment_method}{" "}
                    </span>
                  </div>
                </div>
                <hr />
                <table className="table">
                  <tbody>
                    {orderHistoryData[0]?.order_items.map((item, index) => (
                      <tr key={index}>
                        <td>
                          <img
                            src={item.course.course_image || ""}
                            width="60"
                            alt="Food"
                          />
                        </td>
                        <td>
                          <p className="mb-0">
                            <b>{item.course.title}</b>
                          </p>
                        </td>
                        <td>
                          {orderHistoryData[0]?.currency} {item.price}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div className="mt-5 pb-2 d-flex justify-content-between ms-2 me-2">
                  <span className="text-start">Total Paid:</span>{" "}
                  <span className="text-end me-5">
                    {orderHistoryData[0]?.currency} {orderHistoryData[0]?.total}
                  </span>
                </div>
                <hr />
                <div className="d-flex justify-content-start flex-column pb-4">
                  <h6 className="fw-bold">Thanks for your Enrollment.</h6>
                  <span>Tech With Rathan Team</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default SingleOrderDetails;
