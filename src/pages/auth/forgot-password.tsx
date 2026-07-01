// import { Helmet } from 'react-helmet-async';
// // sections
// import ForgotPasswordView from '../../sections/auth/forgot-password-view';

// // ----------------------------------------------------------------------

// export default function ForgotPasswordPage() {
//   return (
//     <>
//       <Helmet>
//         <title>Forgot Password | Atlan Stormwater</title>
//         <meta name="description" content="Reset your Atlan Stormwater account password" />
//       </Helmet>

//       <ForgotPasswordView />
//     </>
//   );
// }



import { Helmet } from 'react-helmet-async';
import ForgotPasswordView from '../../sections/auth/forgot-password-view';

// ----------------------------------------------------------------------

export default function ForgotPasswordPage() {
  return (
    <>
      <Helmet>
        <title>Forgot Password | Atlan Stormwater</title>
        <meta name="description" content="Reset your Atlan Stormwater account password" />
      </Helmet>

      <ForgotPasswordView />
    </>
  );
}