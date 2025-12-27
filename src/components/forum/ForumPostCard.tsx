import React from 'react';
import { ForumPost } from '@/services/forumService';
import { formatDistanceToNow } from 'date-fns';
import { MessageSquare, Pin, Trash2 } from 'lucide-react';

interface ForumPostCardProps {
    post: ForumPost;
    currentUserId: string;
    currentUserRole: string;
    onClick: (post: ForumPost) => void;
    onDelete?: (postId: string) => void;
    onTogglePin?: (postId: string) => void;
    isUnread?: boolean;
}

const ForumPostCard: React.FC<ForumPostCardProps> = ({
    post,
    currentUserId,
    currentUserRole,
    onClick,
    onDelete,
    onTogglePin,
    isUnread = false,
}) => {
    const isAuthor = post.author === currentUserId;
    const canDelete = isAuthor || currentUserRole === 'teacher' || currentUserRole === 'org_admin';
    const canPin = currentUserRole === 'teacher' || currentUserRole === 'org_admin';

    // Helpers for simple deterministic avatar colors
    const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase();
    const stringToColor = (str: string) => {
        let hash = 0;
        for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
        const c = (hash & 0x00ffffff).toString(16).toUpperCase();
        return '#' + '00000'.substring(0, 6 - c.length) + c;
    };

    return (
        <div
            className={`group bg-white rounded-2xl border transition-all duration-300 cursor-pointer overflow-hidden
                ${isUnread ? 'ring-2 ring-indigo-500 border-indigo-500 shadow-md' : ''}
                ${post.isPinned
                    ? 'border-indigo-200 shadow-sm ring-1 ring-indigo-50 bg-indigo-50/10'
                    : !isUnread ? 'border-gray-100 shadow-[0_2px_8px_-2px_rgba(0,0,0,0.05)] hover:shadow-[0_8px_20px_-4px_rgba(0,0,0,0.1)] hover:border-indigo-100' : ''
                } hover:-translate-y-0.5`}
            onClick={() => onClick(post)}
        >
            <div className="p-5 sm:p-6">
                {/* Header: Author & Meta */}
                <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                        <div
                            className="w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold text-white shadow-sm ring-2 ring-white"
                            style={{ backgroundColor: stringToColor(post.authorName), textShadow: '0 1px 2px rgba(0,0,0,0.1)' }}
                        >
                            {getInitials(post.authorName)}
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-gray-900 leading-none">{post.authorName}</span>
                                <span className={`text-[9px] px-1.5 py-0.5 rounded border font-bold uppercase tracking-wider ${post.authorRole === 'teacher' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                                    post.authorRole === 'org_admin' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                                        'bg-gray-50 text-gray-600 border-gray-100'
                                    }`}>
                                    {post.authorRole}
                                </span>
                            </div>
                            <p className="text-xs text-gray-400 mt-1 font-medium">
                                {formatDistanceToNow(new Date(post.createdAt), { addSuffix: true })}
                            </p>
                        </div>
                    </div>

                    {/* Actions (Pin/Delete) */}
                    <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        {canPin && onTogglePin && (
                            <button
                                onClick={(e) => { e.stopPropagation(); onTogglePin(post._id); }}
                                className={`p-2 rounded-xl transition-colors ${post.isPinned
                                    ? 'text-indigo-600 bg-indigo-50 hover:bg-indigo-100'
                                    : 'text-gray-400 hover:text-indigo-600 hover:bg-indigo-50'
                                    }`}
                                title={post.isPinned ? "Unpin Post" : "Pin Post"}
                            >
                                <Pin className={`w-4 h-4 ${post.isPinned ? 'fill-indigo-600' : ''}`} />
                            </button>
                        )}
                        {canDelete && onDelete && (
                            <button
                                onClick={(e) => { e.stopPropagation(); onDelete(post._id); }}
                                className="p-2 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Delete Post"
                            >
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                </div>

                {/* Content */}
                <div className="mb-5">
                    <div className="flex items-start gap-2 mb-2">
                        {post.isPinned && (
                            <Pin className="w-4 h-4 text-indigo-500 fill-indigo-500 mt-1 flex-shrink-0" />
                        )}
                        <h3 className={`text-lg font-bold text-gray-800 leading-snug group-hover:text-indigo-600 transition-colors line-clamp-1 ${post.isPinned ? 'text-indigo-900' : ''}`}>
                            {post.title}
                            {isUnread && (
                                <span className="ml-2 inline-block w-2 h-2 bg-indigo-600 rounded-full align-middle"></span>
                            )}
                        </h3>
                    </div>
                    <p className="text-sm text-gray-500 line-clamp-2 leading-relaxed pl-0">
                        {post.content}
                    </p>
                </div>

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-gray-50">
                    <div className="flex items-center gap-4">
                        <div className={`flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-lg transition-colors ${post.comments.length > 0 ? 'bg-indigo-50 text-indigo-600' : 'bg-gray-50 text-gray-500 group-hover:bg-gray-100'}`}>
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>{post.comments.length} Comment{post.comments.length !== 1 ? 's' : ''}</span>
                        </div>
                    </div>
                    <div className="flex items-center text-xs font-medium text-gray-400 group-hover:text-indigo-500 transition-colors">
                        Read more <span className="ml-1">→</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ForumPostCard;
