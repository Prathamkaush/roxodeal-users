"use client";
import { useEffect, useRef, useState, type FocusEvent } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

function moveSlider(element: HTMLDivElement | null, direction: number) {
  if (!element) return;
  const card = element.querySelector<HTMLElement>(
    ".rx-supplier-card, .ms-product-card, .rx-review-card",
  );
  const row = element.querySelector(".ms-product-grid") || element;
  const gap = parseFloat(window.getComputedStyle(row).columnGap) || 16;
  const step = (card?.getBoundingClientRect().width || 240) + gap;
  const end = Math.max(0, element.scrollWidth - element.clientWidth);
  const left =
    direction > 0 && element.scrollLeft >= end - 4
      ? 0
      : direction < 0 && element.scrollLeft <= 4
        ? end
        : Math.max(0, Math.min(element.scrollLeft + direction * step, end));
  element.scrollTo({ left, behavior: "smooth" });
}

export function useAutoSlider(count: number) {
  const track = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (
      hovered ||
      focused ||
      count < 2 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const timer = window.setInterval(() => {
      if (!document.hidden) moveSlider(track.current, 1);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [hovered, focused, count]);
  return {
    track,
    move: (direction: number) => moveSlider(track.current, direction),
    interactions: {
      onMouseEnter: () => setHovered(true),
      onMouseLeave: () => setHovered(false),
      onFocusCapture: () => setFocused(true),
      onBlurCapture: (event: FocusEvent<HTMLDivElement>) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setFocused(false);
      },
    },
  };
}

export function SliderArrows({
  label,
  onMove,
  disabled = false,
}: {
  label: string;
  onMove: (direction: number) => void;
  disabled?: boolean;
}) {
  return (
    <div className="rx-slider-actions">
      <button
        type="button"
        onClick={() => onMove(-1)}
        disabled={disabled}
        aria-label={"Previous " + label}
      >
        <ArrowLeft size={19} />
      </button>
      <button
        type="button"
        onClick={() => onMove(1)}
        disabled={disabled}
        aria-label={"Next " + label}
      >
        <ArrowRight size={19} />
      </button>
    </div>
  );
}
