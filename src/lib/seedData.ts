import type {
  AgentDoc,
  CommandLogDoc,
  HelmWorkspaceData,
  ProjectDoc,
  PromptTemplate,
  SpecialistRole,
  TaskDoc,
} from '../types';

export function createPresetRoles(now = new Date().toISOString()): SpecialistRole[] {
  return [
    {
      id: 'role_code_reviewer',
      name: 'Code Reviewer',
      description: 'Find subtle bugs, edge cases, type issues, and maintainability risks in one pass.',
      instructions:
        'Act as a senior staff engineer doing a strict, concise PR review. Flag correctness bugs, race conditions, null/empty edge cases, and unnecessary complexity. Skip style nitpicks unless they cause real maintenance risk. Provide concrete drop-in patch snippets.',
      defaultTargetAI: 'Free Claude',
      tags: ['Code', 'Edge Cases', 'Refactor'],
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'role_security_qa',
      name: 'Security/QA Red-Team',
      description: 'Adversarially test flows for vulnerabilities, broken state, and missing validation.',
      instructions:
        'Act as an adversarial QA & application security reviewer. List concrete failure modes, XSS/injection/secret-leak risks, invalid input handling, and mobile UX regressions. Rank findings by severity (Critical / High / Medium / Low) with a fast verification test for each.',
      defaultTargetAI: 'Free ChatGPT',
      tags: ['Security', 'QA', 'Red-Team'],
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'role_writing_polish',
      name: 'Writing Polish',
      description: 'Tighten clarity, tone, and structure without losing meaning or sounding robotic.',
      instructions:
        'Act as a sharp technical editor. Cut filler words, improve readability and flow, keep every factual detail intact, and match the requested tone. Return one clean ready-to-use revision plus at most 3 short notes explaining key edits.',
      defaultTargetAI: 'Free Claude',
      tags: ['Copy', 'Editing', 'Clarity'],
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'role_planner_architect',
      name: 'Planner/Architect',
      description: 'Decompose goals into crisp milestones, data models, and low-risk execution steps.',
      instructions:
        'Act as a pragmatic software architect & project orchestrator. Break the goal into minimal, reversible milestones with clear interfaces, dependencies, and risk callouts. Optimize for simplicity, local-first maintainability, and low prompt-turn overhead.',
      defaultTargetAI: 'Gemini Plus',
      tags: ['Architecture', 'Planning', 'Milestones'],
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'role_bug_triage',
      name: 'Bug Triage',
      description: 'Isolate root causes quickly from error traces, logs, and repro steps.',
      instructions:
        'Act as a debugging specialist. Given the error/symptom and context, rank the top 3 most likely root causes, specify the fastest single check to confirm each, and give the minimal safe fix without rewriting unrelated code.',
      defaultTargetAI: 'Antigravity IDE',
      tags: ['Debugging', 'Triage', 'Root Cause'],
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createPresetTemplates(now = new Date().toISOString()): PromptTemplate[] {
  return [
    {
      id: 'tpl_pwa_scope',
      name: 'PWA Feature Scope & Mobile Brief',
      category: 'PWA',
      description: 'Scope a new local-first React/TS/Vite PWA feature with 360px–390px layout & offline constraints.',
      targetAI: 'Gemini Plus',
      roleId: 'role_planner_architect',
      body: `Project: {project}
Stack: {stack}
Feature to scope: {task}
Constraints: {constraints}

Break this feature into: (1) minimal TypeScript data model for localStorage, (2) component list with mobile 360px–390px behavior, (3) accessibility cues (focus, aria, non-color indicators), and (4) 3–4 ordered subtasks to hand off to Free Claude, Free ChatGPT, or Antigravity IDE.

Output format: {output_format}`,
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_pwa_review',
      name: 'Local-First React/TS/Vite PWA Audit',
      category: 'PWA',
      description: '1-turn review checking TypeScript safety, localStorage resilience, mobile wrapping, and PWA readiness.',
      targetAI: 'Free Claude',
      roleId: 'role_code_reviewer',
      body: `Project: {project}
Stack: {stack}
Component / PR to review: {task}
Constraints: {constraints}

Run a strict 1-turn audit covering: (1) TypeScript & state edge cases, (2) localStorage parsing/quota failure handling, (3) 360px–390px horizontal overflow & touch targets, and (4) keyboard/screen-reader accessibility. Skip style nitpicks.

Output format: {output_format}`,
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_code_review',
      name: '1-Turn Code Review',
      category: 'Engineering',
      description: 'Quota-saving PR review brief that asks for ranked defects and direct fixes.',
      targetAI: 'Free Claude',
      roleId: 'role_code_reviewer',
      body: `Project: {project}
Stack: {stack}
Task: {task}
Constraints: {constraints}

Please do a single-turn code review focusing on bugs, edge cases, TypeScript safety, and state issues. Do NOT repeat unchanged code.

Output format: {output_format}`,
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_security_redteam',
      name: 'Security & QA Red-Team',
      category: 'QA',
      description: 'Adversarial stress-test prompt for catching leaks, bad inputs, and UX traps.',
      targetAI: 'Free ChatGPT',
      roleId: 'role_security_qa',
      body: `Project: {project}
Stack: {stack}
Feature / Task under audit: {task}
Constraints: {constraints}

Red-team this as an attacker and a careless mobile user. Identify the top failure modes, security/privacy leaks, and edge-case breakages. Include a 1-line repro or check for each.

Output format: {output_format}`,
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_writing_polish',
      name: 'Concise Writing Polish',
      category: 'Writing',
      description: 'One-pass edit for READMEs, docs, UI copy, or status updates.',
      targetAI: 'Free Claude',
      roleId: 'role_writing_polish',
      body: `Project: {project}
Context / Stack: {stack}
Draft or Task: {task}
Constraints: {constraints}

Polish this for clarity, scannability, and natural tone in one pass. Preserve all technical facts and commands exactly.

Output format: {output_format}`,
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_arch_plan',
      name: 'Architecture & Milestone Plan',
      category: 'Planning',
      description: 'High-signal design plan using Gemini Plus as central orchestrator.',
      targetAI: 'Gemini Plus',
      roleId: 'role_planner_architect',
      body: `Project: {project}
Stack: {stack}
Goal / Task: {task}
Constraints: {constraints}

Design the smallest clean architecture and ordered implementation checklist. Flag trade-offs and suggest which subtasks belong to Free Claude, Free ChatGPT, or Antigravity IDE.

Output format: {output_format}`,
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_bug_triage',
      name: 'Root-Cause Bug Triage',
      category: 'Debugging',
      description: 'Fast diagnostic prompt for IDE agents when hitting build or runtime errors.',
      targetAI: 'Antigravity IDE',
      roleId: 'role_bug_triage',
      body: `Project: {project}
Stack: {stack}
Bug / Error: {task}
Constraints: {constraints}

Rank the top 3 likely root causes, give the single fastest command/check to verify each, and propose the smallest surgical fix.

Output format: {output_format}`,
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tpl_compare_merge',
      name: 'Synthesize & Merge Verdict',
      category: 'Synthesis',
      description: 'Combine outputs from 2–3 tools into a single winning decision.',
      targetAI: 'Gemini Plus',
      roleId: 'role_planner_architect',
      body: `Project: {project}
Stack: {stack}
Decision / Task: {task}
Constraints: {constraints}

Compare the pasted outputs from multiple AI tools below. Identify agreements, contradictions, blind spots, and recommend the best single merged path.

Output format: {output_format}`,
      isPreset: true,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

export function createStarterWorkspace(): HelmWorkspaceData {
  const now = new Date().toISOString();
  const projectId = 'proj_helm_starter';

  const projects: ProjectDoc[] = [
    {
      id: projectId,
      name: 'Helm Command Hub',
      goal: 'Coordinate Gemini Plus (orchestrator) with Free Claude, Free ChatGPT, and Antigravity IDE via tight 1-turn handoff prompts, keeping everything local-first.',
      stack: 'React 19, TypeScript, Vite, Tailwind CSS v4, localStorage PWA',
      constraints: 'Zero backend, zero required paid API keys, mobile-responsive at 360px–390px, save free-tier message caps.',
      defaultOutputFormat: 'Ranked bullet list + copy-ready code or diff snippet (under 300 words).',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const agents: AgentDoc[] = [
    {
      id: 'agt_gemini_plus',
      projectId,
      name: 'Gemini Plus',
      provider: 'gemini',
      role: 'Central Orchestrator & Synthesizer',
      tier: 'commander',
      specialties: ['Orchestration', 'Large Context', 'Synthesis', 'Research'],
      status: 'active',
      maxConcurrentTasks: 6,
      instructions:
        'Use for heavy context, breaking goals into subtasks, generating tight 1-turn handoff briefs, and synthesizing outputs pasted back from specialist tools.',
      webhookUrl: '',
      avatarKey: 'gemini',
      cooldownUntil: '',
      quotaNote: 'Paid Plus — primary daily driver',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'agt_free_claude',
      projectId,
      name: 'Free Claude',
      provider: 'claude',
      role: 'Code Review & Writing Polish',
      tier: 'specialist',
      specialties: ['Code Review', 'Writing Polish', 'Edge Cases', 'Refactors'],
      status: 'active',
      maxConcurrentTasks: 3,
      instructions:
        'Feed clean self-contained prompts for 1–2 turn code review, nuance, and prose editing. Avoid iterative back-and-forth to protect free-tier caps.',
      webhookUrl: '',
      avatarKey: 'claude',
      cooldownUntil: '',
      quotaNote: 'Free tier — save for 1-turn reviews',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'agt_free_chatgpt',
      projectId,
      name: 'Free ChatGPT',
      provider: 'openai',
      role: 'Second Opinion & Red-Team QA',
      tier: 'specialist',
      specialties: ['Second Opinion', 'Security QA', 'Brainstorming', 'Logic Checks'],
      status: 'active',
      maxConcurrentTasks: 3,
      instructions:
        'Best for adversarial red-teaming, security/QA checklists, and independent second opinions to compare side-by-side against Claude.',
      webhookUrl: '',
      avatarKey: 'research',
      cooldownUntil: '',
      quotaNote: 'Free tier — rotating window cap',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'agt_antigravity',
      projectId,
      name: 'Antigravity IDE',
      provider: 'antigravity',
      role: 'Local Build, Edit & Bug Triage',
      tier: 'worker',
      specialties: ['File Edits', 'TypeScript', 'Debugging', 'Builds'],
      status: 'active',
      maxConcurrentTasks: 4,
      instructions:
        'Send concrete, scoped implementation tasks and verified bug fixes to apply directly in your local workspace.',
      webhookUrl: '',
      avatarKey: 'builder',
      cooldownUntil: '',
      quotaNote: 'Local IDE agent',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const tasks: TaskDoc[] = [
    {
      id: 'tsk_audit_mobile',
      projectId,
      assignedAgentId: 'agt_free_chatgpt',
      createdByAgent: 'Gemini Plus',
      title: 'Audit mobile wrapping & PWA install flow (360px–390px)',
      description:
        'Verify header breadcrumbs, filter toolbars, modal sheets, and compare cards stack cleanly without horizontal overflow on small phones.',
      priority: 'high',
      status: 'in_progress',
      handoffPrompt:
        'Project: Helm Command Hub\nStack: React 19, TypeScript, Vite, Tailwind CSS v4, localStorage PWA\nTask: Audit mobile wrapping at 360px–390px for header, nav drawer, kanban cards, and side-by-side compare panel.\nConstraints: Zero horizontal scroll, clean touch targets.\nOutput: Ranked list of CSS fixes with exact Tailwind classes.',
      outputSummary: '',
      dependsOnTaskId: '',
      comparison: {
        entries: [
          {
            id: 'cmp_1',
            toolName: 'Free Claude',
            responseText:
              'Use flex-wrap on toolbars, min-w-0 on flex children carrying truncate text, and stack compare columns grid-cols-1 md:grid-cols-2 xl:grid-cols-3.',
          },
          {
            id: 'cmp_2',
            toolName: 'Free ChatGPT',
            responseText:
              'Add overflow-x: hidden on html/body, cap header breadcrumb max-width on xs screens, and ensure icon buttons have shrink-0 so labels never squash them.',
          },
        ],
        winner: 'merged',
        verdict:
          'Combined both recommendations: applied overflow-x hidden, flex-wrap toolbars, min-w-0 + shrink-0 on header controls, and stacked compare cards cleanly below md.',
        updatedAt: now,
      },
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tsk_review_store',
      projectId,
      assignedAgentId: 'agt_free_claude',
      createdByAgent: 'Gemini Plus',
      title: 'Review localStorage JSON import/export schema safety',
      description:
        'Check edge cases for corrupted JSON backups, missing fields from older exports, and quota-exceeded browser storage errors.',
      priority: 'medium',
      status: 'needs_review',
      handoffPrompt:
        'Project: Helm Command Hub\nTask: Review our localStorage JSON import validator for malformed payloads and missing arrays.\nConstraints: Local-first, zero external dependencies.\nOutput: Bullet list of edge cases + guard clauses.',
      outputSummary: '',
      dependsOnTaskId: '',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'tsk_export_devlog',
      projectId,
      assignedAgentId: 'agt_antigravity',
      createdByAgent: 'Gemini Plus',
      title: 'Test one-click DEV_LOG.md export formatting',
      description:
        'Confirm exported Markdown includes project metadata, stack, constraints, devlog timestamps, compare verdicts, and completed tasks.',
      priority: 'low',
      status: 'queued',
      handoffPrompt: '',
      outputSummary: '',
      dependsOnTaskId: '',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const logs: CommandLogDoc[] = [
    {
      id: 'log_init_v02',
      projectId,
      entryType: 'milestone',
      commandText: 'Upgraded Helm to v0.2 local-first workspace',
      summary:
        'Removed backend/Firebase dependency, switched to calm teal (#0b5d5d) theme, added Saved Specialist Roles, Prompt Template Library with {variables}, Side-by-Side Compare & Merge, tool cooldown tracking, PWA icons, and DEV_LOG.md export.',
      modelUsed: 'Helm v0.2',
      createdTasksCount: 3,
      reassignedTasksCount: 0,
      createdAt: now,
    },
    {
      id: 'log_compare_sample',
      projectId,
      entryType: 'compare',
      commandText: 'Compared Free Claude vs Free ChatGPT on mobile wrapping',
      summary:
        'Winner: Merged / Hybrid. Combined flex-wrap + min-w-0 + shrink-0 header controls with stacked compare columns below md and overflow-x-hidden.',
      modelUsed: 'Free Claude vs Free ChatGPT',
      createdTasksCount: 0,
      reassignedTasksCount: 1,
      taskTitle: 'Audit mobile wrapping & PWA install flow (360px–390px)',
      createdAt: now,
    },
  ];

  return {
    version: 2,
    projects,
    agents,
    tasks,
    logs,
    roles: createPresetRoles(now),
    templates: createPresetTemplates(now),
  };
}
