import { lazy, Suspense } from 'react';
import { Navigate } from 'react-router-dom';
// layouts
import { DashboardLayout } from '../../layouts/dashboard';
// guards
import AuthGuard from '../../auth/guards/authGuard';
import { useAuthContext } from '../../auth/hooks/useAuthContext';
// components
import { SplashScreen } from '../../components/loading-screen';
// ----------------------------------------------------------------------

// Lazy load dashboard pages
const DashboardPage = lazy(() => import('../../pages/dashboard'));
const ProjectListPage = lazy(() => import('../../pages/dashboard/projects/list'));
const CustomerListPage = lazy(() => import('../../pages/dashboard/customers/list'));
const CustomerCreatePage = lazy(() => import('../../pages/dashboard/customers/create'));
const IDFRegionListPage = lazy(() => import('../../pages/IDFRegionManagements/List'));
const IDFRegionViewPage = lazy(() => import('../../pages/IDFRegionManagements/View'));
const IDFRegionAddAndUpdatePage = lazy(() => import('../../pages/IDFRegionManagements/AddAndUpdate'));
const ProductMasterListPage = lazy(() => import('../../pages/ProductMaster/List'));

const UserManagementListPage = lazy(() => import('../../pages/UserManagement/List'));
const UserManagementAddAndUpdatePage = lazy(() => import('../../pages/UserManagement/AddAndUpdate'));
const SystemSettingsPage = lazy(() => import('../../pages/SystemSettings'));

function StaffOnly({ children }: { children: React.ReactNode }) {
  const { user, isInitialized } = useAuthContext();

  if (!isInitialized) {
    return <SplashScreen />;
  }

  if (!user || !['staff', 'admin', 'super_admin'].includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
}

// ----------------------------------------------------------------------

export const dashboardRoutes = [
  {
    path: 'dashboard',
    element: (
      <AuthGuard>
        <DashboardLayout />
      </AuthGuard>
    ),
    children: [
      // Main dashboard
      {
        index: true,
        element: (
          <Suspense fallback={<SplashScreen />}>
            <DashboardPage />
          </Suspense>
        ),
      },

      // Management routes
      {
        path: 'management',
        children: [
          {
            path: 'projects',
            children: [
              {
                path: 'list',
                element: (
                  <Suspense fallback={<SplashScreen />}>
                    <ProjectListPage />
                  </Suspense>
                ),
              },
            ],
          },
          {
            path: 'customers',
            children: [
              {
                path: 'list',
                element: (
                  <StaffOnly>
                    <Suspense fallback={<SplashScreen />}>
                      <CustomerListPage />
                    </Suspense>
                  </StaffOnly>
                ),
              },
              {
                path: 'create',
                element: (
                  <StaffOnly>
                    <Suspense fallback={<SplashScreen />}>
                      <CustomerCreatePage />
                    </Suspense>
                  </StaffOnly>
                ),
              },
            ],
          },
          {
            path: 'ifd-data',
            children: [
              {
                index: true,
                element: <Navigate to="/dashboard/idf-data" replace />,
              },
              {
                path: '*',
                element: (
                  <Navigate to="/dashboard/idf-data" replace />
                ),
              },
            ],
          },
        ],
      },
      {
        path: 'idf-data',
        element: (
          <StaffOnly>
            <Suspense fallback={<SplashScreen />}>
              <IDFRegionListPage />
            </Suspense>
          </StaffOnly>
        ),
      },
      {
        path: 'idf-data/new',
        element: (
          <StaffOnly>
            <Suspense fallback={<SplashScreen />}>
              <IDFRegionAddAndUpdatePage />
            </Suspense>
          </StaffOnly>
        ),
      },
      {
        path: 'idf-data/:id',
        element: (
          <StaffOnly>
            <Suspense fallback={<SplashScreen />}>
              <IDFRegionViewPage />
            </Suspense>
          </StaffOnly>
        ),
      },
      {
        path: 'idf-data/:id/edit',
        element: (
          <StaffOnly>
            <Suspense fallback={<SplashScreen />}>
              <IDFRegionAddAndUpdatePage />
            </Suspense>
          </StaffOnly>
        ),
      },
      {
        path: 'ifdRegion/*',
        element: <Navigate to="/dashboard/idf-data" replace />,
      },
      {
        path: 'management/product-master',
        element: (
          <StaffOnly>
            <Suspense fallback={<SplashScreen />}>
              <ProductMasterListPage />
            </Suspense>
          </StaffOnly>
        ),
      },
      {
        path: 'management/user-management',
        element: (
          <StaffOnly>
            <Suspense fallback={<SplashScreen />}>
              <UserManagementListPage />
            </Suspense>
          </StaffOnly>
        ),
      },
      {
        path: 'management/user-management/new',
        element: (
          <StaffOnly>
            <Suspense fallback={<SplashScreen />}>
              <UserManagementAddAndUpdatePage />
            </Suspense>
          </StaffOnly>
        ),
      },
      {
        path: 'management/user-management/:id/edit',
        element: (
          <StaffOnly>
            <Suspense fallback={<SplashScreen />}>
              <UserManagementAddAndUpdatePage />
            </Suspense>
          </StaffOnly>
        ),
      },
      {
        path: 'management/system-settings',
        element: (
          <StaffOnly>
            <Suspense fallback={<SplashScreen />}>
              <SystemSettingsPage />
            </Suspense>
          </StaffOnly>
        ),
      },
    ],
  },
];
