import Link from '@mui/material/Link';
import Typography from '@mui/material/Typography';
import { Link as RouterLink } from 'react-router-dom';
import type { ReactNode } from 'react';

export interface BreadcrumbLink {
  name: string;
  href?: string;
  icon?: ReactNode;
}

interface LinkItemProps {
  link: BreadcrumbLink;
  activeLast?: boolean;
  disabled?: boolean;
}

export default function LinkItem({ link, activeLast = false, disabled = false }: LinkItemProps) {
  const content = (
    <>
      {link.icon}
      {link.name}
    </>
  );

  if (disabled && activeLast) {
    return (
      <Typography
        variant="body2"
        sx={{ color: 'text.primary', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: 0.75 }}
      >
        {content}
      </Typography>
    );
  }

  if (link.href) {
    return (
      <Link
        component={RouterLink}
        to={link.href}
        variant="body2"
        sx={{ color: 'text.secondary', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 0.75 }}
      >
        {content}
      </Link>
    );
  }

  return (
    <Typography
      variant="body2"
      sx={{ color: 'text.secondary', display: 'inline-flex', alignItems: 'center', gap: 0.75 }}
    >
      {content}
    </Typography>
  );
}
