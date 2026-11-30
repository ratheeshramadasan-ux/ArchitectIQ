using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Windows.Forms;

namespace ArchitectIQ.Capture.Agent
{
    public class TrayApplicationContext : ApplicationContext
    {
        private readonly NotifyIcon _trayIcon;
        private readonly AutomationRecorder _recorder;
        private readonly AgentConfig _config;
        private readonly Icon _appIcon;
        private Form? _statusForm;

        private ToolStripMenuItem _statusMenuItem = null!;
        private ToolStripMenuItem _pauseResumeMenuItem = null!;
        private ToolStripMenuItem _stopMenuItem = null!;

        public TrayApplicationContext(AutomationRecorder recorder, AgentConfig config, bool startMinimized = false)
        {
            _recorder = recorder;
            _config = config;
            _appIcon = LoadAppIcon();

            var contextMenu = new ContextMenuStrip();

            var headerItem = new ToolStripMenuItem("ArchitectIQ Process Capture")
            {
                Enabled = false,
                Font = new Font(SystemFonts.DefaultFont, FontStyle.Bold)
            };
            contextMenu.Items.Add(headerItem);

            _statusMenuItem = new ToolStripMenuItem($"Endpoint: {config.AgentHostname} (Online)")
            {
                Enabled = false
            };
            contextMenu.Items.Add(_statusMenuItem);
            contextMenu.Items.Add(new ToolStripSeparator());

            var controlCenterItem = new ToolStripMenuItem("Agent Control Center...", null, (s, e) => ShowStatusWindow())
            {
                Font = new Font(SystemFonts.DefaultFont, FontStyle.Bold)
            };
            contextMenu.Items.Add(controlCenterItem);

            _pauseResumeMenuItem = new ToolStripMenuItem("Pause Recording", null, OnPauseResumeClicked)
            {
                Enabled = false
            };
            contextMenu.Items.Add(_pauseResumeMenuItem);

            _stopMenuItem = new ToolStripMenuItem("Stop & Finalize", null, OnStopClicked)
            {
                Enabled = false
            };
            contextMenu.Items.Add(_stopMenuItem);
            contextMenu.Items.Add(new ToolStripSeparator());

            contextMenu.Items.Add(new ToolStripMenuItem("Open Process Capture Studio...", null, OnOpenStudioClicked));
            contextMenu.Items.Add(new ToolStripMenuItem("Diagnostics & Telemetry...", null, OnDiagnosticsClicked));
            contextMenu.Items.Add(new ToolStripSeparator());

            contextMenu.Items.Add(new ToolStripMenuItem("Exit Agent", null, OnExitClicked));

            _trayIcon = new NotifyIcon
            {
                Icon = _appIcon,
                ContextMenuStrip = contextMenu,
                Text = "ArchitectIQ Process Capture Agent (Online)",
                Visible = true
            };

            _trayIcon.DoubleClick += (s, e) => ShowStatusWindow();
            _recorder.RecordingStateChanged += OnRecordingStateChanged;

            // Notify user of background runtime availability
            try
            {
                _trayIcon.ShowBalloonTip(4000, "ArchitectIQ Process Capture", "Agent is running. Click here or right-click tray icon to manage capture.", ToolTipIcon.Info);
            }
            catch { }

            if (!startMinimized)
            {
                ShowStatusWindow();
            }
        }

        private static Icon LoadAppIcon()
        {
            try
            {
                string iconPath = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app.ico");
                if (File.Exists(iconPath))
                {
                    return new Icon(iconPath);
                }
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

        public void ShowStatusWindow()
        {
            if (_statusForm != null && !_statusForm.IsDisposed)
            {
                _statusForm.WindowState = FormWindowState.Normal;
                _statusForm.BringToFront();
                _statusForm.Activate();
                return;
            }

            _statusForm = new Form
            {
                Text = "ArchitectIQ Process Capture Agent",
                Icon = _appIcon,
                Width = 560,
                Height = 440,
                FormBorderStyle = FormBorderStyle.FixedDialog,
                MaximizeBox = false,
                StartPosition = FormStartPosition.CenterScreen,
                BackColor = Color.FromArgb(17, 24, 39),
                ForeColor = Color.White
            };

            // Header Banner
            var pnlHeader = new Panel
            {
                Dock = DockStyle.Top,
                Height = 70,
                BackColor = Color.FromArgb(10, 15, 29),
                Padding = new Padding(20, 12, 20, 12)
            };

            var lblTitle = new Label
            {
                Text = "ArchitectIQ Process Capture Agent",
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 13, FontStyle.Bold),
                ForeColor = Color.FromArgb(186, 151, 49),
                AutoSize = true,
                Location = new Point(20, 14)
            };

            var lblSubtitle = new Label
            {
                Text = "Enterprise Governed Process Mining & Endpoint Capture Runtime",
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 8.5f, FontStyle.Regular),
                ForeColor = Color.FromArgb(156, 163, 175),
                AutoSize = true,
                Location = new Point(20, 38)
            };

            pnlHeader.Controls.Add(lblTitle);
            pnlHeader.Controls.Add(lblSubtitle);
            _statusForm.Controls.Add(pnlHeader);

            // Body Panel
            var pnlBody = new Panel
            {
                Dock = DockStyle.Fill,
                Padding = new Padding(24, 80, 24, 16)
            };

            // Status Card
            var grpStatus = new GroupBox
            {
                Text = " Endpoint Connectivity & Governance ",
                ForeColor = Color.FromArgb(186, 151, 49),
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 9, FontStyle.Bold),
                Location = new Point(24, 85),
                Size = new Size(496, 175)
            };

