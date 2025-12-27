'use client';

import React, { useEffect, useState } from 'react';
import {
    getPostsByClass,
    createPost,
    deletePost,
    togglePin,
    ForumPost,
    addComment,
    deleteComment,
    markPostAsRead
} from '@/services/forumService';
import { useQueryClient } from '@tanstack/react-query';
import ForumPostCard from './ForumPostCard';
import CreatePostModal from './CreatePostModal';
import PostDetailModal from './PostDetailModal';
import { Plus, MessageSquareDashed } from 'lucide-react';
// import { useAuth } from '@/hooks/useAuth'; // Assuming useAuth hook exists
// Using a mock auth context for now or prop if passed, but better to use real auth if available.
// For now I will assume props are passed or I can decode token. 
// But `ForumList` should probably take `classId` and `user` as props or use context.

interface ForumListProps {
    classId: string;
    user: {
        _id: string; // Or id depending on frontend auth user object
        role: string;
        name?: string;
    } | null;
}

const ForumList: React.FC<ForumListProps> = ({ classId, user }) => {
    const [posts, setPosts] = useState<ForumPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [selectedPost, setSelectedPost] = useState<ForumPost | null>(null);
    const queryClient = useQueryClient();

    const fetchPosts = async () => {
        try {
            const data = await getPostsByClass(classId);
            setPosts(data);
        } catch (error) {
            console.error('Error fetching posts:', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePostClick = async (post: ForumPost) => {
        setSelectedPost(post);
        // Check if unread
        const isUnread = !post.lastReadAt || new Date(post.updatedAt) > new Date(post.lastReadAt);
        if (isUnread) {
            try {
                // Optimistic update
                const now = new Date().toISOString();
                setPosts(prev => prev.map(p => p._id === post._id ? { ...p, lastReadAt: now } : p));

                // Also update the react-query cache for the class details page if possible
                // queryClient.setQueryData(['class-posts', classId], (old: ForumPost[] | undefined) => 
                //     old ? old.map(p => p._id === post._id ? { ...p, lastReadAt: now } : p) : []
                // );

                await markPostAsRead(post._id);
                // Invalidate to get fresh state eventually (optional)
                queryClient.invalidateQueries({ queryKey: ['class-posts', classId] });
            } catch (error) {
                console.error("Failed to mark post as read", error);
            }
        }
    };

    useEffect(() => {
        fetchPosts();
    }, [classId]);

    const handleCreatePost = async (title: string, content: string) => {
        try {
            const newPost = await createPost(classId, title, content);
            setPosts([newPost, ...posts]);
            // Or refetch to get correct order if pinned logic is complex on server
            fetchPosts();
        } catch (error) {
            console.error('Error creating post:', error);
        }
    };

    const handleDeletePost = async (postId: string) => {
        try {
            await deletePost(postId);
            setPosts(posts.filter(p => p._id !== postId));
            if (selectedPost?._id === postId) setSelectedPost(null);
        } catch (error) {
            console.error('Error deleting post:', error);
        }
    };

    const handleTogglePin = async (postId: string) => {
        try {
            const updatedData = await togglePin(postId);
            // Optimistic update or refetch. 
            // updatedData is { message, isPinned }. 
            // We might need to refetch to sort correctly.
            fetchPosts();
        } catch (error) {
            console.error('Error toggling pin:', error);
        }
    };

    const handleAddComment = async (postId: string, content: string) => {
        try {
            const updatedPost = await addComment(postId, content);
            // Update in local state
            setPosts(posts.map(p => p._id === postId ? updatedPost : p));
            if (selectedPost?._id === postId) setSelectedPost(updatedPost);
        } catch (error) {
            console.error("Error adding comment", error);
        }
    };

    const handleDeleteComment = async (postId: string, commentId: string) => {
        try {
            await deleteComment(postId, commentId);
            // Refetch or manual update. Manual is harder since we don't get the post back from deleteComment usually.
            // Let's refetch or just remove locally.
            const post = posts.find(p => p._id === postId);
            if (post) {
                const updatedPost = { ...post, comments: post.comments.filter(c => c._id !== commentId) };
                setPosts(posts.map(p => p._id === postId ? updatedPost : p));
                if (selectedPost?._id === postId) setSelectedPost(updatedPost);
            }
        } catch (error) {
            console.error("Error deleting comment", error);
        }
    }

    if (loading) {
        return <div className="flex justify-center p-8"><div className="animate-spin w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full"></div></div>;
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h2 className="text-2xl font-bold text-gray-800">Class Discussions</h2>
                    <p className="text-gray-500">Ask questions, share ideas, and help each other.</p>
                </div>
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 font-medium transition-colors shadow-sm"
                >
                    <Plus className="w-5 h-5" />
                    New Post
                </button>
            </div>

            {posts.length === 0 ? (
                <div className="text-center py-16 bg-gray-50 rounded-xl border border-dashed border-gray-300">
                    <div className="bg-white p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-4 shadow-sm">
                        <MessageSquareDashed className="w-8 h-8 text-gray-400" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No discussions yet</h3>
                    <p className="text-gray-500 mb-6 max-w-sm mx-auto">Get the conversation started by creating the first post in this class!</p>
                    <button
                        onClick={() => setIsCreateModalOpen(true)}
                        className="text-blue-600 font-medium hover:text-blue-700 hover:underline"
                    >
                        Start a discussion
                    </button>
                </div>
            ) : (
                <div className="grid gap-4">
                    {posts.map((post) => (
                        <ForumPostCard
                            key={post._id}
                            post={post}
                            currentUserId={user?._id || ''}
                            currentUserRole={user?.role || ''}
                            onClick={handlePostClick}
                            onDelete={handleDeletePost}
                            onTogglePin={handleTogglePin}
                            isUnread={!post.lastReadAt || new Date(post.updatedAt) > new Date(post.lastReadAt)}
                        />
                    ))}
                </div>
            )}

            <CreatePostModal
                isOpen={isCreateModalOpen}
                onClose={() => setIsCreateModalOpen(false)}
                onSubmit={handleCreatePost}
            />

            <PostDetailModal
                isOpen={!!selectedPost}
                onClose={() => setSelectedPost(null)}
                post={selectedPost}
                currentUserId={user?._id || ''}
                currentUserRole={user?.role || ''}
                onAddComment={handleAddComment}
                onDeleteComment={handleDeleteComment}
                onDeletePost={handleDeletePost}
            />
        </div>
    );
};

export default ForumList;
