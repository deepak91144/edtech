'use client';

import { useState, useEffect, useRef } from 'react';
import {
    useHMSActions,
    useHMSStore,
    selectHMSMessages,
    selectLocalPeer
} from '@100mslive/react-sdk';

interface ChatBoxProps {
    onClose: () => void;
}

export default function ChatBox({ onClose }: ChatBoxProps) {
    const hmsActions = useHMSActions();
    const messages = useHMSStore(selectHMSMessages);
    const localPeer = useHMSStore(selectLocalPeer);
    const [inputValue, setInputValue] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!inputValue.trim()) return;

        try {
            await hmsActions.sendBroadcastMessage(inputValue);
            setInputValue('');
        } catch (error) {
            console.error("Failed to send message:", error);
        }
    };

    return (
        <div className="flex flex-col h-full bg-gray-900 border-l border-gray-800 shadow-2xl w-full md:w-[350px]">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-900/95 backdrop-blur">
                <h3 className="text-white font-bold text-lg">Chat</h3>
                <button
                    onClick={onClose}
                    className="p-2 text-gray-400 hover:text-white hover:bg-gray-800 rounded-full transition"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                </button>
            </div>

            {/* Messages List */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.length === 0 ? (
                    <div className="text-center text-gray-500 mt-10">
                        <p>No messages yet.</p>
                        <p className="text-sm">Start the conversation!</p>
                    </div>
                ) : (
                    messages.map((msg) => {
                        const isLocal = msg.sender === localPeer?.id;
                        return (
                            <div
                                key={msg.id}
                                className={`flex flex-col ${isLocal ? 'items-end' : 'items-start'}`}
                            >
                                <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm break-words ${isLocal
                                    ? 'bg-blue-600 text-white rounded-br-none'
                                    : 'bg-gray-800 text-gray-200 rounded-bl-none'
                                    }`}>
                                    <p className="font-bold text-xs mb-1 opacity-70">
                                        {msg.senderName || 'Anonymous'}
                                    </p>
                                    <p>{msg.message}</p>
                                </div>
                                <span className="text-[10px] text-gray-500 mt-1">
                                    {msg.time.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </span>
                            </div>
                        );
                    })
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={handleSendMessage} className="p-4 border-t border-gray-800 bg-gray-900">
                <div className="flex gap-2">
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="Type a message..."
                        className="flex-1 bg-gray-700 !text-white placeholder-gray-300 border border-gray-600 rounded-full px-4 py-2 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition text-base"
                        style={{ color: '#ffffff', backgroundColor: '#374151' }}
                    />
                    <button
                        type="submit"
                        disabled={!inputValue.trim()}
                        className="p-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-full transition shadow-lg shadow-blue-600/20"
                    >
                        <svg className="w-5 h-5 transform rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                        </svg>
                    </button>
                </div>
            </form>
        </div>
    );
}
