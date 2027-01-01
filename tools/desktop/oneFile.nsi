; The whole game in one file. Somebody downloads it, double-clicks it, and plays.
;
; The first time, it unpacks the game into the private folder of this Windows user, which takes
; about three seconds. After that, it only starts it. Nothing is installed, and it needs no rights.
;
; tools/desktop/oneFile.ts calls this with: OUT, FOLDER, ICON and VERSION.

Unicode true
; There is a slower way that makes the file a third smaller. But then everybody waits 12 seconds
; for the first start, and not 3.
SetCompressor zlib
; A damaged download stops here with a clear message.
CRCCheck force

!include LogicLib.nsh
!include FileFunc.nsh

!define HOME "$LOCALAPPDATA\Gargantua"
!define READY "$INSTDIR\ready.txt"

Name "Gargantua"
OutFile "${OUT}"
Icon "${ICON}"
Caption "Gargantua"
BrandingText " "
RequestExecutionLevel user
ManifestDPIAware true
AutoCloseWindow true
ShowInstDetails nevershow
SubCaption 3 " "
SubCaption 4 " "
MiscButtonText "Back" "Next" "Cancel" "Play"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "Gargantua"
VIAddVersionKey "FileDescription" "Gargantua"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "MIT License"

Page instfiles

Function .onInit
  ; Always the same place, whatever somebody writes behind the name of the program.
  StrCpy $INSTDIR "${HOME}\app-${VERSION}"
  ; Two quick double-clicks should not unpack the game twice at the same time.
  System::Call 'kernel32::CreateMutexW(p 0, i 0, w "GargantuaUnpacks") p .r1 ?e'
  Pop $0
  ${If} $0 = 183
    Abort
  ${EndIf}
  ; It is there already, so there is nothing to see.
  ${If} ${FileExists} "${READY}"
    SetSilent silent
  ${EndIf}
FunctionEnd

Section
  ${IfNot} ${FileExists} "${READY}"
    SetDetailsPrint textonly
    DetailPrint "Getting the ship ready. This only happens once."
    SetDetailsPrint none
    ; Perhaps the last time was interrupted halfway.
    RMDir /r "$INSTDIR"
    SetOutPath "$INSTDIR"
    ClearErrors
    File /r "${FOLDER}\*.*"
    ${If} ${Errors}
      MessageBox MB_OK|MB_ICONEXCLAMATION "The game could not be unpacked. Is there enough free space? It needs about 350 MB." /SD IDOK
      Abort
    ${EndIf}
    FileOpen $0 "${READY}" w
    FileWrite $0 "${VERSION}"
    FileClose $0
    Call CleanUp
  ${EndIf}

  ; The game has to know which file to replace when there is a new version.
  System::Call 'kernel32::SetEnvironmentVariableW(w "GARGANTUA_FILE", w "$EXEPATH") i'
  SetOutPath "$INSTDIR"
  ${GetParameters} $1
  Exec '"$INSTDIR\Gargantua.exe" $1'
SectionEnd

; Takes older versions away. One that still runs cannot change its name, and so it stays.
Function CleanUp
  FindFirst $0 $1 "${HOME}\app-*"
  ${DoWhile} $1 != ""
    ${If} "${HOME}\$1" != "$INSTDIR"
      ClearErrors
      Rename "${HOME}\$1" "${HOME}\old-$1"
      ${IfNot} ${Errors}
        RMDir /r "${HOME}\old-$1"
      ${EndIf}
    ${EndIf}
    FindNext $0 $1
  ${Loop}
  FindClose $0
FunctionEnd
