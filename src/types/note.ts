export interface Note {
    _id: string;
    user: string;
    title: string;
    content: string;
    color: string;
    tags: string[];
    isPinned: boolean;
    classId?: { _id: string; name: string } | string;
    sharedBy?: { _id: string; name: string } | string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateNoteData {
    title: string;
    content: string;
    color?: string;
    tags?: string[];
    isPinned?: boolean;
    classId?: string;
}

export interface UpdateNoteData {
    title?: string;
    content?: string;
    color?: string;
    tags?: string[];
    isPinned?: boolean;
}
