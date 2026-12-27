import * as z from 'zod';

export const participantFormSchema = z.object({
  id: z.string()
    .max(100, "ID must be 100 characters or less.")
    .regex(/^[a-zA-Z0-9_-]*$/, "ID can only contain letters, numbers, underscores, and hyphens, or be empty for auto-generation.")
    .optional()
    .default(''),
  name: z.string().min(2, 'Name must be at least 2 characters.').max(50, 'Name must be at most 50 characters.'),
  school: z.string().min(1, 'School is required.'),
  committee: z.string().min(1, 'Committee is required.'),
  country: z.string().max(100, 'Country must be at most 100 characters.').optional().default(''),
  classGrade: z.string().max(50, 'Class/Grade must be at most 50 characters.').optional().default(''),
  email: z.string().email({ message: "Please enter a valid email." }).optional().or(z.literal('')),
  phone: z.string().max(25, 'Phone number seems too long.').optional().or(z.literal('')),
  imageUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
  notes: z.string().max(1000, 'Notes must be at most 1000 characters.').optional().default(''),
  additionalDetails: z.string().max(1000, 'Details must be at most 1000 characters.').optional().default(''),
});

export const staffMemberFormSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.').max(50, 'Name must be at most 50 characters.'),
  role: z.string().min(2, 'Role is required.').max(50, 'Role must be at most 50 characters.'),
  department: z.string().max(50, 'Department must be at most 50 characters.').optional().default(''),
  team: z.string().optional().default(''),
  email: z.string().email({ message: "Please enter a valid email." }).optional().or(z.literal('')),
  phone: z.string().max(25, 'Phone number seems too long.').optional().or(z.literal('')),
  contactInfo: z.string().max(100, 'Other contact info must be at most 100 characters.').optional().default(''),
  imageUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
  notes: z.string().max(1000, 'Notes must be at most 1000 characters.').optional().default(''),
});

export const profileFormSchema = z.object({
  displayName: z.string().min(2, 'Name must be at least 2 characters.').max(50, 'Name must be at most 50 characters.'),
  imageUrl: z.string().url({ message: "Please enter a valid URL." }).optional().or(z.literal('')),
});

export const workspaceAccountSchema = z.object({
  email: z.string().trim().max(254).email({ message: 'Invalid email address.' }),
  displayName: z.string().trim().max(100).optional(),
  role: z.enum(['admin', 'session_manager', 'security']).default('admin'),
  defaultCommittee: z.string().optional(),
  permissions: z.object({
    canEditParticipants: z.boolean().default(false),
    canDeleteParticipants: z.boolean().default(false),
    canCreateStaff: z.boolean().default(false),
    canEditStaff: z.boolean().default(false),
    canDeleteStaff: z.boolean().default(false),
    canAccessAnalytics: z.boolean().default(false),
    canManageQRCodes: z.boolean().default(false),
    canReceiveNotifications: z.boolean().default(false),
    canAccessLogs: z.boolean().default(false),
    canExportData: z.boolean().default(false),
    canManageSessions: z.boolean().default(false),
    canViewSystemStatus: z.boolean().default(false),
  }).prefault({}),
}).refine(data => data.role !== 'session_manager' || Boolean(data.defaultCommittee?.trim()), {
  path: ['defaultCommittee'], message: 'Assign a committee to this session manager.',
});

export const addAdminSchema = workspaceAccountSchema.safeExtend({
  authUid: z.string().min(1, { message: 'Supabase user ID is required.' }),
});

export const initialStaffPasswordSchema = z.string()
  .min(12, 'Use at least 12 characters.')
  .max(72, 'Use at most 72 characters.')
  .refine(value => new TextEncoder().encode(value).length <= 72, 'Use a password that is at most 72 bytes.');

export const provisionStaffAccountSchema = workspaceAccountSchema.safeExtend({
  password: initialStaffPasswordSchema,
});
