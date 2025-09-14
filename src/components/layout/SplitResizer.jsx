import React, { useCallback, useRef, useEffect } from 'react';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function SplitResizer({
  storageKey,
  minLeft = 360,
  minRight = 320,
  containerRef,
  defaultRatio = 0.6
}) {
  const handleRef = useRef(null);
  const isDragging = useRef(false);

  // Initialize the splitter position from localStorage or default
  useEffect(() => {
    if (!containerRef.current || !storageKey) return;
    
    const savedWidth = localStorage.getItem(storageKey);
    const containerWidth = containerRef.current.offsetWidth;
    
    if (savedWidth && !isNaN(parseInt(savedWidth))) {
      const leftWidth = Math.max(minLeft, Math.min(parseInt(savedWidth), containerWidth - minRight - 12));
      const rightWidth = containerWidth - leftWidth - 12;
      containerRef.current.style.gridTemplateColumns = `${leftWidth}px 12px ${rightWidth}px`;
    } else {
      const leftWidth = Math.floor(containerWidth * defaultRatio);
      const rightWidth = containerWidth - leftWidth - 12;
      containerRef.current.style.gridTemplateColumns = `${leftWidth}px 12px ${rightWidth}px`;
    }
  }, [storageKey, minLeft, minRight, defaultRatio, containerRef]);

  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    if (!containerRef.current) return;

    isDragging.current = true;
    const startX = e.clientX;
    const container = containerRef.current;
    const containerWidth = container.offsetWidth;
    const startLeftWidth = container.children[0].offsetWidth;

    const handleMouseMove = (moveEvent) => {
      if (!isDragging.current) return;
      
      const dx = moveEvent.clientX - startX;
      let newLeftWidth = startLeftWidth + dx;
      let newRightWidth = containerWidth - newLeftWidth - 12;

      // Enforce minimum widths
      if (newLeftWidth < minLeft) {
        newLeftWidth = minLeft;
        newRightWidth = containerWidth - newLeftWidth - 12;
      }
      if (newRightWidth < minRight) {
        newRightWidth = minRight;
        newLeftWidth = containerWidth - newRightWidth - 12;
      }

      container.style.gridTemplateColumns = `${newLeftWidth}px 12px ${newRightWidth}px`;
    };

    const handleMouseUp = () => {
      if (!isDragging.current) return;
      
      isDragging.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      
      const finalLeftWidth = container.children[0].offsetWidth;
      if (storageKey) {
        localStorage.setItem(storageKey, finalLeftWidth.toString());
      }
      
      // Dispatch resize event for any components that need to re-measure
      window.dispatchEvent(new Event('resize'));
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  }, [containerRef, minLeft, minRight, storageKey]);

  const handleDoubleClick = useCallback(() => {
    if (!containerRef.current) return;
    
    const containerWidth = containerRef.current.offsetWidth;
    const leftWidth = Math.floor(containerWidth * defaultRatio);
    const rightWidth = containerWidth - leftWidth - 12;
    
    containerRef.current.style.gridTemplateColumns = `${leftWidth}px 12px ${rightWidth}px`;
    
    if (storageKey) {
      localStorage.setItem(storageKey, leftWidth.toString());
    }
    
    window.dispatchEvent(new Event('resize'));
  }, [containerRef, defaultRatio, storageKey]);

  const handleKeyDown = useCallback((e) => {
    if (!containerRef.current) return;
    
    let adjustment = 0;
    if (e.key === 'ArrowLeft') {
      adjustment = e.shiftKey ? -32 : -8;
    } else if (e.key === 'ArrowRight') {
      adjustment = e.shiftKey ? 32 : 8;
    } else {
      return;
    }
    
    e.preventDefault();
    
    const container = containerRef.current;
    const containerWidth = container.offsetWidth;
    const currentLeftWidth = container.children[0].offsetWidth;
    let newLeftWidth = currentLeftWidth + adjustment;
    let newRightWidth = containerWidth - newLeftWidth - 12;
    
    // Enforce bounds
    if (newLeftWidth < minLeft) {
      newLeftWidth = minLeft;
      newRightWidth = containerWidth - newLeftWidth - 12;
    }
    if (newRightWidth < minRight) {
      newRightWidth = minRight;
      newLeftWidth = containerWidth - newRightWidth - 12;
    }
    
    container.style.gridTemplateColumns = `${newLeftWidth}px 12px ${newRightWidth}px`;
    
    if (storageKey) {
      localStorage.setItem(storageKey, newLeftWidth.toString());
    }
  }, [containerRef, minLeft, minRight, storageKey]);

  return (
    <div
      ref={handleRef}
      role="separator"
      aria-orientation="vertical"
      data-testid="split-resizer"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseDown={handleMouseDown}
      onDoubleClick={handleDoubleClick}
      className={cn(
        'bg-[var(--line)] w-3 h-full cursor-col-resize flex items-center justify-center',
        'hover:bg-[var(--accent)]/50 transition-colors duration-200'
      )}
    >
      <GripVertical className="w-3 h-8 text-white/50" />
    </div>
  );
}