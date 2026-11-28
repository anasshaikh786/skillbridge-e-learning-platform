import { toast } from "react-hot-toast"

import { setUser } from "../../slices/profileSlice"
import { apiConnector, errorMessage } from "../apiConnector"
import { settingsEndpoints } from "../apis"
import { logout } from "./authAPI"

const {
  UPDATE_DISPLAY_PICTURE_API,
  UPDATE_PROFILE_API,
  CHANGE_PASSWORD_API,
  DELETE_PROFILE_API,
} = settingsEndpoints

export function updateDisplayPicture(formData) {
  return async (dispatch) => {
    const toastId = toast.loading("Uploading picture...")
    try {
      const { data } = await apiConnector("PUT", UPDATE_DISPLAY_PICTURE_API, formData)
      if (!data.success) throw new Error(data.message)
      dispatch(setUser(data.data))
      toast.success("Profile picture updated", { id: toastId })
      return true
    } catch (error) {
      toast.error(errorMessage(error, "Could not update picture"), { id: toastId })
      return false
    }
  }
}

export function updateProfile(formData) {
  return async (dispatch) => {
    const toastId = toast.loading("Saving...")
    try {
      const { data } = await apiConnector("PUT", UPDATE_PROFILE_API, formData)
      if (!data.success) throw new Error(data.message)
      dispatch(setUser(data.updatedUserDetails))
      toast.success("Profile updated", { id: toastId })
      return true
    } catch (error) {
      toast.error(errorMessage(error, "Could not update profile"), { id: toastId })
      return false
    }
  }
}

export async function changePassword(formData) {
  const toastId = toast.loading("Updating password...")
  try {
    const { data } = await apiConnector("POST", CHANGE_PASSWORD_API, formData)
    if (!data.success) throw new Error(data.message)
    toast.success("Password changed", { id: toastId })
    return true
  } catch (error) {
    toast.error(errorMessage(error, "Could not change password"), { id: toastId })
    return false
  }
}

export function deleteProfile(navigate) {
  return async (dispatch) => {
    const toastId = toast.loading("Deleting account...")
    try {
      const { data } = await apiConnector("DELETE", DELETE_PROFILE_API)
      if (!data.success) throw new Error(data.message)
      toast.success("Account deleted", { id: toastId })
      dispatch(logout(navigate))
    } catch (error) {
      toast.error(errorMessage(error, "Could not delete account"), { id: toastId })
    }
  }
}
