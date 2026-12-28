'use client';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Link as LinkIcon } from 'lucide-react';
import { useFormContext } from 'react-hook-form';

interface RosterFormDialogHeaderProps {
  title: string;
  description: string;
}

export function RosterFormDialogHeader({ title, description }: RosterFormDialogHeaderProps) {
  return (
    <DialogHeader>
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription>{description}</DialogDescription>
      <p className="text-sm text-muted-foreground">
        Share the{' '}
        <a
          className="text-primary underline underline-offset-4"
          href="/privacy"
          target="_blank"
          rel="noopener noreferrer"
        >
          privacy notice (opens in a new tab)
        </a>{' '}
        with the person whose details you enter. Keep medical information out of notes.
      </p>
    </DialogHeader>
  );
}

interface RosterAvatarUrlFieldProps {
  inputId: string;
  imagePreview: string | null;
  fallbackText: string;
  disabled: boolean;
}

export function RosterAvatarUrlField({
  inputId,
  imagePreview,
  fallbackText,
  disabled,
}: RosterAvatarUrlFieldProps) {
  const { control } = useFormContext();

  return (
    <div className="space-y-2 rounded-md border p-4">
      <p className="text-sm font-medium leading-none">Avatar</p>
      <div className="flex items-center gap-4">
        <Avatar className="h-20 w-20 border">
          <AvatarImage
            src={imagePreview || undefined}
            alt="Avatar Preview"
            data-ai-hint="profile preview"
          />
          <AvatarFallback className="text-2xl">{fallbackText}</AvatarFallback>
        </Avatar>
        <div className="flex-grow space-y-3">
          <FormField
            control={control}
            name="imageUrl"
            render={({ field }) => (
              <FormItem className="space-y-1">
                <FormLabel
                  htmlFor={inputId}
                  className="text-xs text-muted-foreground flex items-center"
                >
                  <LinkIcon className="mr-1.5 h-3.5 w-3.5" /> Image URL (Optional)
                </FormLabel>
                <FormControl>
                  <Input
                    id={inputId}
                    placeholder="https://example.com/image.png"
                    {...field}
                    value={field.value ?? ''}
                    disabled={disabled}
                    data-ai-hint="image url"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </div>
    </div>
  );
}

interface RosterFormDialogFooterProps {
  isPending: boolean;
  isSubmitDisabled: boolean;
  submitLabel: string;
  onCancel: () => void;
}

export function RosterFormDialogFooter({
  isPending,
  isSubmitDisabled,
  submitLabel,
  onCancel,
}: RosterFormDialogFooterProps) {
  return (
    <DialogFooter className="pt-4">
      <DialogClose asChild>
        <Button type="button" variant="outline" disabled={isPending} onClick={onCancel}>
          Cancel
        </Button>
      </DialogClose>
      <Button type="submit" disabled={isSubmitDisabled}>
        {submitLabel}
      </Button>
    </DialogFooter>
  );
}
