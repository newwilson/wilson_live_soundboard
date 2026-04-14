# Live Soundboard

<p align="center">
  <img src="./icon.png" alt="Live Soundboard icon" width="160" />
</p>

以 Vue 3 + TypeScript + Vite + Pinia + Tauri 2 製作的 16-pad 現場音效台桌面 App。首頁即操作台，支援匯入本地音效、Pad 綁定、播放歷史、桌面全域快捷鍵，以及以 Tauri 打包成 macOS / Windows / Linux 安裝包。

## 畫面預覽

<p align="center">
  <img src="./example.png" alt="Live Soundboard screenshot" width="960" />
</p>

## 目前功能

- 16 個 Pad，支援 4 / 8 / 12 / 16 版面切換
- 匯入多個本地音效檔並保存到 IndexedDB
- 每個 Pad 可設定顯示名稱、顏色、重複觸發行為
- 右側顯示播放中項目與最近播放紀錄
- Tauri 桌面版支援系統層全域快捷鍵
- 快捷鍵可鎖定，且預設為鎖定狀態
- 輸入框、設定面板開啟時會停用快捷鍵，避免誤觸

## 安裝方式

```bash
npm ci
```

## npm scripts

- `npm run dev`: 啟動本地開發伺服器
- `npm run build`: 型別檢查並建置正式版
- `npm run preview`: 預覽建置結果
- `npm run typecheck`: 只執行 TypeScript/Vue 型別檢查
- `npm run tauri:dev`: 啟動桌面開發模式
- `npm run tauri:build`: 建置目前平台的桌面安裝包

## 啟動方式

```bash
npm run dev
```

預設開在 `http://localhost:5173`。

## 專案結構說明

```text
src/
  components/               UI components
  services/
    audio/                  Audio playback service（Web Audio API）
    keyboard/               Keyboard shortcut handler
    platform/               Platform adapter，預留 Tauri 路徑
    soundLibrary/           Sound import 與音效庫管理
    storage/                IndexedDB persistence service
  stores/                   Pinia store，協調 UI 與 services
  types/                    TypeScript data models
  utils/                    格式化與 ID helpers
src-tauri/
  src/                      Tauri Rust desktop shell / 全域快捷鍵註冊
  capabilities/             桌面權限設定
  tauri.conf.json           Tauri app config
.github/workflows/
  tauri-build.yml           手動觸發的跨平台打包 workflow
```

## 音效匯入方式

1. 進入首頁後點上方 `匯入音效`
2. 可一次選取多個本地音效檔
3. 系統會嘗試解碼並讀取長度
4. 成功匯入後會出現在右側音效庫列表
5. 若檔案格式無法解碼，會在畫面下方顯示錯誤

## Pad 綁定與快捷鍵

1. 先點任一 pad 右上角 `設定` 選取要編輯的 pad
2. 在音效庫中搜尋並按 `指派`
3. 可在 Pad 設定區修改顯示名稱、顏色、重複觸發行為
4. 滑鼠直接點 pad 可播放
5. 桌面版快捷鍵對應如下：

```text
Pad 1-4   -> 1 2 3 4
Pad 5-8   -> Q W E R
Pad 9-12  -> A S D F
Pad 13-16 -> Z X C V
停止全部   -> Space
鎖定切換   -> M
```

6. 鍵盤觸發會直接模擬對應 Pad 的 click，沿用同一套播放與視覺回饋
7. 預設為 `鎖定快捷鍵`，需先按右上角按鈕開啟
8. 鎖定後只能用滑鼠按右上角按鈕重新開啟快捷鍵

## 全域快捷鍵行為

- Tauri 桌面版：使用 Rust 層全域快捷鍵，可在 App 退到背景時接收
- Web 版：退回瀏覽器 `keydown` 監聽，只能在頁面聚焦時使用
- 焦點位於 `input`、`textarea`、`contenteditable` 時，會自動解除全域快捷鍵註冊
- 設定面板開啟時也會停用快捷鍵

## 本地資料保存

本專案使用 `IndexedDB` 做本地持久化，會保存：

- 匯入後的音效索引資料
- 音效檔 Blob
- 16 個 pad 的綁定配置
- pad 顏色與自訂名稱
- 全域音量
- 最近使用紀錄
- 快捷鍵鎖定狀態
- pad 的 trigger key 與 behavior mode

## 播放層說明

播放層使用 `Web Audio API`，理由如下：

- 比 `HTMLAudioElement` 更適合低延遲觸發
- 可先解碼並快取 `AudioBuffer`
- 原生支援多音效同時播放
- 容易追蹤每次觸發的播放生命週期

目前實作將音效檔保存到 IndexedDB，播放時由 `audioPlaybackService` 讀取、解碼並快取，後續重複播放延遲更低。

## Web 版限制

- 瀏覽器通常要求使用者先互動後才能啟用音訊，因此首次播放前需先點一下頁面或匯入音效
- `IndexedDB` 容量與檔案大小上限依瀏覽器而異
- Web 版無法做到系統層級的全域快捷鍵
- 某些瀏覽器對特殊音訊格式支援不同，無法解碼時會顯示錯誤訊息

## 桌面開發與打包

本專案已加入 Tauri 桌面殼層與全域快捷鍵 plugin。

本機需要環境：

1. Node.js / npm
2. Rust toolchain
3. 對應平台的建置工具
   macOS: Xcode Command Line Tools
   Windows: Visual Studio Build Tools
   Linux: WebKitGTK / GTK3 等 Tauri 依賴

若本機尚未安裝 Rust：

```bash
brew install rust
```

桌面開發模式：

```bash
npm run tauri:dev
```

建置目前平台安裝包：

```bash
npm run tauri:build
```

建置產物通常位於：

```text
src-tauri/target/release/bundle/
```

補充：

- macOS 本機若要產 `.dmg`，可能會受 Finder / AppleScript 自動化權限影響
- Linux 的 `.AppImage` 體積通常會比 `.deb` 大，屬正常現象

## GitHub Actions 跨平台打包

repo 已提供手動觸發的 workflow：

```text
.github/workflows/tauri-build.yml
```

用途：

- macOS: 產出 `.app`
- Windows: 產出 NSIS 安裝包
- Linux: 產出 `.AppImage` 與 `.deb`

使用方式：

1. 到 GitHub repo 的 `Actions`
2. 選 `tauri-build`
3. 按 `Run workflow`
4. 完成後到該次 run 頁面底部下載 `Artifacts`

## 可重用模組

- `src/components`
- `src/stores`
- `src/types`
- `src/services/audio` 的介面與大部分邏輯
- `src/services/soundLibrary`
- `src/services/storage` 的抽象層

最可能需要替換的是：

- `src/services/platform/platformAdapter.ts`
- `src/services/storage` 底層實作（若想改成原生檔案系統）
