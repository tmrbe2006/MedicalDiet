; Inno Setup 6 Script - Medical Diet Calculator Professional TRIAL EDITION (5 Patients Max)
; Installs cleanly side-by-side with the Full Edition using its own AppId, folder, port (3001),
; and SQLite database. Entering a signed Ed25519 license key upgrades the exact same database
; to the Full Edition with ZERO data loss.

#define MyAppName "Medical Diet Calculator Pro Trial"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "Medical Diet Calculator Team"

[Setup]
AppId={{4A9E2D71-6B3C-4F8E-A1D5-9C7B2E6F3A44}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
UninstallDisplayName={#MyAppName}
UninstallDisplayIcon={app}\windows\app-icon.ico
SetupIconFile=app-icon.ico
VersionInfoVersion={#MyAppVersion}.0
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
DefaultDirName={localappdata}\Programs\MedicalDietCalculatorPro_Trial
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
CloseApplications=yes
OutputDir=dist_installer
OutputBaseFilename=MedicalDietCalculatorPro_Trial_Setup_{#MyAppVersion}
Compression=lzma2/max
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"
Name: "arabic"; MessagesFile: "compiler:Languages\Arabic.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Dirs]
Name: "{localappdata}\MedicalDietCalculatorPro_Trial\data"; Flags: uninsneveruninstall
Name: "{localappdata}\MedicalDietCalculatorPro_Trial\backups"; Flags: uninsneveruninstall

[Files]
Source: "stage_trial\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\windows\START.bat"; WorkingDir: "{app}"; IconFilename: "{app}\windows\app-icon.ico"; IconIndex: 0
Name: "{group}\Create Desktop Shortcut"; Filename: "{app}\windows\CREATE_SHORTCUT.bat"; WorkingDir: "{app}"; IconFilename: "{app}\windows\app-icon.ico"; IconIndex: 0
Name: "{group}\Backup Database"; Filename: "{app}\windows\BACKUP.bat"; WorkingDir: "{app}"; IconFilename: "{app}\windows\app-icon.ico"; IconIndex: 0
Name: "{group}\Stop Server"; Filename: "{app}\windows\STOP.bat"; WorkingDir: "{app}"; IconFilename: "{app}\windows\app-icon.ico"; IconIndex: 0
Name: "{group}\Quick Start Guide"; Filename: "{app}\windows\README_WINDOWS.md"; WorkingDir: "{app}"
Name: "{group}\User Manual (AR)"; Filename: "{app}\docs\USER_MANUAL_AR.html"; WorkingDir: "{app}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\windows\START.bat"; WorkingDir: "{app}"; IconFilename: "{app}\windows\app-icon.ico"; IconIndex: 0; Tasks: desktopicon

[Run]
Filename: "{app}\windows\START.bat"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{app}\windows\STOP.bat"; Flags: runhidden
