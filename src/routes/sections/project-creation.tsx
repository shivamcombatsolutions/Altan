import { lazy, Suspense } from "react";
import { Navigate } from "react-router";
// components
import { SplashScreen } from "../../components/loading-screen";
// paths
import { paths } from "../paths";
import AuthGuard from "../../auth/guards/authGuard";

// ----------------------------------------------------------------------

// Lazy load project creation pages
const CalculatorSelection = lazy(
  () => import("../../pages/CalculatorSelection"),
);
const ProjectSetup = lazy(() => import("../../pages/ProjectSetup"));

// ----------------------------------------------------------------------

export const projectCreationRoutes = [
  {
    path: paths.projectCreation.calculatorSelection,
    element: (
      <AuthGuard>
        <CalculatorSelection />
      </AuthGuard>
    ),
  },
  {
    path: "/calculator-selection",
    element: (
      <Navigate to={paths.projectCreation.calculatorSelection} replace />
    ),
  },
  {
    path: paths.projectCreation.projectSetup,
    element: (
      <AuthGuard>
        <ProjectSetup />
      </AuthGuard>
    ),
  },
  {
    path: "/project-setup",
    element: <Navigate to={paths.projectCreation.projectSetup} replace />,
  },
];
