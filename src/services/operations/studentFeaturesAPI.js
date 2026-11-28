import { toast } from "react-hot-toast"

import { resetCart } from "../../slices/cartSlice"
import { setPaymentLoading } from "../../slices/courseSlice"
import { apiConnector, errorMessage } from "../apiConnector"
import { studentEndpoints } from "../apis"
import { getUserDetails } from "./profileAPI"

const { COURSE_PAYMENT_API, COURSE_VERIFY_API, SEND_PAYMENT_SUCCESS_EMAIL_API } =
  studentEndpoints

function loadScript(src) {
  return new Promise((resolve) => {
    if (document.querySelector(`script[src="${src}"]`)) return resolve(true)
    const script = document.createElement("script")
    script.src = src
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

const afterEnroll = (dispatch, navigate, message) => {
  toast.success(message)
  dispatch(resetCart())
  dispatch(getUserDetails())
  navigate("/dashboard/enrolled-courses")
}

/**
 * Purchase / enroll. Free courses (and the server's demo mode) enroll
 * immediately; paid courses open Razorpay checkout.
 */
export async function buyCourse(courses, user, navigate, dispatch) {
  const toastId = toast.loading("Preparing checkout...")
  dispatch(setPaymentLoading(true))
  try {
    const { data } = await apiConnector("POST", COURSE_PAYMENT_API, { courses })
    if (!data.success) throw new Error(data.message)

    if (data.enrolled) {
      toast.dismiss(toastId)
      afterEnroll(dispatch, navigate, data.message || "You're enrolled!")
      return
    }

    const loaded = await loadScript("https://checkout.razorpay.com/v1/checkout.js")
    if (!loaded) throw new Error("Payment SDK failed to load. Check your connection.")

    const order = data.data
    const rzp = new window.Razorpay({
      key: data.key || process.env.REACT_APP_RAZORPAY_KEY,
      currency: order.currency,
      amount: `${order.amount}`,
      order_id: order.id,
      name: "SkillBridge",
      description: "Course purchase",
      prefill: {
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
      },
      theme: { color: "#7262F5" },
      handler: (response) => {
        sendPaymentSuccessEmail(response, order.amount)
        verifyPayment({ ...response, courses }, navigate, dispatch)
      },
      modal: { ondismiss: () => dispatch(setPaymentLoading(false)) },
    })
    rzp.on("payment.failed", () => {
      toast.error("Payment failed. You have not been charged.")
      dispatch(setPaymentLoading(false))
    })
    toast.dismiss(toastId)
    rzp.open()
  } catch (error) {
    toast.error(errorMessage(error, "Could not start checkout"), { id: toastId })
    dispatch(setPaymentLoading(false))
  }
}

async function verifyPayment(bodyData, navigate, dispatch) {
  const toastId = toast.loading("Verifying payment...")
  try {
    const { data } = await apiConnector("POST", COURSE_VERIFY_API, bodyData)
    if (!data.success) throw new Error(data.message)
    toast.dismiss(toastId)
    afterEnroll(dispatch, navigate, "Payment successful. You're enrolled!")
  } catch (error) {
    toast.error(errorMessage(error, "Could not verify payment"), { id: toastId })
  } finally {
    dispatch(setPaymentLoading(false))
  }
}

async function sendPaymentSuccessEmail(response, amount) {
  try {
    await apiConnector("POST", SEND_PAYMENT_SUCCESS_EMAIL_API, {
      orderId: response.razorpay_order_id,
      paymentId: response.razorpay_payment_id,
      amount,
    })
  } catch (error) {
    // best-effort
  }
}
