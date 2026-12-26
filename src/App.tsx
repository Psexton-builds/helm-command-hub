import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Bot,
  Download,
  FileText,
  KanbanSquare,
  Menu,
  Network,
  Plus,
  Settings,
  ShieldCheck,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import {
  PRIORITY_LABELS,
  PRIORITY_TEXT_COLORS,
  STATUS_LABELS,
  STATUS_TEXT_COLORS,
  targetAIToProvider,
} from './lib/assets';
import type { AgentInput, ProjectInput, RoleInput, TaskInput, TemplateInput } from './lib/dataService';
import {
  exportDevLogMarkdown,
  exportWorkspaceJson,
  loadWorkspace,
  parseImportedWorkspaceJson,
  saveWorkspace,
} from './lib/localStore';
import {
  createPresetRoles,
  createPresetTemplates,
  createStarterWorkspace,
} from './lib/seedData';
import { clampCapacity, clampText, generateSafeId, LIMITS, sanitizeSpecialties } from './lib/validation';
import { StarterSetup } from './components/StarterSetup';
import { CommandConsole } from './components/CommandConsole';
import { HierarchyChart } from './components/HierarchyChart';
import { TaskBoard } from './components/TaskBoard';
import { RoleLibrary } from './components/RoleLibrary';
import { TemplateLibrary } from './components/TemplateLibrary';
import { AgentRoster } from './components/AgentRoster';
import { ActivityLog } from './components/ActivityLog';
import { TaskDrawer } from './components/TaskDrawer';
import { AgentDrawer } from './components/AgentDrawer';
import { AgentModal } from './components/AgentModal';
import { TaskModal } from './components/TaskModal';
import { ProjectModal } from './components/ProjectModal';
import { RouterStatusModal } from './components/RouterStatusModal';
import type {
  ActiveView,
  AgentDoc,
  CommandLogDoc,
  HelmWorkspaceData,
  ProjectDoc,
  PromptTemplate,
  SpecialistRole,
  TargetAI,
  TaskComparison,
  TaskDoc,
  TaskPriority,
  TaskStatus,
} from './types';

const VIEW_LABELS: Record<ActiveView, string> = {
  command: 'Command Center',
  board: 'Task Board',
  roles: 'Specialist Roles',
  templates: 'Prompt Templates',
  roster: 'AI Tool Roster',
  history: 'DEV_LOG',
};

const NAV_ITEMS: { id: ActiveView; label: string; icon: typeof Network }[] = [
  { id: 'command', label: 'Command Center', icon: Network },
  { id: 'board', label: 'Task Board', icon: KanbanSquare },
  { id: 'roles', label: 'Specialist Roles', icon: UserCheck },
  { id: 'templates', label: 'Prompt Templates', icon: FileText },
  { id: 'roster', label: 'AI Tools & Quotas', icon: Bot },
  { id: 'history', label: 'DEV_LOG', icon: Activity },
];

