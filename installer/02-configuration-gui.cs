using System;
using System.Windows.Forms;
using System.IO;
using System.Diagnostics;
using System.Collections.Generic;
using System.Linq;

namespace PointeuseInstaller
{
    public partial class ConfigurationForm : Form
    {
        private TextBox txtDbHost;
        private TextBox txtDbPort;
        private TextBox txtDbUser;
        private TextBox txtDbPassword;
        private TextBox txtDbName;
        private TextBox txtDevice1;
        private TextBox txtDevice2;
        private TextBox txtDevice3;
        private Button btnNext;
        private Button btnCancel;
        private ProgressBar progressBar;
        private Label lblStatus;

        public ConfigurationForm()
        {
            InitializeComponent();
            CenterToScreen();
            TopMost = true;
        }

        private void InitializeComponent()
        {
            this.Text = "Pointeuse Installation - Configuration";
            this.Width = 600;
            this.Height = 700;
            this.StartPosition = FormStartPosition.CenterScreen;
            this.FormBorderStyle = FormBorderStyle.FixedDialog;
            this.MaximizeBox = false;
            this.MinimizeBox = false;

            // Create panels
            var panel = new Panel { Dock = DockStyle.Fill, AutoScroll = true };
            var titleLabel = new Label 
            { 
                Text = "Configure Pointeuse Database Settings",
                Font = new System.Drawing.Font("Segoe UI", 14, System.Drawing.FontStyle.Bold),
                AutoSize = true,
                Location = new System.Drawing.Point(20, 20),
                ForeColor = System.Drawing.Color.FromArgb(51, 51, 51)
            };

            int yOffset = 60;

            // Database Configuration Section
            AddLabelAndTextBox(panel, "Database Host:", "localhost", ref yOffset, out txtDbHost);
            AddLabelAndTextBox(panel, "Database Port:", "5432", ref yOffset, out txtDbPort);
            AddLabelAndTextBox(panel, "Database User:", "postgres", ref yOffset, out txtDbUser);
            AddLabelAndTextBox(panel, "Database Password:", "postgres", ref yOffset, out txtDbPassword, true);
            AddLabelAndTextBox(panel, "Database Name:", "pointeuse", ref yOffset, out txtDbName);

            // Add separator
            var separator1 = new Label { Height = 20, Location = new System.Drawing.Point(20, yOffset) };
            panel.Controls.Add(separator1);
            yOffset += 20;

            // ZKTeco Devices Section
            var devicesLabel = new Label 
            { 
                Text = "ZKTeco Device IP Addresses",
                Font = new System.Drawing.Font("Segoe UI", 11, System.Drawing.FontStyle.Bold),
                AutoSize = true,
                Location = new System.Drawing.Point(20, yOffset),
                ForeColor = System.Drawing.Color.FromArgb(51, 51, 51)
            };
            panel.Controls.Add(devicesLabel);
            yOffset += 30;

            AddLabelAndTextBox(panel, "Device IP 1:", "192.168.1.201", ref yOffset, out txtDevice1);
            AddLabelAndTextBox(panel, "Device IP 2:", "10.58.81.101", ref yOffset, out txtDevice2);
            AddLabelAndTextBox(panel, "Device IP 3:", "10.58.81.103", ref yOffset, out txtDevice3);

            panel.Controls.Add(titleLabel);
            this.Controls.Add(panel);

            // Status label
            lblStatus = new Label
            {
                Text = "",
                Location = new System.Drawing.Point(20, yOffset + 20),
                AutoSize = true,
                ForeColor = System.Drawing.Color.Green
            };
            this.Controls.Add(lblStatus);

            // Progress bar
            progressBar = new ProgressBar
            {
                Location = new System.Drawing.Point(20, yOffset + 45),
                Width = 550,
                Height = 20,
                Visible = false
            };
            this.Controls.Add(progressBar);

            // Buttons
            btnNext = new Button
            {
                Text = "Next",
                Location = new System.Drawing.Point(435, yOffset + 80),
                Width = 135,
                Height = 40,
                BackColor = System.Drawing.Color.FromArgb(0, 120, 215),
                ForeColor = System.Drawing.Color.White,
                Font = new System.Drawing.Font("Segoe UI", 10)
            };
            btnNext.Click += BtnNext_Click;
            this.Controls.Add(btnNext);

            btnCancel = new Button
            {
                Text = "Cancel",
                Location = new System.Drawing.Point(20, yOffset + 80),
                Width = 135,
                Height = 40,
                BackColor = System.Drawing.Color.FromArgb(200, 200, 200),
                Font = new System.Drawing.Font("Segoe UI", 10)
            };
            btnCancel.Click += (s, e) => Application.Exit();
            this.Controls.Add(btnCancel);
        }

        private void AddLabelAndTextBox(Panel panel, string labelText, string defaultValue, ref int yOffset, out TextBox textBox, bool isPassword = false)
        {
            var label = new Label
            {
                Text = labelText,
                Location = new System.Drawing.Point(20, yOffset),
                AutoSize = true,
                Font = new System.Drawing.Font("Segoe UI", 9)
            };
            panel.Controls.Add(label);

            textBox = new TextBox
            {
                Text = defaultValue,
                Location = new System.Drawing.Point(20, yOffset + 25),
                Width = 550,
                Height = 30,
                Font = new System.Drawing.Font("Segoe UI", 9),
                UseSystemPasswordChar = isPassword
            };
            panel.Controls.Add(textBox);

            yOffset += 65;
        }

        private void BtnNext_Click(object sender, EventArgs e)
        {
            if (ValidateInputs())
            {
                SaveConfiguration();
                this.DialogResult = DialogResult.OK;
                this.Close();
            }
        }

        private bool ValidateInputs()
        {
            if (string.IsNullOrWhiteSpace(txtDbHost.Text))
            {
                MessageBox.Show("Database Host cannot be empty", "Validation Error", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return false;
            }

            if (string.IsNullOrWhiteSpace(txtDbPort.Text) || !int.TryParse(txtDbPort.Text, out _))
            {
                MessageBox.Show("Database Port must be a valid number", "Validation Error", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return false;
            }

            if (string.IsNullOrWhiteSpace(txtDbUser.Text))
            {
                MessageBox.Show("Database User cannot be empty", "Validation Error", MessageBoxButtons.OK, MessageBoxIcon.Warning);
                return false;
            }

            return true;
        }

        private void SaveConfiguration()
        {
            var envContent = $@"DB_HOST={txtDbHost.Text}
DB_PORT={txtDbPort.Text}
DB_USER={txtDbUser.Text}
DB_PASSWORD={txtDbPassword.Text}
DB_NAME={txtDbName.Text}
ZKTECO_DEVICE_IP_1={txtDevice1.Text}
ZKTECO_DEVICE_IP_2={txtDevice2.Text}
ZKTECO_DEVICE_IP_3={txtDevice3.Text}
NEXT_PUBLIC_APP_URL=http://localhost:3000";

            string envPath = Path.Combine(Directory.GetCurrentDirectory(), ".env.local");
            File.WriteAllText(envPath, envContent);
            
            lblStatus.Text = "Configuration saved successfully!";
            lblStatus.ForeColor = System.Drawing.Color.Green;
        }
    }

    static class Program
    {
        [STAThread]
        static void Main()
        {
            Application.EnableVisualStyles();
            Application.SetHighDpiMode(HighDpiMode.SystemAware);
            Application.Run(new ConfigurationForm());
        }
    }
}
