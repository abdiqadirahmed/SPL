import React, { useState, useEffect } from 'react';
import type { User, UserRole, Passwords } from '../types';
import { AuthContext } from './AuthContextContext';
import { supabase } from '../lib/supabase';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Check initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        // Mock role based on successful login, since real RBAC requires Supabase JWT claims or a profiles table
        setUser({
          id: session.user.id,
          role: 'super', 
          name: session.user.email || 'Admin User'
        });
      }
      setIsLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        setUser({
          id: session.user.id,
          role: 'super',
          name: session.user.email || 'Admin User'
        });
      } else {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setIsLoading(false);
    
    if (error) {
      console.error('Login error:', error.message);
      return false;
    }
    
    return !!data.user;
  };

  const logout = async () => {
    setIsLoading(true);
    await supabase.auth.signOut();
    setUser(null);
    setIsLoading(false);
  };

  // Dummy implementation for changePasswords since it's not supported via simple auth without admin api
  const changePasswords = () => {};
  const passwords: Passwords = { super: '', admin: '' };

  return (
    <AuthContext.Provider value={{ user, isLoggedIn: !!user, login: login as any, logout, isLoading, changePasswords, passwords }}>
      {children}
    </AuthContext.Provider>
  );
}
