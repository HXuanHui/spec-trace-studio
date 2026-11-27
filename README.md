# SpecTrace

依 [ISO/IEC/IEEE 29148](https://www.iso.org/standard/72089.html) 結構撰寫的雙欄工程規格編輯器。左欄填需求規格（SRS），右欄對應設計模組與類別（SDS），並可檢視需求追蹤矩陣（RTM）、匯出 Markdown。

畫面切換與編輯內容都在瀏覽器內完成。規格存在本機 `localStorage`，沒有帳號，也沒有後端。

## 功能

- **雙欄編輯**：SRS 與 SDS 並排；也可改成只看需求或只看設計。
- **需求追蹤矩陣**：依設計對應與測試案例編號，標出已涵蓋、未對應、未填測試的需求。
- **Markdown 匯出**：完整文件、SRS、SDS、RTM 可預覽、複製或下載。SDS 含 Mermaid class diagram。
- **備份**：匯出 / 匯入 JSON。重新整理後會從瀏覽器還原上次內容。
- **主題**：Solarized Light / Dark。

## 本機開發

需要 Node.js 22。

```bash
npm install
npm run dev
```

開啟 [http://localhost:3000](http://localhost:3000)。

```bash
npm run build    # 產出 dist/
npm run preview  # 預覽建置結果
npm run lint     # TypeScript 檢查
```

## Docker

多階段映像：Node 建置靜態檔，nginx 提供 `dist/`。容器聽 80，對應主機 8090。

```bash
docker compose up --build
```

開啟 [http://localhost:8090](http://localhost:8090)。

只建映像、不啟動：

```bash
docker build -t spec-trace-studio .
docker run --rm -p 8090:80 spec-trace-studio
```

## Cloudflare

正式站是同一份靜態檔，用 [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) 上架，網址為 `https://spec-trace-studio.<帳號>.workers.dev`。這條路徑不跑 Docker 映像；Docker 給自架或內網用。

第一次需要登入 Cloudflare（會開瀏覽器）：

```bash
npx wrangler login
npm run deploy:cf
```

`deploy:cf` 會先 `npm run build`，再把 `dist/` 上傳。設定在 `wrangler.jsonc`。

若要用 API Token，在本機設定這兩個環境變數後再執行同一條指令：

- `CLOUDFLARE_API_TOKEN`：含 Workers Scripts 編輯權限
- `CLOUDFLARE_ACCOUNT_ID`：帳號 ID

## 資料存在哪裡

| 鍵名 | 內容 |
| --- | --- |
| `spectrace_workspace_v1` | 專案 JSON |
| `spectrace_solarized_mode_v1` | 淺色或深色 |

換瀏覽器、清除網站資料，或用無痕視窗，內容不會跟著走。要搬走請先按「備份 JSON」。

## 技術棧

React 19、TypeScript、Vite、Tailwind CSS 4。字型由 Google Fonts 載入，離線時會退回系統字。
