import { NextResponse } from 'next/server';
import dbConnect from '@/lib/dbConnect';
import { Room } from '@/lib/models';

export async function GET(
    request: Request,
    { params }: { params: Promise<{ roomId: string }> }
) {
    try {
        await dbConnect();
        // Next.js 15+ recommendation to await params
        const resolvedParams = await params;
        const roomId = resolvedParams.roomId.toUpperCase();

        const room = await Room.findOne({ roomId });

        if (!room) {
            return NextResponse.json({ error: 'Room not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true, room }, { status: 200 });
    } catch (error) {
        console.error('Error fetching room:', error);
        return NextResponse.json({ error: 'Failed to fetch room' }, { status: 500 });
    }
}
