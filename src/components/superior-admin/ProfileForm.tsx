'use client';

import { useEffect, useState, useTransition } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { Link as LinkIcon } from 'lucide-react';
import { profileFormSchema } from '@/lib/form-schemas';
import { updateAccountProfile } from '@/lib/accounts';
import { getGoogleDriveImageSrc } from '@/lib/utils';
import type { AdminManagedUser } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  UnsavedChangesDialog,
  shouldSkipUnsavedWarning,
} from '@/components/ui/unsaved-changes-dialog';
import { useToast } from '@/hooks/use-toast';
import { triggerCompletionParticles } from '@/lib/micro-interactions';

type ProfileFormData = z.infer<typeof profileFormSchema>;

interface ProfileFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  adminUser: AdminManagedUser;
  onFormSubmitSuccess?: () => void;
}

interface ProfileFormBodyProps {
  adminUser: AdminManagedUser;
  onOpenChange: (isOpen: boolean) => void;
  onFormSubmitSuccess?: () => void;
  onDirtyChange: (dirty: boolean) => void;
}

function getPreviewUrl(rawUrl: string | undefined): string | null {
  const trimmed = rawUrl?.trim();
  return trimmed && /^https?:\/\//i.test(trimmed) ? getGoogleDriveImageSrc(trimmed) : null;
}

function ProfileFormBody({ adminUser, onOpenChange, onFormSubmitSuccess, onDirtyChange }: ProfileFormBodyProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  const form = useForm<ProfileFormData>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      displayName: adminUser.displayName || '',
      imageUrl: adminUser.imageUrl || '',
    },
  });

  useEffect(() => {
    onDirtyChange(form.formState.isDirty);
  }, [form.formState.isDirty, onDirtyChange]);

  const imagePreview = getPreviewUrl(form.watch('imageUrl'));
  const nameForFallback = form.watch('displayName') || adminUser.displayName || 'A';
  const fallbackAvatarText = nameForFallback.substring(0, 2).toUpperCase();

  const onSubmit = (data: ProfileFormData) => {
    startTransition(async () => {
      try {
        await updateAccountProfile(adminUser.id, data.displayName.trim(), data.imageUrl?.trim() || '');
        triggerCompletionParticles();
        toast({ title: 'Profile Updated', description: 'Your profile has been updated successfully.', variant: 'success' });
        onFormSubmitSuccess?.();
        onOpenChange(false);
      } catch (error: unknown) {
        console.error('Error updating profile:', error);
        const message = error instanceof Error ? error.message : 'Failed to update your profile.';
        toast({
          title: 'Error',
          description: message,
          variant: 'destructive',
        });
      }
    });
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
        <div className="space-y-2 rounded-md border p-4">
          <p className="text-sm font-medium leading-none">Avatar</p>
          <div className="flex items-center gap-4">
            <Avatar className="h-20 w-20 border">
              <AvatarImage src={imagePreview || undefined} alt="Avatar Preview" />
              <AvatarFallback className="text-2xl">{fallbackAvatarText}</AvatarFallback>
            </Avatar>
            <div className="flex-grow space-y-3">
              <FormField
                control={form.control}
                name="imageUrl"
                render={({ field }) => (
                  <FormItem className="space-y-1">
                    <FormLabel htmlFor="form-imageUrl" className="text-xs text-muted-foreground flex items-center">
                      <LinkIcon className="mr-1.5 h-3.5 w-3.5" /> Image URL (Optional)
                    </FormLabel>
                    <FormControl>
                      <Input
                        id="form-imageUrl"
                        placeholder="https://example.com/image.png"
                        {...field}
                        value={field.value ?? ''}
                        disabled={isPending}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        </div>

        <FormField
          control={form.control}
          name="displayName"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Display Name</FormLabel>
              <FormControl>
                <Input placeholder="Your Name" {...field} disabled={isPending} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <DialogFooter className="pt-4">
          <DialogClose asChild>
            <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
          </DialogClose>
          <Button type="submit" disabled={isPending || !form.formState.isDirty}>
            {isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </DialogFooter>
      </form>
    </Form>
  );
}

export function ProfileForm({ isOpen, onOpenChange, adminUser, onFormSubmitSuccess }: ProfileFormProps) {
  const formKey = `${adminUser.id}:${adminUser.displayName ?? ''}:${adminUser.imageUrl ?? ''}`;
  const [isDirty, setIsDirty] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isDirty && !shouldSkipUnsavedWarning('harmun:skip-unsaved-warning')) {
      setConfirmDiscardOpen(true);
      return;
    }
    setIsDirty(false);
    onOpenChange(nextOpen);
  }

  function handleDiscard() {
    setIsDirty(false);
    setConfirmDiscardOpen(false);
    onOpenChange(false);
  }

  return (
    <>
      <Dialog open={isOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Your Profile</DialogTitle>
            <DialogDescription>
              Update your display name and avatar. Click save when you&apos;re done.
            </DialogDescription>
            <p className="text-sm text-muted-foreground">
              Your display name and avatar identify your account in the workspace. These profile details are optional. See the{' '}
              <a className="text-primary underline underline-offset-4" href="/privacy" target="_blank" rel="noopener noreferrer">
                privacy notice (opens in a new tab)
              </a>
              .
            </p>
          </DialogHeader>
          <ProfileFormBody
            key={formKey}
            adminUser={adminUser}
            onOpenChange={handleOpenChange}
            onFormSubmitSuccess={() => {
              setIsDirty(false);
              onFormSubmitSuccess?.();
            }}
            onDirtyChange={setIsDirty}
          />
        </DialogContent>
      </Dialog>
      <UnsavedChangesDialog
        open={confirmDiscardOpen}
        onOpenChange={setConfirmDiscardOpen}
        onDiscard={handleDiscard}
      />
    </>
  );
}
