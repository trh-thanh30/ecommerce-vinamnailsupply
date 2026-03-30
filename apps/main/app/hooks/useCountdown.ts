import { useState, useEffect, useCallback } from 'react';

export function useCountdown(id: string, initialSeconds: number = 60) {
  const [secondsLeft, setSecondsLeft] = useState(0);
  const storageKey = `countdown_${id}`;

  const start = useCallback(() => {
    const endTime = Date.now() + initialSeconds * 1000;
    localStorage.setItem(storageKey, endTime.toString());
    setSecondsLeft(initialSeconds);
  }, [initialSeconds, storageKey]);

  useEffect(() => {
    const storedEndTime = localStorage.getItem(storageKey);
    if (storedEndTime) {
      const endTime = parseInt(storedEndTime, 10);
      const now = Date.now();
      const diff = Math.floor((endTime - now) / 1000);

      if (diff > 0) {
        setSecondsLeft(diff);
      } else {
        localStorage.removeItem(storageKey);
      }
    }
  }, [storageKey]);

  useEffect(() => {
    if (secondsLeft <= 0) return;

    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          localStorage.removeItem(storageKey);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [secondsLeft, storageKey]);

  return {
    secondsLeft,
    isCounting: secondsLeft > 0,
    start,
  };
}
