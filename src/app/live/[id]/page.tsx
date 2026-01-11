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
    selectScreenShareByPeerID,
    selectIsPeerAudioEnabled,
    selectIsLocalAudioEnabled,
    selectIsLocalVideoEnabled,
    selectIsLocalScreenShared,
    selectIsPeerVideoEnabled,
    selectPeerScreenSharing // Added correct selector
} from '@100mslive/react-sdk';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';

// Unified Peer Tile for both Camera and Screen Share
const PeerTile = ({ peer, isLocal }: { peer: any, isLocal: boolean }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const screenShareRef = useRef<HTMLVideoElement>(null);
    const hmsActions = useHMSActions();

    // Tracks
    const cameraTrack = useHMSStore(selectCameraStreamByPeerID(peer.id));
    const screenShareTrack = useHMSStore(selectScreenShareByPeerID(peer.id));

    // States
    const isAudioEnabled = useHMSStore(selectIsPeerAudioEnabled(peer.id));
    const isVideoEnabled = useHMSStore(selectIsPeerVideoEnabled(peer.id));
    const isScreenSharing = !!screenShareTrack && screenShareTrack.enabled;

    // Attach/Detach Camera Track
    useEffect(() => {
        (async () => {
            if (videoRef.current && cameraTrack) {
                if (cameraTrack.enabled && isVideoEnabled) {
                    await hmsActions.attachVideo(cameraTrack.id, videoRef.current);
                } else {
                    await hmsActions.detachVideo(cameraTrack.id, videoRef.current);
                }
            }
        })();
    }, [cameraTrack, isVideoEnabled, hmsActions]);

    // Attach/Detach Screen Share Track
    useEffect(() => {
        (async () => {
            if (screenShareRef.current && screenShareTrack) {
                if (screenShareTrack.enabled) {
                    await hmsActions.attachVideo(screenShareTrack.id, screenShareRef.current);
                } else {
                    await hmsActions.detachVideo(screenShareTrack.id, screenShareRef.current);
                }
            }
        })();
    }, [screenShareTrack, hmsActions]);

    return (
        <div className={`relative bg-gray-900 rounded-lg overflow-hidden shadow-lg group transition-all duration-300 w-full h-full border border-gray-800 ${isScreenSharing ? 'col-span-1 md:col-span-2 row-span-2' : ''
            }`}>
            {/* Main Content Area */}
            {isScreenSharing ? (
                // Screen Share View (Primary)
                <div className="w-full h-full relative group">
                    <video
                        ref={screenShareRef}
                        autoPlay
                        muted={true}
                        playsInline
                        className="w-full h-full object-contain bg-black"
                    />
                    <div className="absolute bottom-4 left-4 bg-blue-600/90 px-3 py-1.5 rounded-lg text-white text-sm font-medium flex items-center gap-2 shadow-sm z-30">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                        </svg>
                        <span>{peer.name}'s Screen</span>
                    </div>

                    {/* PiP Camera View */}
                    <div className="absolute bottom-4 right-4 w-40 aspect-video bg-gray-800 rounded-lg overflow-hidden shadow-2xl border-2 border-gray-700/50 ring-1 ring-white/10 z-30 group-hover:scale-105 transition-transform">
                        {cameraTrack && isVideoEnabled ? (
                            <video
                                ref={videoRef}
                                autoPlay
                                muted={true}
                                playsInline
                                className={`w-full h-full object-cover ${isLocal ? 'scale-x-[-1]' : ''}`}
                            />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-gray-700">
                                <span className="text-xl font-bold text-gray-400 uppercase">
                                    {peer.name?.charAt(0) || '?'}
                                </span>
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                // Standard Camera View
                <div className="w-full h-full relative">
                    {cameraTrack && isVideoEnabled && !peer.isLocal ? (
                        <video
                            ref={videoRef}
                            autoPlay
                            muted={true}
                            playsInline
                            className="w-full h-full object-cover"
                        />
                    ) : cameraTrack && isVideoEnabled && peer.isLocal ? (
                        <video
                            ref={videoRef}
                            autoPlay
                            muted={true}
                            playsInline
                            className="w-full h-full object-cover scale-x-[-1]"
                        />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-400">
                            <div className="flex flex-col items-center">
                                <div className="w-20 h-20 bg-gray-700 rounded-full flex items-center justify-center mb-2 text-2xl font-bold uppercase transition-colors group-hover:bg-gray-600">
                                    {peer.name?.charAt(0) || '?'}
                                </div>
                                <p className="font-medium">Video Off</p>
                            </div>
                        </div>
                    )}

                    <div className="absolute bottom-2 left-2 bg-black/50 backdrop-blur-sm px-2 py-1 rounded text-white text-sm flex items-center gap-2 transition-opacity group-hover:bg-black/70 z-20">
                        <span className="truncate max-w-[150px] font-medium">{peer.name} {isLocal ? '(You)' : ''}</span>
                        {!isAudioEnabled && (
                            <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
                            </svg>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

// Main Conference Component
const ScreenShareDisplay = ({ peerId }: { peerId: string }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const hmsActions = useHMSActions();
    const track = useHMSStore(selectScreenShareByPeerID(peerId));

    useEffect(() => {
        (async () => {
            if (videoRef.current && track) {
                if (track.enabled) {
                    await hmsActions.attachVideo(track.id, videoRef.current);
                } else {
                    await hmsActions.detachVideo(track.id, videoRef.current);
                }
            }
        })();
    }, [track, hmsActions]);

    return (
        <video
            ref={videoRef}
            autoPlay
            muted
            playsInline
            className="w-full h-full object-contain"
        />
    );
};

// Main Conference Component
const Conference = () => {
    const peers = useHMSStore(selectPeers);
    const hmsActions = useHMSActions();
    const router = useRouter();
    const isLocalAudioEnabled = useHMSStore(selectIsLocalAudioEnabled);
    const isLocalVideoEnabled = useHMSStore(selectIsLocalVideoEnabled);
    const isLocalScreenShared = useHMSStore(selectIsLocalScreenShared);

    // Find if anyone is sharing screen (Correct usage: Single hook call)
    const screenSharingPeer = useHMSStore(selectPeerScreenSharing);
    const isAnyoneScreenSharing = !!screenSharingPeer;

    const leaveRoom = async () => {
        try {
            await hmsActions.leave();
        } catch (error) {
            console.error(error);
        }
        router.back();
    };

    const toggleAudio = async () => {
        await hmsActions.setLocalAudioEnabled(!isLocalAudioEnabled);
    };

    const toggleVideo = async () => {
        await hmsActions.setLocalVideoEnabled(!isLocalVideoEnabled);
    };

    const toggleScreenShare = async () => {
        await hmsActions.setScreenShareEnabled(!isLocalScreenShared);
    };

    const getGridClass = (count: number) => {
        if (count <= 1) return 'grid-cols-1 grid-rows-1';
        if (count === 2) return 'grid-cols-1 md:grid-cols-2 grid-rows-2 md:grid-rows-1';
        if (count <= 4) return 'grid-cols-2 grid-rows-2';
        return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 auto-rows-fr';
    };

    return (
        <div className="flex flex-col h-screen bg-gray-100 dark:bg-gray-950">
            {/* Header/Top Bar could go here */}

            {/* Video Content Area */}
            <div className="flex-1 overflow-hidden relative p-0 flex flex-col">
                {isAnyoneScreenSharing && screenSharingPeer ? (
                    // SIDEBAR LAYOUT
                    <div className="flex w-full h-full gap-1">
                        {/* LEFT: Participants List (Scrollable Sidebar) */}
                        <div className="w-64 min-w-[200px] h-full overflow-y-auto flex flex-col gap-2 no-scrollbar border-r border-gray-800 pr-2">
                            <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-2 sticky top-0 bg-gray-950 z-10 py-1">Participants ({peers.length})</h3>
                            {peers.map((peer) => (
                                <div key={peer.id} className="w-full aspect-video bg-gray-900 rounded-lg overflow-hidden border border-gray-800 shrink-0 shadow-sm relative group">
                                    {/* Render plain VideoTile inside the sidebar list */}
                                    <div className="w-full h-full relative">
                                        <div className={`w-full h-full ${!peer.isLocal && !useHMSStore(selectIsPeerVideoEnabled(peer.id)) ? 'flex items-center justify-center' : ''}`}>
                                            <PeerTile peer={peer} isLocal={peer.isLocal} />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* RIGHT: Main Screen Share Area (Large) */}
                        <div className="flex-1 h-full bg-black rounded-xl border border-gray-800 overflow-hidden relative shadow-2xl flex items-center justify-center">
                            {/* We use a temporary simple rendering for the large screen share to avoid PeerTile logic conflicts, or just reuse PeerTile if smart enough. 
                                Actually, let's look at PeerTile logic: it handles isScreenSharing internally. 
                                But here we want specifically the SCREEN track in main area and CAMERA track in sidebar.
                                The current PeerTile puts BOTH in one tile if screen share is on. 
                                We need to SEPARATE them for this layout.
                            */}
                            <div className="w-full h-full relative">
                                <ScreenShareDisplay peerId={screenSharingPeer.id} />
                                <div className="absolute top-4 left-4 bg-blue-600/90 px-3 py-1.5 rounded-lg text-white text-sm font-medium flex items-center gap-2 shadow-lg z-20">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                    </svg>
                                    <span>{screenSharingPeer.name} is sharing screen</span>
                                </div>
                            </div>
                        </div>
                    </div>
                ) : (
                    // GRID LAYOUT (Default)
                    <div className="flex-1 overflow-y-auto">
                        <div className={`grid gap-1 w-full h-full p-0 ${getGridClass(peers.length)}`}>
                            {peers.map((peer) => (
                                <PeerTile key={peer.id} peer={peer} isLocal={peer.isLocal} />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Controls Bar */}
            <div className="bg-white dark:bg-gray-800 p-4 shadow-lg border-t border-gray-200 dark:border-gray-700 flex justify-center items-center gap-6">
                <button
                    onClick={toggleAudio}
                    className={`p-4 rounded-full transition-all duration-200 ${isLocalAudioEnabled
                        ? 'bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
                        : 'bg-red-100 hover:bg-red-200 text-red-600 dark:bg-red-900/30 dark:text-red-500'
                        }`}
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
                    className={`p-4 rounded-full transition-all duration-200 ${isLocalVideoEnabled
                        ? 'bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
                        : 'bg-red-100 hover:bg-red-200 text-red-600 dark:bg-red-900/30 dark:text-red-500'
                        }`}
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
                    onClick={toggleScreenShare}
                    className={`p-4 rounded-full transition-all duration-200 ${isLocalScreenShared
                        ? 'bg-blue-100 text-blue-600 hover:bg-blue-200 dark:bg-blue-900/30 dark:text-blue-400'
                        : 'bg-gray-100 hover:bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-200'
                        }`}
                    title={isLocalScreenShared ? "Stop Sharing" : "Share Screen"}
                >
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                </button>

                <div className="w-px h-8 bg-gray-300 dark:bg-gray-600 mx-2"></div>

                <button
                    onClick={leaveRoom}
                    className="px-6 py-3 bg-red-600 text-white rounded-xl hover:bg-red-700 transition font-medium flex items-center gap-2 shadow-sm"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    Leave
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
                const response = await api.post(`/live-classes/join-by-link`, { liveLink: roomId });
                if (!response.data.token) {
                    throw new Error('No access token received from server');
                }
                setToken(response.data.token);
            } catch (err: any) {
                console.error("Failed to get token", err);
                setError(err.response?.data?.message || 'Failed to join class. Please verify the link.');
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
                authToken: token,
                settings: {
                    isAudioMuted: false,
                    isVideoMuted: false
                }
            }).catch(console.error);
        }

        // Cleanup on unmount (leave room)
        return () => {
            if (isConnected) {
                hmsActions.leave();
            }
        };
    }, [token, isConnected, user, hmsActions]);

    if (error) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50">
                <div className="text-center p-8 bg-white rounded-xl shadow-md max-w-md">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Unavailable to Join</h2>
                    <p className="text-gray-600">{error}</p>
                    <button
                        onClick={() => window.location.reload()}
                        className="mt-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg transition"
                    >
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    if (!isConnected) {
        return (
            <div className="flex h-screen items-center justify-center bg-gray-50">
                <div className="flex flex-col items-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mb-4"></div>
                    <p className="text-gray-900 font-medium text-lg">Joining live class...</p>
                    <p className="text-sm text-gray-500 mt-2">
                        Preparing your room environment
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
