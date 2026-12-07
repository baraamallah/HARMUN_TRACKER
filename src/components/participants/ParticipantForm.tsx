'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Control } from 'react-hook-form';
import * as z from 'zod';
import { participantFormSchema } from '@/lib/form-schemas';
import type { Participant } from '@/types';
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
import { v4 as uuidv4 } from 'uuid';
import { saveParticipant } from '@/lib/actions';
import { getGoogleDriveImageSrc } from '@/lib/utils';
import {
  RosterAvatarUrlField,
  RosterFormDialogFooter,
  RosterFormDialogHeader,
} from '@/components/roster/RosterFormChrome';

type ParticipantFormInput = z.input<typeof participantFormSchema>;
type ParticipantFormData = z.infer<typeof participantFormSchema>;

function getParticipantFormDefaults(participantToEdit?: Participant | null): ParticipantFormInput {
  if (!participantToEdit) {
    return {
      id: '',
      name: '',
      school: '',
      committee: '',
      country: '',
      classGrade: '',
      email: '',
      phone: '',
      imageUrl: '',
      notes: '',
      additionalDetails: '',
    };
  }

  return {
    id: participantToEdit.id,
    name: participantToEdit.name,
    school: participantToEdit.school,
    committee: participantToEdit.committee,
    country: participantToEdit.country || '',
    classGrade: participantToEdit.classGrade || '',
    email: participantToEdit.email || '',
    phone: participantToEdit.phone || '',
    imageUrl: participantToEdit.imageUrl || '',
    notes: participantToEdit.notes || '',
    additionalDetails: participantToEdit.additionalDetails || '',
  };
}

function getSubmitLabel(isPending: boolean, isEditing: boolean): string {
  if (isPending) return isEditing ? 'Saving...' : 'Adding...';
  return isEditing ? 'Save Changes' : 'Add Participant';
}

function buildParticipantSavePayload(data: ParticipantFormData) {
  return {
    name: data.name.trim(),
    school: data.school.trim(),
    committee: data.committee.trim(),
    country: data.country?.trim() || '',
    classGrade: data.classGrade?.trim() || '',
    email: data.email?.trim() || '',
    phone: data.phone?.trim() || '',
    notes: data.notes?.trim() || '',
    additionalDetails: data.additionalDetails?.trim() || '',
    imageUrl: data.imageUrl?.trim() || '',
  };
}

interface ParticipantContactFieldsProps {
  control: Control<ParticipantFormInput, unknown, ParticipantFormData>;
  isPending: boolean;
}