export default function App() {
  const [workspace, setWorkspace] = useState<HelmWorkspaceData>(() => loadWorkspace());
  const [activeProjectId, setActiveProjectId] = useState<string>(
    () => loadWorkspace().projects[0]?.id || '',
  );
  const [activeView, setActiveView] = useState<ActiveView>('command');
  const [boardAgentFilter, setBoardAgentFilter] = useState<string>('all');
  const [templateInitialRoleId, setTemplateInitialRoleId] = useState<string>('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [routerModalOpen, setRouterModalOpen] = useState(false);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [selectedTaskTab, setSelectedTaskTab] = useState<'brief' | 'compare'>('brief');
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [agentModalState, setAgentModalState] = useState<{ open: boolean; editing: AgentDoc | null }>({
    open: false,
    editing: null,
  });
  const [taskModalState, setTaskModalState] = useState<{ open: boolean; defaultAgentId: string }>({
    open: false,
    defaultAgentId: '',
  });
  const [projectModalState, setProjectModalState] = useState<{
    open: boolean;
    editing: ProjectDoc | null;
  }>({ open: false, editing: null });

  const [toastMessage, setToastMessage] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    saveWorkspace(workspace);
  }, [workspace]);

  useEffect(() => {
    if (workspace.projects.length === 0) {
      if (activeProjectId) setActiveProjectId('');
      return;
    }
    if (!activeProjectId || !workspace.projects.some((p) => p.id === activeProjectId)) {
      setActiveProjectId(workspace.projects[0].id);
    }
  }, [workspace.projects, activeProjectId]);

  const showToast = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setToastMessage({ text, tone });
    window.setTimeout(() => setToastMessage(null), 4000);
  };

  const activeProject = useMemo(
    () => workspace.projects.find((p) => p.id === activeProjectId) || null,
    [workspace.projects, activeProjectId],
  );

  const projectAgents = useMemo(
    () => workspace.agents.filter((a) => a.projectId === activeProjectId),
    [workspace.agents, activeProjectId],
  );

  const projectTasks = useMemo(
    () => workspace.tasks.filter((t) => t.projectId === activeProjectId),
    [workspace.tasks, activeProjectId],
  );

  const projectLogs = useMemo(
    () =>
      [...workspace.logs]
        .filter((l) => l.projectId === activeProjectId)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')),
    [workspace.logs, activeProjectId],
  );

  const agentMap = useMemo(() => new Map(projectAgents.map((a) => [a.id, a])), [projectAgents]);

  const selectedTask = useMemo(
    () => (selectedTaskId ? projectTasks.find((t) => t.id === selectedTaskId) || null : null),
    [projectTasks, selectedTaskId],
  );

  const selectedAgent = useMemo(
    () => (selectedAgentId ? projectAgents.find((a) => a.id === selectedAgentId) || null : null),
    [projectAgents, selectedAgentId],
  );

  const appendLog = (entry: Omit<CommandLogDoc, 'id' | 'createdAt'>) => {
    const newLog: CommandLogDoc = {
      ...entry,
      id: generateSafeId('log'),
      createdAt: new Date().toISOString(),
    };
    setWorkspace((prev) => ({ ...prev, logs: [newLog, ...prev.logs] }));
  };

  // --- Project CRUD ---
  const handleLoadStarter = () => {
    const starter = createStarterWorkspace();
    setWorkspace(starter);
    setActiveProjectId(starter.projects[0]?.id || '');
    setActiveView('command');
    showToast('Starter workspace loaded locally.');
  };

  const handleSaveProject = (input: ProjectInput) => {
    const now = new Date().toISOString();
    if (projectModalState.editing) {
      const pid = projectModalState.editing.id;
      setWorkspace((prev) => ({
        ...prev,
        projects: prev.projects.map((p) =>
          p.id === pid
            ? {
                ...p,
                name: clampText(input.name, LIMITS.projectNameMax),
                goal: clampText(input.goal || '', LIMITS.projectGoalMax),
                stack: clampText(input.stack || '', LIMITS.projectStackMax),
                constraints: clampText(input.constraints || '', LIMITS.projectConstraintsMax),
                defaultOutputFormat: clampText(
                  input.defaultOutputFormat || '',
                  LIMITS.projectOutputFormatMax,
                ),
                status: input.status ?? p.status,
                updatedAt: now,
              }
            : p,
        ),
      }));
      showToast('Project settings saved.');
    } else {
      const id = generateSafeId('proj');
      const newProject: ProjectDoc = {
        id,
        name: clampText(input.name, LIMITS.projectNameMax),
        goal: clampText(input.goal || '', LIMITS.projectGoalMax),
        stack: clampText(input.stack || '', LIMITS.projectStackMax),
        constraints: clampText(input.constraints || '', LIMITS.projectConstraintsMax),
        defaultOutputFormat: clampText(
          input.defaultOutputFormat || 'Ranked bullet list + concrete next step.',
          LIMITS.projectOutputFormatMax,
        ),
        status: input.status ?? 'active',
        createdAt: now,
        updatedAt: now,
      };
      setWorkspace((prev) => ({ ...prev, projects: [newProject, ...prev.projects] }));
      setActiveProjectId(id);
      setActiveView('command');
      showToast(`Created project "${newProject.name}".`);
    }
  };

  const handleDeleteProject = () => {
    if (!projectModalState.editing) return;
    const pid = projectModalState.editing.id;
    setWorkspace((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== pid),
      agents: prev.agents.filter((a) => a.projectId !== pid),
      tasks: prev.tasks.filter((t) => t.projectId !== pid),
      logs: prev.logs.filter((l) => l.projectId !== pid),
    }));
    setActiveProjectId('');
    showToast('Project removed.');
  };

  // --- Agent / Tool CRUD ---
  const handleSaveAgent = (input: AgentInput) => {
    if (!activeProject) return;
    const now = new Date().toISOString();
    if (agentModalState.editing) {
      const aid = agentModalState.editing.id;
      setWorkspace((prev) => ({
        ...prev,
        agents: prev.agents.map((a) =>
          a.id === aid
            ? {
                ...a,
                name: clampText(input.name, LIMITS.agentNameMax),
                provider: input.provider,
                role: clampText(input.role, LIMITS.agentRoleMax),
                tier: input.tier,
                specialties: sanitizeSpecialties(input.specialties),
                status: input.status,
                maxConcurrentTasks: clampCapacity(input.maxConcurrentTasks),
                instructions: clampText(input.instructions, LIMITS.agentInstructionsMax),
                webhookUrl: input.webhookUrl || '',
                avatarKey: input.avatarKey,
                cooldownUntil: input.cooldownUntil || '',
                quotaNote: clampText(input.quotaNote || '', LIMITS.quotaNoteMax),
                updatedAt: now,
              }
            : a,
        ),
      }));
      showToast('AI tool updated.');
    } else {
      const newAgent: AgentDoc = {
        id: generateSafeId('agt'),
        projectId: activeProject.id,
        name: clampText(input.name, LIMITS.agentNameMax),
        provider: input.provider,
        role: clampText(input.role, LIMITS.agentRoleMax),
        tier: input.tier,
        specialties: sanitizeSpecialties(input.specialties),
        status: input.status,
        maxConcurrentTasks: clampCapacity(input.maxConcurrentTasks),
        instructions: clampText(input.instructions, LIMITS.agentInstructionsMax),
        webhookUrl: input.webhookUrl || '',
        avatarKey: input.avatarKey,
        cooldownUntil: input.cooldownUntil || '',
        quotaNote: clampText(input.quotaNote || '', LIMITS.quotaNoteMax),
        createdAt: now,
        updatedAt: now,
      };
      setWorkspace((prev) => ({ ...prev, agents: [...prev.agents, newAgent] }));
      showToast(`Added ${newAgent.name} to roster.`);
    }
  };

  const handleToggleAgentStatus = (agent: AgentDoc) => {
    const nextStatus = agent.status === 'active' ? 'paused' : 'active';
    setWorkspace((prev) => ({
      ...prev,
      agents: prev.agents.map((a) =>
        a.id === agent.id ? { ...a, status: nextStatus, updatedAt: new Date().toISOString() } : a,
      ),
    }));
  };

  const handleSetCooldown = (agentId: string, cooldownUntil: string) => {
    setWorkspace((prev) => ({
      ...prev,
      agents: prev.agents.map((a) =>
        a.id === agentId ? { ...a, cooldownUntil, updatedAt: new Date().toISOString() } : a,
      ),
    }));
    showToast(cooldownUntil ? 'Cooldown timer set (+24h).' : 'Cooldown cleared.');
  };

  const handleDeleteAgent = (agent: AgentDoc) => {
    setWorkspace((prev) => ({
      ...prev,
      agents: prev.agents.filter((a) => a.id !== agent.id),
    }));
    if (selectedAgentId === agent.id) setSelectedAgentId(null);
  };

  // --- Task CRUD ---
  const findAgentIdForTarget = (targetAI: TargetAI): string => {
    const provider = targetAIToProvider(targetAI);
    return (
      projectAgents.find((a) => a.name.toLowerCase() === targetAI.toLowerCase())?.id ||
      projectAgents.find((a) => a.provider === provider)?.id ||
      ''
    );
  };

  const handleCreateTask = (input: TaskInput): string => {
    if (!activeProject) return '';
    const now = new Date().toISOString();
    const id = generateSafeId('tsk');
    const newTask: TaskDoc = {
      id,
      projectId: activeProject.id,
      assignedAgentId: input.assignedAgentId || '',
      createdByAgent: clampText(input.createdByAgent || 'User', LIMITS.taskCreatedByMax),
      title: clampText(input.title, LIMITS.taskTitleMax),
      description: clampText(input.description || '', LIMITS.taskDescriptionMax),
      priority: input.priority,
      status: input.status,
      handoffPrompt: clampText(input.handoffPrompt || '', LIMITS.taskHandoffMax),
      outputSummary: clampText(input.outputSummary || '', LIMITS.taskOutputMax),
      dependsOnTaskId: input.dependsOnTaskId || '',
      createdAt: now,
      updatedAt: now,
    };
    setWorkspace((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    return id;
  };

  const handleCreateTaskFromCommand = (params: {
    title: string;
    description: string;
    handoffPrompt: string;
    targetAI: TargetAI;
    roleName: string;
  }) => {
    if (!activeProject) return;
    const agentId = findAgentIdForTarget(params.targetAI);
    handleCreateTask({
      assignedAgentId: agentId,
      createdByAgent: params.roleName ? `Console (${params.roleName})` : 'Console',
      title: params.title,
      description: params.description,
      priority: 'medium',
      status: 'queued',
      handoffPrompt: params.handoffPrompt,
    });
    appendLog({
      projectId: activeProject.id,
      entryType: 'command',
      commandText: params.title,
      summary: `Prepared 1-turn handoff brief for ${params.targetAI} using role "${params.roleName}".`,
      modelUsed: params.targetAI,
      createdTasksCount: 1,
      reassignedTasksCount: 0,
      taskTitle: params.title,
    });
  };

  const handleMoveStatus = (task: TaskDoc, nextStatus: TaskStatus) => {
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === task.id ? { ...t, status: nextStatus, updatedAt: new Date().toISOString() } : t,
      ),
    }));
  };

  const handleSaveTaskFull = (
    taskId: string,
    updates: {
      assignedAgentId: string;
      title: string;
      description: string;
      priority: TaskPriority;
      status: TaskStatus;
      handoffPrompt: string;
      outputSummary: string;
      dependsOnTaskId: string;
    },
  ) => {
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              assignedAgentId: updates.assignedAgentId,
              title: clampText(updates.title, LIMITS.taskTitleMax) || t.title,
              description: clampText(updates.description, LIMITS.taskDescriptionMax),
              priority: updates.priority,
              status: updates.status,
              handoffPrompt: clampText(updates.handoffPrompt, LIMITS.taskHandoffMax),
              outputSummary: clampText(updates.outputSummary, LIMITS.taskOutputMax),
              dependsOnTaskId: updates.dependsOnTaskId,
              updatedAt: new Date().toISOString(),
            }
          : t,
      ),
    }));
  };

  const handleSaveComparison = (
    taskId: string,
    comparison: TaskComparison,
    appendToDevlog: boolean,
  ) => {
    const task = workspace.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const winnerLabel =
      comparison.winner === 'merged'
        ? 'Merged / Hybrid'
        : comparison.entries.find((e) => e.id === comparison.winner)?.toolName ||
          comparison.winner ||
          'Unselected';

    setWorkspace((prev) => {
      const updatedTasks = prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              comparison,
              outputSummary:
                comparison.verdict.trim() ||
                t.outputSummary ||
                `Comparison verdict: ${winnerLabel}`,
              updatedAt: new Date().toISOString(),
            }
          : t,
      );
      if (!appendToDevlog) {
        return { ...prev, tasks: updatedTasks };
      }
      const toolList = comparison.entries.map((e) => e.toolName).join(' vs ');
      const logEntry: CommandLogDoc = {
        id: generateSafeId('log'),
        projectId: task.projectId,
        entryType: 'compare',
        commandText: `Compared ${toolList}`,
        summary: `Winner: ${winnerLabel}.${comparison.verdict ? ` ${comparison.verdict}` : ''}`,
        modelUsed: toolList,
        createdTasksCount: 0,
        reassignedTasksCount: 1,
        taskTitle: task.title,
        createdAt: new Date().toISOString(),
      };
      return { ...prev, tasks: updatedTasks, logs: [logEntry, ...prev.logs] };
    });
  };

  const handleDeleteTask = (taskId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    setSelectedTaskId(null);
  };

  const handleDuplicateTask = (task: TaskDoc) => {
    const nextId = handleCreateTask({
      assignedAgentId: task.assignedAgentId,
      createdByAgent: 'User',
      title: `Follow-up: ${task.title}`.slice(0, LIMITS.taskTitleMax),
      description: task.description,
      priority: task.priority,
      status: 'queued',
      handoffPrompt: task.handoffPrompt,
      dependsOnTaskId: task.id,
    });
    if (nextId) {
      setSelectedTaskId(nextId);
      setSelectedTaskTab('brief');
    }
  };

  // --- Specialist Roles CRUD ---
  const handleCreateRole = (input: RoleInput) => {
    const now = new Date().toISOString();
    const newRole: SpecialistRole = {
      id: generateSafeId('role'),
      name: clampText(input.name, LIMITS.roleNameMax),
      description: clampText(input.description, LIMITS.roleDescMax),
      instructions: clampText(input.instructions, LIMITS.roleInstructionsMax),
      defaultTargetAI: input.defaultTargetAI,
      tags: input.tags,
      createdAt: now,
      updatedAt: now,
    };
    setWorkspace((prev) => ({ ...prev, roles: [newRole, ...prev.roles] }));
    showToast(`Saved role "${newRole.name}".`);
  };

  const handleUpdateRole = (roleId: string, input: RoleInput) => {
    setWorkspace((prev) => ({
      ...prev,
      roles: prev.roles.map((r) =>
        r.id === roleId
          ? {
              ...r,
              name: clampText(input.name, LIMITS.roleNameMax),
              description: clampText(input.description, LIMITS.roleDescMax),
              instructions: clampText(input.instructions, LIMITS.roleInstructionsMax),
              defaultTargetAI: input.defaultTargetAI,
              tags: input.tags,
              updatedAt: new Date().toISOString(),
            }
          : r,
      ),
    }));
    showToast('Role updated.');
  };

  const handleDeleteRole = (roleId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      roles: prev.roles.filter((r) => r.id !== roleId),
    }));
  };

  const handleResetRolePresets = () => {
    const presets = createPresetRoles();
    setWorkspace((prev) => {
      const customRoles = prev.roles.filter((r) => !r.isPreset);
      return { ...prev, roles: [...presets, ...customRoles] };
    });
    showToast('Preset specialist roles restored.');
  };

  // --- Prompt Templates CRUD ---
  const handleCreateTemplate = (input: TemplateInput) => {
    const now = new Date().toISOString();
    const newTpl: PromptTemplate = {
      id: generateSafeId('tpl'),
      name: clampText(input.name, LIMITS.templateNameMax),
      category: clampText(input.category, LIMITS.templateCategoryMax),
      description: clampText(input.description, LIMITS.templateDescMax),
      targetAI: input.targetAI,
      roleId: input.roleId,
      body: clampText(input.body, LIMITS.templateBodyMax),
      createdAt: now,
      updatedAt: now,
    };
    setWorkspace((prev) => ({ ...prev, templates: [newTpl, ...prev.templates] }));
    showToast(`Saved template "${newTpl.name}".`);
  };

  const handleUpdateTemplate = (templateId: string, input: TemplateInput) => {
    setWorkspace((prev) => ({
      ...prev,
      templates: prev.templates.map((t) =>
        t.id === templateId
          ? {
              ...t,
              name: clampText(input.name, LIMITS.templateNameMax),
              category: clampText(input.category, LIMITS.templateCategoryMax),
              description: clampText(input.description, LIMITS.templateDescMax),
              targetAI: input.targetAI,
              roleId: input.roleId,
              body: clampText(input.body, LIMITS.templateBodyMax),
              updatedAt: new Date().toISOString(),
            }
          : t,
      ),
    }));
    showToast('Template updated.');
  };

  const handleDeleteTemplate = (templateId: string) => {
    setWorkspace((prev) => ({
      ...prev,
      templates: prev.templates.filter((t) => t.id !== templateId),
    }));
  };

  const handleResetTemplatePresets = () => {
    const presets = createPresetTemplates();
    setWorkspace((prev) => {
      const custom = prev.templates.filter((t) => !t.isPreset);
      return { ...prev, templates: [...presets, ...custom] };
    });
    showToast('Preset templates restored.');
  };

  // --- Backup Import / Export ---
  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const imported = parseImportedWorkspaceJson(text);
      setWorkspace(imported);
      setActiveProjectId(imported.projects[0]?.id || '');
      showToast('Backup imported successfully.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to import JSON backup.', 'err');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportDevLog = () => {
    if (!activeProject) return;
    exportDevLogMarkdown({
      project: activeProject,
      agents: projectAgents,
      tasks: projectTasks,
      logs: projectLogs,
    });
    showToast('Exported DEV_LOG.md.');
  };

  const activeAgentCount = projectAgents.filter((a) => a.status === 'active').length;
  const inProgressCount = projectTasks.filter((t) => t.status === 'in_progress').length;
  const reviewCount = projectTasks.filter((t) => t.status === 'needs_review').length;
  const completedCount = projectTasks.filter((t) => t.status === 'completed').length;
  const activeFocusTasks = projectTasks.filter((t) => t.status !== 'completed').slice(0, 6);

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="px-5 py-4 flex items-center justify-between border-b border-slate-200">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-[#0b5d5d] flex items-center justify-center shrink-0">
            <img src="/favicon.svg" alt="" className="w-7 h-7 rounded-lg" />
          </div>
          <div className="min-w-0">
            <span className="font-display text-base font-bold tracking-tight text-slate-900 block leading-none">
              Helm
            </span>
            <span className="text-[10px] font-mono text-[#0b5d5d] tracking-wide">
              v0.4.0 local+cloud
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Project Switcher */}
      <div className="px-4 py-3.5 border-b border-slate-200 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-slate-500">Active Project</span>
          <button
            type="button"
            onClick={() => setProjectModalState({ open: true, editing: null })}
            className="text-xs font-medium text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer whitespace-nowrap"
          >
            + New
          </button>
        </div>
        {workspace.projects.length > 0 && (
          <div className="flex items-center gap-1.5">
            <select
              value={activeProjectId}
              onChange={(e) => {
                setActiveProjectId(e.target.value);
                setBoardAgentFilter('all');
              }}
              aria-label="Select project"
              className="flex-1 min-w-0 px-2.5 py-2 text-xs sm:text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus-helm cursor-pointer truncate"
            >
              {workspace.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            {activeProject && (
              <button
                type="button"
                onClick={() => setProjectModalState({ open: true, editing: activeProject })}
                aria-label="Project settings"
                title="Project settings & template defaults"
                className="p-2 text-slate-500 hover:text-slate-900 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 cursor-pointer shrink-0"
              >
                <Settings className="w-4 h-4" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Primary Nav */}
      <nav aria-label="Workspace navigation" className="flex-1 px-3 py-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveView(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2 text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#0b5d5d] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Local Data Backup Footer */}
      <div className="px-4 py-3.5 border-t border-slate-200 space-y-2 bg-slate-50/70">
        <p className="text-[11px] font-medium text-slate-500">
          Stored locally in browser
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => {
              exportWorkspaceJson(workspace);
              showToast('JSON backup downloaded.');
            }}
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3 h-3" aria-hidden="true" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 text-[11px] font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-100 cursor-pointer whitespace-nowrap"
          >
            <Upload className="w-3 h-3" aria-hidden="true" />
            Import JSON
          </button>
        </div>
        {activeProject && (
          <button
            type="button"
            onClick={handleExportDevLog}
            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-[#0b5d5d] bg-[#edf6f6] border border-[#b8d8d8] rounded-md hover:bg-[#dff0f0] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3 h-3" aria-hidden="true" />
            Download DEV_LOG.md
          </button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          onChange={(e) => void handleImportFile(e)}
          className="hidden"
          aria-label="Import Helm JSON backup"
        />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-20">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-64 max-w-[84vw] bg-white border-r border-slate-200 h-full z-50">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-3.5 sm:px-8 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-1.5 text-slate-600 hover:text-slate-900 rounded-lg cursor-pointer shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm min-w-0">
              <span className="text-slate-600 font-medium truncate max-w-[115px] sm:max-w-[220px]">
                {activeProject ? activeProject.name : 'Setup'}
              </span>
              <span className="text-slate-300 shrink-0" aria-hidden="true">
                /
              </span>
              <span className="font-display font-semibold text-slate-900 truncate">
                {VIEW_LABELS[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setRouterModalOpen(true)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#0b5d5d] bg-[#edf6f6] border border-[#b8d8d8] rounded-lg hover:bg-[#dff0f0] cursor-pointer whitespace-nowrap shrink-0"
              title="AI Router settings (Free-First default)"
            >
              <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Free-First</span>
            </button>
          {activeProject && activeProject.status !== 'archived' && (
            <button
              type="button"
              onClick={() => {
                if (activeView === 'roster') {
                  setAgentModalState({ open: true, editing: null });
                } else {
                  setTaskModalState({ open: true, defaultAgentId: '' });
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 sm:py-2 text-xs font-semibold rounded-lg btn-helm cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {activeView === 'roster' ? 'Add Tool' : 'New Task'}
              </span>
              <span className="sm:hidden">New</span>
            </button>
          )}
          </div>
        </header>

        <main className="flex-1 px-3.5 sm:px-8 py-5 sm:py-7 max-w-6xl w-full mx-auto space-y-6">
          {toastMessage && (
            <div
              role="status"
              className={`px-4 py-2.5 text-xs sm:text-sm rounded-lg border flex items-center justify-between gap-2 ${
                toastMessage.tone === 'err'
                  ? 'text-red-800 bg-red-50 border-red-200'
                  : 'text-emerald-800 bg-emerald-50 border-emerald-200'
              }`}
            >
              <span>{toastMessage.text}</span>
              <button
                type="button"
                onClick={() => setToastMessage(null)}
                aria-label="Dismiss notification"
                className="cursor-pointer opacity-70 hover:opacity-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {!activeProject ? (
            <StarterSetup
              onLoadStarter={handleLoadStarter}
              onCreateBlank={() => setProjectModalState({ open: true, editing: null })}
            />
          ) : (
            <>
              {activeView === 'command' && (
                <div className="space-y-6">
                  {/* Project KPI Summary Strip */}
                  <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="min-w-0">
                      <h1 className="font-display text-lg sm:text-xl font-bold text-slate-900">
                        {activeProject.name}
                      </h1>
                      <p className="text-xs sm:text-sm text-slate-600 mt-1 line-clamp-2">
                        {activeProject.goal}
                      </p>
                      {activeProject.stack && (
                        <p className="text-[11px] font-mono text-[#0b5d5d] mt-1.5 truncate">
                          Stack: {activeProject.stack}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-4 gap-3 sm:gap-5 shrink-0 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-100">
                      <div>
                        <p className="text-[11px] text-slate-500">Tools</p>
                        <p className="font-mono tabular-nums text-base font-bold text-slate-900">
                          {activeAgentCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Active</p>
                        <p className="font-mono tabular-nums text-base font-bold text-[#0b5d5d]">
                          {inProgressCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Review</p>
                        <p className="font-mono tabular-nums text-base font-bold text-amber-700">
                          {reviewCount}
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-500">Done</p>
                        <p className="font-mono tabular-nums text-base font-bold text-emerald-700">
                          {completedCount}
                        </p>
                      </div>
                    </div>
                  </div>

                  <CommandConsole
                    project={activeProject}
                    agents={projectAgents}
                    roles={workspace.roles}
                    templates={workspace.templates}
                    onCreateTaskFromCommand={handleCreateTaskFromCommand}
                    onOpenTemplates={() => setActiveView('templates')}
                  />

                  <HierarchyChart
                    agents={projectAgents}
                    tasks={projectTasks}
                    onSelectAgent={(a) => setSelectedAgentId(a.id)}
                    onAddAgent={() => setAgentModalState({ open: true, editing: null })}
                  />

                  {/* Active Focus Queue */}
                  <section className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-display text-base font-semibold text-slate-900">
                        Active Focus Tasks
                      </h2>
                      <button
                        type="button"
                        onClick={() => setActiveView('board')}
                        className="text-xs font-medium text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer whitespace-nowrap"
                      >
                        Open Task Board →
                      </button>
                    </div>
                    {activeFocusTasks.length === 0 ? (
                      <p className="text-sm text-slate-500">
                        All tasks complete! Queue a new handoff brief above.
                      </p>
                    ) : (
                      <div className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100">
                        {activeFocusTasks.map((task) => {
                          const assignee = agentMap.get(task.assignedAgentId);
                          return (
                            <div
                              key={task.id}
                              className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 hover:bg-slate-50 transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTaskTab('brief');
                                  setSelectedTaskId(task.id);
                                }}
                                className="text-left min-w-0 flex-1 cursor-pointer"
                              >
                                <p className="text-sm font-medium text-slate-900 truncate">
                                  {task.title}
                                </p>
                                <p className="text-xs text-slate-500 mt-0.5">
                                  <span className={PRIORITY_TEXT_COLORS[task.priority]}>
                                    {PRIORITY_LABELS[task.priority]}
                                  </span>
                                  <span> · </span>
                                  <span className={STATUS_TEXT_COLORS[task.status]}>
                                    {STATUS_LABELS[task.status]}
                                  </span>
                                  <span> · {assignee ? assignee.name : 'Unassigned'}</span>
                                </p>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedTaskTab('compare');
                                  setSelectedTaskId(task.id);
                                }}
                                className="text-xs font-medium text-[#0b5d5d] hover:text-[#094a4a] cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Compare
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                </div>
              )}

              {activeView === 'board' && (
                <TaskBoard
                  agents={projectAgents}
                  tasks={projectTasks}
                  initialAgentFilter={boardAgentFilter}
                  onSelectTask={(t, tab = 'brief') => {
                    setSelectedTaskTab(tab);
                    setSelectedTaskId(t.id);
                  }}
                  onMoveStatus={handleMoveStatus}
                  onNewTask={() => setTaskModalState({ open: true, defaultAgentId: '' })}
                />
              )}

              {activeView === 'roles' && (
                <RoleLibrary
                  roles={workspace.roles}
                  onCreateRole={handleCreateRole}
                  onUpdateRole={handleUpdateRole}
                  onDeleteRole={handleDeleteRole}
                  onResetPresets={handleResetRolePresets}
                  onUseInTemplates={(roleId) => {
                    setTemplateInitialRoleId(roleId);
                    setActiveView('templates');
                  }}
                />
              )}

              {activeView === 'templates' && (
                <TemplateLibrary
                  project={activeProject}
                  tasks={projectTasks}
                  roles={workspace.roles}
                  templates={workspace.templates}
                  initialRoleId={templateInitialRoleId}
                  onCreateTemplate={handleCreateTemplate}
                  onUpdateTemplate={handleUpdateTemplate}
                  onDeleteTemplate={handleDeleteTemplate}
                  onResetPresets={handleResetTemplatePresets}
                  onSendPromptToNewTask={(prompt, title, targetAI) => {
                    const agentId = findAgentIdForTarget(targetAI);
                    const id = handleCreateTask({
                      assignedAgentId: agentId,
                      createdByAgent: 'Template Library',
                      title,
                      description: `Created from Prompt Template Library targeting ${targetAI}.`,
                      priority: 'medium',
                      status: 'queued',
                      handoffPrompt: prompt,
                    });
                    if (id) {
                      setSelectedTaskTab('brief');
                      setSelectedTaskId(id);
                      showToast(`Task created for ${targetAI}.`);
                    }
                  }}
                />
              )}

              {activeView === 'roster' && (
                <AgentRoster
                  agents={projectAgents}
                  tasks={projectTasks}
                  onEditAgent={(a) => setAgentModalState({ open: true, editing: a })}
                  onToggleStatus={handleToggleAgentStatus}
                  onSetCooldown={handleSetCooldown}
                  onDeleteAgent={handleDeleteAgent}
                  onAddAgent={() => setAgentModalState({ open: true, editing: null })}
                  onInspectAgentTasks={(agentId) => {
                    setBoardAgentFilter(agentId);
                    setActiveView('board');
                  }}
                />
              )}

              {activeView === 'history' && (
                <ActivityLog
                  logs={projectLogs}
                  onExportDevLog={handleExportDevLog}
                  onAddNote={(title, summary) => {
                    appendLog({
                      projectId: activeProject.id,
                      entryType: 'manual',
                      commandText: title,
                      summary,
                      modelUsed: 'Manual Note',
                      createdTasksCount: 0,
                      reassignedTasksCount: 0,
                    });
                    showToast('Entry added to DEV_LOG.');
                  }}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Drawers & Modals */}
      {selectedTask && activeProject && (
        <TaskDrawer
          task={selectedTask}
          project={activeProject}
          agents={projectAgents}
          allTasks={projectTasks}
          roles={workspace.roles}
          templates={workspace.templates}
          initialTab={selectedTaskTab}
          onOpenRouterSettings={() => setRouterModalOpen(true)}
          onClose={() => setSelectedTaskId(null)}
          onSaveFull={handleSaveTaskFull}
          onSaveComparison={handleSaveComparison}
          onDelete={handleDeleteTask}
          onDuplicate={handleDuplicateTask}
        />
      )}

      {selectedAgent && (
        <AgentDrawer
          agent={selectedAgent}
          tasks={projectTasks}
          onClose={() => setSelectedAgentId(null)}
          onEdit={(a) => setAgentModalState({ open: true, editing: a })}
          onToggleStatus={handleToggleAgentStatus}
          onAssignNewTask={(agentId) => setTaskModalState({ open: true, defaultAgentId: agentId })}
          onSelectTask={(t) => {
            setSelectedTaskTab('brief');
            setSelectedTaskId(t.id);
          }}
        />
      )}

      {agentModalState.open && (
        <AgentModal
          existing={agentModalState.editing}
          onClose={() => setAgentModalState({ open: false, editing: null })}
          onSave={handleSaveAgent}
        />
      )}

      {taskModalState.open && (
        <TaskModal
          agents={projectAgents}
          defaultAgentId={taskModalState.defaultAgentId}
          onClose={() => setTaskModalState({ open: false, defaultAgentId: '' })}
          onSave={handleCreateTask}
        />
      )}

      {routerModalOpen && (
        <RouterStatusModal
          onClose={() => setRouterModalOpen(false)}
          onSaved={(cfg) =>
            showToast(
              cfg.baseUrl
                ? `AI Router connected: ${cfg.baseUrl} (Free-First mode).`
                : 'AI Router set to 100% offline/local mode.',
            )
          }
        />
      )}

      {projectModalState.open && (
        <ProjectModal
          existing={projectModalState.editing}
          onClose={() => setProjectModalState({ open: false, editing: null })}
          onSave={handleSaveProject}
          onDelete={projectModalState.editing ? handleDeleteProject : undefined}
        />
      )}
    </div>
  );
}
