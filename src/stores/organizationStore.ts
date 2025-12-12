import { create } from 'zustand';

interface Organization {
    _id: string;
    name: string;
    type: 'school' | 'college' | 'university';
    createdAt: string;
    updatedAt: string;
    stats?: {
        teachers: number;
        students: number;
        classes: number;
    };
}

interface OrganizationState {
    organizations: Organization[];
    currentOrganization: Organization | null;
    setOrganizations: (organizations: Organization[]) => void;
    selectOrganization: (organization: Organization | null) => void;
    addOrganization: (organization: Organization) => void;
    updateOrganization: (id: string, updates: Partial<Organization>) => void;
    removeOrganization: (id: string) => void;
}

export const useOrganizationStore = create<OrganizationState>((set) => ({
    organizations: [],
    currentOrganization: null,
    setOrganizations: (organizations) => set({ organizations }),
    selectOrganization: (organization) => set({ currentOrganization: organization }),
    addOrganization: (organization) =>
        set((state) => ({ organizations: [organization, ...state.organizations] })),
    updateOrganization: (id, updates) =>
        set((state) => ({
            organizations: state.organizations.map((org) =>
                org._id === id ? { ...org, ...updates } : org
            ),
            currentOrganization:
                state.currentOrganization?._id === id
                    ? { ...state.currentOrganization, ...updates }
                    : state.currentOrganization,
        })),
    removeOrganization: (id) =>
        set((state) => ({
            organizations: state.organizations.filter((org) => org._id !== id),
            currentOrganization:
                state.currentOrganization?._id === id ? null : state.currentOrganization,
        })),
}));
