import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const ExpoSSRStorage = {
  getItem: (key: string) => {
    if (typeof window === 'undefined') {
      return Promise.resolve(null);
    }
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    return AsyncStorage.getItem(key);
  },
  setItem: (key: string, value: string) => {
    if (typeof window === 'undefined') {
      return Promise.resolve();
    }
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    return AsyncStorage.setItem(key, value);
  },
  removeItem: (key: string) => {
    if (typeof window === 'undefined') {
      return Promise.resolve();
    }
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    return AsyncStorage.removeItem(key);
  },
};

const supabaseUrl: string = process.env.EXPO_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey: string = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '';

// Guard against placeholder or missing values
export const isSupabaseConfigured = 
  supabaseUrl !== '' && 
  supabaseUrl !== 'https://your-project-url.supabase.co' && 
  supabaseAnonKey !== '' && 
  supabaseAnonKey !== 'your-anon-key';

const mockSupabase = {
  from: () => ({
    select: () => ({ 
      order: () => Promise.resolve({ data: [], error: null }), 
      eq: () => Promise.resolve({ data: [], error: null }),
      descending: () => Promise.resolve({ data: [], error: null }),
      single: () => Promise.resolve({ data: null, error: null }),
    }),
    update: () => ({ eq: () => Promise.resolve({ error: null }) }),
    insert: () => Promise.resolve({ error: null }),
    delete: () => ({ eq: () => Promise.resolve({ error: null }) }),
  }),
  channel: () => {
    const channelMock = {
      on: () => channelMock,
      subscribe: () => ({ unsubscribe: () => {} }),
    };
    return channelMock;
  },
  rpc: () => Promise.resolve({ data: null, error: null }),
  removeChannel: () => {},
  auth: {
    getSession: () => Promise.resolve({ data: { session: null }, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
    startAutoRefresh: () => {},
    stopAutoRefresh: () => {},
  }
} as any;

const isSsr = typeof window === 'undefined';

// Only create the client if we have valid-looking credentials.
export const supabase = isSupabaseConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: isSsr ? undefined : ExpoSSRStorage,
        autoRefreshToken: !isSsr,
        persistSession: !isSsr,
        detectSessionInUrl: false,
      },
    })
  : mockSupabase;

if (typeof window !== 'undefined' && isSupabaseConfigured) {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') {
      supabase.auth.startAutoRefresh();
    } else {
      supabase.auth.stopAutoRefresh();
    }
  });
}
