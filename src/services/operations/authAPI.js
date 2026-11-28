import { toast } from "react-hot-toast"

import { setLoading, setSignupData, setToken } from "../../slices/authSlice"
import { resetCart } from "../../slices/cartSlice"
import { setUser } from "../../slices/profileSlice"
import { apiConnector, errorMessage } from "../apiConnector"
import { endpoints } from "../apis"

const { SENDOTP_API, SIGNUP_API, LOGIN_API, RESETPASSTOKEN_API, RESETPASSWORD_API } =
  endpoints

const landingPath = (user) =>
  user?.accountType === "Instructor" ? "/dashboard/instructor" : "/dashboard/enrolled-courses"

/**
 * Request a verification code. Resolves to
 * { ok: true, expiresIn, resendAfter } or { ok: false, message, retryAfter }.
 */
export function sendOtp(email) {
  return async (dispatch) => {
    dispatch(setLoading(true))
    try {
      const { data } = await apiConnector("POST", SENDOTP_API, { email })
      if (!data.success) throw new Error(data.message)
      return { ok: true, expiresIn: data.expiresIn, resendAfter: data.resendAfter }
    } catch (error) {
      return {
        ok: false,
        message: errorMessage(error, "Could not send the verification code"),
        retryAfter: error.response?.data?.retryAfter,
      }
    } finally {
      dispatch(setLoading(false))
    }
  }
}

/**
 * Verify OTP + create the account. The server logs the user in on success.
 * Resolves to { ok: true } or { ok: false, message, code, attemptsLeft }.
 */
export function signUp(signupData, otp, navigate) {
  return async (dispatch) => {
    dispatch(setLoading(true))
    try {
      const { data } = await apiConnector("POST", SIGNUP_API, { ...signupData, otp })
      if (!data.success) throw new Error(data.message)
      dispatch(setToken(data.token))
      dispatch(setUser(data.user))
      dispatch(setSignupData(null))
      toast.success(`Welcome to SkillBridge, ${data.user.firstName}!`)
      navigate(landingPath(data.user), { replace: true })
      return { ok: true }
    } catch (error) {
      return {
        ok: false,
        message: errorMessage(error, "Signup failed"),
        code: error.response?.data?.code,
        attemptsLeft: error.response?.data?.attemptsLeft,
      }
    } finally {
      dispatch(setLoading(false))
    }
  }
}

export function login(email, password, navigate, redirectTo) {
  return async (dispatch) => {
    dispatch(setLoading(true))
    try {
      const { data } = await apiConnector("POST", LOGIN_API, { email, password })
      if (!data.success) throw new Error(data.message)
      dispatch(setToken(data.token))
      dispatch(setUser(data.user))
      toast.success(`Welcome back, ${data.user.firstName}!`)
      navigate(redirectTo || landingPath(data.user), { replace: true })
      return { ok: true }
    } catch (error) {
      return { ok: false, message: errorMessage(error, "Login failed") }
    } finally {
      dispatch(setLoading(false))
    }
  }
}

export function getPasswordResetToken(email) {
  return async (dispatch) => {
    dispatch(setLoading(true))
    try {
      const { data } = await apiConnector("POST", RESETPASSTOKEN_API, { email })
      if (!data.success) throw new Error(data.message)
      return { ok: true }
    } catch (error) {
      return { ok: false, message: errorMessage(error, "Could not send reset email") }
    } finally {
      dispatch(setLoading(false))
    }
  }
}

export function resetPassword(password, confirmPassword, token, navigate) {
  return async (dispatch) => {
    dispatch(setLoading(true))
    try {
      const { data } = await apiConnector("POST", RESETPASSWORD_API, {
        password,
        confirmPassword,
        token,
      })
      if (!data.success) throw new Error(data.message)
      toast.success("Password updated. Please log in.")
      navigate("/login")
      return { ok: true }
    } catch (error) {
      return { ok: false, message: errorMessage(error, "Could not reset password") }
    } finally {
      dispatch(setLoading(false))
    }
  }
}

// Clear all client-side session state (no navigation / toast)
export function clearSession() {
  return (dispatch) => {
    dispatch(setToken(null))
    dispatch(setUser(null))
    dispatch(resetCart())
  }
}

export function logout(navigate) {
  return (dispatch) => {
    dispatch(clearSession())
    toast.success("Logged out")
    navigate("/")
  }
}
