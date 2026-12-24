import {
  useEffect,
  useRef,
  useState,
  type TouchEvent,
  type WheelEvent,
} from "react";

const PULL_DISTANCE = 160;
const WHEEL_DISTANCE = 500;
const WHEEL_GAP_MS = 200;

export const usePullToRefresh = (onRefresh: () => void, enabled: boolean) => {
  // 0 = not pulling, 1 = far enough to refresh
  const [progress, setProgress] = useState(0);
  const touchStartY = useRef<number | null>(null);
  const wheel = useRef({ distance: 0, lastTime: 0, startedAtTop: false });
  const wheelTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(wheelTimer.current), []);

  const endTouch = () => {
    touchStartY.current = null;
    setProgress(0);
  };

  const pullHandlers = {
    onTouchStart: (e: TouchEvent<HTMLElement>) => {
      touchStartY.current =
        enabled && e.currentTarget.scrollTop <= 0 ? e.touches[0].clientY : null;
    },
    onTouchMove: (e: TouchEvent<HTMLElement>) => {
      if (touchStartY.current === null) return;
      const pulled = e.touches[0].clientY - touchStartY.current;
      setProgress(Math.min(Math.max(pulled / PULL_DISTANCE, 0), 1));
    },
    onTouchEnd: (e: TouchEvent<HTMLElement>) => {
      const startY = touchStartY.current;
      endTouch();
      if (startY === null) return;
      if (e.changedTouches[0].clientY - startY >= PULL_DISTANCE) onRefresh();
    },
    onTouchCancel: endTouch,
    onWheel: (e: WheelEvent<HTMLElement>) => {
      const gesture = wheel.current;
      // a pause between wheel events starts a new gesture
      if (e.timeStamp - gesture.lastTime > WHEEL_GAP_MS) {
        gesture.distance = 0;
        gesture.startedAtTop = enabled && e.currentTarget.scrollTop <= 0;
      }
      gesture.lastTime = e.timeStamp;
      if (!gesture.startedAtTop) return;

      gesture.distance = Math.max(gesture.distance - e.deltaY, 0);
      setProgress(Math.min(gesture.distance / WHEEL_DISTANCE, 1));
      window.clearTimeout(wheelTimer.current);
      wheelTimer.current = window.setTimeout(
        () => setProgress(0),
        WHEEL_GAP_MS,
      );

      if (gesture.distance >= WHEEL_DISTANCE) {
        gesture.startedAtTop = false; // once per gesture
        setProgress(0);
        onRefresh();
      }
    },
  };

  return { pullHandlers, progress };
};
