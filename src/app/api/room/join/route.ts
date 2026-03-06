import { NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import { Room } from '@/lib/models';

export async function POST(request: Request) {
    try {
        await dbConnect();
        const { roomId, username } = await request.json();

        if (!roomId || !username) {
            return NextResponse.json({ error: 'Room ID and username are required' }, { status: 400 });
        }

        const room = await Room.findOne({ roomId: roomId.toUpperCase() });

        if (!room) {
            return NextResponse.json({ error: 'Room not found' }, { status: 404 });
        }

        // Check if participant already exists to prevent duplicates
        if (!room.participants.includes(username)) {
            room.participants.push(username);
            await room.save();
        }

        return NextResponse.json({ success: true, room }, { status: 200 });
    } catch (error) {
        console.error('Error joining room:', error);
        return NextResponse.json({ error: 'Failed to join room' }, { status: 500 });
    }
}
