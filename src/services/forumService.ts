import api from '@/lib/api';

export interface Comment {
    _id: string;
    author: string;
    authorName: string;
    authorRole: 'student' | 'teacher' | 'org_admin';
    content: string;
    createdAt: string;
}

export interface ForumPost {
    _id: string;
    classId: string;
    author: string;
    authorName: string;
    authorRole: 'student' | 'teacher' | 'org_admin';
    title: string;
    content: string;
    isPinned: boolean;
    comments: Comment[];
    createdAt: string;
    updatedAt: string;
    lastReadAt?: string | null;
}


export const getPostById = async (postId: string) => {
    const response = await api.get<ForumPost>(`/forums/posts/${postId}`);
    return response.data;
};

export const getPostsByClass = async (classId: string) => {
    const response = await api.get<ForumPost[]>(`/forums/${classId}/posts`);
    return response.data;
};

export const createPost = async (classId: string, title: string, content: string) => {
    const response = await api.post<ForumPost>(`/forums/${classId}/posts`, { title, content });
    return response.data;
};

export const addComment = async (postId: string, content: string) => {
    const response = await api.post<ForumPost>(`/forums/posts/${postId}/comments`, { content });
    return response.data;
};

export const togglePin = async (postId: string) => {
    const response = await api.patch(`/forums/posts/${postId}/pin`);
    return response.data;
};

export const deletePost = async (postId: string) => {
    const response = await api.delete(`/forums/posts/${postId}`);
    return response.data;
};

export const deleteComment = async (postId: string, commentId: string) => {
    const response = await api.delete(`/forums/posts/${postId}/comments/${commentId}`);
    return response.data;
};

export const markPostAsRead = async (postId: string) => {
    const response = await api.post(`/forums/posts/${postId}/read`);
    return response.data;
};
