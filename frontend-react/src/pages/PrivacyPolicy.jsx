import { useEffect } from "react";

const PrivacyPolicy = () => {
  //*============  Scroll to the top of the page when the component is mounted ==================
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div>
      <div className="px-7 py-5">
        <h1 className="fw-lighter fs-4">Privacy Policy</h1>
        <br />
        <div className="px-3">
          <div className="d-flex flex-column g-4 flex-wrap">
            <p className="fw-bold">Effective date: 31-03-2020</p>
            <p className="fw-normal fw-bold">Introduction</p>
            <p>
              This Privacy Policy sets out how Rathan Kumar (“we”, “us” or
              “our”) collects, uses, stores, and protects your personal
              information when you use our software services (the “Services”).
              This policy applies to our customers and users of the Services.
            </p>
            <p>
              We are committed to protecting your privacy and complying with
              applicable data protection laws. Please read this Privacy Policy
              carefully before using our Services. By using our Services, you
              acknowledge that you have read, understood and agree to be bound
              by this Privacy Policy.
            </p>
          </div>
          <div className="mt-3">
            <p className="fw-normal fw-bold">Information we collect</p>
            <p>
              We may collect and process the following personal information
              about you:
            </p>
            <ul>
              <li>
                Name and contact information, including email address, phone
                number and postal address. Login credentials, such as your
                username and password.
              </li>
              <li>
                Billing and payment information. Usage data, such as your IP
                address, browser type, operating system, and device information.
              </li>
              <li>
                Communication data, such as information you provide when you
                contact us for support or information.
              </li>
              <li>
                We may also collect anonymized data on how you use the Services,
                which we may use to improve and optimize the Services.
              </li>
            </ul>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">How we use your information</p>
            <p>We use your personal information for the following purposes:</p>
            <ul>
              <li>To provide and improve our services and online courses.</li>
              <li>
                To communicate with you about your account, billing, course
                updates, and support.
              </li>
              <li>
                To send newsletters, promotional materials, and information
                about our courses and services that may interest you.
              </li>
              <li>
                To personalize your experience and recommend products and
                services tailored to your needs.
              </li>
              <li>To protect our rights and the rights of our customers.</li>
              <li>
                We may also use anonymized data for research and analytics
                purposes, which may be shared with third parties.
              </li>
            </ul>
          </div >
          <div className="mt-4">
            <p className="fw-normal fw-bold">Sharing your information</p>
            <p>
              We do not share your personal information with third parties,
              except in the following circumstances:
            </p>
            <ul>
              <li>
                With service providers who help us operate our business and
                provide the Services, such as payment processors and hosting
                providers.
              </li>
              <li>With your consent or at your request.</li>
              <li>
                In response to legal process or a request for information from a
                government authority, including a subpoena or court order.
              </li>
              <li>
                If we believe disclosure is necessary or appropriate to prevent
                harm or financial loss, or in connection with an investigation
                of suspected or actual illegal activity.
              </li>
            </ul>
          </div>

          <div className="mt-4">
            <p className="fw-normal fw-bold">Your Rights</p>
            <p>
              You have the following rights with respect to your personal
              information:
            </p>
            <ul>
              <li>
                The right to access and receive a copy of the personal
                information we hold about you.
              </li>
              <li>
                The right to rectify any inaccurate or incomplete personal
                information we hold about you.
              </li>
              <li>
                The right to request erasure of your personal information,
                subject to certain exceptions.
              </li>
              <li>
                The right to restrict our processing of your personal
                information, subject to certain exceptions.
              </li>
              <li>
                The right to object to our processing of your personal
                information, subject to certain exceptions.
              </li>
              <li>
                The right to data portability, i.e., the right to receive your
                personal information in a structured, commonly used and
                machine-readable format and to transmit that information to
                another data controller.
              </li>
              <li>
                You may exercise these rights by contacting us using the
                information provided below.
              </li>
            </ul>
          </div>

          <div className="mt-4">
            <p className="fw-normal fw-bold">Data retention and security</p>
            <p>
              We retain your personal information for as long as necessary to
              fulfill the purposes for which it was collected, including to
              comply with legal obligations, resolve disputes, and enforce our
              agreements.
            </p>
            <p>
              We take appropriate technical and organizational measures to
              protect your personal information from unauthorized access,
              disclosure, alteration or destruction, and we regularly review and
              update our security practices.
            </p>
          </div>
          <div className="mt-3">
            <p className="fw-normal fw-bold">Changes to this Privacy Policy</p>
            <p>
              We reserve the right to modify this Privacy Policy at any time. If
              we make material changes to this Privacy Policy, we will notify
              you by email or by posting a notice on our website. Your continued
              use of the Services after any such modification constitutes your
              acceptance of the updated Privacy Policy.
            </p>
          </div>
          <div className="mt-3">
            <p className="fw-normal fw-bold">Contact Us</p>
            <p>
              If you have any questions or concerns about this Privacy Policy,
              please contact us at developer.rathan@gmail.com. please contact us
              at <span className="fw-bold">developer.rathan@gmail.com.</span>
            </p>
          </div>
          <div>
            <p>Thank you for choosing Rathan Kumar’s Services!</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPolicy;
