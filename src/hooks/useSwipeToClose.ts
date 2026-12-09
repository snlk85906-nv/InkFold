import { useCallback, useRef, useState } from "react";

interface UseSwipeToCloseOptions {
  onClose: () => void;
  disabled?: boolean;
  /** Minimum downward drag distance (px) to trigger close */
  threshold?: number;
  /** Minimum downward velocity (px/ms) for quick flick-to-close */
  velocityThreshold?: number;
}

/**
 * Enables native-feeling swipe-down-to-close touch gestures for mobile bottom drawers.
 * Respects inner scrollable containers so scrolling up when scrollTop > 0 is never hijacked.
 */
export function useSwipeToClose({
  onClose,
  disabled = false,
  threshold = 90,
  velocityThreshold = 0.45,
}: UseSwipeToCloseOptions) {
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const startYRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);
  const canDragRef = useRef<boolean>(false);

  const findScrollableParent = (target: EventTarget | null, boundary: HTMLElement): HTMLElement | null => {
    let node = target as HTMLElement | null;
    while (node && node !== boundary) {
      const style = window.getComputedStyle(node);
      const isScrollable =
        (style.overflowY === "auto" || style.overflowY === "scroll") &&
        node.scrollHeight > node.clientHeight;
      if (isScrollable) return node;
      node = node.parentElement;
    }
    return boundary.scrollHeight > boundary.clientHeight ? boundary : null;
  };

  const onTouchStart = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      if (disabled || e.touches.length !== 1) return;
      const scrollable = findScrollableParent(e.target, e.currentTarget);
      if (scrollable && scrollable.scrollTop > 0) {
        canDragRef.current = false;
        return;
      }
      canDragRef.current = true;
      startYRef.current = e.touches[0].clientY;
      startTimeRef.current = Date.now();
    },
    [disabled]
  );

  const onTouchMove = useCallback(
    (e: React.TouchEvent<HTMLElement>) => {
      if (disabled || !canDragRef.current || startYRef.current === null) return;
      const deltaY = e.touches[0].clientY - startYRef.current;
      if (deltaY > 0) {
        setIsDragging(true);
        setDragOffset(deltaY);
      } else {
        setDragOffset(0);
      }
    },
    [disabled]
  );

  const resetDrag = useCallback(() => {
    startYRef.current = null;
    canDragRef.current = false;
    setIsDragging(false);
    setDragOffset(0);
  }, []);

  const onTouchEnd = useCallback(() => {
    if (!canDragRef.current || startYRef.current === null) {
      resetDrag();
      return;
    }
    const elapsed = Math.max(1, Date.now() - startTimeRef.current);
    const velocity = dragOffset / elapsed;

    if (dragOffset >= threshold || (dragOffset > 28 && velocity >= velocityThreshold)) {
      resetDrag();
      onClose();
      return;
    }

    resetDrag();
  }, [dragOffset, threshold, velocityThreshold, onClose, resetDrag]);

  const dragStyle: React.CSSProperties = {
    transform: dragOffset > 0 ? `translateY(${dragOffset}px)` : undefined,
    transition: isDragging
      ? "none"
      : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
  };

  return {
    dragOffset,
    isDragging,
    dragStyle,
    touchHandlers: {
      onTouchStart,
      onTouchMove,
      onTouchEnd,
      onTouchCancel: resetDrag,
    },
  };
}
