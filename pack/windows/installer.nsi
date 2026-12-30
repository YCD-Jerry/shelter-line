; Shelter for Windows: a one-click installer for the current user (no administrator rights asked).
; It copies the game into %LOCALAPPDATA%\Programs\Shelter, makes Start menu and desktop shortcuts, adds an uninstall
; entry to Windows' "Apps" list, then offers to start the game. Records and settings live in %APPDATA%\Shelter and
; stay when the game is updated or removed.
;
; Built on Linux by pack/windows/build.sh:
;   makensis -DSRC=<Shelter app folder> -DOUT=<setup.exe> -DVERSION=1.0.0 -DICON=<shelter.ico> -DSIZE_KB=<n> -DKEY=Shelter -DNAME=Shelter -DFILES=<files.nsh> installer.nsi
; files.nsh (written by build.sh) names every file and folder the game puts in its folder: only those are ever removed,
; never the folder as a whole (the folder could have been changed with /D=...).

; KEY: folder, exe and registry name (plain letters). NAME: what people read (shortcuts, the list of apps).
Unicode true
ManifestDPIAware true
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 64

!define EXE "${KEY}.exe"
!define PUBLISHER "ycdjry"
!define UNINST_KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${KEY}"

Name "${NAME}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\${KEY}"
BrandingText "${NAME} ${VERSION}"
ShowInstDetails nevershow
ShowUninstDetails nevershow

!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "${FILES}"

!define MUI_ICON "${ICON}"
!define MUI_UNICON "${ICON}"
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_NOREBOOTSUPPORT

!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

; the first is used when Windows speaks none of these
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro MUI_LANGUAGE "TradChinese"
!insertmacro MUI_LANGUAGE "Japanese"

LangString CloseGame ${LANG_ENGLISH} "${NAME} is running. Close it, then press Retry."
LangString CloseGame ${LANG_SIMPCHINESE} "${NAME} 正在运行。请先关掉它，再点“重试”。"
LangString CloseGame ${LANG_TRADCHINESE} "${NAME} 正在執行。請先關掉它，再按「重試」。"
LangString CloseGame ${LANG_JAPANESE} "${NAME} が起動しています。閉じてから「再試行」を押してください。"

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=${LANG_ENGLISH} "ProductName" "${NAME}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "FileDescription" "${NAME} Setup"
VIAddVersionKey /LANG=${LANG_ENGLISH} "CompanyName" "${PUBLISHER}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "LegalCopyright" "© 2026 ${PUBLISHER}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_ENGLISH} "ProductVersion" "${VERSION}"

; The game's files cannot be replaced while it runs: ask to close it first.
Function CloseRunningGame
  check:
    ClearErrors
    ${If} ${FileExists} "$INSTDIR\${EXE}"
      Delete "$INSTDIR\${EXE}"
      ${If} ${Errors}
        MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(CloseGame)" /SD IDCANCEL IDRETRY check
        Abort
      ${EndIf}
    ${EndIf}
FunctionEnd

Section "${NAME}"
  SetShellVarContext current
  Call CloseRunningGame
  ; an earlier version's files go first (records are elsewhere, in %APPDATA%\${KEY})
  !insertmacro RemoveGameFiles
  SetOutPath "$INSTDIR"
  File /r "${SRC}\*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"

  CreateShortcut "$SMPROGRAMS\${NAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  CreateShortcut "$DESKTOP\${NAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0

  WriteRegStr HKCU "${UNINST_KEY}" "DisplayName" "${NAME}"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr HKCU "${UNINST_KEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNINST_KEY}" "Publisher" "${PUBLISHER}"
  WriteRegStr HKCU "${UNINST_KEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNINST_KEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${UNINST_KEY}" "QuietUninstallString" '"$INSTDIR\Uninstall.exe" /S'
  WriteRegDWORD HKCU "${UNINST_KEY}" "EstimatedSize" ${SIZE_KB}
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNINST_KEY}" "NoRepair" 1
SectionEnd

Function un.onInit
  SetShellVarContext current
FunctionEnd

Section "Uninstall"
  Delete "$SMPROGRAMS\${NAME}.lnk"
  Delete "$DESKTOP\${NAME}.lnk"
  !insertmacro RemoveGameFiles
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  DeleteRegKey HKCU "${UNINST_KEY}"
SectionEnd
