'use client';

import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type Control, type FieldPath } from 'react-hook-form';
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

type ParticipantFormInput = z.input<typeof participantFormSchema>;
type ParticipantFormData = z.infer<typeof participantFormSchema>;

const STEP_FIELDS: readonly (readonly FieldPath<ParticipantFormInput>[])[] = [
  ['id', 'name'],
  ['school', 'committee', 'country', 'classGrade'],
  ['email', 'phone', 'imageUrl'],
  ['notes', 'additionalDetails'],
  [],
];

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

function ParticipantEmailPhoneFields({ control, isPending }: ParticipantContactFieldsProps) {
  return (
    <>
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
  const [currentStep, setCurrentStep] = useState(0);
  const [draftSavedLabel, setDraftSavedLabel] = useState<string | null>(null);
  const [restoredDraftAt, setRestoredDraftAt] = useState<string | null>(null);
  const isEditing = Boolean(participantToEdit);
  const draftKey = `harmun:draft:participant:${participantToEdit?.id ?? 'new'}`;

  const form = useForm<ParticipantFormInput, unknown, ParticipantFormData>({
    resolver: zodResolver(participantFormSchema),
    defaultValues: getParticipantFormDefaults(participantToEdit),
    shouldUnregister: false,
  });

  useEffect(() => {
    const draft = loadFormDraft<ParticipantFormInput>(draftKey);
    if (!draft) return;
    form.reset({ ...getParticipantFormDefaults(participantToEdit), ...draft.values });
    setCurrentStep(Math.max(0, Math.min(4, draft.step)));
    setRestoredDraftAt(draft.savedAt);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey]);

  const values = form.watch();
  const errors = form.formState.errors;
  const imageUrl = values.imageUrl?.trim();
  const imagePreview =
    imageUrl && /^https?:\/\//i.test(imageUrl) ? getGoogleDriveImageSrc(imageUrl) : null;
  const fallbackAvatarText = (values.name || 'P').substring(0, 2).toUpperCase();

  const steps: MultiStepDefinition[] = [
    {
      id: 'identity',
      title: 'Identity',
      description: 'ID & full name',
      hasError: Boolean(errors.id || errors.name),
      isComplete: Boolean(values.name?.trim()) && !errors.id && !errors.name,
    },
    {
      id: 'assignment',
      title: 'Assignment',
      description: 'School, committee & country',
      hasError: Boolean(errors.school || errors.committee || errors.country || errors.classGrade),
      isComplete:
        Boolean(values.school?.trim() && values.committee?.trim()) &&
        !errors.school &&
        !errors.committee,
    },
    {
      id: 'contact',
      title: 'Contact & Avatar',
      description: 'Email, phone & photo',
      hasError: Boolean(errors.email || errors.phone || errors.imageUrl),
      isComplete: Boolean(values.email || values.phone || values.imageUrl) && !errors.email && !errors.imageUrl,
    },
    {
      id: 'notes',
      title: 'Notes & Details',
      description: 'Additional context',
      hasError: Boolean(errors.notes || errors.additionalDetails),
      isComplete: Boolean(values.notes || values.additionalDetails),
    },
    {
      id: 'review',
      title: 'Review & Submit',
      description: 'Confirm all details',
    },
  ];

  async function handleNext() {
    const fields = STEP_FIELDS[currentStep];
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
      description: 'Your participant form progress has been saved locally.',
      variant: 'success',
    });
  }

  function handleClearDraft() {
    clearFormDraft(draftKey);
    form.reset(getParticipantFormDefaults(participantToEdit));
    setCurrentStep(0);
    setRestoredDraftAt(null);
    setDraftSavedLabel(null);
  }

  const onInvalid = () => {
    const firstErrStep = STEP_FIELDS.findIndex((fields) =>
      fields.some((f) => Boolean(form.formState.errors[f])),
    );
    if (firstErrStep >= 0) setCurrentStep(firstErrStep);
  };

  const onSubmit = async (data: ParticipantFormData) => {
    if (isPending) return;
    setIsPending(true);
    try {
      const id = participantToEdit?.id || data.id?.trim() || uuidv4();
      await saveParticipant(buildParticipantSavePayload(data), id, isEditing);
      clearFormDraft(draftKey);
      triggerCompletionParticles();
      toast({
        title: isEditing ? 'Participant updated' : 'Participant added',
        description: isEditing ? data.name : data.name + ' · ' + id,
        variant: 'success',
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
          submitLabel={getSubmitLabel(isPending, isEditing)}
        >
          {currentStep === 0 && (
            <>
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
                        value={field.value ?? ''}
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
              <FormField
                control={form.control}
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
                control={form.control}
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
            </>
          )}

          {currentStep === 2 && (
            <>
              <ParticipantEmailPhoneFields control={form.control} isPending={isPending} />
              <RosterAvatarUrlField
                inputId="form-imageUrl"
                imagePreview={imagePreview}
                fallbackText={fallbackAvatarText}
                disabled={isPending}
              />
            </>
          )}

          {currentStep === 3 && (
            <>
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
            </>
          )}

          {currentStep === 4 && (
            <div className="space-y-3">
              <ReviewSectionCard
                title="1. Identity"
                onEdit={() => setCurrentStep(0)}
                items={[
                  { label: 'Participant ID', value: values.id || (isEditing ? participantToEdit?.id : 'Auto-generated') },
                  { label: 'Full Name', value: values.name },
                ]}
              />
              <ReviewSectionCard
                title="2. Assignment"
                onEdit={() => setCurrentStep(1)}
                items={[
                  { label: 'School', value: values.school },
                  { label: 'Committee', value: values.committee },
                  { label: 'Country', value: values.country },
                  { label: 'Class/Grade', value: values.classGrade },
                ]}
              />
              <ReviewSectionCard
                title="3. Contact & Avatar"
                onEdit={() => setCurrentStep(2)}
                items={[
                  { label: 'Email', value: values.email },
                  { label: 'Phone', value: values.phone },
                  { label: 'Avatar URL', value: values.imageUrl },
                ]}
              />
              <ReviewSectionCard
                title="4. Notes & Details"
                onEdit={() => setCurrentStep(3)}
                items={[
                  { label: 'Notes', value: values.notes },
                  { label: 'Additional Details', value: values.additionalDetails },
                ]}
              />
            </div>
          )}
        </MultiStepFormShell>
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
      <DialogContent className="sm:max-w-3xl">
        <RosterFormDialogHeader
          title={isEditing ? 'Edit Participant' : 'Add New Participant'}
          description={
            isEditing
              ? 'Review or update participant details across each section.'
              : 'Complete each step to register a new participant, or save a draft at any time.'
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
