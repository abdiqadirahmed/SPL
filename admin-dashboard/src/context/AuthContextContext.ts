import { createContext } from 'react';
import type { User, Passwords } from '../types';

export interface AuthContextType {
  user: User | null;
  isLoggedIn: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
  changePasswords: (newSuper: string, newAdmin: string) => void;
  passwords: Passwords;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
