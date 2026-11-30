import {
  Video,
  MousePointer,
  Keyboard,
  Camera,
  EyeOff,
  Clock,
  Play,
  Pause,
  Square,
  Sliders,
  AppWindow,
  Focus,
  ExternalLink,
  Eye,
  XCircle,
  List,
  Maximize2,
  Move,
  Hand,
  Search,
  Binary,
  Code,
  Network,
  CheckCircle2,
  ShieldAlert,
  Globe,
  Compass,
  Table,
  Layers,
  Terminal,
  Monitor,
  Crop,
  ScanText,
  Archive,
  ShieldX,
  KeyRound,
  CreditCard,
  UserCheck,
  FileCheck,
  Workflow,
  GitBranch,
  Repeat,
  Award,
  Trash2,
  Merge,
  Download,
  StepForward,
  FastForward,
  SplitSquareVertical,
  Activity,
  CheckSquare,
  Gauge,
  PauseCircle,
} from 'lucide-react'
import type { StudioAdapter } from '../StudioAdapter'
import { ProcessCaptureEditor } from '../ProcessCaptureEditor'

export const ProcessCaptureStudioAdapter: StudioAdapter = {
  id: 'capture',
  displayName: 'Process Capture Studio',
  tagline: 'Desktop automation sequences, UI element selectors, evidence capture, and replay',
  icon: Video,
  category: 'Automation',
  runtimeType: 'CaptureReplay',
  supportedArtifactTypes: ['capture_session', 'action_sequence', 'selector_repository'],

  paletteCategories: [
    {
      id: 'capture_session',
      title: 'Capture Session',
      items: [
        { type: 'CAP_START_RECORD', label: 'Start Recording', category: 'Capture Session', icon: Play, description: 'Initiates a high-fidelity desktop capture recording session' },
        { type: 'CAP_PAUSE_RECORD', label: 'Pause Recording', category: 'Capture Session', icon: Pause, description: 'Temporarily pauses recording session' },
        { type: 'CAP_RESUME_RECORD', label: 'Resume Recording', category: 'Capture Session', icon: Play, description: 'Resumes paused capture session' },
        { type: 'CAP_STOP_RECORD', label: 'Stop Recording', category: 'Capture Session', icon: Square, description: 'Finalizes recording session and creates package' },
        { type: 'CAP_SESSION_SETTINGS', label: 'Session Settings', category: 'Capture Session', icon: Sliders, description: 'Configures capture frame rate and hooks' },
        { type: 'CAP_SELECT_APPS', label: 'Select Applications', category: 'Capture Session', icon: AppWindow, description: 'Configures process boundaries and whitelist filters' },
      ],
    },
    {
      id: 'app_window',
      title: 'Application & Window',
      items: [
        { type: 'CAP_ATTACH_WINDOW', label: 'Attach Window', category: 'Application & Window', icon: Focus, description: 'Binds interaction context to desktop window' },
        { type: 'CAP_LAUNCH_APP', label: 'Launch Application', category: 'Application & Window', icon: ExternalLink, description: 'Launches native executable or URI' },
        { type: 'CAP_FOCUS_WINDOW', label: 'Focus Window', category: 'Application & Window', icon: Eye, description: 'Brings window to foreground' },
        { type: 'CAP_CLOSE_WINDOW', label: 'Close Window', category: 'Application & Window', icon: XCircle, description: 'Closes target application window' },
        { type: 'CAP_ENUM_WINDOWS', label: 'Enumerate Windows', category: 'Application & Window', icon: List, description: 'Lists all top-level running windows' },
        { type: 'CAP_WINDOW_STATE', label: 'Window State', category: 'Application & Window', icon: Maximize2, description: 'Controls window geometry state' },
      ],
    },
    {
      id: 'mouse_keyboard',
      title: 'Mouse & Keyboard',
      items: [
        { type: 'CAP_MOUSE_CLICK', label: 'Mouse Click', category: 'Mouse & Keyboard', icon: MousePointer, description: 'Simulates a click action on target UI element' },
        { type: 'CAP_MOUSE_MOVE', label: 'Mouse Move', category: 'Mouse & Keyboard', icon: Move, description: 'Smoothly moves cursor coordinates' },
        { type: 'CAP_MOUSE_DRAG', label: 'Mouse Drag', category: 'Mouse & Keyboard', icon: Hand, description: 'Drags an element and drops onto destination zone' },
        { type: 'CAP_DOUBLE_CLICK', label: 'Double Click', category: 'Mouse & Keyboard', icon: MousePointer, description: 'Executes rapid double-click on target element' },
        { type: 'CAP_RIGHT_CLICK', label: 'Right Click', category: 'Mouse & Keyboard', icon: MousePointer, description: 'Right-clicks target element for context menu' },
        { type: 'CAP_TYPE_TEXT', label: 'Type Text', category: 'Mouse & Keyboard', icon: Keyboard, description: 'Types text into focused input field' },
        { type: 'CAP_SEND_HOTKEY', label: 'Send Hotkey', category: 'Mouse & Keyboard', icon: Keyboard, description: 'Sends desktop keyboard shortcut hotkey' },
        { type: 'CAP_KEY_COMBINATION', label: 'Key Combination', category: 'Mouse & Keyboard', icon: Keyboard, description: 'Sends low-level scancode modifier and key sequence' },
      ],
    },
    {
      id: 'element_discovery',
      title: 'UI Element Discovery',
      items: [
        { type: 'CAP_INSPECT_ELEMENT', label: 'Inspect UI Element', category: 'UI Element Discovery', icon: Search, description: 'Inspects element and extracts property tree' },
        { type: 'CAP_UIA_SELECTOR', label: 'Windows UIA Selector', category: 'UI Element Discovery', icon: Binary, description: 'Resolves element via Windows UI Automation' },
        { type: 'CAP_DOM_SELECTOR', label: 'DOM Selector', category: 'UI Element Discovery', icon: Code, description: 'Resolves web element via CSS or XPath query' },
        { type: 'CAP_ACCESSIBILITY_TREE', label: 'Accessibility Tree', category: 'UI Element Discovery', icon: Network, description: 'Traverses accessibility node tree' },
        { type: 'CAP_VALIDATE_SELECTOR', label: 'Selector Validation', category: 'UI Element Discovery', icon: CheckCircle2, description: 'Validates selector resilience in active window' },
        { type: 'CAP_FALLBACK_SELECTOR', label: 'Fallback Selector', category: 'UI Element Discovery', icon: ShieldAlert, description: 'Configures ordered fallback selector chain' },
        { type: 'CAP_ELEMENT_SCREENSHOT', label: 'Element Screenshot', category: 'UI Element Discovery', icon: Camera, description: 'Captures cropped image of UI element' },
      ],
    },
    {
      id: 'browser_capture',
      title: 'Browser Capture',
      items: [
        { type: 'CAP_BROWSER_ATTACH', label: 'Attach Browser', category: 'Browser Capture', icon: Globe, description: 'Connects to running browser instance via CDP' },
        { type: 'CAP_NAVIGATE_URL', label: 'Navigate URL', category: 'Browser Capture', icon: Compass, description: 'Navigates browser tab to target URL' },
        { type: 'CAP_DOM_CLICK', label: 'DOM Click', category: 'Browser Capture', icon: MousePointer, description: 'Dispatches click directly onto DOM element' },
        { type: 'CAP_DOM_FILL', label: 'DOM Fill', category: 'Browser Capture', icon: Keyboard, description: 'Sets value of HTML input element' },
        { type: 'CAP_SCRAPE_TABLE', label: 'Scrape Table', category: 'Browser Capture', icon: Table, description: 'Extracts tabular dataset into structured JSON' },
        { type: 'CAP_WAIT_ELEMENT', label: 'Wait Element', category: 'Browser Capture', icon: Clock, description: 'Polls browser until DOM element is present' },
        { type: 'CAP_FRAME_SWITCH', label: 'Frame Switch', category: 'Browser Capture', icon: Layers, description: 'Switches context into child iframe' },
        { type: 'CAP_BROWSER_SCRIPT', label: 'Browser Script', category: 'Browser Capture', icon: Terminal, description: 'Executes isolated JavaScript snippet' },
      ],
    },
    {
      id: 'screen_evidence',
      title: 'Screen & Evidence',
      items: [
        { type: 'CAP_FULL_SCREENSHOT', label: 'Full Screenshot', category: 'Screen & Evidence', icon: Monitor, description: 'Captures full desktop screenshot' },
        { type: 'CAP_REGION_SCREENSHOT', label: 'Region Screenshot', category: 'Screen & Evidence', icon: Crop, description: 'Captures rectangular screen coordinates' },
        { type: 'CAP_VIDEO_CLIP', label: 'Video Clip', category: 'Screen & Evidence', icon: Video, description: 'Records compressed video of workflow' },
        { type: 'CAP_OCR_SCREEN', label: 'OCR Screen', category: 'Screen & Evidence', icon: ScanText, description: 'Extracts text from screen area using OCR' },
        { type: 'CAP_HIGHLIGHT_ELEMENT', label: 'Highlight Element', category: 'Screen & Evidence', icon: Eye, description: 'Draws colored visual highlight outline' },
        { type: 'CAP_EVIDENCE_PACKAGE', label: 'Evidence Package', category: 'Screen & Evidence', icon: Archive, description: 'Assembles structured audit evidence archive' },
      ],
    },
    {
      id: 'privacy_governance',
      title: 'Privacy & Governance',
      items: [
        { type: 'CAP_PII_BLUR_REGION', label: 'PII Blur Region', category: 'Privacy & Governance', icon: EyeOff, description: 'Applies real-time Gaussian privacy blur mask' },
        { type: 'CAP_BLACKLIST_WINDOW', label: 'Blacklist Window', category: 'Privacy & Governance', icon: ShieldX, description: 'Suspends recording when restricted window focused' },
        { type: 'CAP_REDACT_PASSWORD', label: 'Redact Password', category: 'Privacy & Governance', icon: KeyRound, description: 'Prevents password keystroke logging in plaintext' },
        { type: 'CAP_MASK_CREDIT_CARD', label: 'Mask Credit Card', category: 'Privacy & Governance', icon: CreditCard, description: 'Masks credit card numbers in OCR and inputs' },
        { type: 'CAP_CONSENT_PROMPT', label: 'Consent Prompt', category: 'Privacy & Governance', icon: UserCheck, description: 'Displays mandatory operator consent modal' },
        { type: 'CAP_AUDIT_EVENT', label: 'Audit Event', category: 'Privacy & Governance', icon: FileCheck, description: 'Emits signed audit event with SHA-256 hash' },
      ],
    },
    {
      id: 'process_reconstruction',
      title: 'Process Reconstruction',
      items: [
        { type: 'CAP_SYNTHESIZE_SEQUENCE', label: 'Synthesize Sequence', category: 'Process Reconstruction', icon: Workflow, description: 'Transforms raw OS events into workflow activities' },
        { type: 'CAP_DETECT_BRANCHES', label: 'Detect Branches', category: 'Process Reconstruction', icon: GitBranch, description: 'Discovers conditional paths across recordings' },
        { type: 'CAP_AGGREGATE_LOOPS', label: 'Aggregate Loops', category: 'Process Reconstruction', icon: Repeat, description: 'Groups repetitive user actions into loops' },
        { type: 'CAP_TAG_CONFIDENCE', label: 'Tag Confidence', category: 'Process Reconstruction', icon: Award, description: 'Evaluates selector reliability ratings' },
        { type: 'CAP_DISCARD_NOISE', label: 'Discard Noise', category: 'Process Reconstruction', icon: Trash2, description: 'Filters out accidental clicks and jitter' },
        { type: 'CAP_MERGE_DUPLICATES', label: 'Merge Duplicates', category: 'Process Reconstruction', icon: Merge, description: 'Combines fragmented keystrokes into unified actions' },
        { type: 'CAP_EXPORT_FLOW', label: 'Export Flow', category: 'Process Reconstruction', icon: Download, description: 'Compiles capture into Flow Studio workflow' },
      ],
    },
    {
      id: 'replay_validation',
      title: 'Replay & Validation',
      items: [
        { type: 'CAP_STEP_REPLAY', label: 'Step Replay', category: 'Replay & Validation', icon: StepForward, description: 'Replays single captured action step' },
        { type: 'CAP_FULL_REPLAY', label: 'Full Replay', category: 'Replay & Validation', icon: FastForward, description: 'Executes continuous replay of action sequence' },
        { type: 'CAP_VISUAL_DIFF', label: 'Visual Diff', category: 'Replay & Validation', icon: SplitSquareVertical, description: 'Pixel-by-pixel perceptual visual difference analysis' },
        { type: 'CAP_SELECTOR_HEALTH', label: 'Selector Health', category: 'Replay & Validation', icon: Activity, description: 'Proactive diagnostic scan across all selectors' },
        { type: 'CAP_ASSERTION_PROBE', label: 'Assertion Probe', category: 'Replay & Validation', icon: CheckSquare, description: 'Evaluates runtime UI assertion during replay' },
        { type: 'CAP_SPEED_THROTTLE', label: 'Speed Throttle', category: 'Replay & Validation', icon: Gauge, description: 'Adjusts inter-action execution pacing' },
        { type: 'CAP_BREAKPOINT_PAUSE', label: 'Breakpoint Pause', category: 'Replay & Validation', icon: PauseCircle, description: 'Sets conditional breakpoint during replay' },
      ],
    },
  ],

  propertySchemas: {
    CAP_MOUSE_CLICK: {
      type: 'CAP_MOUSE_CLICK',
      title: 'Mouse Click Configuration',
      fields: [
        { name: 'target_application', label: 'Target Application', type: 'string', required: true, defaultValue: '' },
        {
          name: 'selector_strategy',
          label: 'Selector Strategy',
          type: 'select',
          required: true,
          defaultValue: 'UIA',
          options: [
            { label: 'Windows UIA', value: 'UIA' },
            { label: 'DOM Selector', value: 'DOM' },
            { label: 'Image Template', value: 'Image' },
          ],
        },
        { name: 'target_element', label: 'Target Element', type: 'string', required: true, defaultValue: '' },
        {
          name: 'mouse_button',
          label: 'Mouse Button',
          type: 'select',
          required: true,
          defaultValue: 'Left',
          options: [
            { label: 'Left', value: 'Left' },
            { label: 'Right', value: 'Right' },
            { label: 'Middle', value: 'Middle' },
          ],
        },
        {
          name: 'click_type',
          label: 'Click Type',
          type: 'select',
          required: true,
          defaultValue: 'Single',
          options: [
            { label: 'Single', value: 'Single' },
            { label: 'Double', value: 'Double' },
          ],
        },
        { name: 'wait_timeout', label: 'Wait Timeout', type: 'string', defaultValue: '30s' },
        { name: 'screenshot_on_failure', label: 'Screenshot on Failure', type: 'boolean', defaultValue: true },
      ],
    },
    CLICK_ELEMENT: {
      type: 'CLICK_ELEMENT',
      title: 'UI Click Action Settings',
      fields: [
        { name: 'name', label: 'Action Name', type: 'string', required: true },
        { name: 'target_selector', label: 'Windows UIA / XPath Selector', type: 'string', required: true, defaultValue: '' },
        { name: 'click_type', label: 'Click Type', type: 'select', options: [{ label: 'Single Left Click', value: 'single_left' }, { label: 'Double Click', value: 'double_left' }, { label: 'Right Click', value: 'right' }] },
      ],
    },
  },

  supportedVariableScopes: ['workflow', 'activity', 'environment'],

  defaultGovernance: {
    classification: 'RESTRICTED',
    executionIdentity: 'service-account-desktop-agent',
    policyInheritance: true,
  },

  defaultReliability: {
    timeoutSeconds: 60,
    retryCount: 2,
    backoffStrategy: 'fixed',
  },

  defaultTestCases: [],

  executeArtifact: async (artifact) => {
    const steps = artifact.definition?.steps || []
    return {
      id: `run-cap-${Date.now()}`,
      status: steps.length > 0 ? 'COMPLETED' : 'SKIPPED',
      startTime: new Date().toISOString(),
      durationMs: steps.length * 40,
      runtime: 'Process Capture Replay Engine',
      logs: [
        {
          timestamp: new Date().toISOString(),
          level: steps.length > 0 ? 'INFO' : 'WARN',
          message:
            steps.length > 0
              ? `Playback successfully executed ${steps.length} steps for '${artifact.name}'.`
              : `No recorded steps found for capture sequence '${artifact.name}'. Start recording to capture actions.`,
        },
      ],
      trace: steps.map((s: any, idx: number) => ({
        stepId: s.id || `step-${idx + 1}`,
        name: s.label || `Step #${idx + 1}`,
        durationMs: 40,
        status: 'COMPLETED',
      })),
      diagnostics: [
        `Captured steps: ${steps.length}`,
        `Target process: ${artifact.definition?.targetProcess || 'None'}`,
      ],
    }
  },

  renderEditor: (props) => {
    return (
      <ProcessCaptureEditor
        initialSteps={props?.artifact?.definition?.steps || []}
        targetProcess={props?.artifact?.definition?.targetProcess}
      />
    )
  },
}
