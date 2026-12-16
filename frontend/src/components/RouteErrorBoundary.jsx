import { Component } from "react";
import { Link } from "react-router-dom";

export default class RouteErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <section role="alert" className="card mx-auto my-6 max-w-lg space-y-3">
        <h1 className="section-title">This page couldn’t open</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Reload the page to try again, or return to your workspace.
        </p>
        <div className="flex flex-wrap gap-2">
          <button className="btn" onClick={() => window.location.reload()}>Reload page</button>
          <Link className="btn-ghost" to={this.props.home ? "/dashboard" : "/"}>Go to workspace</Link>
        </div>
      </section>
    );
  }
}
