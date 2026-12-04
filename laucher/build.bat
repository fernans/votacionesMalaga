@echo off

echo Recomendado "cd app & flatten-packages"
echo.

set CUR_DIR="%CD%"
set NW_VERSION=0.12.3
set NWPATH=%CUR_DIR%\buildTools\nwjs-v%NW_VERSION%-win-x64
set NWEXE_PATH=%NWPATH%\nw.exe
set ZIPEXE_PATH=%CUR_DIR%\buildTools\7z\7z.exe

set IN_PATH=%CUR_DIR%\app
set OUT_PATH=%CUR_DIR%\release


echo Creating app package (zip)
if exist app.nw del app.nw /Q
cd %IN_PATH%
%ZIPEXE_PATH% a -r -tzip ..\app.nw *
cd ..
echo.

echo Done!
