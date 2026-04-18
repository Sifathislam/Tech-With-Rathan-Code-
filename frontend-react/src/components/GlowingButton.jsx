import React from 'react';

const GlowingButton = ({ text, onClick }) => {
  return (
    <button className="btn glowing-button" onClick={onClick}>
      Click here
    </button>
  );
};

export default GlowingButton;