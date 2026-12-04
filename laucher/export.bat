@echo off

rd release /S /Q
md release
 
xcopy bin\* release\bin\*
xcopy data release\data\ /Y /E /C
copy app.nw release\app.nw
copy run.bat release\run.bat

echo Done!