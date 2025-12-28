'use client';

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuthStore } from '@/stores/authStore';
import {
    Pencil,
    Pen,
    Highlighter,
    Square,
    Circle as CircleIcon,
    Triangle,
    Diamond,
    ArrowUpRight,
    Minus,
    Eraser as DusterIcon,
    Trash2,
    Palette,
    MousePointer2
} from 'lucide-react';

interface WhiteboardProps {
    roomId: string;
}

type Tool = 'pen' | 'marker' | 'pencil' | 'rect' | 'circle' | 'triangle' | 'diamond' | 'arrow' | 'line' | 'duster';

interface Point {
    x: number;
    y: number;
}

interface Element {
    id: string;
    type: Tool;
    x: number;
    y: number;
    width?: number;
    height?: number;
    points?: Point[];
    color: string;
    strokeWidth: number;
    opacity?: number;
}

interface CursorData {
    userId: string;
    userName: string;
    x: number;
    y: number;
    color: string;
    tool: Tool;
}

const Whiteboard: React.FC<WhiteboardProps> = ({ roomId }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const socketRef = useRef<Socket | null>(null);
    const { user } = useAuthStore();

    // UI State (Still in React for easy control)
    const [tool, setToolState] = useState<Tool>('pen');
    const [color, setColorState] = useState('#4F46E5');
    const [strokeWidth, setStrokeWidthState] = useState(3);

    // Mutable refs for high-performance values to avoid React re-render overhead
    const toolRef = useRef<Tool>('pen');
    const colorRef = useRef('#4F46E5');
    const strokeWidthRef = useRef(3);
    const isDrawingRef = useRef(false);
    const elementsRef = useRef<Element[]>([]);
    const currentElementRef = useRef<Element | null>(null);
    const remoteCursorsRef = useRef<Record<string, CursorData>>({});
    const localCursorRef = useRef<Point | null>(null);
    const lastEmitRef = useRef<number>(0);

    // Sync state to refs
    useEffect(() => { toolRef.current = tool; }, [tool]);
    useEffect(() => { colorRef.current = color; }, [color]);
    useEffect(() => { strokeWidthRef.current = strokeWidth; }, [strokeWidth]);

    // Force dummy state for UI updates that don't need real-time React logic but need re-rendering
    const [elementCount, setElementCount] = useState(0);
    const [remoteCursorList, setRemoteCursorList] = useState<CursorData[]>([]);

    // --- Socket Setup ---
    useEffect(() => {
        const socketUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || 'http://localhost:5000';
        const socket = io(socketUrl);
        socketRef.current = socket;
        const roomIdentifier = roomId || 'default';

        socket.emit('join-whiteboard', roomIdentifier);

        socket.on('whiteboard-init', (initialElements: Element[]) => {
            elementsRef.current = initialElements;
            setElementCount(initialElements.length);
        });

        socket.on('whiteboard-update', (data: { type: 'add' | 'delete', element?: Element, elementId?: string }) => {
            if (data.type === 'add' && data.element) {
                elementsRef.current = [...elementsRef.current.filter(el => el.id !== data.element?.id), data.element!];
            } else if (data.type === 'delete' && data.elementId) {
                elementsRef.current = elementsRef.current.filter(el => el.id !== data.elementId);
            }
            setElementCount(elementsRef.current.length);
        });

        socket.on('cursor-move', (data: CursorData) => {
            remoteCursorsRef.current = { ...remoteCursorsRef.current, [data.userId]: data };
            setRemoteCursorList(Object.values(remoteCursorsRef.current));
        });

        socket.on('whiteboard-clear', () => {
            elementsRef.current = [];
            setElementCount(0);
        });

        return () => {
            socket.disconnect();
        };
    }, [roomId]);

    // --- Optimized Drawing Engine (RAF) ---
    const drawPath = useCallback((ctx: CanvasRenderingContext2D, points: Point[]) => {
        if (points.length < 2) return;

        ctx.beginPath();
        ctx.moveTo(points[0].x, points[0].y);

        for (let i = 1; i < points.length - 2; i++) {
            const xc = (points[i].x + points[i + 1].x) / 2;
            const yc = (points[i].y + points[i + 1].y) / 2;
            ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
        }

        // Final segments
        const lastIdx = points.length - 1;
        if (points.length > 2) {
            ctx.quadraticCurveTo(
                points[lastIdx - 1].x, points[lastIdx - 1].y,
                points[lastIdx].x, points[lastIdx].y
            );
        } else {
            ctx.lineTo(points[lastIdx].x, points[lastIdx].y);
        }
        ctx.stroke();
    }, []);

    const drawElement = useCallback((ctx: CanvasRenderingContext2D, element: Element) => {
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (element.type === 'duster') {
            ctx.globalCompositeOperation = 'destination-out';
            ctx.strokeStyle = 'rgba(0,0,0,1)';
            ctx.lineWidth = element.strokeWidth;
            ctx.globalAlpha = 1;
        } else {
            ctx.globalCompositeOperation = 'source-over';
            ctx.strokeStyle = element.color;
            ctx.lineWidth = element.strokeWidth;
            ctx.globalAlpha = element.opacity || 1;
        }

        const { x, y, width = 0, height = 0 } = element;

        switch (element.type) {
            case 'pen':
            case 'marker':
            case 'pencil':
            case 'duster':
                if (element.points && element.points.length > 0) {
                    drawPath(ctx, element.points);
                }
                break;
            case 'rect':
                ctx.strokeRect(x, y, width, height);
                break;
            case 'circle':
                ctx.beginPath();
                ctx.ellipse(x + width / 2, y + height / 2, Math.abs(width / 2), Math.abs(height / 2), 0, 0, Math.PI * 2);
                ctx.stroke();
                break;
            case 'triangle':
                ctx.beginPath();
                ctx.moveTo(x + width / 2, y);
                ctx.lineTo(x, y + height);
                ctx.lineTo(x + width, y + height);
                ctx.closePath();
                ctx.stroke();
                break;
            case 'diamond':
                ctx.beginPath();
                ctx.moveTo(x + width / 2, y);
                ctx.lineTo(x + width, y + height / 2);
                ctx.lineTo(x + width / 2, y + height);
                ctx.lineTo(x, y + height / 2);
                ctx.closePath();
                ctx.stroke();
                break;
            case 'arrow':
                const headlen = 15;
                const angle = Math.atan2(height, width);
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + width, y + height);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(x + width, y + height);
                ctx.lineTo(x + width - headlen * Math.cos(angle - Math.PI / 6), y + height - headlen * Math.sin(angle - Math.PI / 6));
                ctx.moveTo(x + width, y + height);
                ctx.lineTo(x + width - headlen * Math.cos(angle + Math.PI / 6), y + height - headlen * Math.sin(angle + Math.PI / 6));
                ctx.stroke();
                break;
            case 'line':
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.lineTo(x + width, y + height);
                ctx.stroke();
                break;
        }
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = 1;
    }, [drawPath]);

    useEffect(() => {
        let frameId: number;
        const render = () => {
            const canvas = canvasRef.current;
            if (canvas) {
                const ctx = canvas.getContext('2d');
                if (ctx) {
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    elementsRef.current.forEach(el => drawElement(ctx, el));
                    if (currentElementRef.current) drawElement(ctx, currentElementRef.current);
                }
            }
            frameId = requestAnimationFrame(render);
        };
        frameId = requestAnimationFrame(render);
        return () => cancelAnimationFrame(frameId);
    }, [drawElement]);

    useEffect(() => {
        const resize = () => {
            const canvas = canvasRef.current;
            const parent = canvas?.parentElement;
            if (canvas && parent) {
                canvas.width = parent.clientWidth;
                canvas.height = parent.clientHeight;
            }
        };
        window.addEventListener('resize', resize);
        resize();
        return () => window.removeEventListener('resize', resize);
    }, []);

    const getCoords = (e: React.MouseEvent | React.TouchEvent): Point => {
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

    const handleMouseDown = (e: React.MouseEvent | React.TouchEvent) => {
        const { x, y } = getCoords(e);
        const id = Math.random().toString(36).substr(2, 9);

        isDrawingRef.current = true;
        let opacity = 1;
        let width = strokeWidthRef.current;

        if (toolRef.current === 'marker') { opacity = 0.5; width = strokeWidthRef.current * 2.5; }
        if (toolRef.current === 'pencil') { opacity = 0.8; width = Math.max(1, strokeWidthRef.current / 2); }
        if (toolRef.current === 'duster') { width = strokeWidthRef.current * 8; }

        const newElement: Element = {
            id,
            type: toolRef.current,
            x,
            y,
            width: 0,
            height: 0,
            points: ['pen', 'marker', 'pencil', 'duster'].includes(toolRef.current) ? [{ x, y }] : undefined,
            color: toolRef.current === 'duster' ? '#000000' : colorRef.current,
            strokeWidth: width,
            opacity
        };
        currentElementRef.current = newElement;
    };

    const handleMouseMove = (e: React.MouseEvent | React.TouchEvent) => {
        const { x, y } = getCoords(e);
        localCursorRef.current = { x, y };

        const now = Date.now();
        if (now - lastEmitRef.current > 60) {
            socketRef.current?.emit('cursor-move', {
                roomId,
                cursor: {
                    userName: user?.name || 'Anonymous',
                    x, y,
                    color: user?.role === 'student' ? '#3B82F6' : '#EF4444',
                    tool: toolRef.current
                }
            });
            lastEmitRef.current = now;
        }

        if (!isDrawingRef.current || !currentElementRef.current) return;

        const updated = { ...currentElementRef.current };
        if (['pen', 'marker', 'pencil', 'duster'].includes(toolRef.current)) {
            const points = updated.points || [];
            const lastPoint = points[points.length - 1];
            // STABILIZATION: Only add point if moved more than 3px
            if (lastPoint && Math.sqrt((lastPoint.x - x) ** 2 + (lastPoint.y - y) ** 2) < 3) return;
            updated.points = [...points, { x, y }];
        } else {
            updated.width = x - updated.x;
            updated.height = y - updated.y;
        }
        currentElementRef.current = updated;
    };

    const handleMouseUp = () => {
        if (isDrawingRef.current && currentElementRef.current) {
            elementsRef.current = [...elementsRef.current, currentElementRef.current];
            socketRef.current?.emit('whiteboard-update', {
                roomId,
                elements: { type: 'add', element: currentElementRef.current }
            });
            setElementCount(elementsRef.current.length);
        }
        isDrawingRef.current = false;
        currentElementRef.current = null;
    };

    const clearCanvas = () => {
        if (confirm('Are you sure you want to clear the entire board?')) {
            elementsRef.current = [];
            setElementCount(0);
            socketRef.current?.emit('whiteboard-clear', roomId);
        }
    };

    const renderToolCursor = (toolType: Tool, cursorColor: string, userName?: string) => {
        const icons: Record<string, React.ReactNode> = {
            pen: <Pen className="w-5 h-5" />,
            marker: <Highlighter className="w-5 h-5" />,
            pencil: <Pencil className="w-5 h-5" />,
            duster: <DusterIcon className="w-5 h-5" />,
            rect: <Square className="w-5 h-5" />,
            circle: <CircleIcon className="w-5 h-5" />,
            triangle: <Triangle className="w-5 h-5" />,
            diamond: <Diamond className="w-5 h-5" />,
            arrow: <ArrowUpRight className="w-5 h-5" />,
            line: <Minus className="w-5 h-5" />,
        };

        const isWritingTool = ['pen', 'marker', 'pencil'].includes(toolType);

        return (
            <div className="flex flex-col items-center pointer-events-none drop-shadow-2xl translate-z-0">
                <div
                    style={{ color: cursorColor }}
                    className={`transform filter drop-shadow-md transition-transform duration-75 ${isWritingTool
                            ? 'rotate-[200deg] translate-x-1.5 translate-y-1 origin-center'
                            : '-translate-x-1 -translate-y-4'
                        }`}
                >
                    {icons[toolType] || <MousePointer2 className="w-5 h-5" />}
                </div>
                {userName && (
                    <div
                        className="px-3 py-1 rounded-full text-[10px] font-black text-white shadow-2xl backdrop-blur-lg border border-white/20 mt-2 ml-4"
                        style={{ backgroundColor: cursorColor }}
                    >
                        {userName}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="w-full h-full flex flex-col bg-white relative overflow-hidden select-none font-sans">
            {/* VIBRANT TOOLBAR */}
            <div className="flex items-center justify-between px-6 py-4 bg-gradient-to-r from-slate-50 to-white border-b border-slate-200 shadow-sm z-30">
                <div className="flex items-center gap-6">
                    {/* Drawing Group */}
                    <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest pl-1">Pen Tools</span>
                        <div className="flex bg-blue-50/50 p-1.5 rounded-2xl gap-1.5 border border-blue-100 shadow-inner">
                            <ToolButton active={tool === 'pen'} activeColor="bg-blue-500" onClick={() => setToolState('pen')} icon={<Pen className="w-4 h-4" />} label="Pen" />
                            <ToolButton active={tool === 'marker'} activeColor="bg-yellow-500" onClick={() => setToolState('marker')} icon={<Highlighter className="w-4 h-4" />} label="Marker" />
                            <ToolButton active={tool === 'pencil'} activeColor="bg-slate-500" onClick={() => setToolState('pencil')} icon={<Pencil className="w-4 h-4" />} label="Pencil" />
                        </div>
                    </div>

                    <div className="h-12 w-px bg-slate-200" />

                    {/* Shapes Group */}
                    <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest pl-1">Shapes</span>
                        <div className="flex bg-emerald-50/50 p-1.5 rounded-2xl gap-1.5 border border-emerald-100 shadow-inner">
                            <ToolButton active={tool === 'rect'} activeColor="bg-emerald-500" onClick={() => setToolState('rect')} icon={<Square className="w-4 h-4" />} label="Rect" />
                            <ToolButton active={tool === 'circle'} activeColor="bg-rose-500" onClick={() => setToolState('circle')} icon={<CircleIcon className="w-4 h-4" />} label="Circle" />
                            <ToolButton active={tool === 'triangle'} activeColor="bg-amber-500" onClick={() => setToolState('triangle')} icon={<Triangle className="w-4 h-4" />} label="Triangle" />
                            <ToolButton active={tool === 'diamond'} activeColor="bg-violet-500" onClick={() => setToolState('diamond')} icon={<Diamond className="w-4 h-4" />} label="Diamond" />
                            <ToolButton active={tool === 'arrow'} activeColor="bg-cyan-500" onClick={() => setToolState('arrow')} icon={<ArrowUpRight className="w-4 h-4" />} label="Arrow" />
                            <ToolButton active={tool === 'line'} activeColor="bg-indigo-500" onClick={() => setToolState('line')} icon={<Minus className="w-4 h-4" />} label="Line" />
                        </div>
                    </div>

                    <div className="h-12 w-px bg-slate-200" />

                    {/* Actions Group */}
                    <div className="flex flex-col gap-1.5">
                        <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest pl-1">Duster</span>
                        <div className="flex bg-rose-50/50 p-1.5 rounded-2xl gap-1.5 border border-rose-100 shadow-inner">
                            <ToolButton active={tool === 'duster'} activeColor="bg-rose-600" onClick={() => setToolState('duster')} icon={<DusterIcon className="w-4 h-4" />} label="Duster" />
                        </div>
                    </div>

                    <div className="h-12 w-px bg-slate-200" />

                    {/* Style Group */}
                    <div className="flex items-center gap-6">
                        <div className="flex flex-col gap-1.5">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Palette</span>
                            <div className="flex gap-2 p-2 bg-slate-50 rounded-2xl border border-slate-200 shadow-inner">
                                {['#4F46E5', '#EF4444', '#10B981', '#F59E0B', '#000000', '#EC4899', '#8B5CF6'].map(c => (
                                    <button key={c} onClick={() => setColorState(c)}
                                        className={`w-6 h-6 rounded-full transition-all ring-offset-2 hover:scale-125 ${color === c ? 'ring-2 ring-indigo-500 scale-125 shadow-md' : 'shadow-sm'}`}
                                        style={{ backgroundColor: c }} />
                                ))}
                                <div className="relative w-6 h-6 rounded-full overflow-hidden border-2 border-dashed border-slate-300 hover:border-indigo-400 group">
                                    <input type="color" value={color} onChange={(e) => setColorState(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer scale-150" />
                                    <Palette className="w-full h-full p-1 text-slate-400 group-hover:text-indigo-500 transition-colors" />
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Size Controller</span>
                            <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200 shadow-inner h-[42px]">
                                <input type="range" min="1" max="25" value={strokeWidth} onChange={(e) => setStrokeWidthState(Number(e.target.value))}
                                    className="w-20 h-2 bg-slate-300 rounded-lg appearance-none cursor-pointer accent-indigo-600" />
                                <span className="text-xs font-black text-indigo-600 w-4">{strokeWidth}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <button onClick={clearCanvas}
                        className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-br from-rose-500 to-rose-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg hover:shadow-rose-500/30 hover:-translate-y-0.5 active:translate-y-0 active:shadow-md">
                        <Trash2 className="w-4 h-4" /> Clear Board
                    </button>
                </div>
            </div>

            <div className="flex-1 relative bg-slate-50/20 cursor-none">
                {/* Blueprint Grid */}
                <div className="absolute inset-0 pointer-events-none opacity-[0.05]"
                    style={{ backgroundImage: 'linear-gradient(#4F46E5 1px, transparent 1px), linear-gradient(90deg, #4F46E5 1px, transparent 1px)', backgroundSize: '40px 40px' }} />

                <canvas ref={canvasRef}
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={() => { handleMouseUp(); }}
                    onTouchStart={handleMouseDown} onTouchMove={handleMouseMove} onTouchEnd={handleMouseUp}
                    className="block w-full h-full relative z-10" />

                {/* LOCAL CURSOR OVERLAY */}
                <LocalCursor tool={tool} color={color} renderToolCursor={renderToolCursor} localCursorRef={localCursorRef} />

                {/* REMOTE CURSORS */}
                <RemoteCursors remoteCursorList={remoteCursorList} renderToolCursor={renderToolCursor} />
            </div>

            <div className="px-6 py-2 bg-white border-t border-slate-200 flex items-center justify-between">
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-sm shadow-emerald-500/50" />
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">High-Performance Engine Active</span>
                    </div>
                    <div className="flex items-center gap-2 px-3 py-1 bg-indigo-50 rounded-full border border-indigo-100">
                        <span className="text-[10px] font-black text-indigo-500 uppercase">Vector Elements: {elementCount}</span>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Presence:</span>
                    <span className="text-[10px] font-black text-indigo-600 uppercase px-3 py-1 bg-indigo-50 rounded-full shadow-sm">{user?.name || 'Guest'}</span>
                </div>
            </div>
        </div>
    );
};

// Sub-components to isolate Re-renders
const LocalCursor = ({ tool, color, renderToolCursor, localCursorRef }: any) => {
    const [pos, setPos] = useState<Point | null>(null);
    useEffect(() => {
        let frameId: number;
        const update = () => {
            if (localCursorRef.current !== pos) {
                setPos(localCursorRef.current);
            }
            frameId = requestAnimationFrame(update);
        };
        frameId = requestAnimationFrame(update);
        return () => cancelAnimationFrame(frameId);
    }, [localCursorRef, pos]);

    if (!pos) return null;
    return (
        <div className="absolute pointer-events-none z-[60] will-change-transform"
            style={{ left: pos.x, top: pos.y }}>
            {renderToolCursor(tool, color)}
        </div>
    );
};

const RemoteCursors = React.memo(({ remoteCursorList, renderToolCursor }: any) => {
    return (
        <>
            {remoteCursorList.map((cursor: any) => (
                <div key={cursor.userId} className="absolute pointer-events-none transition-all duration-150 ease-out z-50 will-change-[left,top]"
                    style={{ left: cursor.x, top: cursor.y }}>
                    {renderToolCursor(cursor.tool || 'pen', cursor.color, cursor.userName)}
                </div>
            ))}
        </>
    );
});

const ToolButton = ({ active, activeColor, onClick, icon, label }: { active: boolean, activeColor: string, onClick: () => void, icon: any, label: string }) => (
    <button onClick={onClick} title={label}
        className={`w-11 h-11 rounded-1.5xl transition-all flex items-center justify-center relative group ${active ? `${activeColor} text-white shadow-lg shadow-current/30 scale-110 -translate-y-0.5` : 'text-slate-400 hover:bg-white hover:text-slate-600 hover:shadow-md'}`}>
        <div className="relative z-10 transition-transform group-active:scale-95">{icon}</div>
        {!active && <div className="absolute inset-0 bg-white opacity-0 group-hover:opacity-100 rounded-xl transition-opacity pointer-events-none" />}
    </button>
);

export default Whiteboard;
