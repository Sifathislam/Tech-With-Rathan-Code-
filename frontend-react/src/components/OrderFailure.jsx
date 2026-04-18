import { useEffect, useState } from 'react';
import axiosInstance from '../../axiosInstance';
import { Helmet } from 'react-helmet';

const OrderFailure = () => {
  const [paymentId, setPaymentId] = useState("");
  const [orderId, setOrderId] = useState("");

  useEffect(() => {
    const fetchOrderDetails = async () => {
      const queryParams = new URLSearchParams(window.location.search);
      const sessionId = queryParams.get('session_id');
      setPaymentId(queryParams.get("payment_id"));
      const orderNum = queryParams.get("order_id");

      if (orderNum) setOrderId(orderNum);
      if (sessionId) {
        try {
          const response = await axiosInstance.post('/payments/update/', {
            payment_method: 'Stripe',
            session_id: sessionId,
            order_number: orderNum
          });

          if (response.data?.payment_id) {
            setPaymentId(response.data.payment_id);
          }
        } catch (error) {
          // console.error('Payment confirmation failed:', error?.response?.data || error.message);
        }
      }
    };

    fetchOrderDetails();
  }, []);

  return (
    <div className="container mt-5">
      <Helmet>
        <title>Order Failure - Tech With Rathan</title>
      </Helmet>
      <div className="row p-5 bg-light">
        <div className="col-md-12 d-flex justify-content-center align-items-center flex-column">
          <h2 className="text-center text-danger">Payment Failed ❗</h2>
          <p className="text-center lh-lg mb-4">
            We're sorry, but your payment could not be processed. <br />
            Please check your payment details and try again. <br />
            If the issue continues, contact support for help. <br />
            Thank you for your understanding.
          </p>

          <ul className="list-group list-group-flush">
            <li className="list-group-item">Payment ID: {paymentId || "N/A"}</li>
            <li className="list-group-item">Order #: {orderId || "N/A"}</li>
          </ul>

          <a href="/checkout" className="btn btn-success btn-lg mt-4">
            Order Again
          </a>
        </div>
      </div>
    </div>
  );
};

export default OrderFailure;
