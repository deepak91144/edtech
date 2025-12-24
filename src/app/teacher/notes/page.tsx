'use client';

import React, { useEffect, useState } from 'react';
import { Note, UpdateNoteData } from '@/types/note';
import { getNotes, createNote, updateNote, deleteNote } from '@/services/notes';
import NoteCard from '@/components/notes/NoteCard';
import { Plus, X } from 'lucide-react';
import { useToast } from '@/hooks/useToast';
import api from '@/lib/api'; // For fetching classes

const NOTE_COLORS = ['#FBF8CC', '#FDE4CF', '#FFCFD2', '#F1C0E8', '#CFFAFE', '#D3FFCE'];

interface ClassOption {
    _id: string;
    name: string;
}

export default function TeacherNotesPage() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [classes, setClasses] = useState<ClassOption[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    const { showToast, showConfirm } = useToast();

    // New Note State
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');
    const [newColor, setNewColor] = useState(NOTE_COLORS[0]);
    const [selectedClassId, setSelectedClassId] = useState<string>(''); // For shared notes

    useEffect(() => {
        const loadData = async () => {
            try {
                setIsLoading(true);
                const [notesData, classesResp] = await Promise.all([
                    getNotes(),
                    api.get('/classes/my-classes')
                ]);
                setNotes(notesData);
                setClasses(classesResp.data.classes || []);
            } catch (error) {
                console.error('Failed to load data', error);
                showToast('Failed to load notes or classes', 'error');
            } finally {
                setIsLoading(false);
            }
        };
        loadData();
    }, []);

    const handleCreateNote = async () => {
        if (!newTitle.trim() || !newContent.trim()) {
            showToast('Title and content are required', 'error');
            return;
        }

        if (!selectedClassId) {
            showToast('Please select a class', 'error');
            return;
        }

        try {
            const note = await createNote({
                title: newTitle,
                content: newContent,
                color: newColor,
                tags: [],
                isPinned: false,
                classId: selectedClassId || undefined // Allow empty for personal note
            });
            setNotes([note, ...notes]);
            setNewTitle('');
            setNewContent('');
            setNewColor(NOTE_COLORS[0]);
            setSelectedClassId('');
            setIsCreateOpen(false);
            showToast('Note created successfully', 'success');
        } catch (error) {
            console.error('Failed to create note', error);
            showToast('Failed to create note', 'error');
        }
    };

    const handleUpdateNote = async (id: string, data: UpdateNoteData) => {
        try {
            const updatedNote = await updateNote(id, data);
            setNotes(notes.map(n => n._id === id ? updatedNote : n));
        } catch (error) {
            console.error('Failed to update note', error);
            showToast('Failed to update note', 'error');
        }
    };

    const handleDeleteNote = (id: string) => {
        showConfirm({
            title: 'Delete Note',
            message: 'Are you sure you want to delete this note? This will remove it for all students if it is shared.',
            confirmText: 'Delete',
            type: 'danger',
            onConfirm: async () => {
                try {
                    await deleteNote(id);
                    setNotes(prev => prev.filter(n => n._id !== id));
                    showToast('Note deleted', 'success');
                } catch (error) {
                    console.error('Failed to delete note', error);
                    showToast('Failed to delete note', 'error');
                }
            }
        });
    };

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-full p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Teacher Notes</h1>
                    <p className="text-slate-500 mt-1">Manage personal notes and share important info with your classes.</p>
                </div>

                <button
                    onClick={() => setIsCreateOpen(true)}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                >
                    <Plus className="h-4 w-4" /> Add Note
                </button>
            </div>

            {/* Create Modal */}
            {isCreateOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold">Create New Note</h2>
                            <button onClick={() => setIsCreateOpen(false)} className="text-gray-500 hover:text-gray-700">
                                <X className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="grid gap-4 py-2">
                            <input
                                placeholder="Title"
                                value={newTitle}
                                onChange={(e) => setNewTitle(e.target.value)}
                                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                            />

                            {/* Class Selection Dropdown */}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Select Class</label>
                                <select
                                    className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                                    value={selectedClassId}
                                    onChange={(e) => setSelectedClassId(e.target.value)}
                                >
                                    <option value="">-- Select Class --</option>
                                    {classes.map(cls => (
                                        <option key={cls._id} value={cls._id}>
                                            {cls.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <textarea
                                placeholder="Write your note here..."
                                value={newContent}
                                onChange={(e) => setNewContent(e.target.value)}
                                rows={6}
                                className="w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                            />
                            <div className="flex gap-2 mt-2">
                                {NOTE_COLORS.map(color => (
                                    <button
                                        key={color}
                                        className={`w-8 h-8 rounded-full border transition-transform hover:scale-110 ${newColor === color ? 'ring-2 ring-offset-2 ring-blue-600' : ''}`}
                                        style={{ backgroundColor: color }}
                                        onClick={() => setNewColor(color)}
                                    />
                                ))}
                            </div>
                        </div>

                        <div className="flex justify-end gap-2 mt-6">
                            <button
                                onClick={() => setIsCreateOpen(false)}
                                className="px-4 py-2 border rounded-md hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCreateNote}
                                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                            >
                                Create Note
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {notes.length === 0 ? (
                <div className="text-center py-20 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
                    <p className="text-slate-500">No notes yet. Create your first one!</p>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {notes
                        .sort((a, b) => (Number(b.isPinned) - Number(a.isPinned)))
                        .map(note => (
                            <div key={note._id} className="relative group">
                                {note.classId && (
                                    <div className="absolute -top-3 left-4 z-10 bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full border border-blue-200 shadow-sm">
                                        Shared: {(typeof note.classId === 'object' ? note.classId.name : 'Class')}
                                    </div>
                                )}
                                <NoteCard
                                    note={note}
                                    onUpdate={handleUpdateNote}
                                    onDelete={handleDeleteNote}
                                />
                            </div>
                        ))}
                </div>
            )}
        </div>
    );
}
