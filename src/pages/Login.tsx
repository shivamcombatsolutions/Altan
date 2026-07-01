import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate, useSearchParams } from 'react-router';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Mail, Lock, ArrowLeft } from 'lucide-react';
import atlanLogo from '../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png';
const BASE_URL = import.meta.env.VITE_API_BASE_URL
export function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const userType = searchParams.get('type') || 'customer';
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // const handleLogin = (e: React.FormEvent) => {
  //   e.preventDefault();
    
  //   const mockUser = {
  //     id: 'user-' + Date.now(),
  //     email: email || (userType === 'internal' ? 'staff@atlan.com.au' : 'demo@atlan.com'),
  //     name: userType === 'internal' ? 'Atlan Staff' : 'Customer User',
  //     company: userType === 'internal' ? 'Atlan Stormwater' : 'Demo Engineering Co.',
  //     userType: userType,
  //     hasProjects: true,
  //   };
    
  //   localStorage.setItem('atlan_user', JSON.stringify(mockUser));
  //   navigate('/dashboard');
  // };

  const handleLogin = async (e: React.FormEvent) => {
  e.preventDefault();

  try {
    const res = await axios.post(`${BASE_URL}/login`, {
      email,
      password,
    });

    const data = res.data;

    const user = {
      id: data.id || 'user-' + Date.now(),
      email: data.email,
      name: data.name || 'User',
      company: data.company || '',
      userType: userType,
      token: data.token,  
    };

    // Save user
    localStorage.setItem('atlan_user', JSON.stringify(user));

    if (data.token) {
      localStorage.setItem('token', data.token);
    }

    navigate('/dashboard');

  } catch (err: any) {
    console.error('Login error:', err);

    if (err.response) {
      alert(err.response.data.message || 'Invalid credentials');
    } else {
      alert('Server error. Please try again.');
    }
  }
};
  const handleGoogleSignIn = () => {
    const mockUser = {
      id: 'user-google-' + Date.now(),
      email: 'customer@gmail.com',
      name: 'Google Customer',
      company: 'Google Engineering',
      userType: 'customer',
      hasProjects: false,
    };
    
    localStorage.setItem('atlan_user', JSON.stringify(mockUser));
    navigate('/calculator-selection');
  };

  const isInternal = userType === 'internal';
  const accentColor = isInternal ? '#FF6B35' : '#0B5CFF';
  const accentColorHover = isInternal ? '#F7931E' : '#0047FF';

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-[#0B5CFF] via-[#0047FF] to-[#4D8FFF]">
      {/* Compact Header */}
      <header className="bg-[#001F4D] border-b border-white/10 py-4 px-6">
        <div className="max-w-7xl mx-auto">
          <img src={atlanLogo} alt="Atlan Stormwater" className="h-6 w-auto" />
        </div>
      </header>

      {/* Centered Content – compact layout */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* Back Button – compact */}
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-1 text-white text-sm mb-4 hover:text-white/80 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </button>

          <Card className="p-6 bg-white shadow-xl">
            {/* Logo – smaller */}
            <div className="flex items-center justify-center mb-1">
              <img src={atlanLogo} alt="Atlan Stormwater" className="h-8" />
            </div>

            <h2 className="text-xl font-bold text-[#1A202C] text-center mb-1">
              {isInternal ? 'Internal Login' : 'Welcome Back'}
            </h2>
            <p className="text-sm text-[#4A5568] text-center mb-1">
              {isInternal 
                ? 'Sign in with your company credentials' 
                : 'Sign in to access your projects'}
            </p>

            {/* Google Sign-In – Only for Customers */}
            {!isInternal && (
              <>
                <Button
                  type="button"
                  onClick={handleGoogleSignIn}
                  variant="outline"
                  className="w-full mb-4 py-2.5 text-sm border-2"
                >
                  <svg className="w-4 h-4 mr-2" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  Continue with Google
                </Button>

                <div className="relative mb-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#E0E4E8]"></div>
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="px-3 bg-white text-[#4A5568]">Or continue with email</span>
                  </div>
                </div>
              </>
            )}

            {/* Login Form – compact inputs */}
            <form onSubmit={handleLogin} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#1A202C] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4A5568]" />
                  <Input
                    type="email"
                    placeholder={isInternal ? 'staff@atlan.com' : 'you@company.com'}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#1A202C] mb-1">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#4A5568]" />
                  <Input
                    type="password"
                    placeholder="Enter password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-9 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-1 text-[#4A5568]">
                  <input type="checkbox" className="rounded w-3 h-3" />
                  Remember me
                </label>
                <button 
                  type="button" 
                  className="hover:opacity-80 text-xs"
                  style={{ color: accentColor }}
                >
                  Forgot password?
                </button>
              </div>

              <Button
                type="submit"
                className="w-full py-2 text-sm text-white"
                style={{ backgroundColor: accentColor }}
                onMouseEnter={(e: any) => e.currentTarget.style.backgroundColor = accentColorHover}
                onMouseLeave={(e: any) => e.currentTarget.style.backgroundColor = accentColor}
              >
                Sign In
              </Button>
            </form>

            {/* Only show registration option for customers */}
            {!isInternal && (
              <p className="text-center text-xs text-[#4A5568] mt-4">
                Don't have an account?{' '}
                <button
                  onClick={() => navigate('/register')}
                  className="font-semibold hover:opacity-80"
                  style={{ color: accentColor }}
                >
                  Create Account
                </button>
              </p>
            )}

            {/* User type indicator */}
            <div className="mt-4 pt-3 border-t border-[#E0E4E8] text-center">
              <p className="text-xs text-[#4A5568]">
                {isInternal ? (
                  <>
                    Not a staff member?{' '}
                    <button
                      onClick={() => navigate('/login?type=customer')}
                      className="text-[#0B5CFF] hover:opacity-80"
                    >
                      Customer Login
                    </button>
                  </>
                ) : (
                  <>
                    Atlan staff?{' '}
                    <button
                      onClick={() => navigate('/login?type=internal')}
                      className="text-[#FF6B35] hover:opacity-80"
                    >
                      Company Access
                    </button>
                  </>
                )}
              </p>
            </div>
          </Card>

          <p className="text-white/60 text-xs text-center mt-4">
            Demo Mode: Any email/password will work for testing
          </p>
        </div>
      </div>
    </div>
  );
}