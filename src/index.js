import React from "react"
import ReactDOM from "react-dom/client"
import { configureStore } from "@reduxjs/toolkit"
import { Toaster } from "react-hot-toast"
import { Provider } from "react-redux"
import { BrowserRouter } from "react-router-dom"

import App from "./App"
import rootReducer from "./reducer"
import { setUnauthorizedHandler } from "./services/apiConnector"
import { clearSession } from "./services/operations/authAPI"

const store = configureStore({ reducer: rootReducer })

// Expired/invalid token anywhere -> clear the session once and go to login
let handling = false
setUnauthorizedHandler(() => {
  if (handling) return
  handling = true
  store.dispatch(clearSession())
  window.location.assign("/login?expired=1")
})

const root = ReactDOM.createRoot(document.getElementById("root"))
root.render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <App />
        <Toaster
          position="top-center"
          toastOptions={{
            style: {
              background: "#11162A",
              color: "#F3F4FA",
              border: "1px solid #232B4A",
              borderRadius: "12px",
              fontSize: "14px",
            },
            success: { iconTheme: { primary: "#3EE0A1", secondary: "#11162A" } },
            error: { iconTheme: { primary: "#FF6B8B", secondary: "#11162A" } },
          }}
        />
      </BrowserRouter>
    </Provider>
  </React.StrictMode>
)
