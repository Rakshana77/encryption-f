# Encrypted Dynamic Form - Frontend

This is the React frontend for the encrypted dynamic form project.

The form loads encrypted field definitions from the backend, decrypts them using AES-256-CBC, and then displays one field at a time. After each field is filled and the user clicks outside or presses Enter, the input disappears and the next field appears. When all fields are completed, the form automatically submits the data to the backend.

---

## Features

- Fetches encrypted form metadata from backend
- Decrypts fields using CryptoJS (AES-256-CBC)
- Detects and ignores invalid/decoy fields
- Shows one field at a time
- Auto-submits when all inputs are filled
- Responsive UI

---

## Tech Used

- React (Functional Components + Hooks)
- Axios
- CryptoJS
- Bootstrap

---

## How to Run

1. Make sure the backend is running.
2. Install dependencies:

```sh
npm install
