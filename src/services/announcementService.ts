import api from '@/lib/api';

export interface Announcement {
    _id: string;
    title: string;
    content: string;
    link?: string;
    severity?: 'info' | 'warning' | 'urgent';
    targetAudience?: 'students' | 'teachers' | 'both';
    authorId: {
        _id: string;
        name: string;
        role: string;
    };
    targetClassIds: string[] | { _id: string; name: string }[];
    createdAt: string;
}

export const announcementService = {
    createAnnouncement: async (data: { title: string; content: string; link?: string; severity?: 'info' | 'warning' | 'urgent'; targetAudience?: 'students' | 'teachers' | 'both'; targetClassIds: string[] }) => {
        const response = await api.post('/announcements', data);
        return response.data;
    },

    getMyAnnouncements: async () => {
        const response = await api.get('/announcements/my-announcements');
        return response.data;
    },

    getOrgAnnouncements: async () => {
        const response = await api.get('/announcements/org-announcements');
        return response.data;
    }
};
