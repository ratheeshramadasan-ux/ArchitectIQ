using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace ArchitectIQ.Capture.Agent
{
    public class AgentControlCenterForm : Form
    {
        // P/Invoke for Global Hotkeys
        [DllImport("user32.dll")]
        private static extern bool RegisterHotKey(IntPtr hWnd, int id, uint fsModifiers, uint vk);

        [DllImport("user32.dll")]
        private static extern bool UnregisterHotKey(IntPtr hWnd, int id);

        private const int WM_HOTKEY = 0x0312;
        private const uint MOD_ALT = 0x0001;
        private const uint MOD_CONTROL = 0x0002;
        private const uint MOD_NOREPEAT = 0x4000;

        private const int HOTKEY_ID_START_RESUME = 1;
        private const int HOTKEY_ID_PAUSE = 2;
        private const int HOTKEY_ID_STOP = 3;
        private const int HOTKEY_ID_SCREENSHOT = 4;
        private const int HOTKEY_ID_TOGGLE_WINDOW = 5;

        // Dependencies
        private readonly AutomationRecorder _recorder;
        private readonly EvidenceUploader _uploader;
        private readonly EnrollmentClient _enrollmentClient;
        private readonly AgentConfig _config;
        private readonly Icon _appIcon;
        private readonly NotifyIcon _trayIcon;

        // Form Theme Palette
        private readonly Color _clrBg = Color.FromArgb(17, 24, 39);          // #111827
        private readonly Color _clrHeader = Color.FromArgb(10, 15, 29);      // #0A0F1D
        private readonly Color _clrCard = Color.FromArgb(31, 41, 55);        // #1F2937
        private readonly Color _clrCardBorder = Color.FromArgb(55, 65, 81);  // #374151
        private readonly Color _clrGold = Color.FromArgb(186, 151, 49);      // #BA9731
        private readonly Color _clrGreen = Color.FromArgb(16, 185, 129);     // #10B981
        private readonly Color _clrAmber = Color.FromArgb(245, 158, 11);     // #F59E0B
        private readonly Color _clrRed = Color.FromArgb(239, 68, 68);        // #EF4444
        private readonly Color _clrTextMuted = Color.FromArgb(156, 163, 175);

        // Header and Pill
        private Label _lblTopStatusPill = null!;

        // Tab Navigation
        private Panel _pnlTabsBar = null!;
        private Button _btnTabDashboard = null!;
        private Button _btnTabActivation = null!;
        private Button _btnTabApps = null!;
        private Button _btnTabShortcuts = null!;
        private Button _btnTabSettings = null!;

        // Tab Container Panels
        private Panel _pnlDashboard = null!;
        private Panel _pnlActivation = null!;
        private Panel _pnlApps = null!;
        private Panel _pnlShortcuts = null!;
        private Panel _pnlSettings = null!;
        private Panel[] _allTabPanels = null!;
        private Button[] _allTabButtons = null!;

        // Dashboard Controls
        private Label _lblDashStatus = null!;
        private Label _lblDashTenant = null!;
        private Label _lblDashHost = null!;
        private Label _lblDashAgentId = null!;
        private Label _lblDashControlPlane = null!;
        private Label _lblDashRecordingState = null!;
        private Label _lblDashTimer = null!;
        private Label _lblDashUploadQueue = null!;
        private Button _btnDashStart = null!;
        private Button _btnDashPause = null!;
        private Button _btnDashStop = null!;
        private Button _btnDashScreenshot = null!;
        private Label _lblDashSelectedAppsCount = null!;

        // Activation Controls
        private Panel _pnlActivationUnpaired = null!;
        private Panel _pnlActivationPaired = null!;
        private Label _lblActivationServerUrl = null!;
        private Button _btnTestConnection = null!;
        private Label _lblConnectionTestResult = null!;
        private Button _btnStartPairing = null!;
        private Label _lblActivationCodeLarge = null!;
        private Label _lblActivationCountdown = null!;
        private Button _btnCopyCode = null!;
        private Button _btnOpenActivationBrowser = null!;
        private Button _btnCheckStatusNow = null!;
        private Button _btnCancelPairing = null!;
        private Label _lblPairedTenantInfo = null!;
        private Label _lblPairedAgentIdInfo = null!;
        private Button _btnUnpairDevice = null!;

        // Application Discovery Controls
        private ListView _lvDiscoveredApps = null!;
        private TextBox _txtAppSearch = null!;
        private Label _lblAppDiscoveryCount = null!;
        private readonly List<DiscoveredAppDto> _discoveredApps = new();
        private readonly HashSet<string> _selectedProcessNames = new(StringComparer.OrdinalIgnoreCase);

        // Shortcuts & Collisions Controls
        private Label _lblHotkeyStatus = null!;
        private readonly Dictionary<int, bool> _hotkeyRegistrationStatus = new();

        // Settings & Diagnostics Controls
        private TextBox _txtServerUrlSetting = null!;
        private TextBox _txtDiagnosticsLog = null!;

        // Timers
        private System.Windows.Forms.Timer _recordingTimer = null!;
        private System.Windows.Forms.Timer _activationCountdownTimer = null!;

        // Context Menu Items
        private ToolStripMenuItem _trayStatusMenuItem = null!;
        private ToolStripMenuItem _trayStartMenuItem = null!;
        private ToolStripMenuItem _trayPauseMenuItem = null!;
        private ToolStripMenuItem _trayResumeMenuItem = null!;
        private ToolStripMenuItem _trayStopMenuItem = null!;
        private ToolStripMenuItem _trayScreenshotMenuItem = null!;

        public AgentControlCenterForm(
            AutomationRecorder recorder,
            EvidenceUploader uploader,
            EnrollmentClient enrollmentClient,
            AgentConfig config)
        {
            _recorder = recorder;
            _uploader = uploader;
            _enrollmentClient = enrollmentClient;
            _config = config;
            _appIcon = LoadAppIcon();

            // Setup Form Attributes
            Text = "ArchitectIQ Process Capture Agent";
            Icon = _appIcon;
            Width = 840;
            Height = 720;
            MinimumSize = new Size(820, 680);
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = _clrBg;
            ForeColor = Color.White;
            ShowInTaskbar = true;

            // Setup System Tray Icon & Context Menu
            _trayIcon = SetupTrayIcon();

            // Construct GUI Layout
            BuildLayout();

            // Wire Runtime Events
            _recorder.RecordingStateChanged += OnRecordingStateChanged;
            _recorder.LogMessage += AppendDiagnosticLog;
            _uploader.LogMessage += AppendDiagnosticLog;
            _enrollmentClient.LogMessage += AppendDiagnosticLog;
            _enrollmentClient.DeviceCodeReceived += OnDeviceCodeReceived;
            _enrollmentClient.DeviceEnrolled += OnDeviceEnrolled;
            _enrollmentClient.EnrollmentCancelled += OnEnrollmentCancelled;

            // Setup Timers
            _recordingTimer = new System.Windows.Forms.Timer { Interval = 1000 };
            _recordingTimer.Tick += (s, e) => UpdateRecordingTimerDisplay();

            _activationCountdownTimer = new System.Windows.Forms.Timer { Interval = 1000 };
            _activationCountdownTimer.Tick += (s, e) => UpdateActivationCountdownDisplay();

            // Initial Tab Selection & State
            SwitchTab(0);
            RefreshOverallState();

            // Register Hotkeys on Handle Created
            HandleCreated += (s, e) => RegisterGlobalShortcuts();

            // Async Initial Application Discovery
            Task.Run(RefreshDiscoveredApplicationsAsync);
        }

        private static Icon LoadAppIcon()
        {
            try
            {
                string iconPath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app.ico");
                if (File.Exists(iconPath)) return new Icon(iconPath);

                using var proc = Process.GetCurrentProcess();
                if (proc.MainModule?.FileName != null)
                {
                    var extracted = Icon.ExtractAssociatedIcon(proc.MainModule.FileName);
                    if (extracted != null) return extracted;
                }
            }
            catch { }
            return SystemIcons.Shield;
        }

        private NotifyIcon SetupTrayIcon()
        {
            var menu = new ContextMenuStrip();

            var headerItem = new ToolStripMenuItem("ArchitectIQ Process Capture")
            {
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                Enabled = false
            };
            menu.Items.Add(headerItem);

            _trayStatusMenuItem = new ToolStripMenuItem("Status: Initializing...") { Enabled = false };
            menu.Items.Add(_trayStatusMenuItem);
            menu.Items.Add(new ToolStripSeparator());

            var openItem = new ToolStripMenuItem("Open Agent Control Center", null, (s, e) => RestoreWindow())
            {
                Font = new Font(FontFamily.GenericSansSerif, 8.5f, FontStyle.Bold)
            };
            menu.Items.Add(openItem);
            menu.Items.Add(new ToolStripSeparator());

            _trayStartMenuItem = new ToolStripMenuItem("Start Recording (Ctrl+Alt+F9)", null, (s, e) => ActionStartRecording());
            _trayPauseMenuItem = new ToolStripMenuItem("Pause Recording (Ctrl+Alt+F10)", null, (s, e) => ActionPauseRecording());
            _trayResumeMenuItem = new ToolStripMenuItem("Resume Recording (Ctrl+Alt+F9)", null, (s, e) => ActionResumeRecording());
            _trayStopMenuItem = new ToolStripMenuItem("Stop & Finalize (Ctrl+Alt+F11)", null, (s, e) => ActionStopRecording());
            _trayScreenshotMenuItem = new ToolStripMenuItem("Capture Screenshot (Ctrl+Alt+F8)", null, (s, e) => ActionCaptureScreenshot());

            menu.Items.Add(_trayStartMenuItem);
            menu.Items.Add(_trayPauseMenuItem);
            menu.Items.Add(_trayResumeMenuItem);
            menu.Items.Add(_trayStopMenuItem);
            menu.Items.Add(_trayScreenshotMenuItem);
            menu.Items.Add(new ToolStripSeparator());

            menu.Items.Add(new ToolStripMenuItem("Open Process Capture Studio...", null, (s, e) => OpenWebStudio()));
            menu.Items.Add(new ToolStripMenuItem("Diagnostics & Telemetry...", null, (s, e) => SwitchTab(4)));
            menu.Items.Add(new ToolStripSeparator());

            menu.Items.Add(new ToolStripMenuItem("Exit Agent", null, (s, e) =>
            {
                _trayIcon.Visible = false;
                Application.Exit();
            }));

            var tray = new NotifyIcon
            {
                Icon = _appIcon,
                Text = "ArchitectIQ Process Capture Agent",
                Visible = true,
                ContextMenuStrip = menu
            };

            tray.DoubleClick += (s, e) => RestoreWindow();
            return tray;
        }

        #region Layout Construction

        private void BuildLayout()
        {
            SuspendLayout();

            // 1. TOP HEADER (Height = 74)
            var pnlHeader = new Panel
            {
                Dock = DockStyle.Top,
                Height = 74,
                BackColor = _clrHeader,
                Padding = new Padding(20, 12, 20, 12)
            };

            var lblTitle = new Label
            {
                Text = "ArchitectIQ Process Capture Agent",
                Font = new Font(FontFamily.GenericSansSerif, 13, FontStyle.Bold),
                ForeColor = _clrGold,
                AutoSize = true,
                Location = new Point(18, 14)
            };

            var lblSubtitle = new Label
            {
                Text = "Governed Endpoint Task Mining & Desktop Capture Runtime · PCA-04 · Citibank Global",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = _clrTextMuted,
                AutoSize = true,
                Location = new Point(19, 40)
            };

            _lblTopStatusPill = new Label
            {
                Text = "● NOT ACTIVATED",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f, FontStyle.Bold),
                ForeColor = _clrRed,
                BackColor = Color.FromArgb(40, 15, 20),
                BorderStyle = BorderStyle.FixedSingle,
                Padding = new Padding(8, 4, 8, 4),
                AutoSize = true,
                Anchor = AnchorStyles.Top | AnchorStyles.Right,
                Location = new Point(620, 20)
            };

            pnlHeader.Controls.Add(lblTitle);
            pnlHeader.Controls.Add(lblSubtitle);
            pnlHeader.Controls.Add(_lblTopStatusPill);
            Controls.Add(pnlHeader);

            // 2. NAVIGATION TABS BAR (Height = 44)
            _pnlTabsBar = new Panel
            {
                Dock = DockStyle.Top,
                Height = 44,
                BackColor = Color.FromArgb(17, 24, 39),
                Padding = new Padding(16, 4, 16, 4)
            };

            _btnTabDashboard = CreateTabButton("📊 Dashboard & Controls", 0);
            _btnTabActivation = CreateTabButton("🔑 Activation & Pairing", 1);
            _btnTabApps = CreateTabButton("🖥 Application Scope", 2);
            _btnTabShortcuts = CreateTabButton("⌨ Shortcuts & Privacy", 3);
            _btnTabSettings = CreateTabButton("⚙ Settings & Diagnostics", 4);

            _allTabButtons = new[] { _btnTabDashboard, _btnTabActivation, _btnTabApps, _btnTabShortcuts, _btnTabSettings };
            int tabX = 16;
            foreach (var btn in _allTabButtons)
            {
                btn.Location = new Point(tabX, 6);
                _pnlTabsBar.Controls.Add(btn);
                tabX += btn.Width + 8;
            }
            Controls.Add(_pnlTabsBar);

            // 3. MAIN CONTENT CONTAINER (DockStyle.Fill)
            var pnlMainContainer = new Panel
            {
                Dock = DockStyle.Fill,
                BackColor = _clrBg,
                Padding = new Padding(16)
            };
            Controls.Add(pnlMainContainer);

            // Create individual Tab Panels
            _pnlDashboard = BuildDashboardTab();
            _pnlActivation = BuildActivationTab();
            _pnlApps = BuildAppsTab();
            _pnlShortcuts = BuildShortcutsTab();
            _pnlSettings = BuildSettingsTab();

            _allTabPanels = new[] { _pnlDashboard, _pnlActivation, _pnlApps, _pnlShortcuts, _pnlSettings };
            foreach (var pnl in _allTabPanels)
            {
                pnl.Dock = DockStyle.Fill;
                pnlMainContainer.Controls.Add(pnl);
            }

            // Form Closing Handler: minimize to tray cleanly
            FormClosing += (s, e) =>
            {
                if (e.CloseReason == CloseReason.UserClosing)
                {
                    e.Cancel = true;
                    Hide();
                    _trayIcon.ShowBalloonTip(2000, "ArchitectIQ", "Agent minimized to notification area. Double-click icon to re-open.", ToolTipIcon.Info);
                }
                else
                {
                    UnregisterGlobalShortcuts();
                }
            };

            ResumeLayout(false);
        }

        private Button CreateTabButton(string text, int tabIndex)
        {
            var btn = new Button
            {
                Text = text,
                Font = new Font(FontFamily.GenericSansSerif, 8.5f, FontStyle.Bold),
                BackColor = Color.FromArgb(31, 41, 55),
                ForeColor = _clrTextMuted,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(150, 32),
                Cursor = Cursors.Hand
            };
            btn.FlatAppearance.BorderSize = 0;
            btn.Click += (s, e) => SwitchTab(tabIndex);
            return btn;
        }

        private void SwitchTab(int tabIndex)
        {
            for (int i = 0; i < _allTabPanels.Length; i++)
            {
                bool isTarget = (i == tabIndex);
                _allTabPanels[i].Visible = isTarget;
                if (isTarget) _allTabPanels[i].BringToFront();

                _allTabButtons[i].BackColor = isTarget ? _clrGold : Color.FromArgb(31, 41, 55);
                _allTabButtons[i].ForeColor = isTarget ? Color.Black : _clrTextMuted;
            }
        }

        #endregion

        #region Tab 1: Dashboard & Recording Controls

        private Panel BuildDashboardTab()
        {
            var pnl = new Panel { Dock = DockStyle.Fill, AutoScroll = true };

            // Card 1: Endpoint Status
            var grpEndpoint = new GroupBox
            {
                Text = " Endpoint Connectivity & Governance ",
                ForeColor = _clrGold,
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                Location = new Point(12, 12),
                Size = new Size(780, 165),
                BackColor = _clrCard
            };

            _lblDashStatus = new Label
            {
                Text = "● Status: Not Activated (Awaiting Enrollment)",
                Font = new Font(FontFamily.GenericSansSerif, 9.5f, FontStyle.Bold),
                ForeColor = _clrRed,
                Location = new Point(18, 28),
                AutoSize = true
            };

            _lblDashTenant = new Label
            {
                Text = "Organization & Tenant: Citibank Global",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = Color.White,
                Location = new Point(18, 56),
                AutoSize = true
            };

            _lblDashHost = new Label
            {
                Text = $"Workstation Identity: {Environment.MachineName} ({Environment.UserName})",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = Color.White,
                Location = new Point(18, 80),
                AutoSize = true
            };

            _lblDashAgentId = new Label
            {
                Text = "Agent ID: None",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = Color.White,
                Location = new Point(18, 104),
                AutoSize = true
            };

            _lblDashControlPlane = new Label
            {
                Text = $"Control Plane: {_config.ServerUrl}",
                Font = new Font(FontFamily.GenericSansSerif, 8f),
                ForeColor = _clrTextMuted,
                Location = new Point(18, 128),
                AutoSize = true
            };

            var btnOpenStudio = new Button
            {
                Text = "🌐 Open Web Studio",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f, FontStyle.Bold),
                BackColor = _clrGold,
                ForeColor = Color.Black,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(160, 32),
                Location = new Point(590, 24),
                Cursor = Cursors.Hand
            };
            btnOpenStudio.FlatAppearance.BorderSize = 0;
            btnOpenStudio.Click += (s, e) => OpenWebStudio();

            var btnGotoActivation = new Button
            {
                Text = "Pairing Wizard...",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(160, 32),
                Location = new Point(590, 64),
                Cursor = Cursors.Hand
            };
            btnGotoActivation.FlatAppearance.BorderColor = _clrCardBorder;
            btnGotoActivation.Click += (s, e) => SwitchTab(1);

            grpEndpoint.Controls.Add(_lblDashStatus);
            grpEndpoint.Controls.Add(_lblDashTenant);
            grpEndpoint.Controls.Add(_lblDashHost);
            grpEndpoint.Controls.Add(_lblDashAgentId);
            grpEndpoint.Controls.Add(_lblDashControlPlane);
            grpEndpoint.Controls.Add(btnOpenStudio);
            grpEndpoint.Controls.Add(btnGotoActivation);
            pnl.Controls.Add(grpEndpoint);

            // Card 2: Recording Control Center
            var grpRecording = new GroupBox
            {
                Text = " Governed Process Recording Center ",
                ForeColor = _clrGold,
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                Location = new Point(12, 190),
                Size = new Size(780, 210),
                BackColor = _clrCard
            };

            _lblDashRecordingState = new Label
            {
                Text = "● State: IDLE (Ready for Governed Capture)",
                Font = new Font(FontFamily.GenericSansSerif, 10, FontStyle.Bold),
                ForeColor = _clrTextMuted,
                Location = new Point(18, 28),
                AutoSize = true
            };

            _lblDashTimer = new Label
            {
                Text = "⏱ Recording Time: 00:00:00",
                Font = new Font(FontFamily.GenericMonospace, 10.5f, FontStyle.Bold),
                ForeColor = _clrGold,
                Location = new Point(18, 56),
                AutoSize = true
            };

            _lblDashUploadQueue = new Label
            {
                Text = "Upload Queue: 0 chunks | Encrypted Buffer: OK",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = _clrTextMuted,
                Location = new Point(18, 82),
                AutoSize = true
            };

            var lblPrivacyNote = new Label
            {
                Text = "🛡 Mandatory PII Redaction: UI Password Blanking, SSN, Credit Cards, Bearer Tokens active.",
                Font = new Font(FontFamily.GenericSansSerif, 8f),
                ForeColor = Color.FromArgb(52, 211, 153),
                Location = new Point(18, 106),
                AutoSize = true
            };

            // Buttons Bar
            _btnDashStart = new Button
            {
                Text = "▶ Start (Ctrl+Alt+F9)",
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                BackColor = _clrGreen,
                ForeColor = Color.Black,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(160, 38),
                Location = new Point(18, 140),
                Cursor = Cursors.Hand
            };
            _btnDashStart.FlatAppearance.BorderSize = 0;
            _btnDashStart.Click += (s, e) => ActionStartRecording();

            _btnDashPause = new Button
            {
                Text = "⏸ Pause (Ctrl+Alt+F10)",
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(160, 38),
                Location = new Point(188, 140),
                Enabled = false,
                Cursor = Cursors.Hand
            };
            _btnDashPause.FlatAppearance.BorderColor = _clrCardBorder;
            _btnDashPause.Click += (s, e) =>
            {
                if (_recorder.IsPaused) ActionResumeRecording();
                else ActionPauseRecording();
            };

            _btnDashStop = new Button
            {
                Text = "⏹ Stop (Ctrl+Alt+F11)",
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = _clrRed,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(160, 38),
                Location = new Point(358, 140),
                Enabled = false,
                Cursor = Cursors.Hand
            };
            _btnDashStop.FlatAppearance.BorderColor = _clrCardBorder;
            _btnDashStop.Click += (s, e) => ActionStopRecording();

            _btnDashScreenshot = new Button
            {
                Text = "📸 Screenshot (Ctrl+Alt+F8)",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(180, 38),
                Location = new Point(528, 140),
                Cursor = Cursors.Hand
            };
            _btnDashScreenshot.FlatAppearance.BorderColor = _clrCardBorder;
            _btnDashScreenshot.Click += (s, e) => ActionCaptureScreenshot();

            grpRecording.Controls.Add(_lblDashRecordingState);
            grpRecording.Controls.Add(_lblDashTimer);
            grpRecording.Controls.Add(_lblDashUploadQueue);
            grpRecording.Controls.Add(lblPrivacyNote);
            grpRecording.Controls.Add(_btnDashStart);
            grpRecording.Controls.Add(_btnDashPause);
            grpRecording.Controls.Add(_btnDashStop);
            grpRecording.Controls.Add(_btnDashScreenshot);
            pnl.Controls.Add(grpRecording);

            // Card 3: Scope Summary
            var grpScope = new GroupBox
            {
                Text = " Recording Scope & Application Policy ",
                ForeColor = _clrGold,
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                Location = new Point(12, 412),
                Size = new Size(780, 100),
                BackColor = _clrCard
            };

            _lblDashSelectedAppsCount = new Label
            {
                Text = "Target Applications Selected: All running desktop windows (Click to customize)",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = Color.White,
                Location = new Point(18, 30),
                AutoSize = true
            };

            var btnManageScope = new Button
            {
                Text = "Configure Application Scope...",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(220, 32),
                Location = new Point(18, 56),
                Cursor = Cursors.Hand
            };
            btnManageScope.FlatAppearance.BorderColor = _clrCardBorder;
            btnManageScope.Click += (s, e) => SwitchTab(2);

            grpScope.Controls.Add(_lblDashSelectedAppsCount);
            grpScope.Controls.Add(btnManageScope);
            pnl.Controls.Add(grpScope);

            return pnl;
        }

        #endregion

        #region Tab 2: Activation & Pairing Interface

        private Panel BuildActivationTab()
        {
            var pnl = new Panel { Dock = DockStyle.Fill, AutoScroll = true };

            // Panel A: Unpaired / Connecting State
            _pnlActivationUnpaired = new Panel
            {
                Location = new Point(12, 12),
                Size = new Size(780, 480),
                BackColor = _clrCard
            };
            _pnlActivationUnpaired.Paint += (s, e) =>
            {
                using var pen = new Pen(_clrGold, 1.5f);
                e.Graphics.DrawRectangle(pen, 0, 0, _pnlActivationUnpaired.Width - 1, _pnlActivationUnpaired.Height - 1);
            };

            var lblUnpairedTitle = new Label
            {
                Text = "🔑 Connect this Agent to ArchitectIQ",
                Font = new Font(FontFamily.GenericSansSerif, 11, FontStyle.Bold),
                ForeColor = _clrGold,
                Location = new Point(20, 16),
                AutoSize = true
            };

            var lblUnpairedDesc = new Label
            {
                Text = "Pair this endpoint workstation with your enterprise ArchitectIQ tenant before starting governed process recordings.\n" +
                       "Click 'Connect to ArchitectIQ' below to request an authorization code from the server (RFC 8628).",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = Color.White,
                Location = new Point(20, 44),
                Size = new Size(740, 36)
            };

            // Server URL & Connectivity Test
            _lblActivationServerUrl = new Label
            {
                Text = $"Target Control Plane: {_config.ServerUrl}",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f, FontStyle.Bold),
                ForeColor = _clrTextMuted,
                Location = new Point(20, 92),
                AutoSize = true
            };

            _btnTestConnection = new Button
            {
                Text = "Test Connection",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(130, 28),
                Location = new Point(20, 118),
                Cursor = Cursors.Hand
            };
            _btnTestConnection.FlatAppearance.BorderColor = _clrCardBorder;
            _btnTestConnection.Click += async (s, e) => await ActionTestConnectionAsync();

            _lblConnectionTestResult = new Label
            {
                Text = "",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = _clrGreen,
                Location = new Point(160, 122),
                AutoSize = true
            };

            // Big Action Button: Connect to ArchitectIQ
            _btnStartPairing = new Button
            {
                Text = "🚀 Connect to ArchitectIQ / Generate Activation Code",
                Font = new Font(FontFamily.GenericSansSerif, 10, FontStyle.Bold),
                BackColor = _clrGold,
                ForeColor = Color.Black,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(420, 44),
                Location = new Point(20, 160),
                Cursor = Cursors.Hand
            };
            _btnStartPairing.FlatAppearance.BorderSize = 0;
            _btnStartPairing.Click += async (s, e) => await ActionStartPairingAsync();

            // Box for Code
            var pnlCodeBox = new Panel
            {
                Location = new Point(20, 220),
                Size = new Size(740, 90),
                BackColor = Color.FromArgb(10, 15, 29)
            };
            pnlCodeBox.Paint += (s, e) =>
            {
                using var pen = new Pen(_clrCardBorder, 1);
                e.Graphics.DrawRectangle(pen, 0, 0, pnlCodeBox.Width - 1, pnlCodeBox.Height - 1);
            };

            var lblCodeLabel = new Label
            {
                Text = "SERVER-GENERATED ACTIVATION CODE (RFC 8628)",
                Font = new Font(FontFamily.GenericSansSerif, 7.5f, FontStyle.Bold),
                ForeColor = _clrGold,
                Location = new Point(12, 10),
                AutoSize = true
            };

            _lblActivationCodeLarge = new Label
            {
                Text = "READY TO CONNECT",
                Font = new Font(FontFamily.GenericMonospace, 28, FontStyle.Bold),
                ForeColor = _clrAmber,
                Dock = DockStyle.Fill,
                TextAlign = ContentAlignment.MiddleCenter
            };

            pnlCodeBox.Controls.Add(lblCodeLabel);
            pnlCodeBox.Controls.Add(_lblActivationCodeLarge);

            _lblActivationCountdown = new Label
            {
                Text = "⏳ Code valid for 15 minutes once generated",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f, FontStyle.Italic),
                ForeColor = _clrTextMuted,
                Location = new Point(20, 318),
                AutoSize = true
            };

            // Action Buttons
            _btnCopyCode = new Button
            {
                Text = "📋 Copy Code",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f, FontStyle.Bold),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(130, 36),
                Location = new Point(20, 344),
                Cursor = Cursors.Hand,
                Enabled = false
            };
            _btnCopyCode.FlatAppearance.BorderColor = _clrCardBorder;
            _btnCopyCode.Click += (s, e) =>
            {
                if (!string.IsNullOrEmpty(_enrollmentClient.CurrentUserCode))
                {
                    Clipboard.SetText(_enrollmentClient.CurrentUserCode);
                    _btnCopyCode.Text = "✅ Copied!";
                    Task.Delay(1800).ContinueWith(_ =>
                    {
                        if (!IsDisposed) Invoke((MethodInvoker)(() => _btnCopyCode.Text = "📋 Copy Code"));
                    });
                }
            };

            _btnOpenActivationBrowser = new Button
            {
                Text = "🌐 Open Activation Page",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f, FontStyle.Bold),
                BackColor = _clrGold,
                ForeColor = Color.Black,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(190, 36),
                Location = new Point(160, 344),
                Cursor = Cursors.Hand,
                Enabled = false
            };
            _btnOpenActivationBrowser.FlatAppearance.BorderSize = 0;
            _btnOpenActivationBrowser.Click += (s, e) =>
            {
                string url = _enrollmentClient.CurrentVerificationUrl ?? $"http://localhost:8080/activate?code={_enrollmentClient.CurrentUserCode}";
                try { Process.Start(new ProcessStartInfo { FileName = url, UseShellExecute = true }); } catch { }
            };

            _btnCheckStatusNow = new Button
            {
                Text = "🔄 Refresh Status",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(140, 36),
                Location = new Point(360, 344),
                Cursor = Cursors.Hand,
                Enabled = false
            };
            _btnCheckStatusNow.FlatAppearance.BorderColor = _clrCardBorder;
            _btnCheckStatusNow.Click += async (s, e) => await ActionCheckStatusNowAsync();

            _btnCancelPairing = new Button
            {
                Text = "✕ Cancel Pairing",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = _clrRed,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(130, 36),
                Location = new Point(510, 344),
                Cursor = Cursors.Hand,
                Enabled = false
            };
            _btnCancelPairing.FlatAppearance.BorderColor = _clrCardBorder;
            _btnCancelPairing.Click += (s, e) => _enrollmentClient.CancelActiveEnrollment();

            // Instructions Box
            var lblTroubleshoot = new Label
            {
                Text = "Troubleshooting: If your browser does not open automatically, open http://localhost:8080/activate and enter the code above.\n" +
                       "You must be signed in as a Tenant Admin or Org Admin to authorize endpoints.",
                Font = new Font(FontFamily.GenericSansSerif, 7.8f),
                ForeColor = _clrTextMuted,
                Location = new Point(20, 396),
                Size = new Size(740, 40)
            };

            _pnlActivationUnpaired.Controls.Add(lblUnpairedTitle);
            _pnlActivationUnpaired.Controls.Add(lblUnpairedDesc);
            _pnlActivationUnpaired.Controls.Add(_lblActivationServerUrl);
            _pnlActivationUnpaired.Controls.Add(_btnTestConnection);
            _pnlActivationUnpaired.Controls.Add(_lblConnectionTestResult);
            _pnlActivationUnpaired.Controls.Add(_btnStartPairing);
            _pnlActivationUnpaired.Controls.Add(pnlCodeBox);
            _pnlActivationUnpaired.Controls.Add(_lblActivationCountdown);
            _pnlActivationUnpaired.Controls.Add(_btnCopyCode);
            _pnlActivationUnpaired.Controls.Add(_btnOpenActivationBrowser);
            _pnlActivationUnpaired.Controls.Add(_btnCheckStatusNow);
            _pnlActivationUnpaired.Controls.Add(_btnCancelPairing);
            _pnlActivationUnpaired.Controls.Add(lblTroubleshoot);
            pnl.Controls.Add(_pnlActivationUnpaired);

            // Panel B: Paired / Authorized State
            _pnlActivationPaired = new Panel
            {
                Location = new Point(12, 12),
                Size = new Size(780, 480),
                BackColor = _clrCard,
                Visible = false
            };
            _pnlActivationPaired.Paint += (s, e) =>
            {
                using var pen = new Pen(_clrGreen, 1.5f);
                e.Graphics.DrawRectangle(pen, 0, 0, _pnlActivationPaired.Width - 1, _pnlActivationPaired.Height - 1);
            };

            var lblPairedTitle = new Label
            {
                Text = "✅ Endpoint Workstation Securely Bound & Connected",
                Font = new Font(FontFamily.GenericSansSerif, 11, FontStyle.Bold),
                ForeColor = _clrGreen,
                Location = new Point(20, 16),
                AutoSize = true
            };

            _lblPairedTenantInfo = new Label
            {
                Text = "Organization Tenant: Citibank Global",
                Font = new Font(FontFamily.GenericSansSerif, 9),
                ForeColor = Color.White,
                Location = new Point(20, 50),
                AutoSize = true
            };

            _lblPairedAgentIdInfo = new Label
            {
                Text = "Agent Registration ID: Active",
                Font = new Font(FontFamily.GenericSansSerif, 9),
                ForeColor = Color.White,
                Location = new Point(20, 80),
                AutoSize = true
            };

            var lblPairedHelp = new Label
            {
                Text = "This agent is enrolled and authenticated via DPAPI cryptographic tokens. Recordings captured on this device\n" +
                       "are synchronized directly to your tenant's Process Capture Studio workspace.",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = _clrTextMuted,
                Location = new Point(20, 115),
                Size = new Size(740, 40)
            };

            var btnOpenStudioFromPaired = new Button
            {
                Text = "🌐 Launch Process Capture Studio",
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                BackColor = _clrGold,
                ForeColor = Color.Black,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(260, 40),
                Location = new Point(20, 175),
                Cursor = Cursors.Hand
            };
            btnOpenStudioFromPaired.FlatAppearance.BorderSize = 0;
            btnOpenStudioFromPaired.Click += (s, e) => OpenWebStudio();

            _btnUnpairDevice = new Button
            {
                Text = "Unpair & Revoke Device",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = _clrRed,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(180, 40),
                Location = new Point(290, 175),
                Cursor = Cursors.Hand
            };
            _btnUnpairDevice.FlatAppearance.BorderColor = _clrCardBorder;
            _btnUnpairDevice.Click += (s, e) => ActionUnpair();

            _pnlActivationPaired.Controls.Add(lblPairedTitle);
            _pnlActivationPaired.Controls.Add(_lblPairedTenantInfo);
            _pnlActivationPaired.Controls.Add(_lblPairedAgentIdInfo);
            _pnlActivationPaired.Controls.Add(lblPairedHelp);
            _pnlActivationPaired.Controls.Add(btnOpenStudioFromPaired);
            _pnlActivationPaired.Controls.Add(_btnUnpairDevice);
            pnl.Controls.Add(_pnlActivationPaired);

            return pnl;
        }

        #endregion

        #region Tab 3: Running Application Discovery

        private Panel BuildAppsTab()
        {
            var pnl = new Panel { Dock = DockStyle.Fill, AutoScroll = true, Padding = new Padding(12) };

            var pnlToolbar = new Panel
            {
                Dock = DockStyle.Top,
                Height = 44,
                BackColor = _clrBg
            };

            var btnRefresh = new Button
            {
                Text = "🔄 Refresh Running Apps",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f, FontStyle.Bold),
                BackColor = _clrGold,
                ForeColor = Color.Black,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(180, 32),
                Location = new Point(0, 4),
                Cursor = Cursors.Hand
            };
            btnRefresh.FlatAppearance.BorderSize = 0;
            btnRefresh.Click += async (s, e) => await RefreshDiscoveredApplicationsAsync();

            _txtAppSearch = new TextBox
            {
                PlaceholderText = "Filter applications by name or process...",
                Font = new Font(FontFamily.GenericSansSerif, 9),
                BackColor = _clrCard,
                ForeColor = Color.White,
                BorderStyle = BorderStyle.FixedSingle,
                Size = new Size(260, 26),
                Location = new Point(190, 7)
            };
            _txtAppSearch.TextChanged += (s, e) => FilterDiscoveredApplications(_txtAppSearch.Text);

            _lblAppDiscoveryCount = new Label
            {
                Text = "Discovered: 0 apps (0 prohibited)",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = _clrTextMuted,
                Location = new Point(460, 12),
                AutoSize = true
            };

            pnlToolbar.Controls.Add(btnRefresh);
            pnlToolbar.Controls.Add(_txtAppSearch);
            pnlToolbar.Controls.Add(_lblAppDiscoveryCount);
            pnl.Controls.Add(pnlToolbar);

            _lvDiscoveredApps = new ListView
            {
                Dock = DockStyle.Fill,
                View = View.Details,
                CheckBoxes = true,
                FullRowSelect = true,
                GridLines = true,
                BackColor = _clrCard,
                ForeColor = Color.White,
                BorderStyle = BorderStyle.FixedSingle,
                Font = new Font(FontFamily.GenericSansSerif, 8.5f)
            };

            _lvDiscoveredApps.Columns.Add("Capture Scope", 120);
            _lvDiscoveredApps.Columns.Add("Application Name", 220);
            _lvDiscoveredApps.Columns.Add("Process Name", 140);
            _lvDiscoveredApps.Columns.Add("Window Title", 240);
            _lvDiscoveredApps.Columns.Add("Publisher", 160);
            _lvDiscoveredApps.Columns.Add("Policy Enforcement", 140);

            _lvDiscoveredApps.ItemCheck += OnAppItemCheck;
            pnl.Controls.Add(_lvDiscoveredApps);

            return pnl;
        }

        #endregion

        #region Tab 4: Shortcuts & Governance

        private Panel BuildShortcutsTab()
        {
            var pnl = new Panel { Dock = DockStyle.Fill, AutoScroll = true, Padding = new Padding(12) };

            var grpShortcuts = new GroupBox
            {
                Text = " Global Keyboard Shortcuts (System-Wide Capture Triggers) ",
                ForeColor = _clrGold,
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                Location = new Point(12, 12),
                Size = new Size(780, 280),
                BackColor = _clrCard
            };

            _lblHotkeyStatus = new Label
            {
                Text = "● Global Shortcuts Status: Initializing Registration...",
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                ForeColor = _clrGreen,
                Location = new Point(18, 28),
                AutoSize = true
            };
            grpShortcuts.Controls.Add(_lblHotkeyStatus);

            var lvShortcuts = new ListView
            {
                View = View.Details,
                FullRowSelect = true,
                GridLines = true,
                BackColor = Color.FromArgb(10, 15, 29),
                ForeColor = Color.White,
                BorderStyle = BorderStyle.FixedSingle,
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                Location = new Point(18, 56),
                Size = new Size(740, 190)
            };
            lvShortcuts.Columns.Add("Action / Function", 220);
            lvShortcuts.Columns.Add("Global Shortcut", 160);
            lvShortcuts.Columns.Add("Hook Status", 140);
            lvShortcuts.Columns.Add("Governance & Policy Enforcement", 200);

            AddShortcutRow(lvShortcuts, "Start / Resume Recording", "Ctrl + Alt + F9", "Active", "Requires Connected Status");
            AddShortcutRow(lvShortcuts, "Pause Recording", "Ctrl + Alt + F10", "Active", "Halts clock & keystrokes");
            AddShortcutRow(lvShortcuts, "Stop & Finalize Evidence", "Ctrl + Alt + F11", "Active", "Initiates secure upload");
            AddShortcutRow(lvShortcuts, "Capture Manual Screenshot", "Ctrl + Alt + F8", "Active", "Applies PII redaction");
            AddShortcutRow(lvShortcuts, "Show / Hide Agent Window", "Ctrl + Alt + F7", "Active", "Brings Control Center to front");

            grpShortcuts.Controls.Add(lvShortcuts);
            pnl.Controls.Add(grpShortcuts);

            var grpPolicy = new GroupBox
            {
                Text = " Enterprise Security Boundaries & Privacy Invariants ",
                ForeColor = _clrGold,
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                Location = new Point(12, 304),
                Size = new Size(780, 180),
                BackColor = _clrCard
            };

            var lblPolicyText = new Label
            {
                Text = "1. Prohibited Applications: Bitwarden, 1Password, KeePass, Credential Manager are hard-denied by platform policy.\n" +
                       "   Neither operators nor tenant administrators can bypass these exclusions.\n\n" +
                       "2. Zero Sensitive Keystroke Persistence: Password fields automatically suppress keystroke logging and replace\n" +
                       "   input values with sanitized tokens ([REDACTED_PASSWORD]).\n\n" +
                       "3. Device Cryptographic Binding: Tokens are encrypted on disk with Windows DPAPI (Current-User scope).\n" +
                       "   Revoked agents fail-closed immediately upon the next heartbeat.",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = Color.FromArgb(229, 231, 235),
                Location = new Point(18, 28),
                Size = new Size(740, 130)
            };
            grpPolicy.Controls.Add(lblPolicyText);
            pnl.Controls.Add(grpPolicy);

            return pnl;
        }

        private static void AddShortcutRow(ListView lv, string action, string keys, string status, string notes)
        {
            var item = new ListViewItem(action);
            item.SubItems.Add(keys);
            item.SubItems.Add(status);
            item.SubItems.Add(notes);
            lv.Items.Add(item);
        }

        #endregion

        #region Tab 5: Settings & Diagnostics

        private Panel BuildSettingsTab()
        {
            var pnl = new Panel { Dock = DockStyle.Fill, AutoScroll = true, Padding = new Padding(12) };

            var grpSettings = new GroupBox
            {
                Text = " Control Plane Configuration ",
                ForeColor = _clrGold,
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                Location = new Point(12, 12),
                Size = new Size(780, 110),
                BackColor = _clrCard
            };

            var lblServer = new Label
            {
                Text = "Server URL (ArchitectIQ Control Plane API):",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                ForeColor = Color.White,
                Location = new Point(18, 28),
                AutoSize = true
            };

            _txtServerUrlSetting = new TextBox
            {
                Text = _config.ServerUrl,
                Font = new Font(FontFamily.GenericSansSerif, 9),
                BackColor = Color.FromArgb(10, 15, 29),
                ForeColor = Color.White,
                BorderStyle = BorderStyle.FixedSingle,
                Size = new Size(420, 26),
                Location = new Point(18, 52)
            };

            var btnSaveServer = new Button
            {
                Text = "Save & Reconnect",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f, FontStyle.Bold),
                BackColor = _clrGold,
                ForeColor = Color.Black,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(140, 26),
                Location = new Point(450, 52),
                Cursor = Cursors.Hand
            };
            btnSaveServer.FlatAppearance.BorderSize = 0;
            btnSaveServer.Click += (s, e) =>
            {
                _config.ServerUrl = _txtServerUrlSetting.Text.Trim();
                MessageBox.Show("Configuration updated. Testing connection...", "ArchitectIQ", MessageBoxButtons.OK, MessageBoxIcon.Information);
                _ = ActionTestConnectionAsync();
            };

            grpSettings.Controls.Add(lblServer);
            grpSettings.Controls.Add(_txtServerUrlSetting);
            grpSettings.Controls.Add(btnSaveServer);
            pnl.Controls.Add(grpSettings);

            var grpDiag = new GroupBox
            {
                Text = " Real-Time Telemetry & Diagnostic Stream ",
                ForeColor = _clrGold,
                Font = new Font(FontFamily.GenericSansSerif, 9, FontStyle.Bold),
                Location = new Point(12, 130),
                Size = new Size(780, 360),
                BackColor = _clrCard
            };

            _txtDiagnosticsLog = new TextBox
            {
                Multiline = true,
                ReadOnly = true,
                ScrollBars = ScrollBars.Vertical,
                BackColor = Color.FromArgb(10, 15, 29),
                ForeColor = Color.FromArgb(156, 163, 175),
                Font = new Font(FontFamily.GenericMonospace, 8f),
                Location = new Point(18, 28),
                Size = new Size(740, 280)
            };

            var btnCopyLogs = new Button
            {
                Text = "📋 Copy Logs",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(120, 30),
                Location = new Point(18, 318),
                Cursor = Cursors.Hand
            };
            btnCopyLogs.FlatAppearance.BorderColor = _clrCardBorder;
            btnCopyLogs.Click += (s, e) =>
            {
                if (!string.IsNullOrEmpty(_txtDiagnosticsLog.Text))
                {
                    Clipboard.SetText(_txtDiagnosticsLog.Text);
                    btnCopyLogs.Text = "✅ Copied!";
                    Task.Delay(1500).ContinueWith(_ =>
                    {
                        if (!IsDisposed) Invoke((MethodInvoker)(() => btnCopyLogs.Text = "📋 Copy Logs"));
                    });
                }
            };

            var btnClearLogs = new Button
            {
                Text = "Clear",
                Font = new Font(FontFamily.GenericSansSerif, 8.5f),
                BackColor = Color.FromArgb(55, 65, 81),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(80, 30),
                Location = new Point(148, 318),
                Cursor = Cursors.Hand
            };
            btnClearLogs.FlatAppearance.BorderColor = _clrCardBorder;
            btnClearLogs.Click += (s, e) => _txtDiagnosticsLog.Clear();

            grpDiag.Controls.Add(_txtDiagnosticsLog);
            grpDiag.Controls.Add(btnCopyLogs);
            grpDiag.Controls.Add(btnClearLogs);
            pnl.Controls.Add(grpDiag);

            return pnl;
        }

        #endregion

        #region Global Hotkeys Registration & Processing

        private void RegisterGlobalShortcuts()
        {
            _hotkeyRegistrationStatus.Clear();

            // 1. Ctrl + Alt + F9: Start / Resume
            bool ok1 = RegisterHotKey(Handle, HOTKEY_ID_START_RESUME, MOD_CONTROL | MOD_ALT | MOD_NOREPEAT, (uint)Keys.F9);
            _hotkeyRegistrationStatus[HOTKEY_ID_START_RESUME] = ok1;

            // 2. Ctrl + Alt + F10: Pause
            bool ok2 = RegisterHotKey(Handle, HOTKEY_ID_PAUSE, MOD_CONTROL | MOD_ALT | MOD_NOREPEAT, (uint)Keys.F10);
            _hotkeyRegistrationStatus[HOTKEY_ID_PAUSE] = ok2;

            // 3. Ctrl + Alt + F11: Stop & Finalize
            bool ok3 = RegisterHotKey(Handle, HOTKEY_ID_STOP, MOD_CONTROL | MOD_ALT | MOD_NOREPEAT, (uint)Keys.F11);
            _hotkeyRegistrationStatus[HOTKEY_ID_STOP] = ok3;

            // 4. Ctrl + Alt + F8: Capture Screenshot
            bool ok4 = RegisterHotKey(Handle, HOTKEY_ID_SCREENSHOT, MOD_CONTROL | MOD_ALT | MOD_NOREPEAT, (uint)Keys.F8);
            _hotkeyRegistrationStatus[HOTKEY_ID_SCREENSHOT] = ok4;

            // 5. Ctrl + Alt + F7: Show / Hide Window
            bool ok5 = RegisterHotKey(Handle, HOTKEY_ID_TOGGLE_WINDOW, MOD_CONTROL | MOD_ALT | MOD_NOREPEAT, (uint)Keys.F7);
            _hotkeyRegistrationStatus[HOTKEY_ID_TOGGLE_WINDOW] = ok5;

            int registered = _hotkeyRegistrationStatus.Values.Count(v => v);
            if (registered == 5)
            {
                _lblHotkeyStatus.Text = "● Global Shortcuts Status: All 5 Hotkeys Active (No Collisions)";
                _lblHotkeyStatus.ForeColor = _clrGreen;
            }
            else
            {
                _lblHotkeyStatus.Text = $"● Global Shortcuts Warning: {5 - registered} shortcut(s) collided with existing applications.";
                _lblHotkeyStatus.ForeColor = _clrAmber;
            }
        }

        private void UnregisterGlobalShortcuts()
        {
            for (int i = 1; i <= 5; i++)
            {
                try { UnregisterHotKey(Handle, i); } catch { }
            }
        }

        protected override void WndProc(ref Message m)
        {
            if (m.Msg == WM_HOTKEY)
            {
                int id = m.WParam.ToInt32();
                HandleGlobalHotkey(id);
            }
            base.WndProc(ref m);
        }

        private void HandleGlobalHotkey(int hotkeyId)
        {
            switch (hotkeyId)
            {
                case HOTKEY_ID_START_RESUME:
                    if (_recorder.IsPaused) ActionResumeRecording();
                    else if (!_recorder.IsRecording) ActionStartRecording();
                    break;
                case HOTKEY_ID_PAUSE:
                    if (_recorder.IsRecording && !_recorder.IsPaused) ActionPauseRecording();
                    break;
                case HOTKEY_ID_STOP:
                    if (_recorder.IsRecording) ActionStopRecording();
                    break;
                case HOTKEY_ID_SCREENSHOT:
                    ActionCaptureScreenshot();
                    break;
                case HOTKEY_ID_TOGGLE_WINDOW:
                    if (Visible && WindowState != FormWindowState.Minimized) Hide();
                    else RestoreWindow();
                    break;
            }
        }

        #endregion

        #region Actions & Business State Handlers

        public void RestoreWindow()
        {
            Show();
            WindowState = FormWindowState.Normal;
            ShowInTaskbar = true;
            BringToFront();
            Activate();
        }

        private void RefreshOverallState()
        {
            bool isEnrolled = _config.AgentId.HasValue && !string.IsNullOrEmpty(_config.PairingToken);
            bool isRecording = _recorder.IsRecording;
            bool isPaused = _recorder.IsPaused;

            if (!isEnrolled)
            {
                _lblTopStatusPill.Text = "● NOT ACTIVATED";
                _lblTopStatusPill.ForeColor = _clrRed;
                _lblTopStatusPill.BackColor = Color.FromArgb(40, 15, 20);

                _pnlActivationUnpaired.Visible = true;
                _pnlActivationPaired.Visible = false;

                _lblDashStatus.Text = "● Status: Not Activated (Awaiting Authorization)";
                _lblDashStatus.ForeColor = _clrRed;
                _lblDashAgentId.Text = "Agent ID: None";

                _btnDashStart.Enabled = false;
                _btnDashPause.Enabled = false;
                _btnDashStop.Enabled = false;

                _trayStatusMenuItem.Text = "Status: Not Activated";
                _trayStartMenuItem.Enabled = false;
                _trayPauseMenuItem.Enabled = false;
                _trayResumeMenuItem.Enabled = false;
                _trayStopMenuItem.Enabled = false;
            }
            else
            {
                _pnlActivationUnpaired.Visible = false;
                _pnlActivationPaired.Visible = true;

                _lblPairedTenantInfo.Text = $"Organization Tenant: {_config.TenantId}";
                _lblPairedAgentIdInfo.Text = $"Agent ID: {_config.AgentId}";

                _lblDashStatus.Text = "● Status: CONNECTED & ONLINE";
                _lblDashStatus.ForeColor = _clrGreen;
                _lblDashAgentId.Text = $"Agent ID: {_config.AgentId}";
                _lblDashTenant.Text = $"Organization & Tenant: {_config.TenantId}";

                if (isRecording)
                {
                    if (isPaused)
                    {
                        _lblTopStatusPill.Text = "● RECORDING PAUSED";
                        _lblTopStatusPill.ForeColor = _clrAmber;
                        _lblTopStatusPill.BackColor = Color.FromArgb(40, 30, 10);

                        _lblDashRecordingState.Text = "● State: RECORDING PAUSED";
                        _lblDashRecordingState.ForeColor = _clrAmber;
                        _btnDashPause.Text = "▶ Resume (Ctrl+Alt+F9)";
                        _btnDashPause.Enabled = true;
                        _btnDashStart.Enabled = false;
                        _btnDashStop.Enabled = true;

                        _trayStatusMenuItem.Text = "Status: Recording Paused";
                        _trayStartMenuItem.Enabled = false;
                        _trayPauseMenuItem.Enabled = false;
                        _trayResumeMenuItem.Enabled = true;
                        _trayStopMenuItem.Enabled = true;
                    }
                    else
                    {
                        _lblTopStatusPill.Text = "● RECORDING ACTIVE";
                        _lblTopStatusPill.ForeColor = _clrRed;
                        _lblTopStatusPill.BackColor = Color.FromArgb(40, 15, 20);

                        _lblDashRecordingState.Text = "● State: RECORDING ACTIVE";
                        _lblDashRecordingState.ForeColor = _clrRed;
                        _btnDashPause.Text = "⏸ Pause (Ctrl+Alt+F10)";
                        _btnDashPause.Enabled = true;
                        _btnDashStart.Enabled = false;
                        _btnDashStop.Enabled = true;

                        _trayStatusMenuItem.Text = "Status: Recording Active";
                        _trayStartMenuItem.Enabled = false;
                        _trayPauseMenuItem.Enabled = true;
                        _trayResumeMenuItem.Enabled = false;
                        _trayStopMenuItem.Enabled = true;
                    }
                }
                else
                {
                    _lblTopStatusPill.Text = "● CONNECTED (IDLE)";
                    _lblTopStatusPill.ForeColor = _clrGreen;
                    _lblTopStatusPill.BackColor = Color.FromArgb(15, 35, 25);

                    _lblDashRecordingState.Text = "● State: IDLE (Ready for Governed Capture)";
                    _lblDashRecordingState.ForeColor = _clrTextMuted;

                    _btnDashStart.Enabled = true;
                    _btnDashPause.Enabled = false;
                    _btnDashStop.Enabled = false;

                    _trayStatusMenuItem.Text = "Status: Connected & Idle";
                    _trayStartMenuItem.Enabled = true;
                    _trayPauseMenuItem.Enabled = false;
                    _trayResumeMenuItem.Enabled = false;
                    _trayStopMenuItem.Enabled = false;
                }
            }

            _trayIcon.Text = $"ArchitectIQ Process Capture ({(_recorder.IsRecording ? "Recording" : (isEnrolled ? "Online" : "Unpaired"))})";
        }

        private void ActionStartRecording()
        {
            if (!_config.AgentId.HasValue || string.IsNullOrEmpty(_config.PairingToken))
            {
                MessageBox.Show("Please pair and authorize this device in Web Studio before starting a recording.", "Authorization Required", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                SwitchTab(1);
                return;
            }

            if (_recorder.IsRecording) return;

            var newSessionId = Guid.NewGuid();
            string targetApp = _selectedProcessNames.Count > 0 ? string.Join(", ", _selectedProcessNames) : "Desktop Composite";

            _recorder.StartSession(newSessionId, targetApp, null);
            _recordingTimer.Start();
            RefreshOverallState();
            _trayIcon.ShowBalloonTip(3000, "ArchitectIQ Recording Started", $"Capturing workflow session for {targetApp}.", ToolTipIcon.Info);
        }

        private void ActionPauseRecording()
        {
            if (_recorder.IsRecording && !_recorder.IsPaused)
            {
                _recorder.Pause();
                RefreshOverallState();
                _trayIcon.ShowBalloonTip(2000, "ArchitectIQ", "Recording paused.", ToolTipIcon.Info);
            }
        }

        private void ActionResumeRecording()
        {
            if (_recorder.IsRecording && _recorder.IsPaused)
            {
                _recorder.Resume();
                RefreshOverallState();
                _trayIcon.ShowBalloonTip(2000, "ArchitectIQ", "Recording resumed.", ToolTipIcon.Info);
            }
        }

        private void ActionStopRecording()
        {
            if (_recorder.IsRecording)
            {
                _recorder.Stop();
                _recordingTimer.Stop();
                RefreshOverallState();
                _trayIcon.ShowBalloonTip(3000, "ArchitectIQ Recording Finalized", "Evidence chunks securely spooled and finalizing upload.", ToolTipIcon.Info);
            }
        }

        private void ActionCaptureScreenshot()
        {
            var id = _recorder.CaptureManualScreenshot();
            _trayIcon.ShowBalloonTip(2000, "Evidence Captured", "Manual keyframe screenshot captured with privacy filters.", ToolTipIcon.Info);
        }

        private async Task ActionTestConnectionAsync()
        {
            _btnTestConnection.Enabled = false;
            _lblConnectionTestResult.Text = "Testing...";
            _lblConnectionTestResult.ForeColor = _clrGold;

            var (ok, msg, latency) = await _enrollmentClient.TestConnectionAsync();
            _lblConnectionTestResult.Text = msg;
            _lblConnectionTestResult.ForeColor = ok ? _clrGreen : _clrRed;
            _btnTestConnection.Enabled = true;
        }

        private async Task ActionStartPairingAsync()
        {
            _btnStartPairing.Enabled = false;
            _lblActivationCodeLarge.Text = "CONTACTING SERVER...";
            _lblActivationCodeLarge.ForeColor = _clrGold;

            _ = Task.Run(async () =>
            {
                try
                {
                    await _enrollmentClient.StartInteractiveEnrollmentAsync(
                        _config.AgentHostname,
                        _config.HardwareFingerprint ?? "hw_unknown");
                }
                catch (Exception ex)
                {
                    Invoke((MethodInvoker)(() =>
                    {
                        _lblActivationCodeLarge.Text = "SERVER ERROR";
                        _lblActivationCodeLarge.ForeColor = _clrRed;
                        _btnStartPairing.Enabled = true;
                        MessageBox.Show($"Enrollment request failed: {ex.Message}", "Connection Error", MessageBoxButtons.OK, MessageBoxIcon.Error);
                    }));
                }
            });
        }

        private async Task ActionCheckStatusNowAsync()
        {
            _btnCheckStatusNow.Enabled = false;
            _btnCheckStatusNow.Text = "Checking...";
            bool approved = await _enrollmentClient.CheckAuthorizationStatusNowAsync();
            if (!approved)
            {
                MessageBox.Show("Workstation authorization is still pending in Web Studio.\n\nPlease open Web Studio, click 'Pair Agent', and confirm the 8-character code.", "Authorization Pending", MessageBoxButtons.OK, MessageBoxIcon.Information);
            }
            _btnCheckStatusNow.Text = "🔄 Refresh Status";
            _btnCheckStatusNow.Enabled = true;
        }

        private void ActionUnpair()
        {
            var confirm = MessageBox.Show(
                "Are you sure you want to unpair this workstation? All local DPAPI credentials will be cleared.",
                "Confirm Unpair",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Question);

            if (confirm == DialogResult.Yes)
            {
                _enrollmentClient.ClearStoredToken();
                _config.PairingToken = null;
                _config.AgentId = null;
                _config.TenantId = Guid.Empty;
                RefreshOverallState();
                SwitchTab(1);
            }
        }

        private void OnDeviceCodeReceived(string userCode, string verificationUrl)
        {
            if (InvokeRequired)
            {
                Invoke((MethodInvoker)(() => OnDeviceCodeReceived(userCode, verificationUrl)));
                return;
            }

            _lblActivationCodeLarge.Text = userCode;
            _lblActivationCodeLarge.ForeColor = _clrAmber;
            _btnCopyCode.Enabled = true;
            _btnOpenActivationBrowser.Enabled = true;
            _btnCheckStatusNow.Enabled = true;
            _btnCancelPairing.Enabled = true;
            _btnStartPairing.Enabled = false;

            _activationCountdownTimer.Start();
            UpdateActivationCountdownDisplay();
        }

        private void OnDeviceEnrolled(EnrollmentTokenResponse res)
        {
            if (InvokeRequired)
            {
                Invoke((MethodInvoker)(() => OnDeviceEnrolled(res)));
                return;
            }

            _activationCountdownTimer.Stop();
            _config.PairingToken = res.access_token;
            if (Guid.TryParse(res.agent_id, out var aid)) _config.AgentId = aid;
            if (Guid.TryParse(res.tenant_id, out var tid)) _config.TenantId = tid;

            _uploader.UpdateToken(res.access_token);
            RefreshOverallState();
            SwitchTab(0);

            _trayIcon.ShowBalloonTip(4000, "ArchitectIQ Connected", $"Workstation successfully authorized for Tenant {res.tenant_id}!", ToolTipIcon.Info);
        }

        private void OnEnrollmentCancelled()
        {
            if (InvokeRequired)
            {
                Invoke((MethodInvoker)OnEnrollmentCancelled);
                return;
            }

            _activationCountdownTimer.Stop();
            _lblActivationCodeLarge.Text = "READY TO CONNECT";
            _lblActivationCodeLarge.ForeColor = _clrAmber;
            _lblActivationCountdown.Text = "⏳ Code valid for 15 minutes once generated";

            _btnStartPairing.Enabled = true;
            _btnCopyCode.Enabled = false;
            _btnOpenActivationBrowser.Enabled = false;
            _btnCheckStatusNow.Enabled = false;
            _btnCancelPairing.Enabled = false;
        }

        private void OnRecordingStateChanged(bool isRecording)
        {
            if (InvokeRequired)
            {
                Invoke((MethodInvoker)(() => OnRecordingStateChanged(isRecording)));
                return;
            }
            RefreshOverallState();
        }

        private void UpdateRecordingTimerDisplay()
        {
            var el = _recorder.ElapsedTime;
            _lblDashTimer.Text = $"⏱ Recording Time: {el:hh\\:mm\\:ss}";
            _lblDashUploadQueue.Text = $"Upload Queue: {_uploader.PendingQueueCount} pending chunks | Encrypted Buffer: OK";
        }

        private void UpdateActivationCountdownDisplay()
        {
            if (_enrollmentClient.CodeExpirationTimeUtc.HasValue)
            {
                var remaining = _enrollmentClient.CodeExpirationTimeUtc.Value - DateTime.UtcNow;
                if (remaining.TotalSeconds > 0)
                {
                    _lblActivationCountdown.Text = $"⏳ Activation code expires in: {remaining:mm\\:ss}";
                }
                else
                {
                    _lblActivationCountdown.Text = "⚠️ Activation code expired. Please generate a new code.";
                    _activationCountdownTimer.Stop();
                }
            }
        }

        private async Task RefreshDiscoveredApplicationsAsync()
        {
            try
            {
                var apps = await Task.Run(() => AppDiscovery.DiscoverRunningApplications());
                Invoke((MethodInvoker)(() =>
                {
                    _discoveredApps.Clear();
                    _discoveredApps.AddRange(apps);
                    FilterDiscoveredApplications(_txtAppSearch?.Text ?? "");
                }));
            }
            catch { }
        }

        private void FilterDiscoveredApplications(string filter)
        {
            _lvDiscoveredApps.BeginUpdate();
            _lvDiscoveredApps.Items.Clear();

            int prohibitedCount = 0;
            foreach (var app in _discoveredApps)
            {
                bool isProhibited = string.Equals(app.Policy, "DENY", StringComparison.OrdinalIgnoreCase) ||
                                    app.ProcessName.Contains("1password", StringComparison.OrdinalIgnoreCase) ||
                                    app.ProcessName.Contains("bitwarden", StringComparison.OrdinalIgnoreCase) ||
                                    app.ProcessName.Contains("keepass", StringComparison.OrdinalIgnoreCase);

                if (isProhibited) prohibitedCount++;

                if (!string.IsNullOrWhiteSpace(filter))
                {
                    bool match = app.DisplayName.Contains(filter, StringComparison.OrdinalIgnoreCase) ||
                                 app.ProcessName.Contains(filter, StringComparison.OrdinalIgnoreCase);
                    if (!match) continue;
                }

                string firstWindow = app.Windows.Count > 0 ? app.Windows[0].Title : "(No active top window)";
                var item = new ListViewItem(isProhibited ? "Prohibited" : "Capture");
                item.SubItems.Add(app.DisplayName);
                item.SubItems.Add(app.ProcessName);
                item.SubItems.Add(firstWindow);
                item.SubItems.Add(app.Publisher ?? "Unknown Publisher");
                item.SubItems.Add(isProhibited ? "PROHIBITED (Denied)" : "ALLOW");

                if (isProhibited)
                {
                    item.ForeColor = _clrRed;
                    item.Checked = false;
                }
                else
                {
                    item.ForeColor = Color.White;
                    item.Checked = _selectedProcessNames.Contains(app.ProcessName);
                }

                item.Tag = app;
                _lvDiscoveredApps.Items.Add(item);
            }

            _lblAppDiscoveryCount.Text = $"Discovered: {_discoveredApps.Count} apps ({prohibitedCount} prohibited)";
            _lvDiscoveredApps.EndUpdate();
        }

        private void OnAppItemCheck(object? sender, ItemCheckEventArgs e)
        {
            if (e.Index < 0 || e.Index >= _lvDiscoveredApps.Items.Count) return;

            var item = _lvDiscoveredApps.Items[e.Index];
            if (item.Tag is DiscoveredAppDto app)
            {
                bool isProhibited = string.Equals(app.Policy, "DENY", StringComparison.OrdinalIgnoreCase) ||
                                    app.ProcessName.Contains("1password", StringComparison.OrdinalIgnoreCase) ||
                                    app.ProcessName.Contains("bitwarden", StringComparison.OrdinalIgnoreCase) ||
                                    app.ProcessName.Contains("keepass", StringComparison.OrdinalIgnoreCase);

                if (isProhibited && e.NewValue == CheckState.Checked)
                {
                    e.NewValue = CheckState.Unchecked;
                    MessageBox.Show($"Application '{app.ProcessName}' is prohibited by enterprise security policy and cannot be included in process capture.", "Security Boundary Enforcement", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                    return;
                }

                if (e.NewValue == CheckState.Checked)
                {
                    _selectedProcessNames.Add(app.ProcessName);
                }
                else
                {
                    _selectedProcessNames.Remove(app.ProcessName);
                }

                _lblDashSelectedAppsCount.Text = _selectedProcessNames.Count > 0
                    ? $"Target Applications Selected: {_selectedProcessNames.Count} active ({string.Join(", ", _selectedProcessNames.Take(3))}{(_selectedProcessNames.Count > 3 ? "..." : "")})"
                    : "Target Applications Selected: All running desktop windows";
            }
        }

        private void AppendDiagnosticLog(string message)
        {
            if (InvokeRequired)
            {
                try { Invoke((MethodInvoker)(() => AppendDiagnosticLog(message))); } catch { }
                return;
            }

            if (_txtDiagnosticsLog != null && !_txtDiagnosticsLog.IsDisposed)
            {
                string line = $"[{DateTime.UtcNow:HH:mm:ss.fff}] {message}";
                _txtDiagnosticsLog.AppendText(line + Environment.NewLine);
            }
        }

        private void OpenWebStudio()
        {
            try
            {
                Process.Start(new ProcessStartInfo { FileName = "http://localhost:8080", UseShellExecute = true });
            }
            catch { }
        }

        protected override void OnShown(EventArgs e)
        {
            base.OnShown(e);
            WindowState = FormWindowState.Normal;
            ShowInTaskbar = true;
            BringToFront();
            Activate();
        }

        #endregion
    }
}
