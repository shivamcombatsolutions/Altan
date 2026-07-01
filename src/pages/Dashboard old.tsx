import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { 
  Droplet, 
  Plus, 
  FolderOpen, 
  Calendar, 
  MapPin, 
  Search,
  LogOut,
  User,
  Settings,
  MoreVertical,
  Trash2,
  Edit,
  Copy,
  Download,
  Eye,
  Box
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '../components/ui/alert-dialog';
import atlasLogo from 'figma:asset/748483a182279f5d6cb61ab27945444fef7c4eab.png';
const BASE_URL = import.meta.env.VITE_API_BASE_URL
interface Project {
  id: string;
  name: string;
  calculatorType: string;
  location: string;
  createdAt: string;
  lastModified: string;
  status: 'draft' | 'complete';
   knownVolume: boolean; 
}

export function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [projectToDelete, setProjectToDelete] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

const knownVolume = false
localStorage.setItem('known_Volume', String(knownVolume))
// const fetchProjects = async () => {
//   setLoading(true);
//   setError(null);
//   // console.log("BASE_URL",BASE_URL)
//   try {
//     const res = await fetch(`${BASE_URL}/projects/`);
//     // let knownVolume
//     let projectsggg = projects.
//     console.log("knownVolume", projects)
//     const contentType = res.headers.get('content-type') || '';
//     if (!res.ok) {
//       const errText = await res.text().catch(() => '');
//       throw new Error(`Failed to fetch projects: ${res.status} ${errText}`);
//     }
    
//     let data: any;
//     if (contentType.includes('application/json')) {
//       data = await res.json();
//     } else {
//       const text = await res.text().catch(() => '');
//       try {
//         data = text ? JSON.parse(text) : [];
//       } catch {
//         data = [];
//       }
//     }
//     console.log('API response:', data);
    
//     const list = Array.isArray(data) ? data : data.projects ?? data.data ?? [];
    
//     // 🔥 Transform API → UI format
//     const formattedProjects: Project[] = list.map((item: any) => ({
//       id: item.id,
//       name: item.project_name,
//       location: item.project_address,
//       calculatorType: item.calculator_version,
//       createdAt: item.created_at,
//       lastModified: item.updated_at,
//       status: item.status,
//       knownVolume: item.volume_known
//     }));

//     setProjects(formattedProjects);

//   } catch (err: any) {
//     setError(err.message);
//   } finally {
//     setLoading(false);
//   }
// };
  const fetchProjects = async () => {
  setLoading(true);
  setError(null);
  try {
    const res = await fetch(`${BASE_URL}/projects/`);
    const contentType = res.headers.get('content-type') || '';

    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Failed to fetch projects: ${res.status} ${errText}`);
    }

    let data: any;
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      const text = await res.text().catch(() => '');
      try {
        data = text ? JSON.parse(text) : [];
      } catch {
        data = [];
      }
    }

    const list = Array.isArray(data) ? data : data.projects ?? data.data ?? [];

    const formattedProjects: Project[] = list.map((item: any) => ({
      id: item.id,
      name: item.project_name,
      location: item.project_address,
      calculatorType: item.calculator_version,
      createdAt: item.created_at,
      lastModified: item.updated_at,
      status: item.status,
      knownVolume: item.volume_known
    }));

    setProjects(formattedProjects);

    // ✅ Save knownVolume to localStorage for each project (or pick the first project)
    if (formattedProjects.length > 0) {
      localStorage.setItem('known_Volume', String(formattedProjects[0].knownVolume));
    }

  } catch (err: any) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};
useEffect(() => {
    const storedUser = localStorage.getItem('atlan_user');
    if (!storedUser) {
      navigate('/login');
      return;
    }
    const userData = JSON.parse(storedUser);
    setUser(userData);
    fetchProjects();
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem('atlan_user');
    navigate('/');
  };

  const handleCreateProject = () => {
    navigate('/calculator-selection');
  };

  const handleOpenProject = (projectId: string) => {
    // Load project data and navigate to engineering workflow
    console.log("projectId",projectId)
    const project = projects.find(p => p.id === projectId);
    // console.log("project sfdsfsd", String(project.knownVolume))
    localStorage.setItem("valueknownn", String(project?.knownVolume))
    if (project) {
      localStorage.setItem('atlan_current_project', JSON.stringify(project));
      if(project.knownVolume){
        navigate(`/project/product/${projectId}`);
      }else{
         navigate(`/project/storm-event/${projectId}`);
      }
    }
    // let dd = localStorage.setItem('atlan_current_project', JSON.stringify(project));
    // console.log("dd",dd)
  };
  
  
  
 const handleDeleteProject = async (projectId: string) => {
  try {
    const response = await fetch(`${BASE_URL}/projects/${projectId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error('Failed to delete project');
    }

    fetchProjects(); // refresh list
  } catch (error) {
    console.error('Delete error:', error);
  }
};

  const handleDuplicateProject = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (project) {
      const duplicatedProject = {
        ...project,
        id: `project-${Date.now()}`,
        name: `${project.name} (Copy)`,
        createdAt: new Date().toISOString(),
        lastModified: new Date().toISOString(),
      };
      setProjects(prev => [...prev, duplicatedProject]);
    }
  };

  const handleExportProject = (projectId: string) => {
    const project = projects.find(p => p.id === projectId);
    if (project) {
      // Create a JSON file and download it
      const dataStr = JSON.stringify(project, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      const exportFileDefaultName = `${project.name.replace(/\s+/g, '_')}_export.json`;
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    }
  };

  const handleViewProject = (projectId: string) => {
    // Navigate to a view-only mode (for now, same as edit)
    handleOpenProject(projectId);
  };

  const filteredProjects = projects.filter(project =>
    (project.name ?? '').toLowerCase().includes(searchQuery.toLowerCase()) ||
    (project.location ?? '').toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F5F7FA]">
      {/* Header */}
      <header className="bg-white border-b border-[#E0E4E8]">
        <div className="max-w-8xl mx-auto px-4 py-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center ">
              <img src={atlasLogo} alt="Atlan Stormwater" className="h-8" />
            </div>

            <div className="flex items-center gap-4">
              <Button
                onClick={handleCreateProject}
                className="bg-[#0B5CFF] hover:bg-[#0047FF] text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Project
              </Button>

              <Button
                onClick={() => navigate('/ifd-data')}
                className="bg-[#0B5CFF] hover:bg-[#0047FF] text-white"
              >
                IFD Table
              </Button>

              <div className="flex items-center gap-3">
                
                <div className="flex items-center gap-2 px-3 py-2 bg-[#F5F7FA] rounded-lg">
                  <div className="w-8 h-8 bg-[#0B5CFF] rounded-full flex items-center justify-center">
                    <User className="w-4 h-4 text-white" />
                  </div>
                  <div className="text-sm">
                    <div className="font-medium text-[#1A202C]">{user.name}</div>
                    <div className="text-xs text-[#4A5568]">{user.email}</div>
                  </div>
                </div>

                <button
                  onClick={handleLogout}
                  className="w-9 h-9 bg-[#F5F7FA] rounded-lg flex items-center justify-center hover:bg-red-50 transition-colors"
                  title="Log out"
                >
                  <LogOut className="w-4 h-4 text-[#4A5568]" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-3">
        {/* Welcome Section */}
        <div className="mb-8">
          <h2 className="text-3xl font-bold text-[#1A202C] mb-2">
            Welcome back, {user.name}
          </h2>
          <p className="text-[#4A5568]">
            Manage your stormwater engineering projects
          </p>
        </div>

        {/* Search and Filter */}
        <div className="mb-6 flex items-center gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[#4A5568]" />
            <input
              type="text"
              placeholder="Search projects by name or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white border border-[#E0E4E8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0B5CFF]"
            />
          </div>
        </div>

        {/* Projects Grid */}
        {loading ? (
          <Card className="p-12 text-center">
            <p className="text-[#4A5568]">Loading projects...</p>
          </Card>
        ) : error ? (
          <Card className="p-12 text-center">
            <p className="text-red-500 mb-4">{error}</p>
            <Button onClick={fetchProjects} className="bg-[#0B5CFF] hover:bg-[#0047FF] text-white">Retry</Button>
          </Card>
        ) : filteredProjects.length === 0 ? (
          <Card className="p-12 text-center">
            <div className="w-16 h-16 bg-[#F5F7FA] rounded-full flex items-center justify-center mx-auto mb-4">
              <FolderOpen className="w-8 h-8 text-[#4A5568]" />
            </div>
            <h3 className="text-xl font-semibold text-[#1A202C] mb-2">
              No Projects Yet
            </h3>
            <p className="text-[#4A5568] mb-6">
              Start your first engineering project to see it here
            </p>
            <Button
              onClick={handleCreateProject}
              className="bg-[#0B5CFF] hover:bg-[#0047FF] text-white"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Project
            </Button>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredProjects.map((project) => (
              <Card key={project.id} className="overflow-hidden hover:shadow-xl transition-all duration-200 border border-[#E0E4E8] group">
                {/* Colored top banner */}
                {/* <div className="h-2 bg-gradient-to-r from-[#0B5CFF] to-[#38BDF8]" /> */}

                <div className="p-5">
                  {/* Header row */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-[#E6F2FF] rounded-xl flex items-center justify-center">
                        <Droplet className="w-5 h-5 text-[#0B5CFF]" />
                      </div>
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        project.status === 'complete'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}>
                        {project.status === 'complete' ? 'Complete' : 'Draft'}
                      </span>
                    </div>

                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button className="w-8 h-8 rounded-lg flex items-center justify-center text-[#4A5568] hover:bg-[#F5F7FA] transition-colors">
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem onClick={() => handleViewProject(project.id)}>
                          <Eye className="w-4 h-4 mr-2" />View Details
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleOpenProject(project.id)}>
                          <Edit className="w-4 h-4 mr-2" />Edit Project
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleDuplicateProject(project.id)}>
                          <Copy className="w-4 h-4 mr-2" />Duplicate
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleExportProject(project.id)}>
                          <Download className="w-4 h-4 mr-2" />Export as JSON
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => { setProjectToDelete(project.id); setDeleteDialogOpen(true); }}
                          className="text-red-600 focus:text-red-600"
                        >
                          <Trash2 className="w-4 h-4 mr-2" />Delete Project
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  {/* Title */}
                  <h3 className="font-bold text-[#1A202C] text-base mb-3 leading-snug line-clamp-1">
                    {project.name}
                  </h3>

                  {/* Meta */}
                  <div className="space-y-1.5 mb-4">
                    <div className="flex items-center gap-2 text-xs text-[#4A5568]">
                      <MapPin className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{project.location}</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-[#4A5568]">
                      <Calendar className="w-3.5 h-3.5 shrink-0" />
                      Modified {new Date(project.lastModified).toLocaleDateString()}
                    </div>
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between pt-3 border-t border-[#E0E4E8]">
                    <span className="text-xs font-medium px-2.5 py-1 bg-[#F0F4FF] text-[#0B5CFF] rounded-full border border-[#C7D9FF]">
                      {project.calculatorType}
                    </span>
                    <Button
                      onClick={() => handleOpenProject(project.id)}
                      size="sm"
                      className="h-7 px-3 text-xs bg-[#0B5CFF] hover:bg-[#0047FF] text-white rounded-lg"
                    >
                      Open →
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* Delete Project Dialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
              <AlertDialogDescription>
                This action cannot be undone. This will permanently delete the project from your account.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  if (projectToDelete) {
                    handleDeleteProject(projectToDelete);
                  }
                  setDeleteDialogOpen(false);
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
}