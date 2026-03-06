'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getSocket, disconnectSocket } from '@/lib/socketClient';
import { useTimer } from '@/hooks/useTimer';

interface Message {
    id: string;
    username: string;
    text: string;
    timestamp: string;
}

export default function RoomPage() {
    const params = useParams();
    const router = useRouter();
    const roomId = params.roomId as string;

    const [username, setUsername] = useState<string>('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Room State
    const [participants, setParticipants] = useState<string[]>([]);
    const [messages, setMessages] = useState<Message[]>([]);
    const [chatInput, setChatInput] = useState('');

    // Timer State
    const [timerState, setTimerState] = useState({
        timerRunning: false,
        timerDuration: 25 * 60,
        timerStartTimestamp: null as string | Date | null,
    });

    const { formattedTime } = useTimer(timerState);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Autoscroll chat
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        const storedName = sessionStorage.getItem('username');
        if (!storedName) {
            router.push('/');
            return;
        }
        setUsername(storedName);

        const socket = getSocket();

        // 1. Initial Data Fetch Verification
        const verifyRoom = async () => {
            try {
                const res = await fetch(`/api/room/${roomId}`);
                const data = await res.json();

                if (!res.ok) throw new Error(data.error || 'Room not found');

                // Let server know we joined via socket
                socket.emit('join_room', { roomId, username: storedName });

                // Initialize state from DB values
                setParticipants(data.room.participants || []);
                setTimerState({
                    timerRunning: data.room.timerRunning,
                    timerDuration: data.room.timerDuration,
                    timerStartTimestamp: data.room.timerStartTimestamp,
                });

            } catch (err: any) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        if (roomId) verifyRoom();

        // 2. Socket Event Listeners
        socket.on('room_update', (room) => {
            setParticipants(room.participants);
            setTimerState({
                timerRunning: room.timerRunning,
                timerDuration: room.timerDuration,
                timerStartTimestamp: room.timerStartTimestamp,
            });
        });

        socket.on('timer_sync', (state) => {
            setTimerState(state);
        });

        socket.on('receive_message', (msg: Message) => {
            setMessages((prev) => [...prev, msg]);
        });

        socket.on('user_joined', (data) => {
            setMessages((prev) => [...prev, { id: Date.now().toString(), username: 'System', text: data.message, timestamp: new Date().toISOString() }]);
        });

        socket.on('user_left', (data) => {
            setMessages((prev) => [...prev, { id: Date.now().toString(), username: 'System', text: data.message, timestamp: new Date().toISOString() }]);
        });

        // Cleanup on unmount
        return () => {
            socket.emit('leave_room', { roomId, username: storedName });
            socket.off('room_update');
            socket.off('timer_sync');
            socket.off('receive_message');
            socket.off('user_joined');
            socket.off('user_left');
            disconnectSocket();
        };
    }, [roomId, router]);

    const handleStartTimer = () => {
        const socket = getSocket();
        socket.emit('start_timer', { roomId });
    };

    const handleSendMessage = (e: React.FormEvent) => {
        e.preventDefault();
        if (!chatInput.trim()) return;

        const socket = getSocket();
        socket.emit('send_message', { roomId, username, text: chatInput });
        setChatInput('');
    };

    if (loading) {
        return <div className="min-h-screen bg-neutral-950 flex items-center justify-center text-neutral-400">Loading room...</div>;
    }

    if (error) {
        return (
            <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center text-white">
                <h2 className="text-2xl font-bold mb-4">Error</h2>
                <p className="text-red-400 mb-6">{error}</p>
                <button onClick={() => router.push('/')} className="bg-neutral-800 px-6 py-2 rounded-xl hover:bg-neutral-700 transition">Return Home</button>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-neutral-950 text-neutral-200">
            {/* Header */}
            <header className="border-b border-neutral-900 bg-neutral-950/50 backdrop-blur-md sticky top-0 z-10 px-6 py-4 flex justify-between items-center">
                <div>
                    <h1 className="text-xl font-bold text-white">Focus Room</h1>
                    <p className="text-xs text-neutral-500 font-mono mt-1">ID: {roomId}</p>
                </div>
                <div className="flex items-center gap-4">
                    <span className="text-sm text-neutral-400">Playing as: <strong className="text-white">{username}</strong></span>
                    <button
                        onClick={() => {
                            sessionStorage.removeItem('username');
                            router.push('/');
                        }}
                        className="text-sm px-4 py-2 bg-red-500/10 text-red-500 hover:bg-red-500/20 rounded-lg transition-colors"
                    > Leave </button>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="max-w-6xl mx-auto p-6 md:p-8 grid grid-cols-1 lg:grid-cols-3 gap-8">

                {/* Left Column (Timer) */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-neutral-900 border border-neutral-800 rounded-3xl p-12 flex flex-col items-center justify-center min-h-[400px] shadow-2xl relative overflow-hidden">
                        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full blur-3xl transition-colors duration-1000 ${timerState.timerRunning ? 'bg-blue-500/10' : 'bg-white/5'}`}></div>

                        <div className="relative z-10 text-center">
                            <div className="text-8xl md:text-[140px] font-bold text-white tracking-tighter tabular-nums leading-none mb-8">
                                {formattedTime}
                            </div>
                            <div className="flex gap-4 justify-center">
                                {!timerState.timerRunning ? (
                                    <button
                                        onClick={handleStartTimer}
                                        className="bg-white text-black font-semibold px-10 py-4 rounded-full hover:scale-105 active:scale-95 transition-transform text-lg shadow-lg"
                                    >
                                        Start Focus
                                    </button>
                                ) : (
                                    <div className="flex items-center gap-2 text-blue-400 font-medium">
                                        <span className="relative flex h-3 w-3">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-3 w-3 bg-blue-500"></span>
                                        </span>
                                        Focus Session Active
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Right Column (Sidebar) */}
                <div className="space-y-6 flex flex-col h-[calc(100vh-140px)]">

                    {/* Participants */}
                    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 flex-shrink-0 max-h-48 overflow-y-auto">
                        <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider mb-4">
                            Participants ({participants.length})
                        </h3>
                        <ul className="space-y-3">
                            {participants.map((p, i) => (
                                <li key={i} className="flex items-center gap-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm ${p === username ? 'bg-blue-500/20 text-blue-400' : 'bg-neutral-800 text-neutral-400'}`}>
                                        {p[0]?.toUpperCase()}
                                    </div>
                                    <span className={`font-medium ${p === username ? 'text-white' : 'text-neutral-300'}`}>
                                        {p} {p === username && '(You)'}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>

                    {/* Chat */}
                    <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-5 flex-grow flex flex-col min-h-[300px]">
                        <h3 className="text-sm font-semibold text-neutral-400 uppercase tracking-wider mb-4">
                            Room Chat
                        </h3>

                        <div className="flex-grow overflow-y-auto mb-4 space-y-3 pr-2 scrollbar-thin scrollbar-thumb-neutral-800">
                            {messages.length === 0 ? (
                                <div className="text-neutral-500 text-sm text-center italic mt-10">No messages yet. Say hello!</div>
                            ) : (
                                messages.map((msg) => (
                                    <div key={msg.id} className={`text-sm ${msg.username === 'System' ? 'text-center text-neutral-500 italic py-1' : ''}`}>
                                        {msg.username !== 'System' && (
                                            <span className={`font-medium mr-2 ${msg.username === username ? 'text-blue-400' : 'text-neutral-300'}`}>
                                                {msg.username}:
                                            </span>
                                        )}
                                        <span className={msg.username === 'System' ? '' : 'text-neutral-200'}>{msg.text}</span>
                                    </div>
                                ))
                            )}
                            <div ref={messagesEndRef} />
                        </div>

                        <form onSubmit={handleSendMessage} className="flex gap-2 mt-auto pt-2 border-t border-neutral-800/50">
                            <input
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                placeholder="Type a message..."
                                className="flex-grow bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-2 text-sm text-white placeholder-neutral-600 focus:outline-none focus:ring-1 focus:ring-blue-500"
                            />
                            <button
                                type="submit"
                                disabled={!chatInput.trim()}
                                className="bg-neutral-800 hover:bg-neutral-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition disabled:opacity-50"
                            >
                                Send
                            </button>
                        </form>
                    </div>

                </div>
            </main>
        </div>
    );
}
