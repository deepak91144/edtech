'use client';

import { useEffect, useState, useRef } from 'react';
import {
    useHMSActions,
    useHMSStore,
    selectIsConnectedToRoom,
    selectPeers,
    selectCameraStreamByPeerID,
    selectScreenShareByPeerID,
    selectIsPeerAudioEnabled,
    selectIsPeerVideoEnabled,
    selectIsLocalAudioEnabled,
    selectIsLocalVideoEnabled,
    selectIsLocalScreenShared,
    selectPeerScreenSharing,

    selectRoom,
    selectSessionStore
} from '@100mslive/react-sdk';
import api from '@/lib/api';
import { useAuthStore } from '@/stores/authStore';
import ChatBox from './ChatBox';
import Whiteboard from './Whiteboard';
import { io, Socket } from 'socket.io-client';

// Video Tile for Camera Stream
const VideoTile = ({ peer, isLocal, className = "" }: { peer: any, isLocal: boolean, className?: string }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const hmsActions = useHMSActions();
    const videoTrack = useHMSStore(selectCameraStreamByPeerID(peer.id));
    const isAudioEnabled = useHMSStore(selectIsPeerAudioEnabled(peer.id));
    const isVideoEnabled = useHMSStore(selectIsPeerVideoEnabled(peer.id));
    const { user } = useAuthStore();
    const isHost = ['teacher', 'admin', 'org_admin'].includes(user?.role || '');
    const [menuOpen, setMenuOpen] = useState(false);

    const handleMuteAudio = async () => {
        if (peer.audioTrack) {
            await hmsActions.setRemoteTrackEnabled(peer.audioTrack, false);
            setMenuOpen(false);
        }
    };

    const handleStopVideo = async () => {
        if (peer.videoTrack) {
            await hmsActions.setRemoteTrackEnabled(peer.videoTrack, false);
            setMenuOpen(false);
        }
    };

    const handleKick = async () => {
        try {
            await hmsActions.removePeer(peer.id, 'Removed by host');
        } catch (error) {
            console.error(error);
        }
        setMenuOpen(false);
    };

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
    }, [videoTrack, hmsActions]);

    return (
        <div className={`relative bg-gray-900 rounded-lg overflow-hidden shadow-lg group ${className}`}>
            {videoTrack && isVideoEnabled ? (
                <video
                    ref={videoRef}
                    autoPlay
                    muted={true}
                    playsInline
                    className={`w-full h-full object-cover ${isLocal ? 'scale-x-[-1]' : ''}`}
                />
            ) : (
                <div className="w-full h-full flex items-center justify-center bg-gray-800 text-gray-400">
                    <div className="flex flex-col items-center">
                        <div className="w-20 h-20 bg-gray-700 rounded-full flex items-center justify-center mb-2 text-2xl font-bold uppercase">
                            {peer.name?.charAt(0) || '?'}
                        </div>
                        <p>Video Off</p>
                    </div>
                </div>
            )}

            <div className="absolute bottom-2 left-2 bg-black/50 px-2 py-1 rounded text-white text-sm flex items-center gap-2">
                <span className="truncate max-w-[150px]">{peer.name} {isLocal ? '(You)' : ''}</span>
                {!isAudioEnabled && (
                    <svg className="w-4 h-4 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
                    </svg>
                )}
            </div>

            {/* Creator Controls Menu */}
            {isHost && !isLocal && (
                <>
                    {menuOpen && (
                        <div className="fixed inset-0 z-30" onClick={() => setMenuOpen(false)}></div>
                    )}
                    <div className="absolute top-2 right-2 z-40">
                        <button
                            onClick={(e) => { e.stopPropagation(); setMenuOpen(!menuOpen); }}
                            className="p-1.5 rounded-full bg-black/50 text-white hover:bg-black/80 transition-colors"
                        >
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                            </svg>
                        </button>
                        {menuOpen && (
                            <div className="absolute right-0 mt-1 w-36 bg-gray-900 border border-gray-700 rounded-lg shadow-xl overflow-hidden py-1 flex flex-col animate-in fade-in zoom-in duration-200">
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleMuteAudio(); }}
                                    className="text-left px-3 py-2 text-xs text-gray-200 hover:bg-gray-800 transition-colors flex items-center gap-2"
                                >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
                                    </svg>
                                    Mute Audio
                                </button>
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleStopVideo(); }}
                                    className="text-left px-3 py-2 text-xs text-gray-200 hover:bg-gray-800 transition-colors flex items-center gap-2"
                                >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
                                    </svg>
                                    Stop Video
                                </button>
                                <div className="h-px bg-gray-700 my-0.5 mx-2"></div>
                                <button
                                    onClick={(e) => { e.stopPropagation(); handleKick(); }}
                                    className="text-left px-3 py-2 text-xs text-red-400 hover:bg-red-900/30 transition-colors flex items-center gap-2"
                                >
                                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7a4 4 0 11-8 0 4 4 0 018 0zM9 14a6 6 0 00-6 6v1h12v-1a6 6 0 00-6-6zM21 12h-6" />
                                    </svg>
                                    Remove
                                </button>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

// Video Tile for Screen Share
const ScreenShareTile = ({ peer, isLocal, className = "" }: { peer: any, isLocal: boolean, className?: string }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const hmsActions = useHMSActions();
    const videoTrack = useHMSStore(selectScreenShareByPeerID(peer.id));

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
    }, [videoTrack, hmsActions]);

    if (!videoTrack) return null;

    return (
        <div className={`relative bg-gray-900 rounded-lg overflow-hidden shadow-lg border-2 border-blue-500 ${className}`}>
            <video
                ref={videoRef}
                autoPlay
                muted={true}
                playsInline
                className="w-full h-full object-contain bg-black"
            />
            <div className="absolute bottom-2 left-2 bg-blue-600/80 px-2 py-1 rounded text-white text-sm flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                <span>{peer.name}'s Screen</span>
            </div>
        </div>
    );
};

