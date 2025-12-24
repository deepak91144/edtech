'use client';

import React, { useEffect, useState } from 'react';
import { Note, UpdateNoteData } from '@/types/note';
import { getNotes, createNote, updateNote, deleteNote } from '@/services/notes';
import NoteCard from '@/components/notes/NoteCard';
import { Plus, X, Users, StickyNote } from 'lucide-react'; // Added icons
import { useToast } from '@/hooks/useToast';

const NOTE_COLORS = ['#FBF8CC', '#FDE4CF', '#FFCFD2', '#F1C0E8', '#CFFAFE', '#D3FFCE'];

export default function NotesPage() {
    const [notes, setNotes] = useState<Note[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateOpen, setIsCreateOpen] = useState(false);

    const { showToast, showConfirm } = useToast();

    // New Note State
    const [newTitle, setNewTitle] = useState('');
    const [newContent, setNewContent] = useState('');
    const [newColor, setNewColor] = useState(NOTE_COLORS[0]);

    useEffect(() => {
        fetchNotes();
    }, []);

    const fetchNotes = async () => {
        try {
            setIsLoading(true);
            const data = await getNotes();
            setNotes(data);
        } catch (error) {
            console.error('Failed to fetch notes', error);
            showToast('Failed to fetch notes', 'error');
        } finally {
            setIsLoading(false);
        }
    };

    const handleCreateNote = async () => {
        if (!newTitle.trim() || !newContent.trim()) {
            showToast('Title and content are required', 'error');
            return;
        }

        try {
            const note = await createNote({
                title: newTitle,
                content: newContent,
                color: newColor,
                tags: [],
                isPinned: false
            });
            setNotes([note, ...notes]);
            setNewTitle('');
            setNewContent('');
            setNewColor(NOTE_COLORS[0]);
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
            message: 'Are you sure you want to delete this note? This action cannot be undone.',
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

    // Filter Notes
    // Shared notes have a classId. Personal notes usually don't (or matching user ID logic if we want to be strict, but checking classId presence is good proxy for now based on controller logic)
    // Actually, updateNote checks user ownership. So even if a user creates a note, it has their ID.
    // The safest check for "Shared with Me" is: note.classId is present AND note.sharedBy is NOT current user (but here we are student, so sharedBy will be teacher).
    // Let's rely on classId presence. If a student creates a note, it has NO classId (based on current createNote logic).
    const sharedNotes = notes.filter(n => n.classId);
    const personalNotes = notes.filter(n => !n.classId);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-full p-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    return (
        <div> {/* Wider container for split view */}
            <div className="flex justify-between items-center mb-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-slate-900">Notes Dashboard</h1>
                    <p className="text-slate-500 mt-1">View important class info and manage your personal study notes.</p>
                </div>

                <button
                    onClick={() => setIsCreateOpen(true)}
                    className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                >
                    <Plus className="h-4 w-4" /> Add Personal Note
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-full">

                {/* Left Column: Shared Notes */}
                <div className="flex flex-col gap-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
                        <Users className="h-5 w-5 text-indigo-600" />
                        <h2 className="text-xl font-bold text-slate-800">Shared with Me</h2>
                        <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full">{sharedNotes.length}</span>
                    </div>

                    {sharedNotes.length === 0 ? (
                        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                            <p className="text-slate-400">No shared notes from teachers yet.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {sharedNotes.map(note => (
                                <div key={note._id} className="relative">
                                    {/* Read-Only Overlay / Interaction Blocker if needed, or just pass no-op handlers */}
                                    {/* Actually, NoteCard has edit/delete buttons. We should disable them for shared notes. */}
                                    {/* For now, we can pass dummy handlers or conditional rendering in NoteCard. 
                                        Better: Wrap it or style it to look read-only.
                                        Let's update NoteCard to accept 'readOnly' prop? 
                                        Or just pass empty functions and maybe hide buttons via CSS if we can't change NoteCard props easily.
                                        But wait, I can modify NoteCard props. It's my component.
                                    */}
                                    <div className="absolute -top-3 left-3 z-10 bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-full border border-indigo-200 uppercase tracking-wide">
                                        {typeof note.classId === 'object' ? note.classId.name : 'Class Note'}
                                    </div>
                                    <NoteCard
                                        note={note}
                                        onUpdate={() => { }}
                                        onDelete={() => { }}
                                        readOnly={true}
                                    />
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Right Column: Personal Notes */}
                <div className="flex flex-col gap-6">
                    <div className="flex items-center gap-2 pb-2 border-b border-gray-200">
                        <StickyNote className="h-5 w-5 text-green-600" />
                        <h2 className="text-xl font-bold text-slate-800">My Notes</h2>
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full">{personalNotes.length}</span>
                    </div>

                    {personalNotes.length === 0 ? (
                        <div className="text-center py-12 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50/50">
                            <p className="text-slate-400">You haven't added any notes yet.</p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {personalNotes
                                .sort((a, b) => (Number(b.isPinned) - Number(a.isPinned)))
                                .map(note => (
                                    <NoteCard
                                        key={note._id}
                                        note={note}
                                        onUpdate={handleUpdateNote}
                                        onDelete={handleDeleteNote}
                                    />
                                ))}
                        </div>
                    )}
                </div>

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
        </div>
    );
}
