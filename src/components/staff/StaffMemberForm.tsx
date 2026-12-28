'use client';

import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Control, type FieldPath } from 'react-hook-form';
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
import { triggerCompletionParticles } from '@/lib/micro-interactions';
import {
  RosterAvatarUrlField,
  RosterFormDialogHeader,
} from '@/components/roster/RosterFormChrome';
import {
  MultiStepFormShell,
  ReviewSectionCard,
  clearFormDraft,
  loadFormDraft,
  saveFormDraft,
  type MultiStepDefinition,
} from '@/components/roster/MultiStepFormShell';

type StaffMemberFormInput = z.input<typeof staffMemberFormSchema>;
type StaffMemberFormData = z.infer<typeof staffMemberFormSchema>;

const UNASSIGNED_TEAM_VALUE = '_UNASSIGNED_';
const NO_TEAMS_PLACEHOLDER_VALUE = '_NO_TEAMS_PLACEHOLDER_';

const STAFF_STEP_FIELDS: readonly (readonly FieldPath<StaffMemberFormInput>[])[] = [
  ['name', 'role'],
  ['department', 'team'],
  ['email', 'phone', 'contactInfo', 'imageUrl'],
  ['notes'],
  [],
];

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
  const [currentStep, setCurrentStep] = useState(0);
  const [draftSavedLabel, setDraftSavedLabel] = useState<string | null>(null);
  const [restoredDraftAt, setRestoredDraftAt] = useState<string | null>(null);
  const isEditing = Boolean(staffMemberToEdit);
  const draftKey = `harmun:draft:staff:${staffMemberToEdit?.id ?? 'new'}`;

  const form = useForm<StaffMemberFormInput, unknown, StaffMemberFormData>({
    resolver: zodResolver(staffMemberFormSchema),
    defaultValues: getStaffFormDefaults(staffMemberToEdit),
    shouldUnregister: false,
  });

  useEffect(() => {
    const draft = loadFormDraft<StaffMemberFormInput>(draftKey);
    if (!draft) return;
    form.reset({ ...getStaffFormDefaults(staffMemberToEdit), ...draft.values });
    setCurrentStep(Math.max(0, Math.min(4, draft.step)));
    setRestoredDraftAt(draft.savedAt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  const values = form.watch();
  const errors = form.formState.errors;
  const imageUrl = values.imageUrl?.trim();
  const imagePreview =
    imageUrl && /^https?:\/\//i.test(imageUrl) ? getGoogleDriveImageSrc(imageUrl) : null;
  const fallbackAvatarText = (values.name || 'S').substring(0, 2).toUpperCase();

  const steps: MultiStepDefinition[] = [
    {
      id: 'identity',
      title: 'Identity & Role',
      description: 'Full name & role',
      hasError: Boolean(errors.name || errors.role),
      isComplete: Boolean(values.name?.trim() && values.role?.trim()) && !errors.name && !errors.role,
    },
    {
      id: 'team',
      title: 'Department & Team',
      description: 'Assignment & unit',
      hasError: Boolean(errors.department || errors.team),
      isComplete: Boolean(values.department || values.team),
    },
    {
      id: 'contact',
      title: 'Contact & Avatar',
      description: 'Email, phone & photo',
      hasError: Boolean(errors.email || errors.phone || errors.contactInfo || errors.imageUrl),
      isComplete: Boolean(values.email || values.phone || values.contactInfo || values.imageUrl),
    },
    {
      id: 'notes',
      title: 'Notes',
      description: 'Additional remarks',
      hasError: Boolean(errors.notes),
      isComplete: Boolean(values.notes),
    },
    {
      id: 'review',
      title: 'Review & Submit',
      description: 'Confirm all details',
    },
  ];

  async function handleNext() {
    const fields = STAFF_STEP_FIELDS[currentStep];
    if (fields.length > 0) {
      const valid = await form.trigger(fields);
      if (!valid) return;
    }
    setCurrentStep((prev) => Math.min(steps.length - 1, prev + 1));
  }

  function handleSaveDraft() {
    const savedAt = saveFormDraft(draftKey, currentStep, form.getValues());
    setDraftSavedLabel(`Draft saved at ${savedAt}`);
    setRestoredDraftAt(null);
    toast({
      title: 'Draft saved',
      description: 'Your staff member form progress has been saved locally.',
      variant: 'success',
    });
  }

  function handleClearDraft() {
    clearFormDraft(draftKey);
    form.reset(getStaffFormDefaults(staffMemberToEdit));
    setCurrentStep(0);
    setRestoredDraftAt(null);
    setDraftSavedLabel(null);
  }

  const onInvalid = () => {
    const firstErrStep = STAFF_STEP_FIELDS.findIndex((fields) =>
      fields.some((f) => Boolean(form.formState.errors[f])),
    );
    if (firstErrStep >= 0) setCurrentStep(firstErrStep);
  };

  const onSubmit = async (data: StaffMemberFormData) => {
    if (isPending) return;
    setIsPending(true);
    try {
      await saveStaff(buildStaffSavePayload(data), staffMemberToEdit?.id);
      clearFormDraft(draftKey);
      triggerCompletionParticles();
      toast({
        title: isEditing ? 'Staff member updated' : 'Staff member added',
        description: data.name,
        variant: 'success',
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
      <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="pt-2">
        <MultiStepFormShell
          steps={steps}
          currentStep={currentStep}
          onStepChange={setCurrentStep}
          onNext={() => { void handleNext(); }}
          onBack={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
          onSaveDraft={handleSaveDraft}
          onCancel={onClose}
          draftSavedLabel={draftSavedLabel}
          restoredDraftAt={restoredDraftAt}
          onClearDraft={handleClearDraft}
          isPending={isPending}
          isSubmitDisabled={isPending || (!form.formState.isDirty && isEditing && !restoredDraftAt)}
          submitLabel={getStaffSubmitLabel(isPending, isEditing)}
        >
          {currentStep === 0 && (
            <>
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
                        value={field.value ?? ''}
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
                        value={field.value ?? ''}
                        disabled={isPending}
                        aria-required="true"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </>
          )}

          {currentStep === 1 && (
            <>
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
            </>
          )}

          {currentStep === 2 && (
            <>
              <StaffContactFields control={form.control} isPending={isPending} />
              <RosterAvatarUrlField
                inputId="staff-form-imageUrl"
                imagePreview={imagePreview}
                fallbackText={fallbackAvatarText}
                disabled={isPending}
              />
            </>
          )}

          {currentStep === 3 && (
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
                      rows={4}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {currentStep === 4 && (
            <div className="space-y-3">
              <ReviewSectionCard
                title="1. Identity & Role"
                onEdit={() => setCurrentStep(0)}
                items={[
                  { label: 'Full Name', value: values.name },
                  { label: 'Role', value: values.role },
                ]}
              />
              <ReviewSectionCard
                title="2. Department & Team"
                onEdit={() => setCurrentStep(1)}
                items={[
                  { label: 'Department', value: values.department },
                  {
                    label: 'Team',
                    value: values.team === UNASSIGNED_TEAM_VALUE ? 'Unassigned' : values.team,
                  },
                ]}
              />
              <ReviewSectionCard
                title="3. Contact & Avatar"
                onEdit={() => setCurrentStep(2)}
                items={[
                  { label: 'Email', value: values.email },
                  { label: 'Phone', value: values.phone },
                  { label: 'Other Contact Info', value: values.contactInfo },
                  { label: 'Avatar URL', value: values.imageUrl },
                ]}
              />
              <ReviewSectionCard
                title="4. Notes"
                onEdit={() => setCurrentStep(3)}
                items={[{ label: 'Notes', value: values.notes }]}
              />
            </div>
          )}
        </MultiStepFormShell>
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
      <DialogContent className="sm:max-w-3xl">
        <RosterFormDialogHeader
          title={isEditing ? 'Edit Staff Member' : 'Add New Staff Member'}
          description={
            isEditing
              ? 'Review or update staff member details across each section.'
              : 'Complete each step to add a new staff member, or save a draft at any time.'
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
