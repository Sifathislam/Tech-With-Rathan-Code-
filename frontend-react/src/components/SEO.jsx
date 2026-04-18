import seoImage from "../../public/assets/images/freshperience-favicon-white.svg"

import { Helmet } from "react-helmet-async";

const SEO = ({ title, description, keywords, url }) => {
  return (
    <Helmet>
      <title>{title} - Tech With Rathan</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:url" content={url} />
      <meta property="og:type" content="website" />
      <meta property="og:image" content={seoImage} />

      <meta name="google-site-verification" content="ULnWQrFSGs4s74Wt9yBPlfdkjGrepLn35VgU6v02Hc8" />
    </Helmet>
  );
};

export default SEO;