import { RouterProvider } from "react-router-dom";
import { router } from "@/router";
import { ErrorBoundary } from "@/components/common/ErrorBoundary";

/**
 * Root Application component providing the React Router v7 data router,
 * safeguarded by a global Error Boundary.
 */
export function App() {
  return (
    <ErrorBoundary>
      <RouterProvider router={router} />
    </ErrorBoundary>
  );
}

export default App;

