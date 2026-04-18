import React from 'react'

const LiveClassVideo = () => {
  return (
  <div className="container py-5">
    <h2 className='text-center py-5'>🎥 Why this <span className="gradient-text">isn’t another Django course</span> (2 mins)</h2>
    <div className="row g-4 align-items-center justify-content-center">
      
      {/* Left side - Image (4 columns on md+, full width on small screens) */}
      <div className="col-12 col-md-8 d-flex justify-content-center">
        <div className="ratio ratio-16x9 w-100 shadow rounded">
         <iframe width="560" height="315" src="https://www.youtube.com/embed/ipfo0URgoz4?si=ZJ4ayMMA1WG0xhSZ" title="YouTube video player" frameBorder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen></iframe>
        </div>
      </div>
      <div className="col-10 col-sm-8 col-md-4 d-flex justify-content-center mb-4 mb-md-0">
        <img
          src="/assets/images/yt-reply.webp"
          alt="Thumbnail"
          className="img-fluid rounded shadow"
          style={{
            // aspectRatio: '1 / 1',
            objectFit: 'cover',
            boxShadow: '1px 1px 14px 0px #759196 !important',
            // maxWidth: '300px',
          }}
        />
      </div>

      {/* Right side - YouTube Video (8 columns on md+, full width on small screens) */}
      

    </div>
  </div>
);

};

export default LiveClassVideo