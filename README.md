# Live Soundboard

以 Vue 3 + TypeScript + Vite + Pinia 製作的 8-pad 現場音效台 Web App。首頁即操作台，支援匯入本地音效、將音效指派到 8 個 pad、用滑鼠或鍵盤 1~8 立即觸發播放，並保留未來以 Tauri 包裝成 macOS App 的結構。

## 安裝方式

```bash
npm install
```

## npm scripts

- `npm run dev`: 啟動本地開發伺服器
- `npm run build`: 型別檢查並建置正式版
- `npm run preview`: 預覽建置結果
- `npm run typecheck`: 只執行 TypeScript/Vue 型別檢查
- `npm run tauri:dev`: 啟動桌面開發模式
- `npm run tauri:build`: 建置 macOS App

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
  src/                      Tauri Rust desktop shell
  capabilities/             桌面權限設定
  tauri.conf.json           Tauri app config
```

## 音效匯入方式

1. 進入首頁後點上方 `匯入音效`
2. 可一次選取多個本地音效檔
3. 系統會嘗試解碼並讀取長度
4. 成功匯入後會出現在右側音效庫列表
5. 若檔案格式無法解碼，會在畫面下方顯示錯誤

## Pad 綁定與鍵盤操作方式

1. 先點任一 pad 右上角 `設定` 選取要編輯的 pad
2. 在音效庫中搜尋並按 `指派`
3. 可在 Pad 設定區修改顯示名稱、顏色、重複觸發行為
4. 滑鼠直接點 pad 可播放
5. 鍵盤 `1` 到 `8` 分別對應 Pad 1 到 Pad 8
6. 上方 `停止全部` 可中止所有播放中的音效

## 本地資料如何保存

本專案使用 `IndexedDB` 做本地持久化，會保存：

- 匯入後的音效索引資料
- 音效檔 Blob
- 8 個 pad 的綁定配置
- pad 顏色與自訂名稱
- 全域音量
- 最近使用紀錄
- pad 的 trigger key 與 behavior mode

## 播放層說明

播放層使用 `Web Audio API`，理由如下：

- 比 `HTMLAudioElement` 更適合低延遲觸發
- 可先解碼並快取 `AudioBuffer`
- 原生支援多音效同時播放
- 容易追蹤每次觸發的播放生命週期

目前實作將音效檔保存到 IndexedDB，播放時由 `audioPlaybackService` 讀取、解碼並快取，後續重複播放延遲更低。

## Web App 的限制

- 瀏覽器通常要求使用者先互動後才能啟用音訊，因此首次播放前需先點一下頁面或匯入音效
- `IndexedDB` 容量與檔案大小上限依瀏覽器而異
- Web 版無法做到系統層級的全域快捷鍵
- 某些瀏覽器對特殊音訊格式支援不同，無法解碼時會顯示錯誤訊息

## 如何包裝成 macOS App

本專案已加入 Tauri 基本桌面殼層，後續可直接用 Tauri 打包 macOS App。

需要環境：

1. Node.js / npm
2. Rust toolchain
3. Xcode Command Line Tools

若本機尚未安裝 Rust：

```bash
brew install rust
```

桌面開發模式：

```bash
npm run tauri:dev
```

建置 macOS App：

```bash
npm run tauri:build
```

建置後的 macOS 產物通常位於：

```text
src-tauri/target/release/bundle/macos/
```

## 升級到 Tauri 時可直接重用的模組

- `src/components`
- `src/stores`
- `src/types`
- `src/services/audio` 的介面與大部分邏輯
- `src/services/soundLibrary`
- `src/services/storage` 的抽象層

最可能需要替換的是：

- `src/services/platform/platformAdapter.ts`
- `src/services/storage` 底層實作（若想改成原生檔案系統）

## 目前 Tauri 整合狀態

- 已加入 `src-tauri` 結構
- 已加入 `tauri.conf.json`
- 已加入 npm Tauri scripts
- 前端 `src/` 目前可直接被 Tauri WebView 重用
- 若要真正產出 `.app`，本機還需要 Rust toolchain

## 建議後續擴充

- 全域快捷鍵
- 資料夾匯入
- 設定檔匯出 / 匯入
- 更多 pad 數量
- 批次預載入策略
- 波形預覽與音量單獨控制
