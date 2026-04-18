import { useEffect } from "react";

const CancellationRefundPolicy = () => {
  //*============  Scroll to the top of the page when the component is mounted ==================
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div>
      <div className="px-7 py-5">
        <h1 className="fw-lighter fs-4">Cancellation and Refund Policy</h1>
        <br />
        <div className="px-3">
          <div className="d-flex flex-column g-4 flex-wrap">
            <p>
              We want our customers to be completely satisfied with our products
              and services. Therefore, we offer a 30-day money-back guarantee
              for all purchases made through our website. If you are not
              satisfied with your purchase for any reason, you may request a
              refund within 30 days of the date of purchase.
            </p>
          </div>
          <div className="mt-2">
            <p className="fw-normal fw-bold">Cancellation Process</p>
            <p>
              To request a refund, please contact our customer support team at
              developer.rathan@gmail.com and provide us with your order details.
              Our team will then process your refund request and provide you
              with instructions on returning the product, if applicable.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">Refund Process</p>
            <p>
              Upon receiving your refund request, we will process your refund
              within 5 business days. Please allow an additional 2-4 working
              days for the refunded amount to be credited to your bank account.
              The refund will be made to the original payment method used for
              the purchase, and you will receive a confirmation email once the
              refund has been processed.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">Exceptions</p>
            <p>
              Please note that the 30-day money-back guarantee does not apply in
              the following cases:
            </p>
            <ul>
              <li>The product was purchased through a third-party reseller.</li>
              <li>
                The product has been used or activated beyond the trial period.
              </li>
              <li>The product has been damaged or modified by the customer.</li>
              <li>The customer has violated our terms of service.</li>
            </ul>
          </div>

          <div className="mt-4">
            <p className="fw-normal fw-bold">Contact Us</p>
            <div>
            <p>
              If you have any questions or concerns about our cancellation
              policy or the refund process, please contact our customer support
              team at 
              <span className="fw-bold"> developer.rathan@gmail.com</span>
            </p>
            </div>
          </div>
          <div>
            <p className="fw-bold">
              developer.rathan@gmail.com We are always happy to assist you.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CancellationRefundPolicy;
