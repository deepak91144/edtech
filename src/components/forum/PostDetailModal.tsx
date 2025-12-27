import React, { useState } from 'react';
import { ForumPost, getPostById } from '@/services/forumService';
import { useQuery } from '@tanstack/react-query';
import { format } from 'date-fns';
import { X, Send, Trash2, User, Pin, Clock, MessageSquare } from 'lucide-react';
import Modal from '@/components/Modal';
import { useToast } from '@/hooks/useToast';

interface PostDetailModalProps {
    post: ForumPost | null;
    currentUserId: string;
    currentUserRole: string;
    isOpen: boolean;
    onClose: () => void;
    onAddComment: (postId: string, content: string) => Promise<void>;
    onDeleteComment: (postId: string, commentId: string) => Promise<void>;
    onDeletePost: (postId: string) => Promise<void>;
}

const PostDetailModal: React.FC<PostDetailModalProps> = ({
    post,
    currentUserId,
    currentUserRole,
    isOpen,
    onClose,
    onAddComment,
    onDeleteComment,
    onDeletePost,
}) => {
    const [commentContent, setCommentContent] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [commentToDelete, setCommentToDelete] = useState<string | null>(null);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const { showToast } = useToast();

    // Poll for updates if modal is open and we have a postId
    const { data: latestPost } = useQuery({
        queryKey: ['post', post?._id],
        queryFn: () => getPostById(post!._id),
        enabled: isOpen && !!post,
        refetchInterval: 2000,
    });

    const displayPost = latestPost || post;

    if (!isOpen || !displayPost) return null;

    const handleCommentSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!commentContent.trim()) return;

        setIsSubmitting(true);
        try {
            await onAddComment(displayPost._id, commentContent);
            showToast('Comment added successfully', 'success');
            setCommentContent('');
        } catch (error) {
            console.error(error);
        } finally {
            setIsSubmitting(false);
        }
    };

    const isPostAuthor = displayPost.author === currentUserId;
    const canDeletePost = isPostAuthor || currentUserRole === 'teacher' || currentUserRole === 'org_admin';

    // Helper for initials
    const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    const stringToColor = (str: string) => {
        let hash = 0;
        for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
        const c = (hash & 0x00ffffff).toString(16).toUpperCase();
        return '#' + '00000'.substring(0, 6 - c.length) + c;
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-all duration-300">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl h-[85vh] flex flex-col overflow-hidden transform transition-all animate-in fade-in zoom-in-95 duration-200 border border-gray-100">

                {/* Header */}
                <div className="px-8 py-6 border-b border-gray-100 bg-white flex justify-between items-start sticky top-0 z-10">
                    <div className="flex-1 pr-6">
                        {/* Meta Tags */}
                        <div className="flex items-center gap-3 mb-3">
                            {displayPost.isPinned && (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-50 text-indigo-600 border border-indigo-100">
                                    <Pin className="w-3 h-3" /> Pinned
                                </span>
                            )}
                            <span className="flex items-center gap-1.5 text-xs font-medium text-gray-400">
                                <Clock className="w-3.5 h-3.5" />
                                {format(new Date(displayPost.createdAt), 'MMM d, yyyy • h:mm a')}
                            </span>
                        </div>

                        {/* Title */}
                        <h2 className="text-2xl font-bold text-gray-900 leading-snug tracking-tight mb-4">
                            {displayPost.title}
                        </h2>

                        {/* Author Info */}
                        <div className="flex items-center gap-3">
                            <div
                                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shadow-sm ring-2 ring-white"
                                style={{ backgroundColor: stringToColor(displayPost.authorName) }}
                            >
                                {getInitials(displayPost.authorName)}
                            </div>
                            <div>
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-semibold text-gray-900">{displayPost.authorName}</span>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${displayPost.authorRole === 'teacher' ? 'bg-purple-100 text-purple-700' :
                                        displayPost.authorRole === 'org_admin' ? 'bg-amber-100 text-amber-700' : 'bg-gray-100 text-gray-600'
                                        }`}>
                                        {displayPost.authorRole}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500">Author</p>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2">
                        {canDeletePost && (
                            <button
                                onClick={() => {
                                    if (confirm('Delete this post? This action cannot be undone.')) {
                                        onDeletePost(displayPost._id);
                                        onClose();
                                    }
                                }}
                                className="p-2.5 rounded-full text-gray-400 hover:text-red-600 hover:bg-red-50 transition-all duration-200 cursor-pointer"
                                title="Delete Post"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                        )}
                        <button
                            onClick={onClose}
                            className="p-2.5 rounded-full text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-all duration-200 cursor-pointer"
                        >
                            <X className="w-6 h-6" />
                        </button>
                    </div>
                </div>

                {/* Scrollable Content */}
                <div className="flex-1 overflow-y-auto bg-gray-50/50 scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
                    <div className="p-8 max-w-none">
                        {/* Post Content */}
                        <div className="prose prose-lg prose-indigo max-w-none mb-12 text-gray-700 leading-relaxed whitespace-pre-wrap">
                            {displayPost.content}
                        </div>

                        {/* Divider */}
                        <div className="flex items-center gap-4 mb-8">
                            <div className="h-px bg-gray-200 flex-1"></div>
                            <div className="flex items-center gap-2 text-gray-400 text-sm font-medium">
                                <MessageSquare className="w-4 h-4" />
                                {displayPost.comments.length} Comments
                            </div>
                            <div className="h-px bg-gray-200 flex-1"></div>
                        </div>

                        {/* Comments List */}
                        <div className="space-y-6">
                            {displayPost.comments.length === 0 ? (
                                <div className="text-center py-12 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                                    <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-400">
                                        <MessageSquare className="w-6 h-6" />
                                    </div>
                                    <p className="text-gray-500 font-medium">No comments yet</p>
                                    <p className="text-sm text-gray-400">Start the conversation!</p>
                                </div>
                            ) : (
                                displayPost.comments.map((comment) => {
                                    const isCommentAuthor = comment.author === currentUserId;
                                    const canDeleteComment = isCommentAuthor || currentUserRole === 'teacher' || currentUserRole === 'org_admin';

                                    return (
                                        <div key={comment._id} className="group flex gap-4 animate-in fade-in slide-in-from-bottom-2 duration-300">
                                            <div className="flex-shrink-0 mt-1">
                                                <div
                                                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm"
                                                    style={{ backgroundColor: stringToColor(comment.authorName) }}
                                                >
                                                    {getInitials(comment.authorName)}
                                                </div>
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <div className={`rounded-2xl p-4 shadow-sm border transition-colors relative ${isCommentAuthor
                                                    ? 'bg-indigo-50 border-indigo-200'
                                                    : 'bg-white border-gray-100 rounded-tl-none hover:border-indigo-100'
                                                    }`}>
                                                    <div className="flex justify-between items-start mb-2">
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-sm font-bold text-gray-900">{comment.authorName}</span>
                                                            {comment.authorRole !== 'student' && (
                                                                <span className={`text-[9px] px-1.5 py-0.5 rounded border font-bold uppercase ${comment.authorRole === 'teacher' ? 'bg-purple-50 text-purple-700 border-purple-100' : 'bg-amber-50 text-amber-700 border-amber-100'
                                                                    }`}>
                                                                    {comment.authorRole}
                                                                </span>
                                                            )}
                                                            <span className="text-xs text-gray-400">
                                                                {format(new Date(comment.createdAt), 'MMM d, h:mm a')}
                                                            </span>
                                                        </div>
                                                        {canDeleteComment && (
                                                            <button
                                                                onClick={() => {
                                                                    setCommentToDelete(comment._id);
                                                                    setIsDeleteModalOpen(true);
                                                                }}
                                                                className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all absolute top-2 right-2 cursor-pointer"
                                                                title="Delete Comment"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                    <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">
                                                        {comment.content}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer Input */}
                <div className="p-4 bg-white border-t border-gray-100 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.02)] z-10">
                    <form onSubmit={handleCommentSubmit} className="flex items-center gap-3 max-w-4xl mx-auto">
                        <div
                            className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm flex-shrink-0 mb-2"
                            style={{ backgroundColor: '#6366f1' }} // Placeholder for current user color
                        >
                            <User className="w-4 h-4" />
                        </div>
                        <div className="flex-1">
                            <textarea
                                value={commentContent}
                                onChange={(e) => setCommentContent(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                        e.preventDefault();
                                        handleCommentSubmit(e);
                                    }
                                }}
                                placeholder="Write a thoughtful comment... (Press Enter to post)"
                                className="w-full px-5 py-4 bg-gray-50 border border-gray-200 rounded-2xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 focus:bg-white outline-none transition-all resize-none text-sm min-h-[80px] max-h-[160px]"
                                rows={3}
                                style={{ fieldSizing: 'content' } as any}
                            />
                        </div>
                        <button
                            type="submit"
                            disabled={!commentContent.trim() || isSubmitting}
                            className="p-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm hover:shadow-lg hover:shadow-indigo-500/40 hover:scale-105 active:scale-95 flex items-center justify-center flex-shrink-0 cursor-pointer"
                        >
                            {isSubmitting ? (
                                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            ) : (
                                <Send className="w-5 h-5" />
                            )}
                        </button>
                    </form>
                </div>
            </div>


            {/* Delete Confirmation Modal */}
            <Modal
                isOpen={isDeleteModalOpen}
                onClose={() => {
                    setIsDeleteModalOpen(false);
                    setCommentToDelete(null);
                }}
                title="Delete Comment?"
            >
                <div className="space-y-4">
                    <p className="text-gray-600">Are you sure you want to delete this comment? This action cannot be undone.</p>
                    <div className="flex justify-end gap-3 mt-6">
                        <button
                            onClick={() => {
                                setIsDeleteModalOpen(false);
                                setCommentToDelete(null);
                            }}
                            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 cursor-pointer"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={async () => {
                                if (commentToDelete) {
                                    await onDeleteComment(displayPost._id, commentToDelete);
                                    showToast('Comment deleted successfully', 'success');
                                    setIsDeleteModalOpen(false);
                                    setCommentToDelete(null);
                                }
                            }}
                            className="px-4 py-2 text-sm font-medium text-white bg-red-600 border border-transparent rounded-lg hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500 cursor-pointer"
                        >
                            Delete
                        </button>
                    </div>
                </div>
            </Modal>
        </div >
    );
};

export default PostDetailModal;
