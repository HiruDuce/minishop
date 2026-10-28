import { configureStore } from '@reduxjs/toolkit';
import accountReducer from './slice/accountSlice';
import cartReducer from './slice/cartSlice';

export const store = configureStore({
  reducer: {
    account: accountReducer,
    cart: cartReducer,
  },
});

store.subscribe(() => {
  try {
    const state = store.getState();
    localStorage.setItem('cart', JSON.stringify(state.cart.items));
  } catch {
    // ignore write error
  }
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
