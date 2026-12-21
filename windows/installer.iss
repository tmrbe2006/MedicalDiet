; Inno Setup 6 Script - Medical Diet Calculator Professional (Windows 10 / 11 x64)
; Zero Electron required. Bundles Node.js 22 runtime, pure JS server bundle, minimal runtime node_modules,
; real multi-resolution Windows app-icon.ico, and preserves patient SQLite data safely across upgrades and uninstalls.

#define MyAppName "Medical Diet Calculator Professional"
#define MyAppVersion "1.0.0"
#define MyAppPublisher "Medical Diet Calculator Team"

[Setup]
AppId={{8D4F6A2E-1B9C-4E7A-92F1-4D8C5B3A0E21}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
UninstallDisplayName={#MyAppName}
UninstallDisplayIcon={app}\windows\app-icon.ico
SetupIconFile=app-icon.ico
VersionInfoVersion={#MyAppVersion}.0
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
DefaultDirName={localappdata}\Programs\MedicalDietCalculatorPro
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
CloseApplications=yes
OutputDir=dist_installer
OutputBaseFilename=MedicalDietCalculatorPro_Setup_{#MyAppVersion}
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
Name: "{localappdata}\MedicalDietCalculatorPro\data"; Flags: uninsneveruninstall
Name: "{localappdata}\MedicalDietCalculatorPro\backups"; Flags: uninsneveruninstall

[Files]
Source: "stage\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Icons]
Name: "{group}\{#MyAppName}"; Filename: "{app}\windows\START.bat"; WorkingDir: "{app}"; IconFilename: "{app}\windows\app-icon.ico"; IconIndex: 0
Name: "{group}\Create Desktop Shortcut"; Filename: "{app}\windows\CREATE_SHORTCUT.bat"; WorkingDir: "{app}"; IconFilename: "{app}\windows\app-icon.ico"; IconIndex: 0
Name: "{group}\Backup Database"; Filename: "{app}\windows\BACKUP.bat"; WorkingDir: "{app}"; IconFilename: "{app}\windows\app-icon.ico"; IconIndex: 0
Name: "{group}\Stop Server"; Filename: "{app}\windows\STOP.bat"; WorkingDir: "{app}"; IconFilename: "{app}\windows\app-icon.ico"; IconIndex: 0
Name: "{group}\Quick Start Guide"; Filename: "{app}\windows\README_WINDOWS.md"; WorkingDir: "{app}"
Name: "{group}\User Manual (AR)"; Filename: "{app}\docs\USER_MANUAL_AR.html"; WorkingDir: "{app}"
Name: "{group}\Full Documentation"; Filename: "{app}\docs\DOCUMENTATION.md"; WorkingDir: "{app}"
Name: "{autodesktop}\{#MyAppName}"; Filename: "{app}\windows\START.bat"; WorkingDir: "{app}"; IconFilename: "{app}\windows\app-icon.ico"; IconIndex: 0; Tasks: desktopicon

[Run]
Filename: "{app}\windows\START.bat"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent

[UninstallRun]
Filename: "{app}\windows\STOP.bat"; Flags: runhidden
