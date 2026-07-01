// import { lazy, Suspense } from 'react';
// import { Outlet } from 'react-router';
// // layouts
// import AuthModernCompactLayout from '../../layouts/auth/modernLayout';
// // guards
// import GuestGuard from '../../auth/guards/GuestGuard';
// // components
// import { SplashScreen } from '../../components/loading-screen';

// // ----------------------------------------------------------------------

// const CustomerLoginPage = lazy(() => import('../../pages/auth/customer/login'));
// const CustomerRegisterPage = lazy(() => import('../../pages/auth/customer/register'));
// const StaffLoginPage = lazy(() => import('../../pages/auth/staff/login'));
// const ForgotPasswordPage = lazy(() => import('../../pages/auth/forgot-password'));
// const ResetPasswordPage = lazy(() => import('../../pages/auth/reset-password'));
// const GoogleVerificationPage = lazy(() => import('../../pages/auth/customer/google-verify'));
// const O365VerificationPage = lazy(() => import('../../pages/auth/staff/o365-verify'));

// // ----------------------------------------------------------------------

// export const authRoutes = [
//   {
//     path: 'auth',
//     element: (
//       <GuestGuard>
//         <AuthModernCompactLayout>
//           <Suspense fallback={<SplashScreen />}>
//             <Outlet />
//           </Suspense>
//         </AuthModernCompactLayout>
//       </GuestGuard>
//     ),
//     children: [
//       {
//         path: 'customer',
//         children: [
//           { path: 'login', element: <CustomerLoginPage /> },
//           { path: 'register', element: <CustomerRegisterPage /> },
//         ],
//       },
//       {
//         path: 'staff',
//         children: [
//           { path: 'login', element: <StaffLoginPage /> },
//           { path: 'verify', element: <O365VerificationPage /> },
//         ],
//       },
//       {
//         path: 'forgot-password',
//         element: <ForgotPasswordPage />,
//       },
//       {
//         path: 'reset-password',
//         element: <ResetPasswordPage />,
//       },
//       {
//         path: 'google/verify',
//         element: <GoogleVerificationPage />
//       }
//     ],
//   },
// ];




import { lazy, Suspense } from 'react';
import { Outlet, Navigate } from 'react-router';
import AuthModernCompactLayout from '../../layouts/auth/modernLayout';
import HomeSplitLayout from '../../layouts/auth/homeSplitLayout';
import GuestGuard from '../../auth/guards/GuestGuard';
import { SplashScreen } from '../../components/loading-screen';

// ----------------------------------------------------------------------

const CustomerRegisterPage = lazy(() => import('../../pages/auth/customer/register'));
const ForgotPasswordPage = lazy(() => import('../../pages/auth/forgot-password'));
const ResetPasswordPage = lazy(() => import('../../pages/auth/reset-password'));
const GoogleVerificationPage = lazy(() => import('../../pages/auth/customer/google-verify'));
const O365VerificationPage = lazy(() => import('../../pages/auth/staff/o365-verify'));

// ----------------------------------------------------------------------

export const authRoutes = [
  {
    path: 'auth',
    element: (
      <GuestGuard>
        <Suspense fallback={<SplashScreen />}>
          <Outlet />
        </Suspense>
      </GuestGuard>
    ),
    children: [
      {
        element: (
          <AuthModernCompactLayout>
            <Outlet />
          </AuthModernCompactLayout>
        ),
        children: [
          {
            path: 'customer',
            children: [
              { path: 'login', element: <Navigate to="/" replace /> },
              { path: 'register', element: <CustomerRegisterPage /> },
            ],
          },
          {
            path: 'staff',
            children: [
              { path: 'login', element: <Navigate to="/" replace /> },
              { path: 'verify', element: <O365VerificationPage /> },
            ],
          },
          {
            path: 'google/verify',
            element: <GoogleVerificationPage />,
          },
        ],
      },
      {
        path: 'forgot-password',
        element: (
          <HomeSplitLayout>
            <ForgotPasswordPage />
          </HomeSplitLayout>
        ),
      },
      {
        path: 'reset-password',
        element: (
          <HomeSplitLayout>
            <ResetPasswordPage />
          </HomeSplitLayout>
        ),
      },
    ],
  },
];