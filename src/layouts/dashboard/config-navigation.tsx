import { paths } from '../../routes/paths';

// ----------------------------------------------------------------------

export interface NavItem {
  title: string;
  path: string;
  icon: string;
  roles?: string[];
  matchPaths?: string[];
  matchPrefixes?: string[];
  children?: NavItem[];
}

export const navConfig: NavItem[] = [
  {
    title: 'Dashboard',
    path: paths.dashboard.root,
    icon: 'eva:home-outline',
  },
  {
    title: 'Projects',
    path: paths.dashboard.management.projects.list,
    icon: 'eva:folder-outline',
    matchPrefixes: [paths.dashboard.management.projects.root, paths.projectCreation.calculatorSelection],
  },
  {
    title: 'Product Library',
    path: paths.dashboard.management.productMaster.list,
    icon: 'eva:cube-outline',
    roles: ['staff', 'admin', 'super_admin'],
  },
  {
    title: 'Rainfall Data',
    path: paths.dashboard.management.ifdData,
    icon: 'mdi:weather-rainy',
    roles: ['staff', 'admin', 'super_admin'],
  },
  {
    title: 'Approvals',
    path: paths.dashboard.management.projects.list, // placeholder — update when route exists
    icon: 'eva:checkmark-circle-outline',
    roles: ['staff', 'admin', 'super_admin'],
  },
  {
    title: 'Customer Management',
    path: paths.dashboard.management.customers.list,
    icon: 'eva:people-outline',
    roles: ['staff', 'admin', 'super_admin'],
  },
  {
    title: 'User Management',
    path: paths.dashboard.management.userManagement.list,
    icon: 'eva:person-done-outline',
    roles: ['staff', 'admin', 'super_admin'],
  },
  {
    title: 'System Settings',
    path: paths.dashboard.management.systemSettings,
    icon: 'eva:settings-outline',
    roles: ['admin', 'super_admin'],
  },
];

// Helper function to check if user has access to nav item
export const hasNavAccess = (item: NavItem, userRoles: string[]): boolean => {
  if (!item.roles || item.roles.length === 0) {
    return true; // No role restriction
  }

  // Check if user has any of the required roles
  return item.roles.some(role =>
    userRoles.includes(role) || userRoles.includes('super_admin')
  );
};

// Helper function to filter navigation based on user roles
export const getFilteredNavConfig = (userRoles: string[]): NavItem[] => {
  const filterNavItems = (items: NavItem[]): NavItem[] => {
    return items
      .filter(item => hasNavAccess(item, userRoles))
      .map(item => ({
        ...item,
        children: item.children ? filterNavItems(item.children) : undefined,
      }))
      .filter(item => !item.children || item.children.length > 0);
  };

  return filterNavItems(navConfig);
};
