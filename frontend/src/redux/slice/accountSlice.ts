import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface AccountState {
  isLoading: boolean;
  isAuthenticated: boolean;
  accessToken: string;
  user: IAccount;
}

const emptyUser: IAccount = {
  id: 0,
  email: '',
  name: '',
  role: {
    id: 0,
    name: '',
  },
  permissions: [],
};

const initialState: AccountState = {
  isLoading: true,
  isAuthenticated: false,
  accessToken: '',
  user: emptyUser,
};

export const accountSlice = createSlice({
  name: 'account',
  initialState,
  reducers: {
    setUserLoginInfo: (
      state,
      action: PayloadAction<{ access_token: string; user: IAccount }>,
    ) => {
      state.isLoading = false;
      state.isAuthenticated = true;
      state.accessToken = action.payload.access_token;
      state.user = action.payload.user;
    },
    setLogout: (state) => {
      state.isLoading = false;
      state.isAuthenticated = false;
      state.accessToken = '';
      state.user = emptyUser;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
  },
});

export const { setUserLoginInfo, setLogout, setLoading } = accountSlice.actions;

export default accountSlice.reducer;
