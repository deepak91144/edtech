import React, { useState } from 'react';
import { Note, UpdateNoteData } from '../../types/note';
import { Pencil, Trash2, Pin, PinOff } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface NoteCardProps {
    note: Note;
    onUpdate: (id: string, data: UpdateNoteData) => void;
    onDelete: (id: string) => void;
    readOnly?: boolean;
}

const NoteCard: React.FC<NoteCardProps> = ({ note, onUpdate, onDelete, readOnly = false }) => {
    const [isEditing, setIsEditing] = useState(false);
    const [editTitle, setEditTitle] = useState(note.title);
    const [editContent, setEditContent] = useState(note.content);

    const handleSave = () => {
        onUpdate(note._id, { title: editTitle, content: editContent });
        setIsEditing(false);
    };

    return (
        <>
            <div className={`relative flex flex-col h-64 p-4 rounded-xl shadow-sm transition-all hover:shadow-lg`} style={{ backgroundColor: note.color || '#FBF8CC' }}>
                <div className="flex justify-between items-start mb-2">
                    <h3 className="text-lg font-bold leading-none truncate pr-6 text-slate-800">{note.title}</h3>
                    <button
                        onClick={() => onUpdate(note._id, { isPinned: !note.isPinned })}
                        className="absolute top-4 right-4 text-slate-500 hover:text-black transition-colors"
                        title={note.isPinned ? "Unpin" : "Pin"}
                    >
                        {note.isPinned ? <Pin className="h-4 w-4 fill-current" /> : <PinOff className="h-4 w-4" />}
                    </button>
                </div>

                <div className="text-xs text-slate-500 mb-2">
                    {formatDistanceToNow(new Date(note.updatedAt), { addSuffix: true })}
                </div>

                <div className="flex-grow overflow-y-auto text-sm whitespace-pre-wrap text-slate-700 custom-scrollbar mb-2 font-medium">
                    {note.content}
                </div>

                <div className="flex justify-between items-center pt-2 mt-auto border-t border-black/5">
                    <div className="flex flex-wrap gap-1">
                        {/* Tags placeholder if needed */}
                    </div>
                    <div className="flex gap-1">
                        <button
                            onClick={() => setIsEditing(true)}
                            className={`p-1.5 rounded-full hover:bg-black/10 text-slate-700 transition-colors ${readOnly ? 'hidden' : ''}`}
                        >
                            <Pencil className="h-3.5 w-3.5" />
                        </button>

                        <button
                            onClick={() => onDelete(note._id)}
                            className={`p-1.5 rounded-full hover:bg-black/10 text-red-600 hover:text-red-700 transition-colors ${readOnly ? 'hidden' : ''}`}
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>
                </div>
            </div>

            {/* Edit Modal */}
            {isEditing && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
                    <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 animate-in fade-in zoom-in duration-200">
                        <h2 className="text-xl font-bold mb-4">Edit Note</h2>
                        <input
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            placeholder="Title"
                            className="w-full mb-4 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 font-bold"
                        />
                        <textarea
                            value={editContent}
                            onChange={(e) => setEditContent(e.target.value)}
                            placeholder="Write your note here..."
                            rows={10}
                            className="w-full mb-6 px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                        />
                        <div className="flex justify-end gap-2">
                            <button
                                onClick={() => setIsEditing(false)}
                                className="px-4 py-2 border rounded-md hover:bg-gray-50 transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSave}
                                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                            >
                                Save Changes
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default NoteCard;
