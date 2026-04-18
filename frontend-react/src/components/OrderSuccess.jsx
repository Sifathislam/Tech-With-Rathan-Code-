import { useEffect, useState } from "react";
import { Helmet } from "react-helmet";
import axiosInstance from "../../axiosInstance";
import spinner from "../../public/assets/images/loading-spinner-new.gif";
import { useCart } from "../CartContext";

const OrderSuccess = () => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(false);
  const [cartId, setCartId] = useState("");
  const { setCartItemsCount } = useCart();

  useEffect(() => {
    const fetchOrderDetails = async () => {
      const queryParams = new URLSearchParams(window.location.search);
      const orderId = queryParams.get("order_no");
      const sessionId = queryParams.get("session_id");
      const storedCartId = localStorage.getItem("cartId");
      if (storedCartId) {
        setCartId(storedCartId);
      }

      if (sessionId && orderId) {
        try {
          setLoading(true);
          await axiosInstance.post("/payments/update/", {
            payment_method: "Stripe",
            session_id: sessionId,
            order_number: orderId,
          });

          localStorage.removeItem("cartId");
          setCartItemsCount(0);
        } catch (error) {
          // console.error("Payment confirmation failed:", error);
        } finally {
          setLoading(false);
        }
      }

      if (orderId) {
        try {
          const response = await axiosInstance.get(`/orders/${orderId}/`);
          // console.log("Order details:", response.data);
          setOrder(response.data);
        } catch (error) {
          // console.error("Error fetching order details:", error);
        }
      }
    };

    fetchOrderDetails();
  }, []);

  return (
    <>
      <Helmet>
        <title>Order Success - Tech With Rathan</title>
      </Helmet>
      <div className="container mt-5">
        {loading && (
          <div
            style={{
              position: "fixed", // FIXED to viewport
              top: 0,
              left: 0,
              width: "100vw",
              height: "100vh",
              backgroundColor: "rgba(0, 0, 0, 0.2)", // light overlay
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              zIndex: 9999,
              pointerEvents: "none", // optional: allows clicks to pass through if needed
            }}
          >
            <img
              src={spinner}
              alt="Loading..."
              style={{ width: 60, height: 60, objectFit: "contain" }}
            />
          </div>
        )}

        <div className="row p-5 bg-light">
          {/* Left Partition */}
          <div className="col-md-5">
            {/* What's Next? */}
            <h3 className="mb-3">What's Next?</h3>
            <p>
              You can start learning now by clicking the "Start Learning" button
              below. If you have any questions or need help, please don't
              hesitate to contact us. We are always here to help you succeed in
              your learning journey. And don't forget to subscribe to our
              YouTube channel for more valuable content!
            </p>

            <div className="mb-4 d-flex">
              <ul className="list-inline mb-0 mt-3">
                <li className="list-inline-item">
                  {" "}
                  <a
                    className="btn btn-white btn-sm shadow px-2 text-facebook"
                    href="https://www.facebook.com/rathan.kumar492"
                    target="_blank"
                  >
                    <i className="fab fa-fw fa-facebook-f" />
                  </a>{" "}
                </li>
                <li className="list-inline-item">
                  {" "}
                  <a
                    className="btn btn-white btn-sm shadow px-2 text-instagram"
                    href="https://www.youtube.com/@rathankumar"
                    target="_blank"
                  >
                    <i className="fab fa-fw fa-youtube" />
                  </a>{" "}
                </li>
                <li className="list-inline-item">
                  {" "}
                  <a
                    className="btn btn-white btn-sm shadow px-2 text-dark"
                    href="https://github.com/dev-rathankumar/"
                    target="_blank"
                  >
                    <i className="fab fa-fw fa-github" />
                  </a>{" "}
                </li>
                <li className="list-inline-item">
                  {" "}
                  <a
                    className="btn btn-white btn-sm shadow px-2 text-linkedin"
                    href="https://www.linkedin.com/in/rathan-kumar492/"
                    target="_blank"
                  >
                    <i className="fab fa-fw fa-linkedin-in" />
                  </a>{" "}
                </li>
              </ul>
            </div>
          </div>

          {/* Right Partition */}
          <div className="col-md-7">
            {/* Congratulations Message */}
            <h2 className="text-center">Congratulations🎉</h2>
            <p className="text-center mb-4">
              You are enrolled in below courses
            </p>

            {order && order.order_items.length > 0 ? (
              <div className="row">
                {order.order_items.map((item) => (
                  <div key={item.id} className="col-md-12">
                    <div className="card">
                      <div className="card-body row">
                        <img
                          src={
                            item?.course.course_image?.startsWith("http") ||
                            item?.course.course_image?.startsWith("https")
                              ? item.course.course_image
                              : `${import.meta.env.VITE_BACKEND_ROOT_URL}${
                                  item?.course.course_image
                                }`
                          }
                          alt=""
                          width={200}
                          className="d-inline col-lg-4 col-md-6 col-12"
                        />
                        <div className="d-inline col-8 m-0 p-0">
                          <h5 className="card-title">{item.course.title}</h5>
                          <p className="card-text col">
                            Price: {order.order_details.currency.toUpperCase()}{" "}
                            {item.price}
                          </p>
                        </div>
                        {/* Optional: You can display other course details here */}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p>Loading order details...</p>
            )}

            {/* Static Order Details */}
            {order ? (
              <ul className="list-group list-group-flush">
                {order.order_details.transaction_id == "N/A" ? null : (
                  <li className="list-group-item">
                    Transaction ID: {order.order_details.transaction_id}
                  </li>
                )}

                <li className="list-group-item">
                  Order : #{order.order_details.order_number}
                </li>
                <li className="list-group-item">
                  Amount Paid:{" "}
                  {order.order_details.total_paid === "N/A"
                    ? "00"
                    : `${order.order_details.currency.toUpperCase()} ${
                        order.order_details.total_paid
                      }`}
                </li>
                {order.order_details.coupon === "N/A" ? null : (
                  <li className="list-group-item">
                    Coupon: {order.order_details.coupon}
                  </li>
                )}
              </ul>
            ) : (
              <p>Loading order details...</p>
            )}

            {/* Start Learning Button */}
            <a
              href="/dashboard"
              className="btn btn-success btn-lg mt-4"
              onClick={loading ? (e) => e.preventDefault() : undefined}
            >
              Start Learning
            </a>
          </div>
        </div>
      </div>
    </>
  );
};

export default OrderSuccess;
