@echo off
REM ===========================================================
REM  AlleluIA - Mise a jour mensuelle de la base de formations
REM  Double-cliquez sur ce fichier pour lancer la mise a jour.
REM ===========================================================
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo ============================================================
echo   AlleluIA - Mise a jour de la base de formations
echo ============================================================
echo.
echo Ceci va telecharger le catalogue du Campus du Numerique
echo et regenerer le fichier base\formations.js.
echo.
echo Appuyez sur une touche pour continuer, ou fermez la fenetre pour annuler...
pause >nul

python mettre_a_jour_base.py
if errorlevel 1 (
  echo.
  echo ECHEC de la mise a jour. Voir les messages ci-dessus.
  echo Astuce : si le telechargement automatique est bloque, ouvrez
  echo   https://www.campus.numerique.gouv.fr/catalogue/
  echo exportez le CSV, puis lancez :
  echo   python mettre_a_jour_base.py --csv "chemin\vers\export.csv"
) else (
  echo.
  echo Mise a jour terminee. Vous pouvez relancer l'application (index.html).
)

echo.
pause
