'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import {
  Cloud,
  Download,
  HelpCircle,
  LayoutTemplate,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Shield,
  Trash2,
  Upload,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { getSystemCommittees } from '@/lib/actions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { UN_MEMBER_STATES } from '@/lib/session/countries';
import { exportCommitteeJson, parseCommitteeImport } from '@/lib/session/storage';
import { buildMembersFromTemplate, COMMITTEE_TEMPLATES } from '@/lib/session/templates';
import { CountryFlag } from './CountryFlag';
import { useMunSession } from './SessionContext';

export function CommitteeSetupClient() {
  const router = useRouter();
  const { toast } = useToast();
  const { loggedInUser, userAppRole, adminUser } = useAuth();
  const {
    state,
    hydrated,
    setCommitteeName,
    addMember,
    removeMember,
    toggleMemberFlag,
    replaceCommittee,
    clearMembers,
    loadFromHarmunCommittee,
  } = useMunSession();

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [customMemberName, setCustomMemberName] = React.useState('');
  const [templateDialogOpen, setTemplateDialogOpen] = React.useState(false);
  const [harmunDialogOpen, setHarmunDialogOpen] = React.useState(false);
  const [harmunCommittees, setHarmunCommittees] = React.useState<string[]>([]);
  const [harmunLoading, setHarmunLoading] = React.useState(false);
  const [nameDialogOpen, setNameDialogOpen] = React.useState(false);
  const [draftName, setDraftName] = React.useState(state.committeeName);

  const canLoadFromHarmun =
    Boolean(loggedInUser) &&
    (userAppRole === 'owner' || userAppRole === 'admin' || userAppRole === 'session_manager');
  const isLockedChairRoster = userAppRole === 'session_manager' && Boolean(state.linkedCommittee);

  const handleOpenHarmunDialog = async () => {
    if (!canLoadFromHarmun) {
      router.push('/auth/login?redirect=/session/setup');
      return;
    }
    if (userAppRole === 'session_manager' && adminUser?.defaultCommittee) {
      setHarmunLoading(true);
      try {
        await loadFromHarmunCommittee(adminUser.defaultCommittee);
        toast({
          title: 'Committee synced',
          description: `Loaded ${adminUser.defaultCommittee} from HARMUN Tracker.`,
        });
      } catch (err) {
        toast({
          title: 'Could not load committee',
          description: err instanceof Error ? err.message : undefined,
          variant: 'destructive',
        });
      } finally {
        setHarmunLoading(false);
      }
      return;
    }
    setHarmunDialogOpen(true);
    setHarmunLoading(true);
    try {
      const list = await getSystemCommittees();
      setHarmunCommittees(list);
    } catch (err) {
      toast({
        title: 'Could not load committees',
        description: err instanceof Error ? err.message : undefined,
        variant: 'destructive',
      });
    } finally {
      setHarmunLoading(false);
    }
  };

  const handleSelectHarmunCommittee = async (committee: string) => {
    setHarmunLoading(true);
    try {
      await loadFromHarmunCommittee(committee);
      setHarmunDialogOpen(false);
      toast({
        title: 'Committee synced',
        description: `Loaded ${committee} from HARMUN Tracker.`,
      });
    } catch (err) {
      toast({
        title: 'Could not sync committee',
        description: err instanceof Error ? err.message : undefined,
        variant: 'destructive',
      });
    } finally {
      setHarmunLoading(false);
    }
  };

  const selectedIds = React.useMemo(
    () => new Set(state.members.map((m) => m.id)),
    [state.members]
  );

  const availableCountries = React.useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return UN_MEMBER_STATES.filter((c) => {
      if (selectedIds.has(`country-${c.code}`)) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
    });
  }, [searchTerm, selectedIds]);

  const handleAddCustomMember = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = customMemberName.trim();
    if (!trimmed) return;
    const slug = trimmed.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const id = `custom-${slug || Date.now()}`;
    if (selectedIds.has(id)) {
      toast({ title: 'Already added', description: `${trimmed} is already in your committee.` });
      return;
    }
    addMember({ id, name: trimmed, isCustom: true, isObserver: false, hasVeto: false });
    setCustomMemberName('');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseCommitteeImport(text);
      if (parsed.members.length === 0) {
        toast({
          title: 'Empty committee file',
          description: 'No valid members were found in that file.',
          variant: 'destructive',
        });
        return;
      }
      replaceCommittee(parsed.committeeName, parsed.members, parsed.agenda);
      toast({
        title: 'Committee loaded',
        description: `Loaded ${parsed.committeeName} (${parsed.members.length} members).`,
      });
    } catch (error) {
      toast({
        title: 'Could not import file',
        description: error instanceof Error ? error.message : 'Please select a valid JSON committee file.',
        variant: 'destructive',
      });
    }
  };

  const handleSelectTemplate = (templateId: string) => {
    const template = COMMITTEE_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;
    const members = buildMembersFromTemplate(template);
    replaceCommittee(template.fullName, members);
    setTemplateDialogOpen(false);
    toast({
      title: 'Template loaded',
      description: `${template.shortName} (${members.length} members).`,
    });
  };

  const handleOpenNameDialog = () => {
    setDraftName(state.committeeName);
    setNameDialogOpen(true);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    setCommitteeName(draftName);
    setNameDialogOpen(false);
  };

  const handleStartSession = () => {
    if (state.members.length === 0) {
      toast({
        title: 'Add at least one member',
        description: 'Pick a template or add countries to your committee before starting.',
        variant: 'destructive',
      });
      return;
    }
    router.push('/session/live');
  };

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      {/* Left column: Load Committee + Set Up New Committee */}
      <div className="flex flex-col gap-5">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Load Committee
            </h1>
            <Popover>
              <PopoverTrigger asChild>
                <button
                  type="button"
                  className="inline-flex h-5 w-5 items-center justify-center rounded-full text-slate-400 transition-colors hover:text-[#0c4a63]"
                  aria-label="Help loading committees"
                >
                  <HelpCircle className="h-4 w-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-72 text-sm">
                Import a previously exported committee <code>.json</code> file or start instantly
                from one of 12 pre-built UN & regional committee templates.
              </PopoverContent>
            </Popover>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              disabled={isLockedChairRoster}
              onClick={() => fileInputRef.current?.click()}
              className="h-11 rounded-xl border-[#faa419] font-semibold text-[#c97e00] hover:bg-[#faa419]/10 hover:text-[#a86900] dark:border-[#faa419]/70 dark:text-[#fbbf24]"
            >
              <Upload className="mr-2 h-4 w-4" />
              From File
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={isLockedChairRoster}
              onClick={() => setTemplateDialogOpen(true)}
              className="h-11 rounded-xl border-[#faa419] font-semibold text-[#c97e00] hover:bg-[#faa419]/10 hover:text-[#a86900] dark:border-[#faa419]/70 dark:text-[#fbbf24]"
            >
              <LayoutTemplate className="mr-2 h-4 w-4" />
              From Template
            </Button>
          </div>
          {isLockedChairRoster && (
            <p className="mt-2 text-xs text-muted-foreground">
              Committee roster is locked to <strong>{state.linkedCommittee}</strong>. File import and templates are disabled for Chair accounts.
            </p>
          )}
          <Button
            type="button"
            variant="outline"
            onClick={handleOpenHarmunDialog}
            disabled={harmunLoading}
            className="mt-3 h-11 w-full rounded-xl border-[#0c4a63]/40 font-semibold text-[#0c4a63] hover:bg-[#0c4a63]/10 dark:border-[#259dbe]/50 dark:text-[#7ad1ea]"
          >
            {harmunLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Cloud className="mr-2 h-4 w-4" />
            )}
            {canLoadFromHarmun
              ? userAppRole === 'session_manager' && adminUser?.defaultCommittee
                ? `Sync ${adminUser.defaultCommittee} from HARMUN`
                : 'Load from HARMUN Committee'
              : 'Sign in to Sync HARMUN Committee'}
          </Button>
        </section>

        <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Set Up New Committee
          </h2>

          {/* Custom Members */}
          <div className="mb-5">
            <label
              htmlFor="custom-member-input"
              className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Custom Members
            </label>
            <form onSubmit={handleAddCustomMember} className="flex items-center gap-2.5">
              <CountryFlag name="Custom" isCustom size="md" />
              <Input
                id="custom-member-input"
                value={customMemberName}
                onChange={(e) => setCustomMemberName(e.target.value)}
                placeholder="Enter custom member"
                className="flex-1 rounded-none border-x-0 border-t-0 border-b border-slate-300 bg-transparent px-1 shadow-none focus-visible:border-[#0c4a63] focus-visible:ring-0 dark:border-slate-700"
              />
              <Button
                type="submit"
                size="icon"
                disabled={!customMemberName.trim()}
                aria-label="Add custom member"
                className="h-9 w-9 shrink-0 rounded-full bg-[#faa419] text-white hover:bg-[#e2910e] disabled:opacity-40"
              >
                <Plus className="h-5 w-5" />
              </Button>
            </form>
          </div>

          {/* UN Member States */}
          <div className="flex flex-col">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                UN Member States
              </span>
              <span className="text-xs text-slate-400">
                {availableCountries.length} available
              </span>
            </div>

            <div className="relative mb-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search"
                className="h-10 rounded-xl border-0 bg-slate-100 pl-9 focus-visible:ring-2 focus-visible:ring-[#259dbe] dark:bg-slate-800"
              />
            </div>

            <ScrollArea className="h-[420px] pr-2">
              {availableCountries.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  {searchTerm
                    ? 'No matching countries found.'
                    : 'All UN member states have been added.'}
                </div>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {availableCountries.map((country) => (
                    <li key={country.code}>
                      <button
                        type="button"
                        onClick={() =>
                          addMember({
                            id: `country-${country.code}`,
                            name: country.name,
                            code: country.code,
                            isCustom: false,
                            isObserver: Boolean(country.defaultObserver),
                            hasVeto: false,
                          })
                        }
                        className="flex w-full items-center gap-3 px-1.5 py-2.5 text-left transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <CountryFlag name={country.name} code={country.code} size="md" />
                        <span className="flex-1 truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                          {country.name}
                        </span>
                        {country.defaultObserver && (
                          <Badge variant="secondary" className="text-[10px]">
                            Observer
                          </Badge>
                        )}
                        <Plus className="h-4 w-4 shrink-0 text-slate-400" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </ScrollArea>
          </div>
        </section>
      </div>

      {/* Right column: Your Committee */}
      <section className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm lg:sticky lg:top-20 lg:h-[calc(100dvh-6.5rem)] dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-1 flex items-start justify-between gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-2.5">
            <h2 className="truncate text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {hydrated ? state.committeeName : 'Your Committee'}
            </h2>
            {!isLockedChairRoster && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleOpenNameDialog}
                aria-label="Edit committee name"
                className="h-8 shrink-0 rounded-lg border-[#faa419] px-3 text-[#c97e00] hover:bg-[#faa419]/10 hover:text-[#a86900] dark:border-[#faa419]/70 dark:text-[#fbbf24]"
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
          {state.members.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => {
                exportCommitteeJson(state);
                toast({ title: 'Committee exported', description: `${state.committeeName}.json` });
              }}
              aria-label="Export committee JSON"
              className="h-8 w-8 shrink-0 text-slate-500"
            >
              <Download className="h-4 w-4" />
            </Button>
          )}
        </div>

        <p className="mb-3 text-sm text-slate-500 dark:text-slate-400">
          {state.members.length} {state.members.length === 1 ? 'Country' : 'Countries'}
        </p>

        <div className="min-h-0 flex-1 border-t border-slate-100 dark:border-slate-800">
          <ScrollArea className="h-full max-h-[480px] pr-2 lg:max-h-none">
            {state.members.length === 0 ? (
              <div className="flex h-64 flex-col items-center justify-center px-6 text-center text-sm text-slate-400">
                <p className="font-medium text-slate-500 dark:text-slate-400">
                  No members selected yet
                </p>
                <p className="mt-1">
                  Add UN member states, enter custom delegates, or load a committee template.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 py-1 dark:divide-slate-800">
                {state.members.map((member) => (
                  <li
                    key={member.id}
                    className="flex items-center gap-3 px-1.5 py-2.5"
                  >
                    <CountryFlag
                      name={member.name}
                      code={member.code}
                      isCustom={member.isCustom}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-800 dark:text-slate-200">
                        {member.name}
                      </p>
                      {(member.isObserver || member.hasVeto) && (
                        <div className="mt-0.5 flex flex-wrap gap-1">
                          {member.isObserver && (
                            <Badge variant="secondary" className="gap-1 text-[10px]">
                              <UserCheck className="h-2.5 w-2.5" />
                              Observer
                            </Badge>
                          )}
                          {member.hasVeto && (
                            <Badge className="gap-1 bg-[#0c4a63] text-[10px] text-white hover:bg-[#0c4a63]">
                              <Shield className="h-2.5 w-2.5" />
                              Veto
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 shrink-0 text-slate-500"
                          aria-label={`Options for ${member.name}`}
                        >
                          <MoreHorizontal className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuCheckboxItem
                          checked={Boolean(member.isObserver)}
                          onCheckedChange={() => toggleMemberFlag(member.id, 'isObserver')}
                        >
                          Observer
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuCheckboxItem
                          checked={Boolean(member.hasVeto)}
                          onCheckedChange={() => toggleMemberFlag(member.id, 'hasVeto')}
                        >
                          Veto Power
                        </DropdownMenuCheckboxItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => removeMember(member.id)}
                          className="text-destructive focus:text-destructive"
                        >
                          <Trash2 className="mr-2 h-4 w-4" />
                          Remove
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </li>
                ))}
              </ul>
            )}
          </ScrollArea>
        </div>

        <div className="mt-4 flex flex-col items-center gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
          {!isLockedChairRoster && (
            <Button
              type="button"
              variant="ghost"
              disabled={state.members.length === 0}
              onClick={clearMembers}
              className="text-sm font-medium text-[#0c4a63] hover:text-[#09394d] dark:text-[#7ad1ea]"
            >
              Clear Selection
            </Button>
          )}
          <Button
            type="button"
            size="lg"
            onClick={handleStartSession}
            className="h-12 w-full rounded-xl bg-[#0c4a63] text-base font-semibold text-white shadow-sm hover:bg-[#09394d]"
          >
            Start Session
          </Button>
        </div>
      </section>

      {/* Template Picker Dialog */}
      <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Select Committee Template</DialogTitle>
            <DialogDescription>
              Choose a preset to populate your committee roster instantly.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh] pr-3">
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {COMMITTEE_TEMPLATES.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  onClick={() => handleSelectTemplate(template.id)}
                  className="flex flex-col rounded-xl border border-slate-200 bg-white p-3.5 text-left transition-all hover:border-[#0c4a63] hover:shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:hover:border-[#259dbe]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      {template.shortName}
                    </span>
                    <Badge variant="secondary" className="shrink-0 tabular-nums">
                      {template.countryCodes.length}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {template.description}
                  </p>
                </button>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* HARMUN Committee Picker Dialog */}
      <Dialog open={harmunDialogOpen} onOpenChange={setHarmunDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Load from HARMUN Tracker</DialogTitle>
            <DialogDescription>
              Pick a committee to pull its live delegate roster and sync roll call with attendance.
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[55vh] pr-2">
            {harmunLoading ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="h-6 w-6 animate-spin text-[#0c4a63]" />
              </div>
            ) : harmunCommittees.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                No committees found in HARMUN Tracker.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {harmunCommittees.map((committee) => (
                  <Button
                    key={committee}
                    type="button"
                    variant="outline"
                    className="h-11 justify-between rounded-xl px-4 text-left font-medium"
                    onClick={() => void handleSelectHarmunCommittee(committee)}
                  >
                    <span className="truncate">{committee}</span>
                    <Cloud className="h-4 w-4 shrink-0 text-[#0c4a63] dark:text-[#7ad1ea]" />
                  </Button>
                ))}
              </div>
            )}
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Edit Committee Name Dialog */}
      <Dialog open={nameDialogOpen} onOpenChange={setNameDialogOpen}>
        <DialogContent className="max-w-sm">
          <form onSubmit={handleSaveName}>
            <DialogHeader>
              <DialogTitle>Set Committee Name</DialogTitle>
              <DialogDescription>
                This title appears on the live session screen and in exported files.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Input
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Committee Name"
                autoFocus
              />
            </div>
            <DialogFooter className="gap-2 sm:gap-0">
              <Button type="button" variant="outline" onClick={() => setNameDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="bg-[#0c4a63] text-white hover:bg-[#09394d]">
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
