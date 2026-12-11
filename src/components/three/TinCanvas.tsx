"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, useRef, useState, type ReactNode } from "react";

const TinScene = dynamic(() => import("./TinScene"), { ssr: false });

class Boundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function TinCanvas({ onReady, variant = "ring", className = "absolute inset-0" }: { onReady: () => void; variant?: "ring" | "stage"; className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [capable, setCapable] = useState(false);
  const [visible, setVisible] = useState(false);
  const [seen, setSeen] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const skip = window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 767px), (pointer: coarse)").matches;
    if (skip || conn?.saveData || !hasWebGL()) {
      setFailed(true);
      return;
    }
    const start = () => setCapable(true);
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 500 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 300);
    return () => clearTimeout(id);
  }, []);

  useEffect(() => {
    const el = host.current;
    if (!el) return;
    // The WebGL scene is created only once its block is close to the screen, so the page does not start
    // two 3D scenes (and upload every texture twice) at load. It pauses again when scrolled away.
    const io = new IntersectionObserver(
      ([e]) => {
        setVisible(e.isIntersecting);
        if (e.isIntersecting) setSeen(true);
      },
      { rootMargin: "200px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={host} className={className}>
      {capable && seen && !failed && (
        <Boundary onError={() => setFailed(true)}>
          <TinScene visible={visible} onReady={onReady} variant={variant} />
        </Boundary>
      )}
    </div>
  );
}
