'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Control } from 'react-hook-form';
import * as z from 'zod';
import { staffMemberFormSchema } from '@/lib/form-schemas';
import type { StaffMember } from '@/types';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { saveStaff } from '@/lib/actions';
import { getGoogleDriveImageSrc } from '@/lib/utils';
import {
  RosterAvatarUrlField,
  RosterFormDialogFooter,
  RosterFormDialogHeader,
} from '@/components/roster/RosterFormChrome';

type StaffMemberFormInput = z.input<typeof staffMemberFormSchema>;
type StaffMemberFormData = z.infer<typeof staffMemberFormSchema>;

const UNASSIGNED_TEAM_VALUE = '_UNASSIGNED_';
const NO_TEAMS_PLACEHOLDER_VALUE = '_NO_TEAMS_PLACEHOLDER_';

function getStaffFormDefaults(staffMemberToEdit?: StaffMember | null): StaffMemberFormInput {
  if (!staffMemberToEdit) {
    return {
      name: '',
      role: '',
      department: '',
      team: '',
      email: '',
      phone: '',
      contactInfo: '',
      imageUrl: '',
      notes: '',
    };
  }

  return {
    name: staffMemberToEdit.name,
    role: staffMemberToEdit.role,
    department: staffMemberToEdit.department || '',
    team: staffMemberToEdit.team || '',
    email: staffMemberToEdit.email || '',
    phone: staffMemberToEdit.phone || '',
    contactInfo: staffMemberToEdit.contactInfo || '',
    imageUrl: staffMemberToEdit.imageUrl || '',
    notes: staffMemberToEdit.notes || '',
  };
}

function getStaffSubmitLabel(isPending: boolean, isEditing: boolean): string {
  if (isPending) return isEditing ? 'Saving...' : 'Adding...';
  return isEditing ? 'Save Changes' : 'Add Staff Member';
}

function buildStaffSavePayload(data: StaffMemberFormData) {
  return {
    name: data.name.trim(),
    role: data.role.trim(),
    department: data.department?.trim() || '',
    team: data.team === UNASSIGNED_TEAM_VALUE ? '' : data.team?.trim() || '',
    email: data.email?.trim() || '',
    phone: data.phone?.trim() || '',
    contactInfo: data.contactInfo?.trim() || '',
    notes: data.notes?.trim() || '',
    imageUrl: data.imageUrl?.trim() || '',
  };
}

interface StaffContactFieldsProps {
  control: Control<StaffMemberFormInput, unknown, StaffMemberFormData>;
  isPending: boolean;
}