function ParticipantContactFields({ control, isPending }: ParticipantContactFieldsProps) {
  return (
    <>
      <FormField
        control={control}
        name="country"
        render={({ field }) => (
          <FormItem>
            <FormLabel htmlFor="form-country">Country (Optional)</FormLabel>
            <FormControl>
              <Input
                id="form-country"
                placeholder="e.g., United States"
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
        name="classGrade"
        render={({ field }) => (
          <FormItem>
            <FormLabel htmlFor="form-classGrade">Class/Grade (Optional)</FormLabel>
            <FormControl>
              <Input
                id="form-classGrade"
                placeholder="e.g., 10th Grade, Year 12"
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
        name="email"
        render={({ field }) => (
          <FormItem>
            <FormLabel htmlFor="form-email">Email (Optional)</FormLabel>
            <FormControl>
              <Input
                id="form-email"
                type="email"
                placeholder="participant@example.com"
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
            <FormLabel htmlFor="form-phone">Phone (Optional)</FormLabel>
            <FormControl>
              <Input
                id="form-phone"
                type="tel"
                placeholder="e.g., +1 555-123-4567"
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

interface ParticipantFormBodyProps {
  participantToEdit?: Participant | null;
  schools: string[];
  committees: string[];
  onClose: () => void;
  onFormSubmitSuccess?: () => void;
}

function ParticipantFormBody({
  participantToEdit,
  schools,
  committees,
  onClose,
  onFormSubmitSuccess,
}: ParticipantFormBodyProps) {
  const { toast } = useToast();
  const [isPending, setIsPending] = useState(false);
  const isEditing = Boolean(participantToEdit);

  const form = useForm<ParticipantFormInput, unknown, ParticipantFormData>({
    resolver: zodResolver(participantFormSchema),
    defaultValues: getParticipantFormDefaults(participantToEdit),
  });

  const imageUrl = form.watch('imageUrl')?.trim();
  const imagePreview =
    imageUrl && /^https?:\/\//i.test(imageUrl) ? getGoogleDriveImageSrc(imageUrl) : null;
  const fallbackAvatarText = (form.watch('name') || 'P').substring(0, 2).toUpperCase();

  const onSubmit = async (data: ParticipantFormData) => {
    if (isPending) return;
    setIsPending(true);
    try {
      const id = participantToEdit?.id || data.id?.trim() || uuidv4();
      await saveParticipant(buildParticipantSavePayload(data), id, isEditing);
      toast({
        title: isEditing ? 'Participant updated' : 'Participant added',
        description: isEditing ? data.name : data.name + ' ? ' + id,
      });
      onClose();
      onFormSubmitSuccess?.();
    } catch (error: unknown) {
      console.error('Error in ParticipantForm onSubmit:', error);
      toast({
        title: 'Error',
        description:
          error instanceof Error
            ? error.message
            : `Failed to ${isEditing ? 'update' : 'add'} participant. Check console for details.`,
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
          name="id"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="form-id">
                Participant ID {isEditing ? '(Read-only)' : '(Optional - Leave blank to auto-generate)'}
              </FormLabel>
              <FormControl>
                <Input
                  id="form-id"
                  placeholder={isEditing ? '' : 'e.g., CUS_123_XYZ (alphanumeric, -, _)'}
                  {...field}
                  disabled={isPending || isEditing}
                  aria-readonly={isEditing}
                />
              </FormControl>
              {!isEditing && (
                <p className="text-xs text-muted-foreground pt-1">
                  If you provide an ID, it must be unique.
                </p>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="form-name">
                Full Name <span className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input
                  id="form-name"
                  placeholder="e.g., Jane Doe"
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
          name="school"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="form-school">
                School <span className="text-destructive">*</span>
              </FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value}
                defaultValue={field.value}
                disabled={isPending}
              >
                <FormControl>
                  <SelectTrigger id="form-school" aria-required="true">
                    <SelectValue placeholder="Select a school" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {schools.map((school) => (
                    <SelectItem key={school} value={school}>
                      {school}
                    </SelectItem>
                  ))}
                  {schools.length === 0 && (
                    <SelectItem value="_NO_SCHOOLS_" disabled>
                      No schools available. Add via Superior Admin.
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="committee"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="form-committee">
                Committee <span className="text-destructive">*</span>
              </FormLabel>
              <Select
                onValueChange={field.onChange}
                value={field.value}
                defaultValue={field.value}
                disabled={isPending}
              >
                <FormControl>
                  <SelectTrigger id="form-committee" aria-required="true">
                    <SelectValue placeholder="Select a committee" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {committees.map((committee) => (
                    <SelectItem key={committee} value={committee}>
                      {committee}
                    </SelectItem>
                  ))}
                  {committees.length === 0 && (
                    <SelectItem value="_NO_COMMITTEES_" disabled>
                      No committees available. Add via Superior Admin.
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />

        <ParticipantContactFields control={form.control} isPending={isPending} />

        <RosterAvatarUrlField
          inputId="form-imageUrl"
          imagePreview={imagePreview}
          fallbackText={fallbackAvatarText}
          disabled={isPending}
        />

        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="form-notes">Notes (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  id="form-notes"
                  placeholder="Any relevant notes about the participant..."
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
        <FormField
          control={form.control}
          name="additionalDetails"
          render={({ field }) => (
            <FormItem>
              <FormLabel htmlFor="form-additionalDetails">Additional Details (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  id="form-additionalDetails"
                  placeholder="Other important information..."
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
          submitLabel={getSubmitLabel(isPending, isEditing)}
          onCancel={onClose}
        />
      </form>
    </Form>
  );
}

interface ParticipantFormProps {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  participantToEdit?: Participant | null;
  schools: string[];
  committees: string[];
  onFormSubmitSuccess?: () => void;
}

export function ParticipantForm({
  isOpen,
  onOpenChange,
  participantToEdit,
  schools,
  committees,
  onFormSubmitSuccess,
}: ParticipantFormProps) {
  const isEditing = Boolean(participantToEdit);

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <RosterFormDialogHeader
          title={isEditing ? 'Edit Participant' : 'Add New Participant'}
          description={
            isEditing
              ? 'Update the details of the participant.'
              : 'Enter the details for the new participant.'
          }
        />
        {isOpen && (
          <ParticipantFormBody
            key={participantToEdit?.id ?? 'new-participant'}
            participantToEdit={participantToEdit}
            schools={schools}
            committees={committees}
            onClose={() => onOpenChange(false)}
            onFormSubmitSuccess={onFormSubmitSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
