@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo.
echo  === 學習扶助闖關地圖：部署到 Cloudflare ===
echo  第一次會開瀏覽器請你登入 Cloudflare，按「Allow」就可以。
echo.
call npx --yes wrangler@4 deploy
echo.
echo  上面出現 https://xuefu-quest.……workers.dev 就是成功了。
echo  學生入口：那個網址
echo  老師後台：那個網址後面加 /?mode=teacher
echo.
pause