            bool isRecording = _recorder.IsRecording;
            string statusText = isRecording ? "RECORDING ACTIVE" : (_config.AgentId.HasValue ? "ONLINE / IDLE" : "AWAITING PAIRING");
            Color statusColor = isRecording ? Color.FromArgb(239, 68, 68) : (_config.AgentId.HasValue ? Color.FromArgb(16, 185, 129) : Color.FromArgb(245, 158, 11));

            var lblStatusIndicator = new Label
            {
                Text = $"● Status: {statusText}",
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 10, FontStyle.Bold),
                ForeColor = statusColor,
                Location = new Point(20, 28),
                AutoSize = true
            };

            var lblHost = new Label
            {
                Text = $"Workstation Host: {Environment.MachineName} ({Environment.UserName})",
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 8.5f),
                ForeColor = Color.FromArgb(229, 231, 235),
                Location = new Point(20, 56),
                AutoSize = true
            };

            var lblTenant = new Label
            {
                Text = $"Tenant Binding: {(_config.TenantId == Guid.Empty ? "Not yet bound to organization" : _config.TenantId.ToString())}",
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 8.5f),
                ForeColor = Color.FromArgb(229, 231, 235),
                Location = new Point(20, 80),
                AutoSize = true
            };

            var lblAgentId = new Label
            {
                Text = $"Agent ID: {(_config.AgentId.HasValue ? _config.AgentId.Value.ToString() : "Pending RFC 8628 Authorization")}",
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 8.5f),
                ForeColor = Color.FromArgb(229, 231, 235),
                Location = new Point(20, 104),
                AutoSize = true
            };

            var lblEndpoint = new Label
            {
                Text = $"Control Plane: {_config.ServerUrl}",
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 8.5f),
                ForeColor = Color.FromArgb(156, 163, 175),
                Location = new Point(20, 128),
                AutoSize = true
            };

            grpStatus.Controls.Add(lblStatusIndicator);
            grpStatus.Controls.Add(lblHost);
            grpStatus.Controls.Add(lblTenant);
            grpStatus.Controls.Add(lblAgentId);
            grpStatus.Controls.Add(lblEndpoint);
            _statusForm.Controls.Add(grpStatus);

            // Action Buttons
            int btnY = 280;

            var btnOpenStudio = new Button
            {
                Text = "Open Web Studio",
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 9, FontStyle.Bold),
                BackColor = Color.FromArgb(186, 151, 49),
                ForeColor = Color.Black,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(150, 36),
                Location = new Point(24, btnY),
                Cursor = Cursors.Hand
            };
            btnOpenStudio.FlatAppearance.BorderSize = 0;
            btnOpenStudio.Click += (s, e) => OnOpenStudioClicked(s, e);

            var btnDiagnostics = new Button
            {
                Text = "Diagnostics",
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 9),
                BackColor = Color.FromArgb(31, 41, 55),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(110, 36),
                Location = new Point(184, btnY),
                Cursor = Cursors.Hand
            };
            btnDiagnostics.FlatAppearance.BorderColor = Color.FromArgb(75, 85, 99);
            btnDiagnostics.Click += (s, e) => OnDiagnosticsClicked(s, e);

            var btnMinimize = new Button
            {
                Text = "Minimize to Tray",
                Font = new Font(SystemFonts.DefaultFont.FontFamily, 9),
                BackColor = Color.FromArgb(31, 41, 55),
                ForeColor = Color.White,
                FlatStyle = FlatStyle.Flat,
                Size = new Size(130, 36),
                Location = new Point(390, btnY),
                Cursor = Cursors.Hand
            };
            btnMinimize.FlatAppearance.BorderColor = Color.FromArgb(75, 85, 99);
            btnMinimize.Click += (s, e) => _statusForm.Hide();

            _statusForm.Controls.Add(btnOpenStudio);
            _statusForm.Controls.Add(btnDiagnostics);
            _statusForm.Controls.Add(btnMinimize);

            // When closed with 'X', hide to tray instead of exiting process
            _statusForm.FormClosing += (s, e) =>
            {
                if (e.CloseReason == CloseReason.UserClosing)
                {
                    e.Cancel = true;
                    _statusForm.Hide();
                    _trayIcon.ShowBalloonTip(2000, "ArchitectIQ", "Agent minimized to system tray. Double-click icon to re-open.", ToolTipIcon.Info);
                }
            };

            _statusForm.Show();
        }

        private void OnRecordingStateChanged(bool isRecording)
        {
            if (_trayIcon.ContextMenuStrip?.InvokeRequired == true)
            {
                _trayIcon.ContextMenuStrip.Invoke((MethodInvoker)(() => UpdateRecordingUi(isRecording)));
            }
            else
            {
                UpdateRecordingUi(isRecording);
            }
        }

        private void UpdateRecordingUi(bool isRecording)
        {
            if (isRecording)
            {
                _trayIcon.Text = "ArchitectIQ: RECORDING ACTIVE";
                _statusMenuItem.Text = $"Status: RECORDING ({_config.AgentHostname})";
                _pauseResumeMenuItem.Enabled = true;
                _pauseResumeMenuItem.Text = "Pause Recording";
                _stopMenuItem.Enabled = true;
            }
            else
            {
                _trayIcon.Text = "ArchitectIQ Process Capture Agent (Online)";
                _statusMenuItem.Text = $"Endpoint: {_config.AgentHostname} (Online)";
                _pauseResumeMenuItem.Enabled = false;
                _pauseResumeMenuItem.Text = "Pause Recording";
                _stopMenuItem.Enabled = false;
            }
        }

        private void OnPauseResumeClicked(object? sender, EventArgs e)
        {
            if (_pauseResumeMenuItem.Text == "Pause Recording")
            {
                _recorder.Pause();
                _pauseResumeMenuItem.Text = "Resume Recording";
                _trayIcon.Text = "ArchitectIQ: Recording Paused";
            }
            else
            {
                _recorder.Resume();
                _pauseResumeMenuItem.Text = "Pause Recording";
                _trayIcon.Text = "ArchitectIQ: RECORDING ACTIVE";
            }
        }

        private void OnStopClicked(object? sender, EventArgs e)
        {
            _recorder.Stop();
        }

        private void OnOpenStudioClicked(object? sender, EventArgs e)
        {
            try
            {
                Process.Start(new ProcessStartInfo
                {
                    FileName = "http://localhost:8080",
                    UseShellExecute = true
                });
            }
            catch (Exception ex)
            {
                MessageBox.Show($"Unable to open browser: {ex.Message}", "ArchitectIQ", MessageBoxButtons.OK, MessageBoxIcon.Error);
            }
        }

        private void OnDiagnosticsClicked(object? sender, EventArgs e)
        {
            using var currentProcess = Process.GetCurrentProcess();
            long memMb = currentProcess.WorkingSet64 / (1024 * 1024);

            string msg = $"ArchitectIQ Process Capture Agent v{_config.AgentVersion}\n" +
                         $"Hostname: {_config.AgentHostname}\n" +
                         $"Agent ID: {_config.AgentId}\n" +
                         $"Tenant ID: {_config.TenantId}\n" +
                         $"Hardware Fingerprint: {_config.HardwareFingerprint}\n" +
                         $"Working Memory: {memMb} MB\n" +
                         $"Server Endpoint: {_config.ServerUrl}\n\n" +
                         $"Security Status: Fail-closed PII protection active.";

            MessageBox.Show(msg, "Agent Diagnostics & Health", MessageBoxButtons.OK, MessageBoxIcon.Information);
        }

        private void OnExitClicked(object? sender, EventArgs e)
        {
            var res = MessageBox.Show(
                "Are you sure you want to exit the ArchitectIQ Process Capture Agent?\n\nActive recordings and background discovery will be halted.",
                "Exit ArchitectIQ Agent",
                MessageBoxButtons.YesNo,
                MessageBoxIcon.Question);

            if (res == DialogResult.Yes)
            {
                _recorder.Stop();
                _trayIcon.Visible = false;
                Application.Exit();
            }
        }

        protected override void Dispose(bool disposing)
        {
            if (disposing)
            {
                _recorder.RecordingStateChanged -= OnRecordingStateChanged;
                _trayIcon.Dispose();
                _statusForm?.Dispose();
            }
            base.Dispose(disposing);
        }
    }
}
