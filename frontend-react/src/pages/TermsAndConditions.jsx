import { useEffect } from "react";

const TermsAndConditions = () => {
  //*============  Scroll to the top of the page when the component is mounted ==================
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <div>
      <div className="px-7 py-5">
        <h1 className="fw-lighter fs-4">Terms And Conditions</h1>
        <br />
        <div className="px-3">
          <div className="d-flex flex-column g-4 flex-wrap">
            <p className="fw-bold">Effective date: 31-03-2020</p>
            <p className="fw-normal fw-bold">Introduction</p>
            <p>
              These Terms of Service (“Terms”) govern your use of the software
              services provided by Rathan Kumar (“Rathan Kumar”, “we”, “us” or
              “our”) in India. By using our services, you agree to be bound by
              these Terms. If you do not agree to these Terms, do not use our
              services.
            </p>
          </div>
          <div className="mt-2">
            <p className="fw-normal fw-bold">Services</p>
            <p>
              We provide software services to our customers, including but not
              limited to web development, mobile app development, software
              testing, and online courses related to web development and machine
              learning.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">User Account</p>
            <p>
              To access our services, you must create a user account by
              providing accurate and complete information about yourself. You
              are solely responsible for maintaining the confidentiality of your
              account and password, and you agree to accept responsibility for
              all activities that occur under your account.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">Email Collection and Use</p>
            <p>
              By signing up for our services, you agree to allow us to collect
              your email address and other personal information. We use this
              information to:
            </p>
            <ul>
              <li>Communicate with you about our services and courses.</li>
              <li>
                Send you newsletters, course updates, and promotional materials.
              </li>
              <li>Provide customer support and respond to inquiries.</li>
            </ul>
            <p>
              You may opt out of receiving marketing communications at any time
              by following the unsubscribe instructions included in each email.
            </p>
          </div>

          <div className="mt-4">
            <p className="fw-normal fw-bold">Payments</p>
            <p>
              We offer paid services, and you agree to pay us the fees
              associated with the services you choose. We may change our fees
              from time to time, and we will notify you of any changes before
              they take effect.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">Intellectual Property</p>
            <p>
              We own all intellectual property rights in our services, including
              but not limited to software, content, trademarks, and logos. You
              may not copy, modify, distribute, or sell any of our intellectual
              property without our prior written consent.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">User Content</p>
            <p>
              You may provide content, such as text, images, and videos, to us
              for use in providing our services. You represent and warrant that
              you own or have the necessary rights to use and authorize us to
              use your content as necessary to provide our services.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">Prohibited Conduct</p>
            <p>
              You may not use our services to engage in any of the following
              prohibited conduct:
            </p>
            <ul>
              <li>
                Upload or transmit any content that is unlawful, harmful,
                threatening, abusive, harassing, defamatory, vulgar, obscene,
                libelous, invasive of another’s privacy, or hateful.
              </li>
              <li>
                Use our services to impersonate any person or entity or falsely
                state or otherwise misrepresent your affiliation with a person
                or entity. Use our services to transmit any viruses, worms,
                defects, Trojan horses, or any items of a destructive nature.
              </li>
              <li>
                Use our services to impersonate any person or entity or falsely
                state or otherwise misrepresent your affiliation with a person
                or entity.
              </li>
              <li>
                Use our services to transmit any viruses, worms, defects, Trojan
                horses, or any items of a destructive nature.
              </li>
              <li>
                Engage in any activity that interferes with or disrupts our
                services. Indemnification
              </li>
              <li>
                You agree to indemnify, defend and hold harmless Rathan Kumar,
                its affiliates, directors, officers, employees, agents,
                licensors, suppliers, and any third-party information providers
                from and against all claims, losses, expenses, damages, and
                costs, including reasonable attorneys’ fees, resulting from any
                violation of these Terms or any activity related to your
                account.
              </li>
            </ul>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">Limitation of Liability</p>
            <p>
              In no event shall Rathan Kumar, its affiliates, directors,
              officers, employees, agents, licensors, suppliers, or any
              third-party information providers be liable for any direct,
              indirect, incidental, special, consequential, or punitive damages
              arising out of or in any way related to your use of our services,
              even if we have been advised of the possibility of such damages.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">Termination</p>
            <p>
              We may terminate your account at any time, with or without cause.
              Upon termination, you agree to immediately stop using our
              services.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">Governing Law</p>
            <p>
              These Terms shall be governed by and construed in accordance with
              the laws of India. Any dispute arising out of or in connection
              with these Terms shall be subject to the exclusive jurisdiction of
              the courts of India.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">Changes to the Terms</p>
            <p>
              We may update these Terms from time to time, and we will notify
              you of any changes by posting the new Terms on our website. Your
              continued use of our services after any such modifications
              constitutes your acceptance of the updated Terms.
            </p>
          </div>
          <div className="mt-4">
            <p className="fw-normal fw-bold">Contact Us</p>
            <p>
              If you have any questions or concerns about these Terms, please
              contact us at{" "}
              <span className="fw-bold">developer.rathan@gmail.com.</span>
            </p>
          </div>
          <div>
            <p className="fw-bold">
              Thank you for choosing Rathan Kumar’s Services!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TermsAndConditions;
