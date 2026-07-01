
import { createBrowserRouter, Navigate } from "react-router";
import HomePage from "./pages/Home";
// Route sections
import { authRoutes } from "./routes/sections/auth";
import { dashboardRoutes } from "./routes/sections/dashboard";
import { projectCreationRoutes } from "./routes/sections/project-creation";
import { engineeringRoutes } from "./routes/sections/engineering";
// paths
import { paths } from "./routes/paths";

export const router = createBrowserRouter([
  // Home page
  {
    path: "/",
    Component: HomePage
  },

  // Auth routes
  ...authRoutes,
  
  // Dashboard routes
  ...dashboardRoutes,
  
  // Project Creation Workflow routes
  ...projectCreationRoutes,
  
  // Engineering Workflow routes
  ...engineeringRoutes,
    
  // Catch-all
  {
    path: "*",
    element: <Navigate to="/" replace />
  }
]);