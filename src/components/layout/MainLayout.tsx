import { ReactNode } from 'react';
import { Sidebar } from './Sidebar';
import { UserRole } from '@/types/restaurant';

interface MainLayoutProps {
  children: ReactNode;
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  onSignOut?: () => void;
  userName?: string | null;
}

export function MainLayout({ children, role, onRoleChange, onSignOut, userName }: MainLayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar role={role} onRoleChange={onRoleChange} onSignOut={onSignOut} userName={userName} />
      <main className="ml-64 min-h-screen">
        {children}
      </main>
    </div>
  );
}
