'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function Home() {
  const [username, setUsername] = useState('');
  const [roomId, setRoomId] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim()) {
      setError('Username is required');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/room/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed to create room');

      // Store username in session storage for the room to use
      sessionStorage.setItem('username', username);
      router.push(`/room/${data.room.roomId}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleJoinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !roomId.trim()) {
      setError('Username and Room ID are required');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/room/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ roomId, username }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed to join room');

      sessionStorage.setItem('username', username);
      router.push(`/room/${data.room.roomId}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-neutral-950 flex items-center justify-center p-4 font-sans text-neutral-200">
      <div className="w-full max-w-md bg-neutral-900 border border-neutral-800 rounded-2xl shadow-xl p-8">
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold tracking-tight text-white mb-2">Focus Room</h1>
          <p className="text-neutral-400 text-sm">Join a shared workspace and study together.</p>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/10 border border-red-500/50 text-red-500 text-sm p-3 rounded-xl text-center">
            {error}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-neutral-400 mb-2">Your Name</label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="e.g. Alex"
              className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-white placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all"
            />
          </div>

          <div className="pt-4 grid grid-cols-1 gap-4">
            <button
              onClick={handleCreateRoom}
              disabled={loading}
              className="w-full bg-white text-black font-semibold rounded-xl py-3 hover:bg-neutral-200 focus:ring-4 focus:ring-white/20 transition-all disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create New Room'}
            </button>

            <div className="relative flex items-center py-2">
              <div className="flex-grow border-t border-neutral-800"></div>
              <span className="flex-shrink-0 mx-4 text-neutral-600 text-sm">or</span>
              <div className="flex-grow border-t border-neutral-800"></div>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={roomId}
                onChange={(e) => setRoomId(e.target.value.toUpperCase())}
                placeholder="Room Code"
                maxLength={6}
                className="w-2/3 bg-neutral-950 border border-neutral-800 rounded-xl px-4 py-3 text-white placeholder-neutral-600 focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all uppercase"
              />
              <button
                onClick={handleJoinRoom}
                disabled={loading}
                className="w-1/3 bg-neutral-800 text-white font-medium rounded-xl py-3 hover:bg-neutral-700 focus:ring-4 focus:ring-neutral-700/50 transition-all disabled:opacity-50"
              >
                Join
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
