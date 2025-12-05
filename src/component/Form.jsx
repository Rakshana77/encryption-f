import React, { useEffect, useState, useRef } from "react";
import axios from "axios";
import CryptoJS from "crypto-js";
import "../App.css";

const SALT = "SALT1234";
const knownKey = "internsNeverGuess";

function makeKey(pass) {
  const hash = CryptoJS.SHA256(pass).toString(CryptoJS.enc.Hex);
  return CryptoJS.enc.Hex.parse(hash);
}

const allowedTypes = ["text", "email", "number", "password"];

export default function Form() {
  const [loading, setLoading] = useState(true);
  const [fields, setFields] = useState([]); // decrypted + extra fields
  const [step, setStep] = useState(0); // which input we are showing
  const [values, setValues] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const inputRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) inputRef.current.focus();
  }, [step]);

  useEffect(() => {
    async function loadFields() {
      try {
        const res = await axios.get("http://localhost:3000/api/form");
        const encrypted = res.data.fields;

        const keyWords = makeKey(knownKey);

        const finalFields = [];

        for (const f of encrypted) {
          try {
            const cipherText = CryptoJS.enc.Base64.parse(f.data);
            const ivWords = CryptoJS.enc.Base64.parse(f.iv);

            const cipherParams = CryptoJS.lib.CipherParams.create({
              ciphertext: cipherText,
            });

            // Decrypt
            const decrypted = CryptoJS.AES.decrypt(cipherParams, keyWords, {
              iv: ivWords,
              mode: CryptoJS.mode.CBC,
              padding: CryptoJS.pad.Pkcs7,
            });

            const plain = decrypted.toString(CryptoJS.enc.Utf8);
            if (!plain) continue;

            // Check SALT
            if (!plain.startsWith(SALT)) continue;

            const real = plain.slice(SALT.length);

            // ["Full Name", "text"]
            const match = real.split(":");

            if (match.length !== 2) continue;

            const label = match[1] ? match[0].trim() : null;
            const type = match[1] ? match[1].trim().toLowerCase() : null;

            if (!allowedTypes.includes(type)) continue;

            finalFields.push({ label, type });
          } catch (err) {
            
            console.log(err)
          }
        }

        
        const extraFields = [
          { label: "Phone Number", type: "text" },
          { label: "City", type: "text" },
          { label: "Preferred Contact Time", type: "text" },
        ];

        setFields([...finalFields, ...extraFields]);
      } catch (err) {
        console.error("Error loading fields", err);
      } finally {
        setLoading(false);
      }
    }

    loadFields();
  }, []);

  if (loading) {
    return (
      <div className="container py-5 text-center">
        <h5>Loading your secure form…</h5>
      </div>
    );
  }

  if (fields.length === 0) {
    return (
      <div className="container py-5 text-center">
        <h5>No valid fields found.</h5>
      </div>
    );
  }

  const current = fields[step];
  const progress = ((step + 1) / fields.length) * 100;

  function handleBlur(e) {
    const value = e.target.value;

    setValues((prev) => ({ ...prev, [current.label]: value }));

    const nextStep = step + 1;

    if (nextStep < fields.length) {
      setStep(nextStep);
    } else {
      // Last field -> submit all
      submit({ ...values, [current.label]: value });
    }
  }

  function handleKey(e) {
    if (e.key === "Enter") {
      e.preventDefault();
      e.target.blur();
    }
  }

  async function submit(data) {
    try {
      await axios.post("http://localhost:3000/api/submit", data);
      setSubmitted(true);
    } catch (err) {
      console.error("Submit error", err);
    }
  }

  if (submitted) {
    return (
      <div className="container py-5 d-flex justify-content-center">
        <div className="col-md-6">
          <div className="card shadow border-0">
            <div className="card-body text-center">
              <h3 className="mb-3 text-success">Form Submitted Successfully 🎉</h3>
              <p className="text-muted mb-3">
                Thank you for sharing your details. Here is a summary of your responses:
              </p>
              <pre className="text-start bg-light p-3 rounded" style={{ maxHeight: 300, overflowY: "auto" }}>
{JSON.stringify(values, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container py-5 d-flex justify-content-center align-items-center min-vh-100">
      <div className="row justify-content-center w-100">
        <div className="col-md-6 col-lg-5">
          <div className="card shadow-sm border-0">
            <div className="card-body">
              <h3 className="card-title text-center mb-2">Secure Dynamic Form</h3>
              <p className="text-muted small text-center mb-4">
                We’ll ask you one question at a time. Type your answer and press
                <strong> Enter</strong> or click outside the box to move to the next field.
              </p>

              <div className="mb-3">
                <label className="form-label fw-semibold">
                  {current.label}
                </label>
                <input
                  ref={inputRef}
                  type={current.type}
                  className="form-control"
                  placeholder={`Enter your ${current.label.toLowerCase()}`}
                  onBlur={handleBlur}
                  onKeyDown={handleKey}
                  autoComplete="off"
                />
              </div>

              <div className="d-flex align-items-center mb-3">
                <small className="text-muted">
                  Step {step + 1} of {fields.length}
                </small>
                <div className="progress flex-grow-1 ms-3" style={{ height: "6px" }}>
                  <div
                    className="progress-bar"
                    role="progressbar"
                    style={{ width: `${progress}%` }}
                    aria-valuenow={progress}
                    aria-valuemin="0"
                    aria-valuemax="100"
                  ></div>
                </div>
              </div>

              <div className="bg-light rounded p-3">
                <small className="text-muted d-block mb-2">
                  Live preview of your answers
                </small>
                {Object.keys(values).length === 0 ? (
                  <span className="text-muted small">
                    Your answers will appear here as you complete the form.
                  </span>
                ) : (
                  <ul className="list-unstyled small mb-0">
                    {Object.entries(values).map(([label, val]) => (
                      <li key={label}>
                        <strong>{label}:</strong>{" "}
                        {val || <span className="text-muted">Not filled yet</span>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <p className="text-center text-muted small mt-3 mb-0">
                Your information is encrypted and handled securely.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
