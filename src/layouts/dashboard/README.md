# Dashboard Layout System

A professional, scalable dashboard layout with sidebar navigation, header, and role-based access control.

## Architecture

```
src/layouts/dashboard/
├── components/
│   ├── DashboardHeader.tsx     # Top navigation with logo and profile
│   └── DashboardSidebar.tsx    # Collapsible sidebar navigation
├── config-navigation.tsx       # Navigation configuration
├── DashboardLayout.tsx         # Main layout wrapper
├── index.ts                   # Clean exports
└── README.md                  # This documentation
```

## Features

### 🎯 Navigation System
- **Hierarchical Navigation**: Multi-level menu structure with expandable sections
- **Role-Based Access**: Menu items filtered by user permissions
- **Active State Management**: Automatic highlighting of current page
- **Mobile Responsive**: Collapsible sidebar for mobile devices

### 🔐 Security & Access Control
- **Route Guards**: Automatic authentication checking
- **Permission Filtering**: Navigation items shown based on user roles
- **Role Hierarchy**: Super admin access to all features

### 🎨 Professional UI
- **Material-UI Integration**: Consistent design system
- **Responsive Design**: Works on all screen sizes
- **Dark/Light Theme Ready**: Supports theme switching
- **Smooth Animations**: Polished user experience

## Navigation Configuration

### Adding New Menu Items

Edit `config-navigation.tsx` to add new navigation items:

```typescript
export const navConfig: NavItem[] = [
  {
    title: 'New Section',
    path: '/new-section',
    icon: 'eva:new-outline',
    roles: ['admin'], // Optional: restrict to specific roles
    children: [
      {
        title: 'Sub Item',
        path: '/new-section/sub-item',
        icon: 'eva:arrow-right-outline',
      }
    ]
  }
];
```

### NavItem Interface

```typescript
interface NavItem {
  title: string;        // Display name
  path: string;         // Route path
  icon: string;         // Iconify icon name
  roles?: string[];     // Optional role restrictions
  children?: NavItem[]; // Optional sub-menu items
}
```

### Role-Based Access

The system automatically filters navigation based on user roles:

```typescript
// User roles from auth context
const userRoles = ['user', 'company'];

// Filtered navigation (only shows accessible items)
const navConfig = getFilteredNavConfig(userRoles);
```

## Components

### DashboardLayout
Main layout wrapper that combines header, sidebar, and content area.

**Features:**
- Authentication guard integration
- Responsive sidebar toggle
- Proper spacing and layout
- Outlet for nested routes

### DashboardHeader
Top navigation bar with logo, actions, and profile menu.

**Features:**
- Company logo and branding
- New project button
- Notifications (ready for implementation)
- Profile dropdown with user info
- Logout functionality

### DashboardSidebar
Collapsible navigation sidebar with hierarchical menu.

**Features:**
- Multi-level navigation
- Active state highlighting
- Role-based filtering
- Mobile responsive
- Help section at bottom

## Usage

### Basic Setup

```tsx
// In your routes configuration
{
  path: "/dashboard",
  Component: DashboardLayout,
  children: [
    {
      path: "",
      Component: DashboardPage
    },
    {
      path: "projects",
      Component: ProjectsPage
    }
  ]
}
```

### Adding Role Restrictions

```tsx
// In config-navigation.tsx
{
  title: 'Admin Panel',
  path: '/admin',
  icon: 'eva:settings-outline',
  roles: ['admin', 'super_admin'], // Only admins can see this
}
```

### Custom Navigation Items

```tsx
// Add to navConfig array
{
  title: 'Reports',
  path: '/reports',
  icon: 'eva:bar-chart-outline',
  children: [
    {
      title: 'Monthly Reports',
      path: '/reports/monthly',
      icon: 'eva:calendar-outline',
    },
    {
      title: 'Annual Reports', 
      path: '/reports/annual',
      icon: 'eva:archive-outline',
      roles: ['admin'], // Sub-item role restriction
    }
  ]
}
```

## Customization

### Styling
Update Material-UI theme to customize appearance:

```tsx
// In your theme configuration
const theme = createTheme({
  components: {
    MuiDrawer: {
      styleOverrides: {
        paper: {
          backgroundColor: '#your-color',
        },
      },
    },
  },
});
```

### Icons
Uses Iconify for icons. Browse available icons at [iconify.design](https://iconify.design/)

```tsx
// Icon examples
'eva:home-outline'           // Home
'eva:people-outline'         // Users  
'eva:settings-outline'       // Settings
'eva:bar-chart-outline'      // Analytics
'eva:folder-outline'         // Projects
```

### Sidebar Width
Adjust sidebar width in `DashboardSidebar.tsx`:

```tsx
sx={{
  width: 320, // Change from default 280px
  // ... other styles
}}
```

## Integration with Auth System

The layout automatically integrates with your authentication system:

```tsx
// Uses auth context for user info and permissions
const { user, logout } = useAuthContext();

// Filters navigation based on user roles
const userRoles = user?.permissions || ['user'];
const navConfig = getFilteredNavConfig(userRoles);
```

## Mobile Responsiveness

- **Desktop (lg+)**: Permanent sidebar visible
- **Tablet/Mobile**: Collapsible sidebar with overlay
- **Header**: Responsive logo and actions
- **Navigation**: Touch-friendly on mobile

## Performance

### Optimizations
- Lazy loading ready for route components
- Efficient re-renders with proper memoization
- Minimal bundle impact with tree-shaking
- Optimized Material-UI imports

### Bundle Size
- Uses only necessary MUI components
- Tree-shakable navigation configuration
- Minimal external dependencies

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+

## Contributing

1. Follow Material-UI design patterns
2. Maintain responsive design principles
3. Add proper TypeScript types
4. Test role-based access control
5. Update navigation config for new routes

## License

MIT License - see LICENSE file for details.