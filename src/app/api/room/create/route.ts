import { NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import { Room } from '@/lib/models';
import crypto from 'crypto';

export async function POST(request: Request) {
    try {
        await dbConnect();
        const { username } = await request.json();

        if (!username) {
            return NextResponse.json({ error: 'Username is required' }, { status: 400 });
        }

        // Generate a simple 6-character room ID
        const roomId = crypto.randomBytes(3).toString('hex').toUpperCase();

        const room = await Room.create({
            roomId,
            participants: [username],
        });

        return NextResponse.json({ success: true, room }, { status: 201 });
    } catch (error) {
        console.error('Error creating room:', error);
        return NextResponse.json({ error: 'Failed to create room' }, { status: 500 });
    }
}
