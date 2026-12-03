# Google 掃碼版（Apps Script）

學生掃 QR code 免登入闖關，紀錄寫進老師的 Google 試算表；老師後台網址最後加 `?mode=teacher`，要輸入密碼。

- `index.html`：貼到 Apps Script 的 `index`（整個換掉）。裡面的「請改成學生入口網址」要換成自己部署後的網頁應用程式網址。
- `Code_開關卡.gs`：貼在 `Code.gs` 的最後面（原本的不要刪）。密碼沿用 `Code.gs` 裡的 `TEACHER_PIN`。

老師後台功能：全班進度表、開關卡（學習單檢討好才把關卡打開）、每位學生的成績總表、每一題的作答細節。

換好後到「部署 → 管理部署作業 → 鉛筆 → 新版本 → 部署」，網址和 QR code 不變。
