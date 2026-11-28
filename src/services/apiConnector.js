import axios from "axios"

import { getStoredJSON } from "../utils/localStorage"

// Render's free tier sleeps after inactivity; the first request can take ~50s
export const axiosInstance = axios.create({ timeout: 75000 })

let onUnauthorized = null
// Registered once from index.js (avoids a store <-> api circular import)
export const setUnauthorizedHandler = (fn) => {
  onUnauthorized = fn
}

axiosInstance.interceptors.request.use((config) => {
  if (!config.headers?.Authorization) {
    const token = getStoredJSON("token", null)
    if (token) config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

axiosInstance.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status
    const url = error.config?.url || ""
    const hadToken = Boolean(error.config?.headers?.Authorization)
    if (status === 401 && hadToken && !url.includes("/auth/") && onUnauthorized) {
      onUnauthorized()
    }
    return Promise.reject(error)
  }
)

export const apiConnector = (method, url, bodyData, headers, params) =>
  axiosInstance({
    method,
    url,
    data: bodyData ?? undefined,
    headers: headers ?? {},
    params: params ?? undefined,
  })

// Turn any axios error into a message a user can act on
export const errorMessage = (error, fallback = "Something went wrong") => {
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.code === "ECONNABORTED")
    return "The server is taking too long (it may be waking up). Please try again."
  if (error && !error.response)
    return "Can't reach the server. It may be waking up, so try again in a few seconds."
  return error?.message || fallback
}
