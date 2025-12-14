import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
    id: string;
    email: string;
    name: string;
    role: 'admin' | 'teacher' | 'student' | 'org_admin';
    organizationId?: string;
}

interface AuthState {
    user: User | null;
    token: string | null;
    refreshToken: string | null;
    isAuthenticated: boolean;
    login: (user: User, token: string, refreshToken: string) => void;
    logout: () => void;
    setUser: (user: User) => void;
    updateToken: (token: string) => void;
}

export const useAuthStore = create<AuthState>()(
    persist(
        (set) => ({
            user: null,
            token: null,
            refreshToken: null,
            isAuthenticated: false,
            login: (user, token, refreshToken) => {
                localStorage.setItem('token', token);
                localStorage.setItem('refreshToken', refreshToken);
                set({ user, token, refreshToken, isAuthenticated: true });
            },
            logout: () => {
                localStorage.removeItem('token');
                localStorage.removeItem('refreshToken');
                set({ user: null, token: null, refreshToken: null, isAuthenticated: false });
            },
            setUser: (user) => set({ user }),
            updateToken: (token) => {
                localStorage.setItem('token', token);
                set({ token });
            },
        }),
        {
            name: 'auth-storage',
        }
    )
);
