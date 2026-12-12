# 米粒慧眼 RiceSight — AI 白米逐粒品質判讀

**Live site / 網站：https://jadohr.github.io/ricesight/**

[中文](#中文) · [English](#english)

## 中文
RiceSight 在**瀏覽器中**直接判讀一盤白米的背光照片：
1. AI（YOLO11-seg 實例分割）找出每一粒米，以及熱損、被害斑點。
2. 透明、可調整的規則逐粒分類：熱損害粒 → 被害粒 → 異型粒 → 碎米 → 白粉質粒 → 完整白米。
3. 輸出彩色標示圖，以及碾米廠格式的 Excel（含參數頁與公式）。

照片不會上傳；全部計算都在使用者自己的電腦上完成。第一次開啟時需下載約 40 MB 的 AI 模型，之後瀏覽器會快取。建議使用最新版 Chrome 或 Edge。

實體原型使用 NVIDIA Jetson Nano、CSI 相機與繼電器控制的正面／背面光源，執行相同的判讀流程。

## English
RiceSight grades a backlit photo of a dish of white rice **inside your browser**:
1. AI (YOLO11-seg instance segmentation) outlines every grain, plus heat-damaged and damaged spots.
2. Transparent, adjustable rules grade each grain: heat-damaged → damaged → odd-shaped → broken → chalky → whole.
3. You get a colour overlay and a mill-format Excel workbook with a settings sheet and formulas.

Photos are never uploaded; everything is computed on the visitor's own computer. The first visit downloads the AI model (about 21 MB); after that the browser caches it. Use a recent Chrome or Edge. `coi-sw.js` lets the AI use several CPU cores (the page reloads itself once on the first visit to switch this on). You can upload the back-lit photo and, optionally, the top-lit photo of the same dish.

The physical prototype runs the same steps on an NVIDIA Jetson Nano, with a CSI camera and relay-switched front and back lights.

## Files
| File | What it does |
|---|---|
| `index.html`, `ui.js` | Page and Chinese/English text |
| `pipeline.js` | Model input, masks, grain measurements and grading rules (same as the project's Python code) |
| `excel.js` | Excel report (same layout and formulas as the Python report) |
| `model/ricesight.onnx` | Trained YOLO11s-seg model E024 (dataset jean-v15; classes: Damaged area, Heat damaged, rice), weights stored in half precision, computed in full precision |
| `coi-sw.js` | Service worker that enables multi-threading on GitHub Pages |
| `samples/` | Example dishes S06, S09, S22 (test: never used in training), S01, S08 (validation), with hand-checked results |
| `lib/` | ONNX Runtime Web, OpenCV.js, ExcelJS (see THIRD_PARTY_NOTICES.md) |

Team: Da-Yeh University · Supervisor: Prof. Yuh-Wen Chen
