import { Component, type ReactNode } from "react";

/**
 * Generic crash boundary — a broken render shows a message, not a white
 * page. `resetKey` clears a caught error once whatever caused it (a new
 * schema, a tab switch) changes; without a `resetKey` the error persists
 * until remount.
 */
export class ErrorBoundary extends Component<
  { label?: string; resetKey?: number | string; children: ReactNode },
  { error: string | null }
> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  componentDidUpdate(prev: { resetKey?: number | string }) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }
  render() {
    if (this.state.error) {
      return (
        <p
          role="alert"
          className="border-destructive/40 bg-destructive/5 text-destructive rounded-md border p-4 text-sm"
        >
          {this.props.label ?? "This"} crashed: {this.state.error}
        </p>
      );
    }
    return this.props.children;
  }
}
