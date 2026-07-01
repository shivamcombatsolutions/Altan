import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Droplet, Mail, Lock, User, ArrowLeft, Building, Users } from 'lucide-react';
import atlasLogo from 'figma:asset/748483a182279f5d6cb61ab27945444fef7c4eab.png';

export function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Mock registration - create new user with complete profile
    const mockUser = {
      id: `user-${Date.now()}`,
      email: email || 'newuser@atlan.com',
      name: name || 'New User',
      company: company || '',
      userType: 'customer',
      hasProjects: false, // New users have no projects
    };
    
    localStorage.setItem('atlan_user', JSON.stringify(mockUser));
    
    // Redirect to calculator selection for new users
    navigate('/calculator-selection');
  };

  const handleGoogleSignUp = () => {
    // Mock Google Sign-Up
    const mockUser = {
      id: `user-google-${Date.now()}`,
      email: 'newuser@gmail.com',
      name: 'Google New User',
      company: '',
      userType: 'customer',
      hasProjects: false,
    };
    
    localStorage.setItem('atlan_user', JSON.stringify(mockUser));
    navigate('/calculator-selection');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B5CFF] via-[#0047FF] to-[#4D8FFF] flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        {/* Back Button */}
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-white mb-6 hover:text-white/80 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Home
        </button>

        <Card className="p-8 bg-white shadow-2xl">
          {/* Logo */}
          <div className="flex items-center justify-center mb-8">
            <img src={atlasLogo} alt="Atlan Stormwater" className="h-10" />
          </div>

          <h2 className="text-2xl font-bold text-[#1A202C] text-center mb-2">
            Create Account
          </h2>
          <p className="text-[#4A5568] text-center mb-8">
            Start your engineering projects today
          </p>

          {/* Google Sign-Up */}
          <Button
            type="button"
            onClick={handleGoogleSignUp}
            variant="outline"
            className="w-full mb-6 py-6 border-2"
          >
            <svg className="w-5 h-5 mr-3" viewBox="0 0 24 24">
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
            Sign up with Google
          </Button>

          <div className="relative mb-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E0E4E8]"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-4 bg-white text-[#4A5568]">Or register with email</span>
            </div>
          </div>

          {/* Registration Form */}
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#1A202C] mb-2">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A5568]" />
                <Input
                  type="text"
                  placeholder="John Smith"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="pl-10 py-6"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1A202C] mb-2">
                Email Address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A5568]" />
                <Input
                  type="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10 py-6"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1A202C] mb-2">
                Company Name
              </label>
              <div className="relative">
                <Building className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A5568]" />
                <Input
                  type="text"
                  placeholder="Your Company"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="pl-10 py-6"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1A202C] mb-2">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A5568]" />
                <Input
                  type="password"
                  placeholder="Create a password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 py-6"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-[#1A202C] mb-2">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A5568]" />
                <Input
                  type="password"
                  placeholder="Confirm your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="pl-10 py-6"
                />
              </div>
            </div>

            <div className="flex items-start gap-2">
              <input type="checkbox" className="mt-1 rounded" required />
              <label className="text-xs text-[#4A5568]">
                I agree to the{' '}
                <button type="button" className="text-[#0B5CFF] hover:opacity-80">
                  Terms of Service
                </button>
                {' '}and{' '}
                <button type="button" className="text-[#0B5CFF] hover:opacity-80">
                  Privacy Policy
                </button>
              </label>
            </div>

            <Button
              type="submit"
              className="w-full bg-[#0B5CFF] hover:bg-[#0047FF] text-white py-6 text-base"
            >
              Create Account
            </Button>
          </form>

          <p className="text-center text-sm text-[#4A5568] mt-6">
            Already have an account?{' '}
            <button
              onClick={() => navigate('/login?type=customer')}
              className="text-[#0B5CFF] font-semibold hover:opacity-80"
            >
              Sign In
            </button>
          </p>
        </Card>

        <p className="text-white/60 text-xs text-center mt-6">
          Demo Mode: Registration creates a mock account for testing
        </p>
      </div>
    </div>
  );
}