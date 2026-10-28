import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface ICartItem {
  productId: number;
  name: string;
  price: number;
  imageUrl: string;
  stock: number;
  quantity: number;
}

interface CartState {
  items: ICartItem[];
}

const loadCartFromStorage = (): ICartItem[] => {
  try {
    const raw = localStorage.getItem('cart');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch {
    // ignore parse error
  }
  return [];
};

const initialState: CartState = {
  items: loadCartFromStorage(),
};

const clampQuantity = (quantity: number, stock: number): number => {
  const maxAllowed = Math.min(10, Math.max(1, stock));
  return Math.max(1, Math.min(maxAllowed, quantity));
};

export const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToCart: (state, action: PayloadAction<ICartItem>) => {
      const item = action.payload;
      const existing = state.items.find((i) => i.productId === item.productId);
      if (existing) {
        existing.stock = item.stock; // keep latest stock
        existing.quantity = clampQuantity(
          existing.quantity + item.quantity,
          existing.stock,
        );
      } else {
        state.items.push({
          ...item,
          quantity: clampQuantity(item.quantity, item.stock),
        });
      }
    },
    updateQuantity: (
      state,
      action: PayloadAction<{ productId: number; quantity: number }>,
    ) => {
      const existing = state.items.find(
        (i) => i.productId === action.payload.productId,
      );
      if (existing) {
        existing.quantity = clampQuantity(
          action.payload.quantity,
          existing.stock,
        );
      }
    },
    removeFromCart: (state, action: PayloadAction<number>) => {
      state.items = state.items.filter((i) => i.productId !== action.payload);
    },
    clearCart: (state) => {
      state.items = [];
    },
  },
});

export const { addToCart, updateQuantity, removeFromCart, clearCart } =
  cartSlice.actions;

export default cartSlice.reducer;
