"use client";

import { Component, type ReactNode } from "react";

/** If a 3D scene throws (WebGL cannot start, driver problem), drop it quietly instead of blanking the whole site. */
export class SceneBoundary extends Component<{ onError: () => void; children: ReactNode }, { failed: boolean }> {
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
