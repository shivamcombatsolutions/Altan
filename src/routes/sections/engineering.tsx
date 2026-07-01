import { lazy, Suspense } from 'react';
import { Navigate, useParams } from 'react-router';
// layouts
import { EngineeringLayout } from '../../components/layout/EngineeringLayout';
// components
import { SplashScreen } from '../../components/loading-screen';
// paths
import { paths } from '../paths';
import AuthGuard from '../../auth/guards/authGuard';

// ----------------------------------------------------------------------

// Lazy load engineering pages
const SizingCalculator = lazy(() => import('../../pages/SizingCalculator'));
const AdditionalStorage = lazy(() => import('../../pages/AdditionalStorage'));
const ProductConfig = lazy(() => import('../../pages/ProductConfig'));
const TankInputs = lazy(() => import('../../pages/TankInputs'));
const TankDesign = lazy(() => import('../../pages/TankDesign'));
const DesignDetails3D = lazy(() => import('../../pages/DesignDetails3D'));
const CombinedValidationHydrograph = lazy(() => import('../../pages/CombinedValidationHydrograph'));
const Reports = lazy(() => import('../../pages/Reports'));
const ProposalBuilder = lazy(() => import('../../pages/ProposalBuilder'));
const ProposalPreview = lazy(() => import('../../pages/ProposalPreview'));
const OrderAcceptance = lazy(() => import('../../pages/OrderAcceptance'));

// ----------------------------------------------------------------------

type LegacyRouteKind =
  | 'stormEvent'
  | 'additionalStorage'
  | 'productConfig'
  | 'tankInputs'
  | 'tankDesign'
  | 'design3D'
  | 'validation'
  | 'reports'
  | 'proposalBuilder'
  | 'proposalPreview'
  | 'orderAcceptance';

function LegacyEngineeringRedirect({ route }: { route: LegacyRouteKind }) {
  const { projectId = '' } = useParams();

  if (!projectId) {
    return <Navigate to={paths.dashboard.management.projects.list} replace />;
  }

  return <Navigate to={paths.engineering[route](projectId)} replace />;
}

export const engineeringRoutes = [
  {
    path: paths.engineering.root,
    element: (
      <AuthGuard>
        <EngineeringLayout />
      </ AuthGuard>
    ),
    children: [
      {
        index: true,
        element: <Navigate to={paths.dashboard.root} replace />
      },
      {
        path: "storm-event",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <SizingCalculator />
          </Suspense>
        )
      },
      {
        path: "additional-storage",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <AdditionalStorage />
          </Suspense>
        )
      },
      {
        path: "product",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <ProductConfig />
          </Suspense>
        )
      },
      {
        path: "tank-inputs",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <TankInputs />
          </Suspense>
        )
      },
      {
        path: "tank-design",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <TankDesign />
          </Suspense>
        )
      },
      {
        path: "3d-design",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <DesignDetails3D />
          </Suspense>
        )
      },
      {
        path: "validation",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <CombinedValidationHydrograph />
          </Suspense>
        )
      },
      {
        path: "reports",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <Reports />
          </Suspense>
        )
      },
      {
        path: "reports/proposal-builder",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <ProposalBuilder />
          </Suspense>
        )
      },
      {
        path: "reports/proposal-preview",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <ProposalPreview />
          </Suspense>
        )
      },
      {
        path: "reports/order-acceptance",
        element: (
          <Suspense fallback={<SplashScreen />}>
            <OrderAcceptance />
          </Suspense>
        )
      }
    ]
  },
  {
    path: '/project/storm-event/:projectId',
    element: <LegacyEngineeringRedirect route="stormEvent" />,
  },
  {
    path: '/project/additional-storage/:projectId',
    element: <LegacyEngineeringRedirect route="additionalStorage" />,
  },
  {
    path: '/project/product/:projectId',
    element: <LegacyEngineeringRedirect route="productConfig" />,
  },
  {
    path: '/project/tank-inputs/:projectId',
    element: <LegacyEngineeringRedirect route="tankInputs" />,
  },
  {
    path: '/project/tank-design/:projectId',
    element: <LegacyEngineeringRedirect route="tankDesign" />,
  },
  {
    path: '/project/3d-design/:projectId',
    element: <LegacyEngineeringRedirect route="design3D" />,
  },
  {
    path: '/project/validation/:projectId',
    element: <LegacyEngineeringRedirect route="validation" />,
  },
  {
    path: '/project/reports/:projectId',
    element: <LegacyEngineeringRedirect route="reports" />,
  },
  {
    path: '/project/proposal-builder/:projectId',
    element: <LegacyEngineeringRedirect route="proposalBuilder" />,
  },
  {
    path: '/project/reports/proposal-builder/:projectId',
    element: <LegacyEngineeringRedirect route="proposalBuilder" />,
  },
  {
    path: '/project/proposal-preview/:projectId',
    element: <LegacyEngineeringRedirect route="proposalPreview" />,
  },
  {
    path: '/project/reports/proposal-preview/:projectId',
    element: <LegacyEngineeringRedirect route="proposalPreview" />,
  },
  {
    path: '/project/order-acceptance/:projectId',
    element: <LegacyEngineeringRedirect route="orderAcceptance" />,
  },
  {
    path: '/project/reports/order-acceptance/:projectId',
    element: <LegacyEngineeringRedirect route="orderAcceptance" />,
  },
  {
    path: '/project/reports',
    element: <Navigate to={paths.dashboard.management.projects.list} replace />,
  }
];
