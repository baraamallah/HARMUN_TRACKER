'use client';

import Link from 'next/link';
import type { User as SupabaseUser } from '@supabase/supabase-js';
import { Eye, LogIn, LogOut, User } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { signOut } from '@/lib/auth-session';
import type { AdminManagedUser, UserRole } from '@/types';

function getAvatarFallback(displayName?: string | null, email?: string | null) {
  if (displayName) return displayName.substring(0, 2).toUpperCase();
  if (email) return email.substring(0, 2).toUpperCase();
  return 'U';
}

interface AccountMenuProps {
  pathname: string;
  authSessionLoading: boolean;
  loggedInUser: SupabaseUser | null;
  adminUser: AdminManagedUser | null;
  userAppRole: UserRole | null;
}

export function AccountMenu({
  pathname,
  authSessionLoading,
  loggedInUser,
  adminUser,
  userAppRole,
}: AccountMenuProps) {
  const { toast } = useToast();

  const handleLogout = async () => {
    try {
      await signOut();
    } catch {
      toast({ title: 'Could not sign out', variant: 'destructive' });
    }
  };

  if (authSessionLoading) {
    return <Skeleton className="h-10 w-10 rounded-full" />;
  }

  if (!loggedInUser) {
    return (
      <Button asChild variant="outline">
        <Link href={`/auth/login?redirect=${encodeURIComponent(pathname)}`}>
          <LogIn className="mr-2 h-4 w-4" />
          <span>Sign In</span>
        </Link>
      </Button>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Open account menu" className="rounded-full">
          <Avatar className="h-9 w-9">
            <AvatarImage
              src={adminUser?.imageUrl || undefined}
              alt={adminUser?.displayName || loggedInUser.email || 'User Avatar'}
            />
            <AvatarFallback>{getAvatarFallback(adminUser?.displayName, loggedInUser.email)}</AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">{adminUser?.displayName || 'User'}</p>
            <p className="text-xs leading-none text-muted-foreground">{loggedInUser.email}</p>
          </div>
        </DropdownMenuLabel>
        {userAppRole && (
          <DropdownMenuLabel className="text-xs font-semibold text-muted-foreground -mt-1 capitalize">
            Role: {userAppRole}
          </DropdownMenuLabel>
        )}
        <DropdownMenuSeparator />
        {adminUser && (
          <DropdownMenuItem asChild>
            <Link href="/superior-admin/profile">
              <User className="mr-2 h-4 w-4" />
              <span>My Profile</span>
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuItem asChild>
          <Link href="/public">
            <Eye className="mr-2 h-4 w-4" />
            <span>Public Sheets</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout}>
          <LogOut className="mr-2 h-4 w-4" />
          <span>Logout</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
