import React from "react";
import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="container-custom py-20 text-center">
      <h1 className="text-6xl font-extrabold font-heading text-slate-900 mb-4">404</h1>
      <h2 className="text-2xl font-bold text-slate-700 mb-4">Page Not Found</h2>
      <p className="text-slate-500 max-w-md mx-auto mb-8">
        The page you are looking for might have been moved, removed, or is temporarily unavailable.
      </p>
      <Link to="/" className="btn btn-primary">
        Return to Homepage
      </Link>
    </div>
  );
}
