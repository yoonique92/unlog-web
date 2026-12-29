"use client";

import { useLayoutEffect, type RefObject } from "react";

// The scene may move only through existing cropped image pixels; never enlarge it.
export function getHomeSceneFrame(width: number, height: number, rise = 0) {
  const sceneWidth = Math.max(width, height * 864 / 1536);
  const sceneHeight = sceneWidth * 1536 / 864;
  const overflow = Math.max(0, sceneHeight - height);
  const originalTop = -Math.min(overflow / 2, sceneHeight * 0.10);
  return {
    width: sceneWidth,
    height: sceneHeight,
    left: (width - sceneWidth) / 2,
    top: Math.max(-overflow, originalTop - Math.max(0, rise)),
  };
}

// Shared 864 × 1536 scene framing for outdoor home and log house.
export function useHomeSceneLayout(viewportRef: RefObject<HTMLElement | null>, sceneRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const scene = sceneRef.current;
    if (!viewport || !scene) return;
    const resize = () => {
      const { width, height } = viewport.getBoundingClientRect();
      if (!width || !height) return;
      const rise = Number.parseFloat(getComputedStyle(viewport).getPropertyValue("--scene-rise")) || 0;
      const frame = getHomeSceneFrame(width, height, rise);
      scene.style.width = `${frame.width}px`;
      scene.style.height = `${frame.height}px`;
      scene.style.left = `${frame.left}px`;
      scene.style.top = `${frame.top}px`;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [viewportRef, sceneRef]);
}
