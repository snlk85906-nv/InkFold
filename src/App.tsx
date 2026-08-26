import { RouterProvider } from "react-router-dom";
import { router } from "@/router";

/**
 * Root Application component providing the React Router v7 data router.
 */
export function App() {
  return <RouterProvider router={router} />;
}

export default App;