// Consolidated Tile: Handles logic to show Screen Share OR Video
const PeerTile = ({ peer }: { peer: any }) => {
    const screenShareTrack = useHMSStore(selectScreenShareByPeerID(peer.id));
    const isScreenSharing = !!screenShareTrack && screenShareTrack.enabled;

    return (
        <div className={`relative w-full h-full bg-black rounded-lg overflow-hidden border border-gray-800 ${isScreenSharing ? 'col-span-1 md:col-span-2 row-span-2 aspect-video' : ''}`}>
            {isScreenSharing ? (
                /* Screen Share Mode with PiP Video */
                <div className="w-full h-full relative">
                    <ScreenShareTile
                        peer={peer}
                        isLocal={peer.isLocal}
                        className="w-full h-full object-contain"
                    />
                    <div className="absolute bottom-2 right-2 w-28 h-20 md:w-40 md:h-28 shadow-2xl rounded-lg border border-gray-700 z-10 overflow-hidden bg-gray-900">
                        <VideoTile
                            peer={peer}
                            isLocal={peer.isLocal}
                            className="w-full h-full text-[10px]"
                        />
                    </div>
                </div>
            ) : (
                /* Standard Video Mode */
                <VideoTile
                    peer={peer}
                    isLocal={peer.isLocal}
                    className="w-full h-full object-cover"
                />
            )}
        </div>
    );
};

interface ConferenceProps {
    roomId?: string;
    onLeave: () => void;
    title?: string;
    className?: string;
}

