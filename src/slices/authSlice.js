import { createSlice } from "@reduxjs/toolkit"

import { getStoredJSON, setStoredJSON } from "../utils/localStorage"

// signupData lives in sessionStorage so refreshing /verify-email
// doesn't lose the form (and the OTP step), a common cause of the OTP flow breaking.
const initialState = {
  signupData: getStoredJSON("signupData", null, sessionStorage),
  loading: false,
  token: getStoredJSON("token", null),
}

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    setSignupData(state, action) {
      state.signupData = action.payload
      setStoredJSON("signupData", action.payload, sessionStorage)
    },
    setLoading(state, action) {
      state.loading = action.payload
    },
    setToken(state, action) {
      state.token = action.payload
      setStoredJSON("token", action.payload)
    },
  },
})

export const { setSignupData, setLoading, setToken } = authSlice.actions
export default authSlice.reducer
