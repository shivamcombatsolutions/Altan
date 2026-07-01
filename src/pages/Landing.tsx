import React from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/ui/button';
import { Users, Building2 } from 'lucide-react';
import atlanLogo from '../assets/748483a182279f5d6cb61ab27945444fef7c4eab.png';

export function Landing() {
  const navigate = useNavigate();

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-[#0B5CFF] via-[#0047FF] to-[#4D8FFF]">
      {/* Header - solid background, no blur */}
      <header className="bg-[#001F4D] border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src={atlanLogo} alt="Atlan Stormwater" className="h-7 w-auto" />
          </div>
        </div>
      </header>

      {/* Main Content - flex-grow to fill remaining space */}
      <main className="flex-grow flex flex-col justify-center">
        <div className="max-w-7xl mx-auto px-6 py-4 w-full">
          <div className="text-center text-white space-y-3 max-w-4xl mx-auto mb-8">
            <div className="inline-block px-3 py-1 bg-white/20 rounded-full text-xs font-medium backdrop-blur-sm border border-white/30">
              Professional Engineering Tools
            </div>
            <h1 className="text-3xl md:text-4xl lg:text-5xl font-bold leading-tight tracking-tight">
              Stormwater Design & Product Configuration Platform
            </h1>
            <p className="text-base md:text-lg text-white/80 max-w-3xl mx-auto">
              Advanced engineering calculators for stormwater treatment, detention, retention,
              infiltration tanks, and hydrocarbon treatment systems.
            </p>
          </div>

          {/* Login Options Grid */}
          <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Customer Access Card */}
            <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow duration-300">
              <div className="text-center mb-4">
                <div className="w-14 h-14 bg-gradient-to-br from-[#0B5CFF] to-[#4D8FFF] rounded-xl flex items-center justify-center mx-auto mb-3 shadow-md">
                  <Users className="w-7 h-7 text-white" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-0.5">
                  Customer Access
                </h2>
                <p className="text-sm text-gray-500">
                  Engineers and design professionals
                </p>
              </div>

              <div className="space-y-2">
                <Button
                  onClick={() => navigate('/login?type=customer')}
                  className="w-full bg-[#0B5CFF] hover:bg-[#0047FF] text-white py-2 text-sm font-medium shadow-sm transition-colors"
                >
                  Customer Login
                </Button>
                <Button
                  onClick={() => navigate('/register')}
                  variant="outline"
                  className="w-full border-2 border-[#0B5CFF] text-[#0B5CFF] hover:bg-[#0B5CFF]/10 py-2 text-sm font-medium transition-colors"
                >
                  Create Account
                </Button>
              </div>

              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-gray-200"></div>
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="px-3 bg-white text-gray-500">Or</span>
                </div>
              </div>

              <Button
                onClick={() => {
                  const mockUser = {
                    id: 'user-google-' + Date.now(),
                    email: 'customer@example.com',
                    name: 'Customer User',
                    company: 'Engineering Co.',
                    userType: 'customer',
                    hasProjects: false,
                  };
                  localStorage.setItem('atlan_user', JSON.stringify(mockUser));
                  navigate('/calculator-selection');
                }}
                variant="outline"
                className="w-full py-2 text-sm border border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400 transition-colors"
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
                Sign in with Google
              </Button>

              <p className="text-xs text-gray-500 text-center mt-3">
                For external engineers and design professionals
              </p>
            </div>

            {/* Company Access Card */}
            <div className="bg-white rounded-xl p-6 shadow-lg hover:shadow-xl transition-shadow duration-300 border-2 border-[#FF6B35]/20">
              <div className="text-center mb-4">
                <div className="w-14 h-14 bg-gradient-to-br from-[#FF6B35] to-[#F7931E] rounded-xl flex items-center justify-center mx-auto mb-3 shadow-md">
                  <Building2 className="w-7 h-7 text-white" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 mb-0.5">
                  Company Access
                </h2>
                <p className="text-sm text-gray-500">
                  For Atlan staff members
                </p>
              </div>

              <div className="space-y-2">
                <Button
                  onClick={() => navigate('/login?type=internal')}
                  className="w-full bg-[#FF6B35] hover:bg-[#F7931E] text-white py-2 text-sm font-medium shadow-sm transition-colors"
                >
                  Internal User Login
                </Button>
              </div>

              <div className="mt-4 p-3 bg-orange-50 rounded-lg border border-[#FF6B35]/30">
                <p className="text-xs text-gray-600 text-center">
                  <span className="font-semibold text-[#FF6B35]">Internal Access Only</span>
                  <br />
                  This option is for Atlan company staff members with authorized credentials.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#001F4D] text-white py-4 border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <p className="text-white/70 text-xs">
            © 2026 Atlan Stormwater. Professional Engineering Calculator Suite.
          </p>
        </div>
      </footer>
    </div>
  );
}