const Conference = ({ roomId, onLeave, title, className }: ConferenceProps) => {
    const peers = useHMSStore(selectPeers);
    const hmsActions = useHMSActions();

    const isLocalAudioEnabled = useHMSStore(selectIsLocalAudioEnabled);
    const isLocalVideoEnabled = useHMSStore(selectIsLocalVideoEnabled);
    const isLocalScreenShared = useHMSStore(selectIsLocalScreenShared);
    const [isLeaving, setIsLeaving] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const { user } = useAuthStore(); // Use hook for reactivity

    // Find if anyone is sharing screen (Fixed: use selector)
    const screenSharingPeer = useHMSStore(selectPeerScreenSharing);
    const isAnyoneScreenSharing = !!screenSharingPeer;

    // Recording State
    const room = useHMSStore(selectRoom);
    const isRecordingOn = room?.recording?.browser?.running || room?.recording?.server?.running || false;
    const [isRecordingLoading, setIsRecordingLoading] = useState(false);

    // Clear loading state when recording status actually changes
    useEffect(() => {
        setIsRecordingLoading(false);
    }, [isRecordingOn]);


    // Whiteboard State (Custom implementation using Socket.io for reliable sync)
    const [isWhiteboardOpen, setIsWhiteboardOpen] = useState(false);
    const socketRef = useRef<Socket | null>(null);

    useEffect(() => {
        const socketUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
        const socket = io(socketUrl);
        socketRef.current = socket;

        const roomIdentifier = roomId || room?.id || 'default';
        socket.emit('join-whiteboard', roomIdentifier);

        socket.on('whiteboard-visibility', (isOpen: boolean) => {
            console.log("Socket Whiteboard Visibility Sync:", { isOpen, userRole: user?.role });
            setIsWhiteboardOpen(isOpen);
        });

        return () => {
            socket.disconnect();
        };
    }, [roomId, room?.id, user?.role]);

    const handleToggleWhiteboard = async () => {
        // Only teachers/admins can toggle
        if (!['teacher', 'admin', 'org_admin'].includes(user?.role || '')) {
            console.warn("Permission denied: Students cannot toggle the whiteboard.");
            return;
        }

        const newState = !isWhiteboardOpen;
        const roomIdentifier = roomId || room?.id || 'default';

        if (socketRef.current) {
            socketRef.current.emit('toggle-whiteboard', { roomId: roomIdentifier, isOpen: newState });
        }
    };

    const toggleChat = () => setIsChatOpen((prev) => !prev);

    const toggleAudio = async () => {
        try {
            await hmsActions.setLocalAudioEnabled(!isLocalAudioEnabled);
        } catch (error) {
            console.error("Failed to toggle audio", error);
        }
    };

    const toggleVideo = async () => {
        try {
            await hmsActions.setLocalVideoEnabled(!isLocalVideoEnabled);
        } catch (error) {
            console.error("Failed to toggle video", error);
        }
    };

    const toggleScreenShare = async () => {
        await hmsActions.setScreenShareEnabled(!isLocalScreenShared);
    };



    const toggleRecording = async () => {
        setIsRecordingLoading(true);
        const browserRecording = room?.recording?.browser;
        const serverRecording = room?.recording?.server;

        console.log("Toggle Recording Clicked.", { isRecordingOn, browserRecording, serverRecording });

        try {
            if (isRecordingOn) {
                if (browserRecording?.running) {
                    console.log("Stopping Browser recording...");
                    await hmsActions.stopRTMPAndRecording();
                } else if (serverRecording?.running) {
                    alert("This room is using Server-side recording (SFU). This type of recording is managed by the room template and cannot be stopped manually from the app. It will stop automatically when the class ends.");
                } else {
                    await hmsActions.stopRTMPAndRecording();
                }
            } else {
                console.log("Starting Browser recording...");
                await hmsActions.startRTMPOrRecording({
                    record: true,
                });
            }
        } catch (error: any) {
            console.error("Failed to toggle recording:", error);
            setIsRecordingLoading(false); // Clear on error
            const msg = error.message || "Unknown error";
            if (msg.includes("No stream running")) {
                alert("Recording failed. Ensure 'Cloud Recording' is enabled in your template and storage is configured.");
            } else {
                alert(`Recording Error: ${msg}`);
            }
        }
    };

    const handleLeave = async () => {
        setIsLeaving(true);
        try {
            // Explicitly turn off tracks first to ensure hardware light goes off
            try {
                await hmsActions.setLocalAudioEnabled(false);
                await hmsActions.setLocalVideoEnabled(false);
                if (isLocalScreenShared) {
                    await hmsActions.setScreenShareEnabled(false);
                }
            } catch (e) {
                console.warn("Failed to stop tracks individually", e);
            }

            // Attempt to leave with a 3s timeout to prevent hanging
            const leavePromise = hmsActions.leave();
            const timeoutPromise = new Promise((_, reject) =>
                setTimeout(() => reject(new Error("Leave timeout")), 3000)
            );

            await Promise.race([leavePromise, timeoutPromise]);
        } catch (error) {
            console.error("Error leaving room:", error);
            // Force exit if SDK fails or times out
            onLeave();
        }
    };

    const getGridClass = (count: number) => {
        if (count <= 1) return 'grid-cols-1 grid-rows-1';
        if (count === 2) return 'grid-cols-1 md:grid-cols-2 grid-rows-2 md:grid-rows-1';
        if (count <= 4) return 'grid-cols-2 grid-rows-2';
        return 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4 auto-rows-fr';
    };

    return (
        <div className="flex flex-col w-full h-full bg-gray-950 relative overflow-hidden">
            {/* Header Bar */}
            <div className="flex justify-between items-center px-6 py-4 bg-gray-900/90 backdrop-blur-md border-b border-gray-800 z-50">
                <div className="flex flex-col">
                    <h1 className="text-white font-bold text-lg leading-tight">{title || 'Live Class'}</h1>
                    {className && <p className="text-gray-400 text-sm">{className}</p>}
                </div>
                <div className="flex items-center gap-4">
                    {/* Recording Indicator */}
                    {isRecordingLoading && (
                        <div className="flex items-center gap-2 px-3 py-1 bg-gray-800 text-gray-400 rounded-full border border-gray-700 animate-pulse">
                            <div className="w-2 h-2 rounded-full bg-gray-500 animate-bounce"></div>
                            <span className="text-[10px] font-bold uppercase tracking-wider">
                                {isRecordingOn ? 'Stopping...' : 'Starting...'}
                            </span>
                        </div>
                    )}
                    {isRecordingOn && !isRecordingLoading && (
                        <div className="flex items-center gap-2 px-3 py-1 bg-red-900/50 rounded-full border border-red-500/50 animate-pulse">
                            <div className="w-2 h-2 rounded-full bg-red-500"></div>
                            <span className="text-red-500 text-[10px] font-bold uppercase tracking-wider">REC</span>
                        </div>
                    )}
                    <div className="flex items-center gap-2 px-3 py-1 bg-red-500/10 rounded-full border border-red-500/20">
                        <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></div>
                        <span className="text-red-500 text-[10px] font-medium uppercase tracking-wider">Live</span>
                    </div>
                </div>
            </div>

            {/* Video Grid Layer - Flex-1 */}
            <div className="flex-1 w-full relative p-0 flex flex-col overflow-hidden">
                {isAnyoneScreenSharing && screenSharingPeer ? (
                    // SIDEBAR LAYOUT
                    <div className="flex w-full h-full gap-2 items-center">
                        {/* LEFT: Participants List (Small, Scrollable) */}
                        <div className="w-1/5 min-w-[180px] max-w-[260px] h-full overflow-y-auto flex flex-col gap-2 p-1 no-scrollbar border-r border-gray-800 pr-2">
                            <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1 px-1 sticky top-0 bg-gray-950 z-10 pb-1">Participants</h3>
                            {peers.map((peer) => (
                                <div key={peer.id} className="w-full aspect-video bg-gray-900 rounded-lg overflow-hidden border border-gray-800 shrink-0 shadow-sm relative group">
                                    <VideoTile
                                        peer={peer}
                                        isLocal={peer.isLocal}
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute bottom-1 left-1 right-1 bg-black/60 px-1.5 py-0.5 rounded text-[10px] text-white truncate">
                                        {peer.isLocal ? "You" : (peer.name as string)}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* RIGHT: Main Screen Share (Large) */}
                        <div className="flex-1 h-full bg-black rounded-xl border border-gray-800 overflow-hidden relative shadow-2xl flex items-center justify-center">
                            <ScreenShareTile
                                peer={screenSharingPeer}
                                isLocal={screenSharingPeer.isLocal}
                                className="w-full h-full object-contain"
                            />
                            <div className="absolute top-4 left-4 bg-blue-600/90 px-3 py-1.5 rounded-lg text-white text-sm font-medium flex items-center gap-2 shadow-lg z-20">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                                </svg>
                                <span>{screenSharingPeer.name} is sharing screen</span>
                            </div>
                        </div>
                    </div>
                ) : isWhiteboardOpen ? (
                    // WHITEBOARD LAYOUT
                    <div className="flex w-full h-full gap-2 items-center">
                        {/* LEFT: Participants List (Same as Screen Share) */}
                        <div className="w-1/5 min-w-[180px] max-w-[260px] h-full overflow-y-auto flex flex-col gap-2 p-1 no-scrollbar border-r border-gray-800 pr-2">
                            <h3 className="text-gray-400 text-xs font-bold uppercase tracking-wider mb-1 px-1 sticky top-0 bg-gray-950 z-10 pb-1">Participants</h3>
                            {peers.map((peer) => (
                                <div key={peer.id} className="w-full aspect-video bg-gray-900 rounded-lg overflow-hidden border border-gray-800 shrink-0 shadow-sm relative group">
                                    <VideoTile
                                        peer={peer}
                                        isLocal={peer.isLocal}
                                        className="w-full h-full object-cover"
                                    />
                                    <div className="absolute bottom-1 left-1 right-1 bg-black/60 px-1.5 py-0.5 rounded text-[10px] text-white truncate">
                                        {peer.isLocal ? "You" : (peer.name as string)}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* RIGHT: Whiteboard (Large) */}
                        <div className="flex-1 h-full bg-white rounded-xl border border-gray-800 overflow-hidden relative shadow-2xl">
                            <Whiteboard
                                roomId={roomId || room?.id || 'default'}
                            />
                        </div>
                    </div>
                ) : (
                    <div className={`grid gap-1 w-full h-full p-0 ${getGridClass(peers.length)}`}>
                        {peers.map((peer) => (
                            <PeerTile key={peer.id} peer={peer} />
                        ))}
                    </div>
                )}
            </div>
            {/* Chat Overlay - Absolute positioned to float over content but respect controls */}
            {isChatOpen && (
                <div className="absolute right-0 top-0 bottom-20 md:bottom-20 w-full md:w-auto z-[90]">
                    <ChatBox onClose={() => setIsChatOpen(false)} />
                </div>
            )}

            {/* Controls Layer - Standard Flex Item (Not Fixed) */}
            <div className="bg-gray-900 border-t border-gray-800 p-2 md:p-3 flex flex-wrap justify-center items-center gap-4 shadow-2xl z-50">
                <button
                    onClick={toggleAudio}
                    className={`p-3 md:p-4 rounded-full transition-all duration-200 ${isLocalAudioEnabled
                        ? 'bg-gray-800 hover:bg-gray-700 text-white border border-gray-700'
                        : 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20'
                        }`}
                    title={isLocalAudioEnabled ? "Mute" : "Unmute"}
                >
                    {isLocalAudioEnabled ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                        </svg>
                    ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
                        </svg>
                    )}
                </button>

                <button
                    onClick={toggleVideo}
                    className={`p-3 md:p-4 rounded-full transition-all duration-200 ${isLocalVideoEnabled
                        ? 'bg-gray-800 hover:bg-gray-700 text-white border border-gray-700'
                        : 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20'
                        }`}
                    title={isLocalVideoEnabled ? "Stop Video" : "Start Video"}
                >
                    {isLocalVideoEnabled ? (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                        </svg>
                    ) : (
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3l18 18" />
                        </svg>
                    )}
                </button>

                <button
                    onClick={toggleScreenShare}
                    className={`p-3 md:p-4 rounded-full transition-all duration-200 ${isLocalScreenShared
                        ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20'
                        : 'bg-gray-800 hover:bg-gray-700 text-white border border-gray-700'
                        }`}
                    title={isLocalScreenShared ? "Stop Sharing" : "Share Screen"}
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                </button>

                {/* Whiteboard Button (Only for Teacher/Admin or if open) */}
                {/* Note: Students can toggle if they have permissions, but usually only Teacher starts it. 
                    However, checking isWhiteboardOwner helps. If open, anyone can view (handled by layout).
                    Button is to Toggle. */}
                {(['teacher', 'admin', 'org_admin'].includes(user?.role || '') || isWhiteboardOpen) && (
                    <button
                        onClick={handleToggleWhiteboard}
                        className={`p-3 md:p-4 rounded-full transition-all duration-200 ${isWhiteboardOpen
                            ? 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/20'
                            : 'bg-gray-800 hover:bg-gray-700 text-white border border-gray-700'
                            }`}
                        title={isWhiteboardOpen ? "Close Whiteboard" : "Open Whiteboard"}
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                        </svg>
                    </button>
                )}

                <button
                    onClick={toggleChat}
                    className={`p-3 md:p-4 rounded-full transition-all duration-200 ${isChatOpen
                        ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg shadow-blue-500/20'
                        : 'bg-gray-800 hover:bg-gray-700 text-white border border-gray-700'
                        }`}
                    title="Toggle Chat"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                    </svg>
                </button>

                {/* Recording Button (Only for Host/Teacher) */}
                {['teacher', 'admin', 'org_admin'].includes(user?.role || '') && (
                    <button
                        onClick={toggleRecording}
                        disabled={isRecordingLoading}
                        className={`px-4 py-3 md:px-5 md:py-4 rounded-full transition-all duration-200 flex items-center gap-2 ${isRecordingOn
                            ? 'bg-red-600 hover:bg-red-700 text-white shadow-lg shadow-red-500/20'
                            : isRecordingLoading
                                ? 'bg-gray-700 text-red-500 border border-red-500/30'
                                : 'bg-gray-800 hover:bg-gray-700 text-white border border-gray-700'
                            } ${isRecordingLoading ? 'cursor-wait opacity-80' : ''}`}
                        title={isRecordingOn ? "Stop Recording" : "Start Recording"}
                    >
                        {isRecordingLoading ? (
                            <>
                                <div className="relative flex items-center justify-center">
                                    <svg className="w-5 h-5 animate-spin absolute" viewBox="0 0 24 24">
                                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3"></circle>
                                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                                    </svg>
                                    <div className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse"></div>
                                </div>
                                <span className="text-xs font-bold uppercase tracking-wider hidden md:inline">
                                    {isRecordingOn ? 'Stop Rec' : 'Starting...'}
                                </span>
                            </>
                        ) : (
                            <>
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <circle cx="12" cy="12" r="10" strokeWidth="2" />
                                    {isRecordingOn ? (
                                        <rect x="8" y="8" width="8" height="8" fill="currentColor" />
                                    ) : (
                                        <circle cx="12" cy="12" r="4" fill="currentColor" />
                                    )}
                                </svg>
                                <span className="text-xs font-bold uppercase tracking-wider hidden md:inline">
                                    {isRecordingOn ? 'Stop Rec' : 'Record'}
                                </span>
                            </>
                        )}
                    </button>
                )}

                <div className="w-px h-8 bg-gray-700 mx-2"></div>

                <button
                    onClick={handleLeave}
                    disabled={isLeaving}
                    className={`px-6 py-3 rounded-xl transition font-bold flex items-center gap-2 shadow-lg ${isLeaving
                        ? 'bg-red-900/50 cursor-not-allowed text-white/50'
                        : 'bg-red-600 hover:bg-red-700 text-white shadow-red-600/20'
                        }`}
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
                    </svg>
                    <span>{isLeaving ? 'Leaving...' : 'Leave'}</span>
                </button>
            </div>
        </div >
    );
};

interface RoomWrapperProps {
    roomId: string;
    onLeave: () => void;
}

const RoomWrapper = ({ roomId, onLeave }: RoomWrapperProps) => {
    const isConnected = useHMSStore(selectIsConnectedToRoom);
    const hmsActions = useHMSActions();
    const { user } = useAuthStore();
    const [token, setToken] = useState<string | null>(null);
    const [details, setDetails] = useState<{ title?: string; className?: string }>({});
    const [error, setError] = useState<string | null>(null);
    const wasConnected = useRef(false);

    // Play beep sound on join
    useEffect(() => {
        if (isConnected && !wasConnected.current) {
            const playBeep = () => {
                try {
                    const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
                    if (!AudioContext) return;

                    const ctx = new AudioContext();
                    const oscillator = ctx.createOscillator();
                    const gainNode = ctx.createGain();

                    oscillator.connect(gainNode);
                    gainNode.connect(ctx.destination);

                    oscillator.type = 'sine';
                    oscillator.frequency.value = 523.25; // C5 (Softer tone)

                    // Envelope for soothing sound (fade in/out)
                    const now = ctx.currentTime;
                    gainNode.gain.setValueAtTime(0, now);
                    gainNode.gain.linearRampToValueAtTime(0.1, now + 0.1); // Attack
                    gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.8); // Release

                    oscillator.start(now);
                    oscillator.stop(now + 0.8);

                    setTimeout(() => {
                        ctx.close();
                    }, 1000);
                } catch (e) {
                    console.error("Failed to play beep", e);
                }
            };
            playBeep();
        }
    }, [isConnected]);

    useEffect(() => {
        if (isConnected) {
            wasConnected.current = true;
        } else if (wasConnected.current) {
            onLeave();
        }
    }, [isConnected, onLeave]);

    useEffect(() => {
        const fetchToken = async () => {
            try {
                // If roomId is a link, resolve it. 
                // We reuse the logic from the page: send liveLink to backend.
                console.log("Fetching token for roomId:", roomId);
                const response = await api.post(`/live-classes/join-by-link`, { liveLink: roomId });
                console.log("Token response received:", response.status);
                if (!response.data.token) {
                    throw new Error('No access token received from server');
                }
                setToken(response.data.token);
                console.log("Auth token set successfully");
                if (response.data.liveClass) {
                    setDetails({
                        title: response.data.liveClass.title,
                        className: response.data.liveClass.classId?.name
                    });
                }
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
            console.log("Attempting to join HMS room with token...");
            hmsActions.join({
                userName: user?.name || 'Guest',
                authToken: token,
                settings: {
                    isAudioMuted: false,
                    isVideoMuted: false
                }
            }).then(() => {
                console.log("HMS Join successful");
            }).catch(err => {
                console.error("HMS Join failed:", err);
                setError(`Failed to join call: ${err.message || 'Check your camera/mic permissions'}`);
            });
        }
        // preventing auto-rejoin on leave by excluding isConnected from dependencies
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [token]);

    // Cleanup function to ensure we leave the room when component unmounts
    // or when the browser window/tab is closed.
    useEffect(() => {
        const cleanup = async () => {
            if (hmsActions && isConnected) {
                await hmsActions.leave();
            }
        };

        window.addEventListener('beforeunload', cleanup);

        return () => {
            window.removeEventListener('beforeunload', cleanup);
            cleanup();
        };
    }, [hmsActions, isConnected]);

    if (error) {
        return (
            <div className="flex h-full items-center justify-center bg-gray-50">
                <div className="text-center p-8 bg-white rounded-xl shadow-md max-w-md">
                    <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                    </div>
                    <h2 className="text-xl font-bold text-gray-900 mb-2">Unavailable to Join</h2>
                    <p className="text-gray-600">{error}</p>
                    <button
                        onClick={onLeave}
                        className="mt-4 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg transition"
                    >
                        Close
                    </button>
                </div>
            </div>
        );
    }

    if (!isConnected) {
        return (
            <div className="flex h-full items-center justify-center bg-gray-50">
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

    return <Conference roomId={roomId} onLeave={onLeave} title={details.title} className={details.className} />;
};

export default function ConferenceRoom({ roomId, onLeave }: RoomWrapperProps) {
    return (
        <RoomWrapper roomId={roomId} onLeave={onLeave} />
    );
}
