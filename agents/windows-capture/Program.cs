using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;

namespace ArchitectIQ.Capture.Agent
{
    public static class Program
    {
        [STAThread]
        public static void Main(string[] args)
        {
            // Configure crash resilience and logging
            AppDomain.CurrentDomain.UnhandledException += (s, e) =>
            {
                string msg = e.ExceptionObject?.ToString() ?? "Unknown unhandled exception";
                Log("FATAL_CRASH", msg);
                MessageBox.Show(
                    $"ArchitectIQ Process Capture Agent encountered an unhandled exception:\n\n{msg}\n\nLog file written to: {GetLogFilePath()}",
                    "ArchitectIQ Process Capture - Critical Error",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error);
            };

            Application.ThreadException += (s, e) =>
            {
                Log("UI_EXCEPTION", e.Exception.ToString());
                MessageBox.Show(
                    $"ArchitectIQ UI error:\n\n{e.Exception.Message}",
                    "ArchitectIQ UI Error",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Warning);
            };

            TaskScheduler.UnobservedTaskException += (s, e) =>
            {
                Log("ASYNC_EXCEPTION", e.Exception.ToString());
                e.SetObserved();
            };

            try
            {
                Application.SetHighDpiMode(HighDpiMode.PerMonitorV2);
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);

                Log("STARTUP", $"ArchitectIQ Process Capture Agent starting. Args: {string.Join(" ", args)}");

                var config = LoadOrCreateConfig();

                bool startMinimized = args.Any(a =>
                    a.Equals("--tray", StringComparison.OrdinalIgnoreCase) ||
                    a.Equals("/tray", StringComparison.OrdinalIgnoreCase) ||
                    a.Equals("-tray", StringComparison.OrdinalIgnoreCase));

                var offlineBuffer = new OfflineBuffer();
                offlineBuffer.LogMessage += msg => Log("BUFFER", msg);

                using var uploader = new EvidenceUploader(config);
                uploader.LogMessage += msg => Log("UPLOADER", msg);
                uploader.Start();

                using var recorder = new AutomationRecorder(uploader);
                recorder.LogMessage += msg => Log("RECORDER", msg);

                var banner = new ConsentBanner(recorder);
                banner.StopRequested += () =>
                {
                    recorder.Stop();
                    banner.HideBanner();
                    Log("BANNER", "Operator manually terminated recording from sticky banner.");
                };

                recorder.RecordingStateChanged += isRecording =>
                {
                    banner.Invoke((MethodInvoker)delegate
                    {
                        if (isRecording)
                            banner.ShowBanner();
                        else
                            banner.HideBanner();
                    });
                };

                // Check or initiate enrollment in the background without blocking the UI
                var enrollmentClient = new EnrollmentClient(config.ServerUrl);
                enrollmentClient.LogMessage += msg => Log("ENROLLMENT", msg);

                if (enrollmentClient.TryLoadStoredToken(out var token, out var agentId, out var tenantId))
                {
                    config.PairingToken = token;
                    if (agentId.HasValue) config.AgentId = agentId;
                    if (tenantId.HasValue) config.TenantId = tenantId.Value;
                    Log("AUTH", $"Device authenticated for Tenant: {config.TenantId} (Agent ID: {config.AgentId})");
                }
                else
                {
                    Log("AUTH", "Device not yet enrolled. Starting background device authorization listener...");
                    Task.Run(async () =>
                    {
                        try
                        {
                            var res = await enrollmentClient.StartInteractiveEnrollmentAsync(
                                config.AgentHostname,
                                config.HardwareFingerprint ?? "hw_unknown");

                            if (res != null)
                            {
                                config.PairingToken = res.access_token;
                                if (Guid.TryParse(res.agent_id, out var aid)) config.AgentId = aid;
                                if (Guid.TryParse(res.tenant_id, out var tid)) config.TenantId = tid;
                                uploader.UpdateToken(res.access_token);
                                Log("AUTH", $"Enrollment completed successfully. Agent ID: {config.AgentId}");
                            }
                        }
                        catch (Exception ex)
                        {
                            Log("ENROLL_TASK_ERR", ex.ToString());
                        }
                    });
                }

                // Start background heartbeat loop
                var cts = new CancellationTokenSource();
                Task.Run(() => HeartbeatLoopAsync(config, recorder, uploader, banner, cts.Token));

                // Initialize Primary Desktop GUI Window
                var mainForm = new AgentControlCenterForm(recorder, uploader, enrollmentClient, config);
                if (startMinimized)
                {
                    mainForm.WindowState = FormWindowState.Minimized;
                    mainForm.ShowInTaskbar = false;
                    mainForm.Hide();
                }
                else
                {
                    mainForm.WindowState = FormWindowState.Normal;
                    mainForm.ShowInTaskbar = true;
                    mainForm.Show();
                    mainForm.BringToFront();
                    mainForm.Activate();
                }

                Application.Run(mainForm);

                cts.Cancel();
                Log("SHUTDOWN", "ArchitectIQ Process Capture Agent terminated cleanly.");
            }
            catch (Exception ex)
            {
                Log("FATAL_MAIN", ex.ToString());
                MessageBox.Show(
                    $"Failed to start ArchitectIQ Process Capture Agent:\n\n{ex.Message}\n\nDetails logged to:\n{GetLogFilePath()}",
                    "ArchitectIQ Startup Failure",
                    MessageBoxButtons.OK,
                    MessageBoxIcon.Error);
            }
        }