function StaffContactFields({ control, isPending }: StaffContactFieldsProps) {
  return (
    <>
      <FormField
        control={control}
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel htmlFor="staff-form-email">Email (Optional)</FormLabel>
            <FormControl>
              <Input
                id="staff-form-email"
                type="email"
                placeholder="staff@example.com"
                {...field}
                value={field.value ?? ''}
                disabled={isPending}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="phone"
        render={({ field }) => (
          <FormItem>
            <FormLabel htmlFor="staff-form-phone">Phone (Optional)</FormLabel>
            <FormControl>
              <Input
                id="staff-form-phone"
                type="tel"
                placeholder="+1 555-000-0000"
                {...field}
                value={field.value ?? ''}
                disabled={isPending}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
      <FormField
        control={control}
        name="contactInfo"
        render={({ field }) => (
          <FormItem>
            <FormLabel htmlFor="staff-form-contactInfo">Other Contact Info (Optional)</FormLabel>
            <FormControl>
              <Input
                id="staff-form-contactInfo"
                placeholder="e.g., Radio channel, specific instructions"
                {...field}
                value={field.value ?? ''}
                disabled={isPending}
              />
            </FormControl>
            <FormMessage />
          </FormItem>
        )}
      />
    </>
  );
}

interface StaffMemberFormBodyProps {
  staffMemberToEdit?: StaffMember | null;
  staffTeams: string[];
  onClose: () => void;
  onFormSubmitSuccess?: () => void;
}

function StaffMemberFormBody({
  staffMemberToEdit,
  staffTeams,
  onClose,
  onFormSubmitSuccess,
}: StaffMemberFormBodyProps) {
  const { toast } = useToast();
  const [isPending, setIsPending] = useState(false);
  const isEditing = Boolean(staffMemberToEdit);

  const form = useForm<StaffMemberFormInput, unknown, StaffMemberFormData>({
    resolver: zodResolver(staffMemberFormSchema),
    defaultValues: getStaffFormDefaults(staffMemberToEdit),
  });

  const imageUrl = form.watch('imageUrl')?.trim();
  const imagePreview =
    imageUrl && /^https?:\/\//i.test(imageUrl) ? getGoogleDriveImageSrc(imageUrl) : null;
  const fallbackAvatarText = (form.watch('name') || 'S').substring(0, 2).toUpperCase();

  const onSubmit = async (data: StaffMemberFormData) => {
    if (isPending) return;
    setIsPending(true);
    try {
      await saveStaff(buildStaffSavePayload(data), staffMemberToEdit?.id);
      toast({
        title: isEditing ? 'Staff member updated' : 'Staff member added',
        description: data.name,
      });
      onClose();
      onFormSubmitSuccess?.();
    } catch (error: unknown) {
      console.error('Error in StaffMemberForm onSubmit:', error);
      toast({
        title: 'Error',
        description:
          error instanceof Error
            ? error.message
            : `Failed to ${isEditing ? 'update' : 'add'} staff member.`,
        variant: 'destructive',
      });
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto pr-2"
      >
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="staff-form-name">
                Full Name <span className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input
                  id="staff-form-name"
                  placeholder="e.g., John Smith"
                  {...field}
                  disabled={isPending}
                  aria-required="true"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="staff-form-role">
                Role <span className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input
                  id="staff-form-role"
                  placeholder="e.g., Security Chief, Logistics Lead"
                  {...field}
                  disabled={isPending}
                  aria-required="true"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="department"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="staff-form-department">Department (Optional)</FormLabel>
              <FormControl>
                <Input
                  id="staff-form-department"
                  placeholder="e.g., Operations, Media"
                  {...field}
                  value={field.value ?? ''}
                  disabled={isPending}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="team"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="staff-form-team">Team (Optional)</FormLabel>
              <Select onValueChange={field.onChange} value={field.value} disabled={isPending}>
                <FormControl>
                  <SelectTrigger id="staff-form-team">
                    <SelectValue placeholder="Select a team" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value={UNASSIGNED_TEAM_VALUE}>Unassigned / No Team</SelectItem>
                  {staffTeams.map((teamName) => (
                    <SelectItem key={teamName} value={teamName}>
                      {teamName}
                    </SelectItem>
                  ))}
                  {staffTeams.length === 0 && (
                    <SelectItem value={NO_TEAMS_PLACEHOLDER_VALUE} disabled>
                      No teams available. Add via Superior Admin.
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <StaffContactFields control={form.control} isPending={isPending} />

        <RosterAvatarUrlField
          inputId="staff-form-imageUrl"
          imagePreview={imagePreview}
          fallbackText={fallbackAvatarText}
          disabled={isPending}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="staff-form-notes">Notes (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  id="staff-form-notes"
                  placeholder="Any relevant notes about the staff member..."
                  {...field}
                  value={field.value ?? ''}
                  disabled={isPending}
                  rows={3}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <RosterFormDialogFooter
          isPending={isPending}
          isSubmitDisabled={isPending || (!form.formState.isDirty && isEditing)}
          submitLabel={getStaffSubmitLabel(isPending, isEditing)}
          onCancel={onClose}
        />
      </form>
    </Form>
  );
}

interface StaffMemberFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  staffMemberToEdit?: StaffMember | null;
  onFormSubmitSuccess?: () => void;
  staffTeams?: string[];
}

export function StaffMemberForm({
  isOpen,
  onOpenChange,
  staffMemberToEdit,
  onFormSubmitSuccess,
  staffTeams = [],
}: StaffMemberFormProps) {
  const isEditing = Boolean(staffMemberToEdit);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <RosterFormDialogHeader
          title={isEditing ? 'Edit Staff Member' : 'Add New Staff Member'}
          description={
            isEditing
              ? 'Update the details of the staff member.'
              : 'Enter the details for the new staff member.'
          }
        />
        {isOpen && (
          <StaffMemberFormBody
            key={staffMemberToEdit?.id ?? 'new-staff'}
            staffMemberToEdit={staffMemberToEdit}
            staffTeams={staffTeams}
            onClose={() => onOpenChange(false)}
            onFormSubmitSuccess={onFormSubmitSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
