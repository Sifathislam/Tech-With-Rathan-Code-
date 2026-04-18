// export default function TrustedBussiness() {
//     return (
//         <div>
//             {/* Content */}
//         </div>
//     );
// }
import five from "../../../public/assets/images/trustedBussienss/trustedFive.jpeg";
import four from "../../../public/assets/images/trustedBussienss/trustedFour.jpeg";
import one from "../../../public/assets/images/trustedBussienss/trustedone.jpeg";
import six from "../../../public/assets/images/trustedBussienss/trustedSix.jpeg";
import three from "../../../public/assets/images/trustedBussienss/trustedthree.jpeg";
import two from "../../../public/assets/images/trustedBussienss/trustedtwo.jpeg";
const clientLogos = [
  {
    name: "TechCorp",
    logo: one,
    testimonial: "Exceptional development team",
  },
  {
    name: "InnovateLab",
    logo: two,
    testimonial: "Delivered ahead of schedule",
  },
  {
    name: "DataFlow",
    logo: three,
    testimonial: "Outstanding technical expertise",
  },
  {
    name: "CloudTech",
    logo: four,
    testimonial: "Highly professional service",
  },
  {
    name: "StartupX",
    logo: five,
    testimonial: "Transformed our business",
  },
  {
    name: "Enterprise Solutions",
    logo: six,
    testimonial: "Reliable and scalable solutions",
  },
];

export default function TrustedBusiness() {
  return (
    <section className="py-5">
      <div className="container text-center">
        <h2 className="display-5 fw-bold mb-3">
          Trusted by Businesses Worldwide
        </h2>
        <p className="fs-5 mb-5 text-muted">
          Join the companies that trust us with their digital transformation
        </p>

        <div className="row g-4 justify-content-center">
          {clientLogos.map((client, idx) => (
            <div key={idx} className="col-6 col-md-4 col-lg-2 text-center">
              <div
                className="p-3 rounded shadow-sm"
                style={{
                  transition: "transform 0.3s ease, box-shadow 0.3s ease",
                  cursor: "pointer",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = "scale(1.05)";
                  e.currentTarget.style.boxShadow =
                    "0 4px 15px rgba(0,0,0,0.2)";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = "scale(1)";
                  e.currentTarget.style.boxShadow = "none";
                }}
              >
                <img
                  src={client.logo}
                  alt={client.name}
                  className="img-fluid rounded"
                  style={{ maxHeight: "70px", objectFit: "contain" }}
                />
              </div>
              <p className="small text-muted mt-2">{client.testimonial}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
