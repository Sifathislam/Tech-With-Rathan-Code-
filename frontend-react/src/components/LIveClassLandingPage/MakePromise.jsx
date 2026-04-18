import { useState, useEffect } from "react";
import axiosInstance from "../../../axiosInstance";

const MakeAPromise = ({ setIsPromiseSelected, setSelectedPromiseId }) => {
  const [promiseStep, setPromiseStep] = useState(null);
  const [selectedOption, setSelectedOption] = useState("");

  // Fetch promise step from API
  useEffect(() => {
    const fetchPromiseStep = async () => {
      try {
        const response = await axiosInstance.get("live-classes/promise-steps/");
        // Assuming you want the first step
        setPromiseStep(response.data[0]);
      } catch (error) {
        console.error("Error fetching promise step:", error);
      }
    };

    fetchPromiseStep();
  }, []);

  const handleSelect = (e) => {
    const optionId = e.target.value;
    
    if (optionId) {
      const selectedOpt = promiseStep.options.find(
        (opt) => opt.id === parseInt(optionId)
      );
      
      setSelectedOption(selectedOpt?.text || "");
      setSelectedPromiseId(parseInt(optionId));
      setIsPromiseSelected(true);
    } else {
      setSelectedOption("");
      setSelectedPromiseId(null);
      setIsPromiseSelected(false);
    }
  };

  if (!promiseStep) return <p className="text-light">Loading...</p>;

  return (
    <div className="card-custom p-4 mt-4">
      <h2 className="mb-3 promise-heading" style={{ color: "#fff" }}>
        {promiseStep.heading.split(" ").map((word, i) =>
          word === "Promise" || word ==="to"|| word==="Yourself" ? (
            <span key={i} className="gradient-text">
              {word}{" "}
            </span>
          ) : (
            word + " "
          )
        )}
      </h2>

      <p
        className="text-light"
        dangerouslySetInnerHTML={{ __html: promiseStep.description }}
      ></p>

      {/* Dropdown Section */}
      <div className="mt-0">
        <select
          id="promise"
          className="form-select"
          value={selectedOption ? promiseStep.options.find(opt => opt.text === selectedOption)?.id || "" : ""}
          onChange={handleSelect}
          style={{
            backgroundColor: "rgb(22,27,34)",
            border: "1px solid rgba(255, 255, 255, 0.2)",
            padding: "12px",
            borderRadius: "12px",
            cursor: "pointer",
          }}
        >
          <option value="" className="text-light">
            Make a promise <span className="text-danger">*</span>
          </option>
          {promiseStep.options
            .sort((a, b) => a.order - b.order)
            .map((option) => (
              <option key={option.id} value={option.id} className="text-light">
                {option.text}
              </option>
            ))}
        </select>

        {selectedOption && (
          <div
            className="mt-4 p-3 rounded text-center text-light"
            style={{
              background: "rgba(0, 217, 255, 0.1)",
              border: "2px solid var(--accent-teal)",
              transition: "all 0.3s ease",
            }}
          >
            <h5 className="mb-0 text-light">{selectedOption}</h5>
          </div>
        )}
      </div>
    </div>
  );
};

export default MakeAPromise;