        private static string GetLogFilePath()
        {
            string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ArchitectIQ", "ProcessCaptureAgent");
            Directory.CreateDirectory(dir);
            return Path.Combine(dir, "agent.log");
        }

        private static void Log(string tag, string message)
        {
            try
            {
                string path = GetLogFilePath();
                string line = $"[{DateTime.UtcNow:yyyy-MM-dd HH:mm:ss.fff}] [{tag}] {message}";
                Console.WriteLine(line);
                File.AppendAllText(path, line + Environment.NewLine);
            }
            catch { }
        }

        private static AgentConfig LoadOrCreateConfig()
        {
            string configDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "ArchitectIQ", "ProcessCaptureAgent");
            Directory.CreateDirectory(configDir);
            string configPath = Path.Combine(configDir, "agent-config.json");

            AgentConfig config;

            if (File.Exists(configPath))
            {
                try
                {
                    string json = File.ReadAllText(configPath);
                    config = JsonSerializer.Deserialize<AgentConfig>(json) ?? new AgentConfig();
                }
                catch
                {
                    config = new AgentConfig();
                }
            }
            else
            {
                config = new AgentConfig
                {
                    ServerUrl = "http://localhost:8000",
                    TenantId = Guid.Empty,
                    HardwareFingerprint = GenerateHardwareFingerprint(),
                };
                File.WriteAllText(configPath, JsonSerializer.Serialize(config, new JsonSerializerOptions { WriteIndented = true }));
            }

            if (string.IsNullOrEmpty(config.HardwareFingerprint))
            {
                config.HardwareFingerprint = GenerateHardwareFingerprint();
            }

            return config;
        }

        private static string GenerateHardwareFingerprint()
        {
            using var sha = SHA256.Create();
            string raw = $"{Environment.MachineName}-{Environment.UserName}-{Environment.ProcessorCount}-{Environment.OSVersion}";
            byte[] bytes = sha.ComputeHash(Encoding.UTF8.GetBytes(raw));
            return BitConverter.ToString(bytes).Replace("-", "").ToLowerInvariant().Substring(0, 32);
        }

        private static async Task HeartbeatLoopAsync(
            AgentConfig config,
            AutomationRecorder recorder,
            EvidenceUploader uploader,
            ConsentBanner banner,
            CancellationToken ct)
        {
            using var client = new HttpClient();
            client.Timeout = TimeSpan.FromSeconds(5);

            while (!ct.IsCancellationRequested)
            {
                try
                {
                    if (config.AgentId.HasValue && !string.IsNullOrEmpty(config.PairingToken))
                    {
                        var req = new AgentHeartbeatRequest
                        {
                            AgentId = config.AgentId.Value,
                            PairingToken = config.PairingToken,
                            Status = "ONLINE",
                            ActiveSessionId = recorder.CurrentSessionId,
                        };

                        var json = JsonSerializer.Serialize(req);
                        var content = new StringContent(json, Encoding.UTF8, "application/json");

                        var url = $"{config.ServerUrl}/api/v1/capture/agents/{config.AgentId.Value}/heartbeat";
                        var resp = await client.PostAsync(url, content, ct);

                        if (resp.IsSuccessStatusCode)
                        {
                            var respJson = await resp.Content.ReadAsStringAsync(ct);
                            var ack = JsonSerializer.Deserialize<AgentHeartbeatResponse>(respJson);

                            if (ack?.Command == "START" && ack.Session != null)
                            {
                                recorder.StartSession(
                                    ack.Session.SessionId,
                                    ack.Session.TargetApplication,
                                    ack.Session.SecurityExclusions);
                            }
                            else if (ack?.Command == "PAUSE")
                            {
                                recorder.Pause();
                            }
                            else if (ack?.Command == "RESUME")
                            {
                                recorder.Resume();
                            }
                            else if (ack?.Command == "STOP")
                            {
                                recorder.Stop();
                            }
                        }
                    }
                }
                catch { }

                await Task.Delay(TimeSpan.FromSeconds(5), ct);
            }
        }
    }
}
