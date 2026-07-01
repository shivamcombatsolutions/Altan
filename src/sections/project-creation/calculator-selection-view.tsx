import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Box, Toolbar, Typography } from '@mui/material';
import { Button } from '../../components/ui/button';
import CustomBreadcrumbs from '../../components/custom-breadcrumbs/custom-breadcrumbs';
import { Check, Waves, Box as BoxIcon, Trash2 } from 'lucide-react';
import DashboardHeader from '../../layouts/dashboard/components/DashboardHeader';
import DashboardSidebar from '../../layouts/dashboard/components/DashboardSidebar';
import { useAppData } from '../../context/DataContext';
import { paths } from '../../routes/paths';

export function CalculatorSelectionView() {
  const navigate = useNavigate();
  const location = useLocation();
  const { resetData } = useAppData();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('detention-retention-infiltration');
  const [hasUser, setHasUser] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('atlan_user');

    if (!storedUser) {
      navigate(paths.auth.customer.login);
      return;
    }

    setHasUser(true);
  }, [navigate]);

  useEffect(() => {
    if (!(location.state as { resetCreateFlow?: boolean } | null)?.resetCreateFlow) {
      return;
    }

    resetData();
    localStorage.removeItem('atlan_current_project');
    localStorage.removeItem('CurrentProjectName');
    localStorage.removeItem('targetVolume');
    localStorage.removeItem('volumeRequired');
    localStorage.removeItem('valueknownn');
    localStorage.removeItem('known_Volume');
    localStorage.removeItem('atlan_selected_category');
  }, [location.state, resetData]);

  const categories = [
    {
      id: 'stormwater-treatment',
      name: 'Stormwater Treatment',
      icon: Waves,
      description: 'Water quality management systems for primary, secondary, and tertiary treatment.',
      features: [
        'StormSack primary GPT treatment',
        'Vortceptor high-flow separator',
        'FlowFilter and AtlanFilter secondary treatment',
        'MUSIC model compliance support',
      ],
      color: '#00CED1',
      comingSoon: true,
    },
    {
      id: 'detention-retention-infiltration',
      name: 'Detention / Retention / Infiltration Tank',
      icon: BoxIcon,
      description: 'Water quantity management for underground storage systems including AtlanCube and MegaVault.',
      features: [
        'AtlanCube modular underground tank',
        'MegaVault large-scale detention storage',
        'Configurable rows, columns, and stack height',
        'IFD rainfall intensity calculations',
      ],
      color: '#0B5CFF',
    },
    {
      id: 'hydrocarbon-treatment',
      name: 'Hydrocarbon Treatment',
      icon: Trash2,
      description: 'Oil and fuel separation for high-risk sites such as fuel stations and industrial areas.',
      features: [
        'Spillceptor for high-risk fuel stations',
        'FlowCeptor for medium-risk areas',
        'Petrol, diesel, and oil capture',
        'Environmental discharge compliance',
      ],
      color: '#FF6B35',
      comingSoon: true,
    },
  ];

  const handleContinue = () => {
    localStorage.setItem('atlan_selected_category', selectedCategory);
    navigate(paths.projectCreation.projectSetup);
  };

  if (!hasUser) return null;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh' }}>
      <DashboardHeader onToggleSidebar={() => setSidebarOpen(!sidebarOpen)} />
      <DashboardSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          minHeight: '100vh',
          bgcolor: 'background.default',
        }}
      >
        <Toolbar />
        <Box sx={{ flexGrow: 1, px: { xs: 2, md: 3 }, py: { xs: 2, md: 3 } }}>
          <div className="w-full">
            <CustomBreadcrumbs
              heading="Calculator Selection"
              links={[
                { name: 'Dashboard', href: paths.dashboard.root },
                { name: 'Calculator Selection' },
              ]}
              sx={{ mb: 1 }}
            />

            <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
              Choose the workflow that matches the stormwater system you want to configure.
            </Typography>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-8">
              {categories.map((category) => {
                const IconComponent = category.icon;
                const isSelected = selectedCategory === category.id;

                return (
                  <div
                    key={category.id}
                    className={`relative flex flex-col rounded-xl overflow-hidden transition-all ${
                      category.comingSoon ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
                    } ${isSelected ? 'ring-2 shadow-lg' : 'hover:shadow-md'}`}
                    style={{
                      borderColor: isSelected ? category.color : '#E0E4E8',
                      borderWidth: '2px',
                    }}
                    onClick={() => {
                      if (!category.comingSoon) {
                        setSelectedCategory(category.id);
                      }
                    }}
                  >
                    <div className="h-28 flex items-center justify-center" style={{ backgroundColor: category.color }}>
                      <IconComponent className="w-14 h-14 text-white" />
                    </div>

                    <div className="flex-1 flex flex-col p-5 bg-white">
                      <h4 className="text-base font-semibold text-[#1A202C] mb-2">{category.name}</h4>
                      <p className="text-xs text-[#4A5568] mb-3 leading-relaxed">{category.description}</p>

                      <div className="space-y-1.5 mb-4 flex-1">
                        {category.features.map((feature) => (
                          <div key={feature} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 mt-0.5 text-[#2BB673] flex-shrink-0" />
                            <span className="text-xs text-[#4A5568]">{feature}</span>
                          </div>
                        ))}
                      </div>

                      {category.comingSoon ? (
                        <div className="w-full py-2.5 text-sm font-medium text-center text-[#4A5568] bg-[#F5F7FA] rounded-lg border border-dashed border-[#CBD5E1]">
                          Coming soon
                        </div>
                      ) : (
                        <Button
                          className={`w-full py-2.5 text-sm font-medium ${
                            isSelected ? 'text-white' : 'bg-[#F5F7FA] text-[#4A5568] hover:bg-[#E0E4E8]'
                          }`}
                          style={{ backgroundColor: isSelected ? category.color : undefined }}
                        >
                          {isSelected ? (
                            <>
                              <Check className="w-4 h-4 mr-1.5" />
                              Selected
                            </>
                          ) : (
                            'Start Design'
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-col items-center gap-4 max-w-xl mx-auto w-full">
              <Button
                onClick={handleContinue}
                disabled={!selectedCategory}
                className="px-8 py-2.5 text-sm font-medium bg-[#0B5CFF] hover:bg-[#0047FF] text-white disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continue to Project Setup
              </Button>

              <p className="text-xs text-[#4A5568] text-center">
                Start with the tank workflow to configure the full engineering journey.
              </p>
            </div>
          </div>
        </Box>
      </Box>
    </Box>
  );
}
