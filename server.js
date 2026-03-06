const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require('socket.io');
const dbConnect = require('./src/lib/dbConnect');
const { Room } = require('./src/lib/models');

const dev = process.env.NODE_ENV !== 'production';
const hostname = 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);

const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

app.prepare().then(() => {
    const httpServer = createServer(async (req, res) => {
        try {
            const parsedUrl = parse(req.url, true);
            await handle(req, res, parsedUrl);
        } catch (err) {
            console.error('Error occurred', req.url, err);
            res.statusCode = 500;
            res.end('internal server error');
        }
    });

    const io = new Server(httpServer, {
        cors: {
            origin: '*',
            methods: ['GET', 'POST'],
        },
    });

    dbConnect();

    const userRooms = new Map();

    io.on('connection', (socket) => {
        console.log('A user connected:', socket.id);

        // Join Room
        socket.on('join_room', async ({ roomId, username }) => {
            socket.join(roomId);
            userRooms.set(socket.id, { roomId, username });

            console.log(`${username} joined room: ${roomId}`);

            socket.to(roomId).emit('user_joined', { username, message: `${username} has joined.` });

            try {
                const room = await Room.findOne({ roomId });
                if (room && !room.participants.includes(username)) {
                    room.participants.push(username);
                    await room.save();
                }
                if (room) {
                    io.to(roomId).emit('room_update', room);
                }
            } catch (err) {
                console.error("Error fetching room on join:", err);
            }
        });

        // Send Message
        socket.on('send_message', ({ roomId, username, text }) => {
            const message = {
                id: Date.now().toString(),
                username,
                text,
                timestamp: new Date().toISOString(),
            };
            io.to(roomId).emit('receive_message', message);
        });

        // Start Timer
        socket.on('start_timer', async ({ roomId }) => {
            try {
                const room = await Room.findOne({ roomId });
                if (room && !room.timerRunning) {
                    room.timerRunning = true;
                    // If resuming from a pause
                    if (room.timerPausedTimestamp && room.timerStartTimestamp) {
                        const pausedDuration = new Date().getTime() - new Date(room.timerPausedTimestamp).getTime();
                        room.timerStartTimestamp = new Date(new Date(room.timerStartTimestamp).getTime() + pausedDuration);
                        room.timerPausedTimestamp = null;
                    } else {
                        // Fresh start
                        room.timerStartTimestamp = new Date();
                    }
                    await room.save();

                    io.to(roomId).emit('timer_sync', {
                        timerRunning: true,
                        timerDuration: room.timerDuration,
                        timerStartTimestamp: room.timerStartTimestamp,
                        timerPausedTimestamp: null,
                    });
                    io.to(roomId).emit('room_update', room);
                }
            } catch (err) {
                console.error("Error starting timer:", err);
            }
        });

        // Pause Timer
        socket.on('pause_timer', async ({ roomId }) => {
            try {
                const room = await Room.findOne({ roomId });
                if (room && room.timerRunning) {
                    room.timerRunning = false;
                    room.timerPausedTimestamp = new Date();
                    await room.save();

                    io.to(roomId).emit('timer_sync', {
                        timerRunning: false,
                        timerDuration: room.timerDuration,
                        timerStartTimestamp: room.timerStartTimestamp,
                        timerPausedTimestamp: room.timerPausedTimestamp,
                    });
                    io.to(roomId).emit('room_update', room);
                }
            } catch (err) {
                console.error("Error pausing timer:", err);
            }
        });

        // Adjust Timer Duration
        socket.on('adjust_timer', async ({ roomId, changeAmount }) => {
            try {
                const room = await Room.findOne({ roomId });
                if (room) {
                    // Update the base duration (prevents going below 1 minute)
                    const newDuration = Math.max(60, room.timerDuration + changeAmount);

                    if (room.timerRunning && room.timerStartTimestamp) {
                        // If running, we adjust the duration but the start time remains the same
                        room.timerDuration = newDuration;
                    } else if (room.timerPausedTimestamp && room.timerStartTimestamp) {
                        // If paused, we adjust the duration
                        room.timerDuration = newDuration;
                    } else {
                        // If never started, just update the base duration
                        room.timerDuration = newDuration;
                    }

                    await room.save();

                    io.to(roomId).emit('timer_sync', {
                        timerRunning: room.timerRunning,
                        timerDuration: room.timerDuration,
                        timerStartTimestamp: room.timerStartTimestamp,
                        timerPausedTimestamp: room.timerPausedTimestamp,
                    });
                    io.to(roomId).emit('room_update', room);
                }
            } catch (err) {
                console.error("Error adjusting timer:", err);
            }
        });

        // Leave Room
        socket.on('leave_room', async ({ roomId, username }) => {
            socket.leave(roomId);
            userRooms.delete(socket.id);

            console.log(`${username} left room: ${roomId}`);

            try {
                const room = await Room.findOne({ roomId });
                if (room) {
                    room.participants = room.participants.filter(p => p !== username);
                    await room.save();
                    io.to(roomId).emit('user_left', { username, message: `${username} has left.` });
                    io.to(roomId).emit('room_update', room);
                }
            } catch (err) {
                console.error("Error updating room on leave:", err);
            }
        });

        // Disconnect 
        socket.on('disconnect', async () => {
            console.log('User disconnected:', socket.id);
            const userData = userRooms.get(socket.id);

            if (userData) {
                const { roomId, username } = userData;
                try {
                    const room = await Room.findOne({ roomId });
                    if (room) {
                        room.participants = room.participants.filter(p => p !== username);
                        await room.save();
                        io.to(roomId).emit('user_left', { username, message: `${username} has left.` });
                        io.to(roomId).emit('room_update', room);
                    }
                } catch (err) {
                    console.error("Error updating room on disconnect:", err);
                }
                userRooms.delete(socket.id);
            }
        });
    });

    httpServer
        .once('error', (err) => {
            console.error(err);
            process.exit(1);
        })
        .listen(port, () => {
            console.log(`> Ready on http://${hostname}:${port}`);
        });
});
