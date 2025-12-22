import api from '@/lib/api';

// Types
export interface LoginCredentials {
    email: string;
    password: string;
    userType?: 'admin' | 'teacher' | 'student' | 'org_admin';
}

export interface LoginResponse {
    token: string;
    refreshToken: string;
    user: {
        id: string;
        email: string;
        name: string;
        role: 'admin' | 'teacher' | 'student' | 'org_admin';
        organizationId?: string;
    };
}

export interface RegisterData {
    email: string;
    password: string;
    name: string;
    userType: 'admin' | 'teacher' | 'student' | 'org_admin';
    organizationId?: string;
}

// Auth API functions
export const authService = {
    /**
     * Login user with credentials
     */
    login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
        const response = await api.post<LoginResponse>('/auth/login', credentials);
        return response.data;
    },

    /**
     * Register new user
     */
    register: async (data: RegisterData): Promise<LoginResponse> => {
        const response = await api.post<LoginResponse>('/auth/register', data);
        return response.data;
    },

    /**
     * Refresh authentication token
     */
    refreshToken: async (refreshToken: string): Promise<{ token: string }> => {
        const response = await api.post<{ token: string }>('/auth/refresh', {
            refreshToken,
        });
        return response.data;
    },

    /**
     * Logout user (optional backend call if needed)
     */
    logout: async (): Promise<void> => {
        // If you have a logout endpoint on backend, call it here
        // await api.post('/auth/logout');
    },

    /**
     * Get current user profile
     */
    getCurrentUser: async () => {
        const response = await api.get('/auth/me');
        return response.data;
    },

    /**
     * Update user profile
     */
    updateProfile: async (data: Partial<RegisterData>) => {
        const response = await api.put('/auth/profile', data);
        return response.data;
    },

    /**
     * Change password
     */
    changePassword: async (oldPassword: string, newPassword: string) => {
        const response = await api.post('/auth/change-password', {
            oldPassword,
            newPassword,
        });
        return response.data;
    },
};
