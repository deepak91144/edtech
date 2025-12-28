'use client';

import React, { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/stores/authStore';

interface WhiteboardProps {
    roomId: string;
}

interface CursorData {
    userId: string;
    userName: string;
    x: number;
    y: number;
    color: string;
}

const Whiteboard: React.FC<WhiteboardProps> = ({ roomId }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const socketRef = useRef<Socket | null>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const [color, setColor] = useState('#000000');
    const [lineWidth, setLineWidth] = useState(3);
    const { user } = useAuthStore();
    const [remoteCursors, setRemoteCursors] = useState<Record<string, CursorData>>({});
    const lastEmitRef = useRef<number>(0);

    useEffect(() => {
        const socketUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
        const socket = io(socketUrl);
        const roomIdentifier = roomId || 'default';
        socketRef.current = socket;
        socket.emit('join-whiteboard', roomIdentifier);

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Resize canvas to fill container
        const resizeCanvas = () => {
            const parent = canvas.parentElement;
            if (parent) {
                // Store the current content
                const tempImage = canvas.toDataURL();

                canvas.width = parent.clientWidth;
                canvas.height = parent.clientHeight;

                // Redraw original content
                const img = new Image();
                img.src = tempImage;
                img.onload = () => {
                    ctx.drawImage(img, 0, 0);
                    ctx.lineCap = 'round';
                    ctx.lineJoin = 'round';
                };
            }
        };

        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();

        // Listen for remote drawing
        socket.on('whiteboard-update', (elements: any) => {
            if (elements.type === 'draw') {
                const { x0, y0, x1, y1, color, width } = elements;
                ctx.beginPath();
                ctx.moveTo(x0, y0);
                ctx.lineTo(x1, y1);
                ctx.strokeStyle = color;
                ctx.lineWidth = width;
                ctx.stroke();
                ctx.closePath();
            }
        });

        // Listen for remote cursors
        socket.on('cursor-move', (data: CursorData) => {
            setRemoteCursors(prev => ({
                ...prev,
                [data.userId]: data
            }));
        });

        socket.on('whiteboard-clear', () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        });

        return () => {
            socket.disconnect();
            window.removeEventListener('resize', resizeCanvas);
        };
    }, [roomId]);

    const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
        const coords = getCoords(e);

        // Throttled cursor emission (max 10 per second)
        const now = Date.now();
        if (now - lastEmitRef.current > 100) {
            socketRef.current?.emit('cursor-move', {
                roomId,
                cursor: {
                    userName: user?.name || 'Anonymous',
                    x: coords.x,
                    y: coords.y,
                    color: user?.role === 'student' ? '#3B82F6' : '#EF4444' // Blue for student, Red for teacher
                }
            });
            lastEmitRef.current = now;
        }

        if (isDrawing) {
            draw(e);
        }
    };

    const startDrawing = (e: React.MouseEvent | React.TouchEvent) => {
        const coords = getCoords(e);
        setIsDrawing(true);
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.beginPath();
        ctx.moveTo(coords.x, coords.y);
    };

    const draw = (e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing) return;
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const coords = getCoords(e);
        const lastX = (canvas as any).lastX || coords.x;
        const lastY = (canvas as any).lastY || coords.y;

        ctx.lineTo(coords.x, coords.y);
        ctx.strokeStyle = color;
        ctx.lineWidth = lineWidth;
        ctx.stroke();

        // Emit draw event
        socketRef.current?.emit('whiteboard-update', {
            roomId,
            elements: {
                type: 'draw',
                x0: lastX,
                y0: lastY,
                x1: coords.x,
                y1: coords.y,
                color,
                width: lineWidth
            }
        });

        (canvas as any).lastX = coords.x;
        (canvas as any).lastY = coords.y;
    };

    const stopDrawing = () => {
        setIsDrawing(false);
        const canvas = canvasRef.current;
        if (canvas) {
            (canvas as any).lastX = null;
            (canvas as any).lastY = null;
        }
    };

    const getCoords = (e: React.MouseEvent | React.TouchEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        if ('touches' in e) {
            return {
                x: e.touches[0].clientX - rect.left,
                y: e.touches[0].clientY - rect.top
            };
        }
        return {
            x: e.clientX - rect.left,
            y: e.clientY - rect.top
        };
    };

    const clearCanvas = () => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        socketRef.current?.emit('whiteboard-clear', roomId);
    };

    return (
        <div className="w-full h-full flex flex-col bg-slate-50 relative overflow-hidden select-none">
            {/* Toolbar */}
            <div className="p-2 bg-white border-b border-slate-200 flex items-center justify-between shadow-sm z-10">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-slate-500 uppercase">Color</label>
                        <input
                            type="color"
                            value={color}
                            onChange={(e) => setColor(e.target.value)}
                            className="w-8 h-8 rounded cursor-pointer border-0 p-0"
                        />
                    </div>
                    <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-slate-500 uppercase">Width</label>
                        <input
                            type="range"
                            min="1"
                            max="20"
                            value={lineWidth}
                            onChange={(e) => setLineWidth(parseInt(e.target.value))}
                            className="w-24 h-2 bg-slate-200 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>
                </div>
                <button
                    onClick={clearCanvas}
                    className="px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-sm font-bold border border-red-200 transition-colors"
                >
                    Clear Board
                </button>
            </div>

            {/* Canvas Area */}
            <div className="flex-1 relative cursor-crosshair touch-none overflow-hidden">
                <canvas
                    ref={canvasRef}
                    onMouseDown={startDrawing}
                    onMouseMove={handleMouseMove}
                    onMouseUp={stopDrawing}
                    onMouseLeave={stopDrawing}
                    onTouchStart={startDrawing}
                    onTouchMove={handleMouseMove}
                    onTouchEnd={stopDrawing}
                    className="block w-full h-full"
                />

                {/* Remote Cursors */}
                {Object.values(remoteCursors).map((cursor) => (
                    <div
                        key={cursor.userId}
                        className="absolute pointer-events-none transition-all duration-100 ease-linear z-20"
                        style={{
                            left: cursor.x,
                            top: cursor.y,
                            transform: 'translate(-5px, -5px)'
                        }}
                    >
                        {/* Cursor Dot */}
                        <div
                            className="w-3 h-3 rounded-full border-2 border-white shadow-sm"
                            style={{ backgroundColor: cursor.color }}
                        />
                        {/* Name Label */}
                        <div
                            className="ml-3 px-2 py-0.5 rounded text-[10px] font-bold text-white whitespace-nowrap shadow-sm"
                            style={{ backgroundColor: cursor.color }}
                        >
                            {cursor.userName}
                        </div>
                    </div>
                ))}
            </div>

            <div className="absolute top-16 left-4 px-3 py-1 bg-indigo-600/90 text-white text-[10px] font-bold rounded-full backdrop-blur-sm shadow-md">
                {user?.name || 'Anonymous'} (You)
            </div>
        </div>
    );
};

export default Whiteboard;
