import axios from 'axios';
import { Note, CreateNoteData, UpdateNoteData } from '../types/note';

const API_URL = 'http://localhost:5000/api/notes';

const getAuthHeader = () => {
    const token = localStorage.getItem('token');
    return {
        headers: {
            Authorization: `Bearer ${token}`,
        },
    };
};

export const getNotes = async (): Promise<Note[]> => {
    const response = await axios.get(API_URL, getAuthHeader());
    return response.data.data;
};

export const createNote = async (noteData: CreateNoteData): Promise<Note> => {
    const response = await axios.post(API_URL, noteData, getAuthHeader());
    return response.data.data;
};

export const updateNote = async (id: string, noteData: UpdateNoteData): Promise<Note> => {
    const response = await axios.put(`${API_URL}/${id}`, noteData, getAuthHeader());
    return response.data.data;
};

export const deleteNote = async (id: string): Promise<void> => {
    await axios.delete(`${API_URL}/${id}`, getAuthHeader());
};
