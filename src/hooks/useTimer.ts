import { useState, useEffect } from 'react';

interface TimerState {
    timerRunning: boolean;
    timerDuration: number;
    timerStartTimestamp: Date | string | null;
    timerPausedTimestamp?: Date | string | null;
}

export const useTimer = (initialState: TimerState) => {
    const [timeLeft, setTimeLeft] = useState<number>(initialState.timerDuration);

    useEffect(() => {
        let intervalId: NodeJS.Timeout;

        const calculateRemaining = () => {
            if (!initialState.timerStartTimestamp) {
                setTimeLeft(initialState.timerDuration);
                return;
            }

            const start = new Date(initialState.timerStartTimestamp).getTime();

            // If paused, calculate based on the time it was paused
            const now = initialState.timerRunning
                ? new Date().getTime()
                : (initialState.timerPausedTimestamp ? new Date(initialState.timerPausedTimestamp).getTime() : new Date().getTime());

            const elapsedSeconds = Math.floor((now - start) / 1000);
            const remainingSeconds = Math.max(0, initialState.timerDuration - elapsedSeconds);

            setTimeLeft(remainingSeconds);
        };

        calculateRemaining(); // Calculate immediately on mount/update

        if (initialState.timerRunning) {
            intervalId = setInterval(calculateRemaining, 1000);
        }

        return () => {
            if (intervalId) clearInterval(intervalId);
        };
    }, [initialState.timerRunning, initialState.timerStartTimestamp, initialState.timerDuration]);

    const formatTime = (seconds: number) => {
        const m = Math.floor(seconds / 60).toString().padStart(2, '0');
        const s = (seconds % 60).toString().padStart(2, '0');
        return `${m}:${s}`;
    };

    return { timeLeft, formattedTime: formatTime(timeLeft) };
};
