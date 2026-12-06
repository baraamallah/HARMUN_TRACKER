
'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import * as z from 'zod';
import { participantFormSchema } from '@/lib/form-schemas';
import type { Participant } from '@/types';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogClose,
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
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { saveParticipant } from '@/lib/actions';
import { getGoogleDriveImageSrc } from '@/lib/utils';
import { Link as LinkIcon } from 'lucide-react';

type ParticipantFormData = z.infer<typeof participantFormSchema>;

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
  const { toast } = useToast();
  const [isPending, setIsPending] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  const form = useForm<z.input<typeof participantFormSchema>, unknown, ParticipantFormData>({
    resolver: zodResolver(participantFormSchema),
    defaultValues: {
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
    },
  });

  useEffect(() => {
    if (isOpen) {
      if (participantToEdit) {
        form.reset({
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
        });
        setImagePreview(participantToEdit.imageUrl ? getGoogleDriveImageSrc(participantToEdit.imageUrl) : null);
      } else {
        form.reset({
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
        });
        setImagePreview(null);
      }
    }
  }, [participantToEdit, form, isOpen]);

  const currentImageUrl = form.watch('imageUrl');
  useEffect(() => {
    if (currentImageUrl && currentImageUrl !== imagePreview) {
      if (currentImageUrl.startsWith('http://') || currentImageUrl.startsWith('https://')) {
         setImagePreview(getGoogleDriveImageSrc(currentImageUrl));
      } else if (currentImageUrl === '') {
        setImagePreview(null);
      }
    }
  }, [currentImageUrl, imagePreview]);

  const onSubmit = async (data: ParticipantFormData) => {
    if (isPending) return;
    setIsPending(true);
    try {
        const id = participantToEdit?.id || data.id?.trim() || uuidv4();
        await saveParticipant({
          name: data.name.trim(), school: data.school.trim(), committee: data.committee.trim(),
          country: data.country?.trim() || '', classGrade: data.classGrade?.trim() || '',
          email: data.email?.trim() || '', phone: data.phone?.trim() || '',
          notes: data.notes?.trim() || '', additionalDetails: data.additionalDetails?.trim() || '',
          imageUrl: data.imageUrl?.trim() || '',
        }, id, Boolean(participantToEdit));
        toast({
          title: participantToEdit ? 'Participant updated' : 'Participant added',
          description: participantToEdit ? data.name : data.name + ' ? ' + id,
        });
        onOpenChange(false);
        onFormSubmitSuccess?.();
      } catch (error: any) {
        console.error("Error in ParticipantForm onSubmit:", error);
        toast({
          title: 'Error',
          description: error.message || `Failed to ${participantToEdit ? 'update' : 'add'} participant. Check console for details.`,
          variant: 'destructive',
        });
      } finally {
        setIsPending(false);
      }
  };

  const handleDialogClose = () => {
    form.reset({
        id: '', name: '', school: '', committee: '', country: '', classGrade: '',
        email: '', phone: '', imageUrl: '', notes: '', additionalDetails: '',
    });
    setImagePreview(null);
    onOpenChange(false);
  }

  const nameForFallback = form.watch('name') || 'P';
  const fallbackAvatarText = nameForFallback.substring(0, 2).toUpperCase();

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open) {
        handleDialogClose();
      } else {
        onOpenChange(open);
      }
    }}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{participantToEdit ? 'Edit Participant' : 'Add New Participant'}</DialogTitle>
          <DialogDescription>
            {participantToEdit ? 'Update the details of the participant.' : 'Enter the details for the new participant.'}
          </DialogDescription>
          <p className="text-sm text-muted-foreground">
            Share the <a className="text-primary underline underline-offset-4" href="/privacy" target="_blank" rel="noopener noreferrer">privacy notice (opens in a new tab)</a> with the person whose details you enter. Keep medical information out of notes.
          </p>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto pr-2">
            <FormField
              control={form.control}
              name="id"
              render={({ field }) => (
                <FormItem>
                  <FormLabel htmlFor="form-id">
                    Participant ID {participantToEdit ? '(Read-only)' : '(Optional - Leave blank to auto-generate)'}
                  </FormLabel>
                  <FormControl>
                    <Input
                      id="form-id"
                      placeholder={participantToEdit ? '' : "e.g., CUS_123_XYZ (alphanumeric, -, _)"}
                      {...field}
                      disabled={isPending || !!participantToEdit}
                      aria-readonly={!!participantToEdit}
                    />
                  </FormControl>
                  {!participantToEdit && <p className="text-xs text-muted-foreground pt-1">If you provide an ID, it must be unique.</p>}
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel htmlFor="form-name">Full Name <span className="text-destructive">*</span></FormLabel>
                  <FormControl>
                    <Input id="form-name" placeholder="e.g., Jane Doe" {...field} disabled={isPending} aria-required="true" />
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
                  <FormLabel htmlFor="form-school">School <span className="text-destructive">*</span></FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value} disabled={isPending} >
                    <FormControl>
                      <SelectTrigger id="form-school" aria-required="true">
                        <SelectValue placeholder="Select a school" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {schools.map((school) => (
                        <SelectItem key={school} value={school}> {school} </SelectItem>
                      ))}
                      {schools.length === 0 && <SelectItem value="_NO_SCHOOLS_" disabled>No schools available. Add via Superior Admin.</SelectItem>}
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
                  <FormLabel htmlFor="form-committee">Committee <span className="text-destructive">*</span></FormLabel>
                  <Select onValueChange={field.onChange} value={field.value} defaultValue={field.value} disabled={isPending} >
                    <FormControl>
                      <SelectTrigger id="form-committee" aria-required="true">
                        <SelectValue placeholder="Select a committee" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {committees.map((committee) => (
                        <SelectItem key={committee} value={committee}> {committee} </SelectItem>
                      ))}
                       {committees.length === 0 && <SelectItem value="_NO_COMMITTEES_" disabled>No committees available. Add via Superior Admin.</SelectItem>}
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
                    <Input id="form-country" placeholder="e.g., United States" {...field} value={field.value ?? ''} disabled={isPending} />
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
                    <Input id="form-classGrade" placeholder="e.g., 10th Grade, Year 12" {...field} value={field.value ?? ''} disabled={isPending} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel htmlFor="form-email">Email (Optional)</FormLabel>
                  <FormControl>
                    <Input id="form-email" type="email" placeholder="participant@example.com" {...field} value={field.value ?? ''} disabled={isPending} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel htmlFor="form-phone">Phone (Optional)</FormLabel>
                  <FormControl>
                    <Input id="form-phone" type="tel" placeholder="e.g., +1 555-123-4567" {...field} value={field.value ?? ''} disabled={isPending} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="space-y-2 rounded-md border p-4">
              <FormLabel>Avatar</FormLabel>
              <div className="flex items-center gap-4">
                <Avatar className="h-20 w-20 border">
                  <AvatarImage src={imagePreview || undefined} alt="Avatar Preview" data-ai-hint="profile preview"/>
                  <AvatarFallback className="text-2xl">{fallbackAvatarText}</AvatarFallback>
                </Avatar>
                <div className="flex-grow space-y-3">
                  <FormField
                    control={form.control}
                    name="imageUrl"
                    render={({ field }) => (
                      <FormItem className="space-y-1">
                        <FormLabel htmlFor="form-imageUrl" className="text-xs text-muted-foreground flex items-center">
                          <LinkIcon className="mr-1.5 h-3.5 w-3.5"/> Image URL (Optional)
                        </FormLabel>
                        <FormControl>
                          <Input 
                            id="form-imageUrl" 
                            placeholder="https://example.com/image.png" 
                            {...field} 
                            value={field.value ?? ''} 
                            disabled={isPending}
                            onChange={(e) => {
                                field.onChange(e);
                                setImagePreview(e.target.value ? getGoogleDriveImageSrc(e.target.value) : null);
                            }}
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

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel htmlFor="form-notes">Notes (Optional)</FormLabel>
                  <FormControl>
                    <Textarea id="form-notes" placeholder="Any relevant notes about the participant..." {...field} value={field.value ?? ''} disabled={isPending} rows={3} />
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
                    <Textarea id="form-additionalDetails" placeholder="Other important information..." {...field} value={field.value ?? ''} disabled={isPending} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter className="pt-4">
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={isPending} onClick={handleDialogClose}> Cancel </Button>
              </DialogClose>
              <Button type="submit" disabled={isPending || (!form.formState.isDirty && !!participantToEdit)}>
                {isPending ? (participantToEdit ? 'Saving...' : 'Adding...') : (participantToEdit ? 'Save Changes' : 'Add Participant')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
