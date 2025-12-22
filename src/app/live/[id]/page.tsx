'use client';

import { useEffect, useState, useRef, use } from 'react';
import { useRouter } from 'next/navigation';
import {
    HMSRoomProvider,
    useHMSActions,
    useHMSStore,
    selectIsConnectedToRoom,
    selectPeers,
    selectVideoTrackByPeerID,
    selectCameraStreamByPeerID,
    selectIsPeerAudioEnabled,
    selectIsLocalAudioEnabled,
    selectIsLocalVideoEnabled
} from '@100mslive/react-sdk';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

// Individual Video Tile Component
const VideoTile = ({ peer, isLocal }: { peer: any, isLocal: boolean }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const videoTrack = useHMSStore(selectCameraStreamByPeerID(peer.id));
    const isAudioEnabled = useHMSStore(selectIsPeerAudioEnabled(peer.id));

    useEffect(() => {
        (async () => {
            if (videoRef.current && videoTrack) {
                if (videoTrack.enabled) {
                    await hmsActions.attachVideo(videoTrack.id, videoRef.current);
                } else {
                    await hmsActions.detachVideo(videoTrack.id, videoRef.current);
                }
            }
        })();
    }, [videoTrack]);

    const hmsActions = useHMSActions();

    return (
        <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video shadow-lg">
            <video
                ref={videoRef}
                autoPlay
                muted={isLocal} // Mute local video to prevent echo
                playsInline
                className={`w-full h-full object-cover ${isLocal ? 'scale-x-[-1]' : ''}`}
            />
            <div className="absolute bottom-2 left-2 bg-black/50 px-2 py-1 rounded text-white text-sm flex items-center gap-2">
                <span>{peer.name} {isLocal ? '(You)' : ''}</span>
                {!isAudioEnabled && (
                    <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
                    </svg>
                )}
            </div>
        </div>
    );
};

// Main Conference Component
const Conference = () => {
    const peers = useHMSStore(selectPeers);
    const hmsActions = useHMSActions();
    const router = useRouter();
    const isLocalAudioEnabled = useHMSStore(selectIsLocalAudioEnabled);
    const isLocalVideoEnabled = useHMSStore(selectIsLocalVideoEnabled);

    const leaveRoom = async () => {
        await hmsActions.leave();
        router.push('/student/live-classes'); // Or teacher/live-classes depending on role usage, but safe default
    };

    const toggleAudio = async () => {
        await hmsActions.setLocalAudioEnabled(!isLocalAudioEnabled);
    };

    const toggleVideo = async () => {
        await hmsActions.setLocalVideoEnabled(!isLocalVideoEnabled);
    };

    return (
        <div className="flex flex-col h-screen bg-gray-100 p-4">
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 auto-rows-min mb-4 overflow-y-auto">
                {peers.map((peer) => (
                    <VideoTile key={peer.id} peer={peer} isLocal={peer.isLocal} />
                ))}
            </div>

            <div className="bg-white p-4 rounded-xl shadow-md flex justify-center items-center gap-4">
                <button
                    onClick={toggleAudio}
                    className={`p-3 rounded-full transition ${isLocalAudioEnabled ? 'bg-gray-200 hover:bg-gray-300 text-gray-700' : 'bg-red-100 hover:bg-red-200 text-red-600'}`}
                    title={isLocalAudioEnabled ? "Mute" : "Unmute"}
                >
                    {isLocalAudioEnabled ? (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                    ) : (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
                        </svg>
                    )}
                </button>
                <button
                    onClick={toggleVideo}
                    className={`p-3 rounded-full transition ${isLocalVideoEnabled ? 'bg-gray-200 hover:bg-gray-300 text-gray-700' : 'bg-red-100 hover:bg-red-200 text-red-600'}`}
                    title={isLocalVideoEnabled ? "Stop Video" : "Start Video"}
                >
                    {isLocalVideoEnabled ? (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                    ) : (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
                        </svg>
                    )}
                </button>
                <button
                    onClick={leaveRoom}
                    className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition font-medium"
                >
                    Leave Class
                </button>
            </div>
        </div>
    );
};

// Wrapper ensuring SDK Context
const RoomWrapper = ({ roomId }: { roomId: string }) => {
    const isConnected = useHMSStore(selectIsConnectedToRoom);
    const hmsActions = useHMSActions();
    const { user } = useAuthStore();
    const [token, setToken] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchToken = async () => {
            try {
                // Determine if we are looking up by liveLink (which the URL uses) or ID. 
                // The URL is /live/[link]. Our backend route expects ID for token gen.
                // We need to resolve link to ID first? 
                // IMPORTANT: The backend route `GET /:id/join` actually expects the liveClass ID (ObjectId), not the liveLink.
                // But the URL structure is `/live/[liveLink]`.
                // We need to find the live class by liveLink first to get its ID, OR update the join endpoint to work with liveLink.

                // Let's assume we update the backend to support fetching by liveLink or we fetch live class details first.
                // Actually, the current `GET /:id` (implied or needing creation) would be useful.
                // Let's first try to find the class by the link.

                // WAIT: I don't have a public endpoint to look up class by liveLink without auth, but this page is authenticated.
                // I should implement a way to get class details by liveLink.

                // Let's call a new endpoint or query properly. 
                // For now, I'll update the backend `GET /:id/join` to accept `liveLink` instead of ID? No, ID is cleaner if I can find it.
                // But from the URL `live/abcd-1234`, I only have the link string.

                // Changing plan: I will change the frontend to call an endpoint with the liveLink to join.

                const response = await api.post(`/live-classes/join-by-link`, { liveLink: roomId });
                if (!response.data.token) {
                    throw new Error('No access token received from server');
                }
                setToken(response.data.token);
            } catch (err: any) {
                console.error("Failed to get token", err);
                setError(err.response?.data?.message || 'Failed to join class');
            }
        };

        if (roomId && user) {
            fetchToken();
        }
    }, [roomId, user]);

    useEffect(() => {
        if (token && !isConnected) {
            hmsActions.join({
                userName: user?.name || 'Guest',
                authToken: token
            });
        }
    }, [token, isConnected, user, hmsActions]);

    if (error) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50">
                <div className="text-center p-8 bg-white rounded-xl shadow-md">
                    <h2 className="text-xl font-bold text-red-600 mb-2">Error Joining Class</h2>
                    <p className="text-gray-600">{error}</p>
                </div>
            </div>
        );
    }

    if (!isConnected) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50">
                <div className="flex flex-col items-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                    <p className="text-gray-600 font-medium">Joining live class...</p>
                    <p className="text-xs text-gray-400 mt-2">
                        User: {user ? 'Found' : 'Loading...'} | Room: {roomId ? 'Found' : 'Missing'}
                    </p>
                </div>
            </div>
        );
    }

    return <Conference />;
};

export default function LiveClassPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return (
        <HMSRoomProvider>
            <RoomWrapper roomId={id} />
        </HMSRoomProvider>
    );
}
