"use client";

import { useLayoutEffect, type RefObject } from "react";

// Shared 864 × 1536 scene framing for outdoor home and log house.
export function useHomeSceneLayout(viewportRef: RefObject<HTMLElement | null>, sceneRef: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    const scene = sceneRef.current;
    if (!viewport || !scene) return;
    const resize = () => {
      const { width, height } = viewport.getBoundingClientRect();
      if (!width || !height) return;
      // Cover the content area without stretching the artwork. Keep the house
      // and crystal ball in view when a short container crops the scenery.
      const sceneWidth = Math.max(width, height * 864 / 1536);
      const sceneHeight = sceneWidth * 1536 / 864;
      scene.style.width = `${sceneWidth}px`;
      scene.style.height = `${sceneHeight}px`;
      scene.style.left = `${(width - sceneWidth) / 2}px`;
      scene.style.top = `${-Math.min((sceneHeight - height) / 2, sceneHeight * 0.10)}px`;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(viewport);
    return () => observer.disconnect();
  }, [viewportRef, sceneRef]);
}
