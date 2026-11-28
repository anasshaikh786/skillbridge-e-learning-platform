import { createSlice } from "@reduxjs/toolkit"

import { getStoredJSON, setStoredJSON } from "../utils/localStorage"

export const avatarFor = (user) =>
  user?.image ||
  `https://api.dicebear.com/7.x/initials/svg?backgroundColor=7262f5&seed=${encodeURIComponent(
    `${user?.firstName || ""} ${user?.lastName || ""}`
  )}`

// The user is cached so role-based routes exist immediately on refresh
// (previously /dashboard/my-courses 404'd until the profile request returned).
const initialState = {
  user: getStoredJSON("user", null),
  loading: false,
}

const profileSlice = createSlice({
  name: "profile",
  initialState,
  reducers: {
    setUser(state, action) {
      state.user = action.payload
        ? { ...action.payload, image: avatarFor(action.payload) }
        : null
      setStoredJSON("user", state.user)
    },
    setWishlist(state, action) {
      if (!state.user) return
      state.user.wishlist = action.payload
      setStoredJSON("user", state.user)
    },
    setLoading(state, action) {
      state.loading = action.payload
    },
  },
})

export const { setUser, setWishlist, setLoading } = profileSlice.actions
export default profileSlice.reducer
