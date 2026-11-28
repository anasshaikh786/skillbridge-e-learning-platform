import { createSlice } from "@reduxjs/toolkit"

import { getStoredJSON, setStoredJSON } from "../utils/localStorage"

const persist = (state) => {
  setStoredJSON("cart", state.cart)
  setStoredJSON("total", state.total)
  setStoredJSON("totalItems", state.totalItems)
}

const recalc = (state) => {
  state.totalItems = state.cart.length
  state.total = state.cart.reduce((sum, c) => sum + (c.price || 0), 0)
  persist(state)
}

const initialState = {
  cart: getStoredJSON("cart", []),
  total: getStoredJSON("total", 0),
  totalItems: getStoredJSON("totalItems", 0),
}

// Reducers stay pure; toasts are shown by the callers
const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    addToCart: (state, action) => {
      const course = action.payload
      if (state.cart.some((item) => item._id === course._id)) return
      state.cart.push({
        _id: course._id,
        courseName: course.courseName,
        thumbnail: course.thumbnail,
        price: course.price || 0,
        instructor: course.instructor,
        ratingAndReviews: course.ratingAndReviews,
        category: course.category,
        level: course.level,
      })
      recalc(state)
    },
    removeFromCart: (state, action) => {
      state.cart = state.cart.filter((item) => item._id !== action.payload)
      recalc(state)
    },
    resetCart: (state) => {
      state.cart = []
      recalc(state)
    },
  },
})

export const { addToCart, removeFromCart, resetCart } = cartSlice.actions
export default cartSlice.reducer
