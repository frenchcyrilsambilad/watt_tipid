import { create } from "zustand";
import { User } from "../types";

export type AuthView =
  | "landing"
  | "login"
  | "register"
  | "verify_register"
  | "forgot_password"
  | "reset_password";

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  registeredEmail: string;
  /** The address a password-reset code was last requested for */
  resetEmail: string;
  /** A one-off message above the sign-in form, e.g. after a password reset */
  loginNotice: string | null;
  authView: AuthView;
  setUser: (user: User | null) => void;
  setLoading: (isLoading: boolean) => void;
  setRegisteredEmail: (email: string) => void;
  setAuthView: (view: AuthView) => void;
  setResetEmail: (email: string) => void;
  setLoginNotice: (notice: string | null) => void;
  clearRegisteredEmail: () => void;
  clear: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  registeredEmail: "",
  resetEmail: "",
  loginNotice: null,
  authView: "landing",

  setUser: (user: User | null) =>
    set({
      user,
      isAuthenticated: !!user,
      isLoading: false,
    }),

  setLoading: (isLoading: boolean) =>
    set({
      isLoading,
    }),

  setRegisteredEmail: (email: string) =>
    set({
      registeredEmail: email,
    }),

  setAuthView: (view: AuthView) =>
    set({
      authView: view,
    }),

  setResetEmail: (email: string) =>
    set({
      resetEmail: email,
    }),

  setLoginNotice: (notice: string | null) =>
    set({
      loginNotice: notice,
    }),

  clearRegisteredEmail: () =>
    set({
      registeredEmail: "",
    }),

  clear: () =>
    set({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      registeredEmail: "",
      resetEmail: "",
      loginNotice: null,
      authView: "landing",
    }),
}));
