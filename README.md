# VitaVerse — AI-Driven Personalized VR for Palliative Care

> **Project Title:** VitaVerse — AI-Driven Personalized Virtual Reality for Comfort and Distraction in Palliative Care  
> **Course:** Final Year B.Tech in Artificial Intelligence and Data Science  
> **Current Phase:** Phase 2 — **COMPLETED** (Modular Dual-Screen Clinician Console + PostgreSQL Multi-Patient Persistence + Adaptive ML & SHAP Waterfall + WebSockets + 360° Browser Preview + PDF/CSV Reports)  
> **Unity Target:** Unity 6 (`6000.6.6f1`) / Unity 2022.3 LTS  
> **Backend Service:** FastAPI on Python 3.10+ (`http://127.0.0.1:8000`)

---

## 1. Project Phase & Deliverables (What Was Done)

VitaVerse has evolved from its initial Phase 1 prototype into a production-grade **Phase 2 Dual-Screen Clinician Console, PostgreSQL Clinical Record System & 360° VR Therapeutic Engine**.

| # | System Component | Phase 1 (Initial) | Phase 2 (Current Production State) | Status |
|---|---|---|---|:---:|
| 1 | **Architecture & Console UI** | Single-screen VR with in-headset HUD overlay | **Modular 5-Tab Dual-Screen Architecture**: 9 React components, Daylight Medical Light & Calm Sage Dark toggle (`☀️ / 🌙`), zero HUD clutter in VR headset | ✅ Done |
| 2 | **VR Environments & Browser Preview** | 3 basic panoramas (Pool, Beach, Home) | **7 Curated 360° Environments** + **Tab 5 AI Map & Real-World 360° Explorer** (OpenStreetMap + Wikipedia/Wikimedia GPS + Pollinations AI + crisp 2048×1024 mirror wrap with zero horizontal blur) | ✅ Done |
| 3 | **Database & Multi-Patient Roster** | In-memory variables only | **PostgreSQL + SQLAlchemy 2.0 + psycopg3 (pgAdmin 4)**: 4 relational tables (`patients`, `telemetry_logs`, `active_vr_state`, `custom_media`), bed switching, `AI Environment:` audit logging & `ai_world` tracking | ✅ Done |
| 4 | **Adaptive ML & Explainable AI** | Static black-box predictions | **Adaptive Patient Baseline Calibration** (e.g., COPD resting baselines), **Temporal Trend & Spike Detection** (`ml/calibration.py`), **100% SHAP Influence Split + Directional Waterfall** | ✅ Done |
| 5 | **Live Charts & Effectiveness** | Single vital numbers only | **3-Track Live Vitals Trend Chart** (hover inspection, baseline line, `<92%` alert zone) + **Before vs. After VR Scene Effectiveness Ranking** (`0–100` bar gauges) | ✅ Done |
| 6 | **Real-Time Sync & Safety** | 1.2s HTTP polling only | **WebSocket `/ws/vr-sync` (<50ms push)** + Unity 1.2s sync + **Toast Notifications with Alert Chime** (`🔔 / 🔕`) + **1-Click `⚠ Emergency Fade`** | ✅ Done |
| 7 | **Audio & Memory Therapy** | No ambient audio | **Dynamic 2D Looped Ambient Soundscapes** (built-in scenes), **Strict Silent Policy for Tab 5 / Custom Worlds**, and **Memory Audio Therapy** override across all scenes | ✅ Done |
| 8 | **Custom 360° Uploads & Reports** | Static assets only | **Equirectangular Photo Upload & Mirroring** to Unity + **1-Click Shift PDF (`fpdf2`) & CSV Reports** | ✅ Done |
| 9 | **Testing, API & Launchers** | 9 basic tests | **27 Automated Pytest Tests** (isolated SQLite test DB), **Postman v2.1 API Collection (33 requests + 59 `pm.test()` assertions)**, and unified **`run.bat`** | ✅ Done |

---

## 2. Tech Stack

### Frontend — Clinician Console
| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **UI Framework** | React | 18.3+ | Modular 5-tab clinician dashboard (`Header`, `Sidebar`, `TelemetryTab`, `ScenariosTab`, `PersonalizedTab`, `AuditLogTab`, `WorldExplorerTab`, `ToastAlert`, `MedicalIcons`) |
| **Build Tool** | Vite | 5.4+ | Fast HMR dev server and production bundler (`frontend/dist/`) |
| **Styling & Themes** | Custom CSS (CSS Variables) | — | **Daylight Medical Light** (default) & **Calm Sage Dark** themes via `[data-theme]` + `localStorage` persistence |
| **Charts & Previews** | Custom Interactive SVG + CSS 360° Panner | — | 3-track vital trend chart with hover readout, 100% SHAP stacked bar, effectiveness gauges, drag-to-pan 360° previewer |
| **Audio & Alerts** | Web Audio API + HTML5 `<audio>` | — | Subtle 2-tone clinical alert chime when `SpO₂ < 92%` + browser Memory Audio waveform preview player |
| **Real-Time Sync** | Native `WebSocket` + `fetch()` | — | `<50ms` live state push via `/ws/vr-sync` + REST API calls |

### Backend — FastAPI Microservice
| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Web Framework** | FastAPI | 0.110+ | Async REST API, WebSocket hub, automatic OpenAPI docs, Pydantic validation |
| **ASGI Server** | Uvicorn | 0.28+ | High-performance ASGI server (`http://127.0.0.1:8000`) |
| **Database & ORM** | PostgreSQL + SQLAlchemy + `psycopg` | 18 / 2.0+ | Persistent 4-table clinical schema managed via pgAdmin 4 & `.env` (`DATABASE_URL`) |
| **WebSockets** | `ConnectionManager` (`ws_manager.py`) | — | Broadcasts instant scene changes, patient switches, memory audio updates & emergency exits |
| **Clinical Reports** | `fpdf2` + `csv` (`reports.py`) | — | Generates downloadable hospital PDF shift summaries and raw CSV logs (`/reports/{code}/pdf`, `/csv`) |
| **Image & World Engine** | OpenCV (`cv2`) + Pillow + `world_gen.py` | — | Tone-maps `.exr` HDR panoramas, wraps real GPS/Wikipedia photos seamlessly into crisp `2048×1024` 360° skyboxes, and transcribes voice (`SpeechRecognition`) |
| **File Uploads** | `python-multipart` | — | Handles custom 360° panorama & Memory Audio uploads mirrored to Unity |

### Machine Learning & Explainability
| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **ML Framework** | scikit-learn | 1.4+ | `RandomForestClassifier` (100 trees, stratified 80/20 split, 97.29% accuracy) |
| **Personalization** | `ml/calibration.py` | — | Per-patient adaptive baseline offsets + 30s temporal delta / rolling average & spike detection |
| **Explainability** | SHAP | 0.45+ | `TreeExplainer` — signed directional waterfall narratives & 100% relative driver split |
| **Serialization & Data** | joblib / NumPy / pandas | — | Saves/loads `ml/comfort_model.joblib`; generates 2,400 balanced synthetic physiological records |

### VR Runtime — Unity
| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Game Engine** | Unity | 6000.6.6f1 / 2022.3 LTS | 360° panoramic skybox rendering and VR headset output |
| **VR SDK** | Unity XR / SteamVR | — | Meta Quest 3 / SteamVR compatible 360° immersive environments |
| **Network Sync** | `UnityWebRequest` (C#) | — | Polls `/active-environment` every 1.2s for closed-loop scene & memory audio sync |
| **Audio & Skybox** | Unity `AudioSource` + Skybox Shader | — | 2D looped ambient soundscapes, Memory Audio priority override, 7 equirectangular panoramas |

### Testing, API & DevOps
| Layer | Technology | Version | Purpose |
|---|---|---|---|
| **Testing** | pytest + FastAPI `TestClient` | 9.x | **27 automated tests** (`conftest.py` isolates runs onto a temporary SQLite DB so PostgreSQL stays clean) |
| **API Collection** | Postman v2.1 JSON | — | `resources/postman/VitaVerse.postman_collection.json` (**33 requests + 59 automated `pm.test()` assertions**) |
| **Launcher** | Windows Batch (`run.bat`) | — | Unified launcher: `run.bat [server|test|train|build|all]` |

### Runtime Environment
| Requirement | Specification |
|---|---|
| **Operating System** | Windows 10 / 11 (64-bit) |
| **Database** | PostgreSQL 16+ / 18 (with pgAdmin 4) |
| **Python & Node.js** | Python 3.10–3.12 and Node.js 18+ |
| **Browser & VR** | Chrome / Edge / Firefox + Meta Quest 3 / SteamVR / Unity Game Window |

---

## 3. Architecture, Database & UI Blueprints

### Diagram 1: System Workflow & Closed-Loop Biofeedback
*End-to-end flow from patient vitals and adaptive baseline calibration to Random Forest + SHAP Waterfall, FastAPI + PostgreSQL + WebSockets, Clinician Console, and Unity 360° VR:*

![VitaVerse System Architecture & Biofeedback Workflow](resources/docs/images/VitaVerse_Architecture_Workflow.png)

<details>
<summary>▶ Click to view interactive Mermaid workflow diagram</summary>

```mermaid
flowchart LR
    classDef stage1 fill:#0284c7,stroke:#38bdf8,stroke-width:2px,color:#ffffff,font-weight:bold;
    classDef stage2 fill:#7c3aed,stroke:#a78bfa,stroke-width:2px,color:#ffffff,font-weight:bold;
    classDef stage3 fill:#0d9488,stroke:#2dd4bf,stroke-width:2px,color:#ffffff,font-weight:bold;
    classDef stage4 fill:#059669,stroke:#34d399,stroke-width:2px,color:#ffffff,font-weight:bold;
    classDef stage5 fill:#d97706,stroke:#fbbf24,stroke-width:2px,color:#ffffff,font-weight:bold;

    S1["1. Patient Vitals<br/>SpO2, HR, HRV"]:::stage1
    S2["2. Adaptive ML & SHAP<br/>Baseline Offset + RF + Waterfall"]:::stage2
    S3["3. FastAPI + PostgreSQL<br/>REST + WS /ws/vr-sync + PDF/CSV"]:::stage3
    S4["4. React Clinician Console<br/>5 Tabs + OSM Map + 360 Preview"]:::stage4
    S5["5. Unity VR Headset<br/>360 Skybox + Lighting + Audio"]:::stage5

    S1 --> S2 --> S3
    S3 <==>|"WebSocket (<50ms)"| S4
    S3 ==>|"1.2s Sync"| S5
```
</details>

---

### Diagram 2: PostgreSQL Database Schema & Entity Relationships
VitaVerse persists all clinical data in PostgreSQL (`vitaverse` database) using SQLAlchemy 2.0 ORM models in [`backend/models.py`](backend/models.py) and CRUD/seeding helpers in [`backend/db_service.py`](backend/db_service.py):

![VitaVerse PostgreSQL Database Schema & Entity Relationships](resources/docs/images/VitaVerse_Database_ERD.png)

| Table | Role | Key Columns | Relationship |
|---|---|---|---|
| **`patients`** | Master patient & bed roster | `id` (PK), `patient_code` (Unique, e.g. `#VV-4029`), `name`, `ward`, `comfort_preferences`, `clinical_notes`, `baseline_spo2`, `baseline_hr`, `baseline_hrv`, `is_active` | Parent entity (`1` patient active at a time) |
| **`active_vr_state`** | Live headset scene & memory audio state per patient | `id` (PK), `patient_id` (FK, Unique), `scene_name`, `comfort_class`, `scene_file`, `display_name`, `photo_url`, `confidence`, `shap_*`, `memory_audio_*` | **1 : 1** with `patients` (`ON DELETE CASCADE`) |
| **`telemetry_logs`** | Historical biofeedback checks, AI verdicts, SHAP drivers & Tab 5 AI Environment logs | `id` (PK), `patient_id` (FK), `spo2`, `hr`, `hrv`, `comfort_class`, `confidence`, `scene_name` (`Pool`..`MistyPines` \| `AI Environment: <Place>`), `shap_spo2/hr/hrv/top` (`vital` \| `ai_world`), `safety_advisory`, `created_at` | **1 : N** with `patients` (`ON DELETE CASCADE`) |
| **`custom_media`** | Metadata for uploaded 360° photos, Tab 5 AI Map worlds, and Memory Audio tracks | `id` (PK), `patient_id` (FK, nullable), `media_type` (`panorama` \| `ai_world` \| `memory_audio`), `file_key` (Unique), `display_name`, `comfort_class`, `file_url` | **1 : N** with `patients` (`ON DELETE SET NULL`) |

---

### Diagram 3: Clinician Console UI Overview & Feature Guide

#### System Overview — Full 5-Tab Console Blueprint
![VitaVerse Clinician Console UI Blueprint](resources/docs/images/VitaVerse_UI_Blueprint.png)

#### Complete UI Features: Uses, How It's Done & How It Works

| Area / Tab | UI Feature | What It Is Used For (Clinical Use) | How It Is Done (Implementation) | How It Works (Runtime Flow) |
|---|---|---|---|---|
| **Top Header & Sidebar** (`Header.jsx`, `Sidebar.jsx`, `ToastAlert.jsx`) | **Patient Switcher & `+ Patient` Modal** | Switch between patients/beds or register a new patient with their own baseline vitals and notes | React state + `/patients`, `/patients` (`POST`), `/patients/{code}/activate` | Switching updates `patients.is_active` in PostgreSQL, loads that patient's VR state, audio, logs & effectiveness, and pushes via WebSocket |
| **Top Header** | **`🌙 Dark` / `☀️ Light` Theme Toggle** | Switch between glare-free **Daylight Medical Light** (daytime/demos) and **Calm Sage Dark** (night shifts) | CSS custom properties under `[data-theme="light"]` / `[data-theme="dark"]` in `index.css` + `localStorage` | Click toggles `data-theme` attribute on `<html>`, instantly re-theming cards, charts, inputs, and tables |
| **Top Header** | **`🔔 Chime On` / `🔕 Muted`** | Mute or enable the browser alert chime during quiet ward hours | React `chimeEnabled` ref + Web Audio API `playClinicalChime()` (`660Hz`→`880Hz` sine tone) | When `SpO₂ < 92%` or HR exceeds limits, a toast banner renders and plays a soft chime if unmuted |
| **Top Header** | **`⚠ Emergency Fade`** | 1-click safety exit if a patient feels dizzy, anxious, or overstimulated in VR | `POST /emergency-exit` in `backend/main.py` + toast confirmation | Immediately resets `active_vr_state` to `Home` (*Calming Sanctuary*), mutes Memory Audio, and broadcasts via `/ws/vr-sync` |
| **Top Header & Sidebar** | **`WS Live` / Sync Pill** | Confirms real-time connection between console, FastAPI, and Unity | Browser `WebSocket` connected to `/ws/vr-sync` (`ws_manager.py`) | Server pushes JSON updates (`<50ms`) whenever scenes, patients, or emergency exits change |
| **Tab 1: Telemetry & AI** (`TelemetryTab.jsx`) | **SpO₂, HR, HRV Sliders + Medical SVGs** | View or simulate patient oxygen, pulse, and heart rate variability | Range inputs + live animated SVG heart pulse (scaled to BPM), ECG, PPG & HRV curves (`MedicalIcons.jsx`) | Adjusting sliders & clicking **`Analyze & Stream to VR ▶`** sends vitals to `POST /predict` |
| **Tab 1: Telemetry & AI** | **3-Track Live Vitals Trend Chart** | Verify whether the active VR scene is actively calming the patient over recent readings | Pure SVG multi-track chart (`VitalsTrendChart`) with `Stacked (Clear)` / `Combined` toggle | Plots up to 15 readings per vital with min/max bounds, dashed patient baseline, `<92%` red alert zone, delta badges, and hover inspection |
| **Tab 1: Telemetry & AI** | **AI Comfort Assessment + `Why AI Chose` (SHAP)** | See AI's tier verdict (`CALM`, `ADJUST`, `SUPPORT`) and understand *which* vital drove it | `RandomForestClassifier` + `ml/calibration.py` + `shap.TreeExplainer` + 100% stacked influence bar | Combines baseline-adjusted vitals & directional SHAP waterfall (`▲ Supports` / `▼ Counters`) so clinicians trust the recommendation |
| **Tab 1: Telemetry & AI** | **Adaptive Baseline & Clinical Notes** | Customize normal resting SpO₂/HR/HRV (e.g., COPD patient with 91% SpO₂) & save shift notes | Inputs bound to `PATCH /patients/{code}` persisted in PostgreSQL `patients` | Saved baselines offset incoming vitals in `ml/calibration.py` before AI inference so normal baselines don't trigger false alerts |
| **Tab 2: Scenarios & VR** (`ScenariosTab.jsx`) | **1-Click Simulated Patient Profiles** | Quickly demonstrate Calm, Mild Fluctuation, and Distress states without dragging sliders | Preset buttons calling `loadScenario(spo2, hr, hrv)` → `POST /predict` | Populates sliders, runs AI + SHAP, updates charts/audit log, and switches Unity VR |
| **Tab 2: Scenarios & VR** | **Before vs. After VR Effectiveness + `↺ Reset`** | Rank which VR environments calm this individual patient best, with a 1-click reset button | `compute_scene_effectiveness()` in `backend/reports.py` + `DELETE /patients/{code}/effectiveness` | Compares consecutive `telemetry_logs` across scenes (`0–100` score gauges); clicking **`↺ Reset`** clears that patient's effectiveness history in PostgreSQL |
| **Tab 2: Scenarios & VR** | **360° Browser Panorama Preview** | Inspect any 360° scene on the monitor before sending it to the patient's headset | `Panorama360Preview` with mouse/touch drag (`background-repeat: repeat-x`) + `/static/previews/*.jpg` | OpenCV tone-maps `.exr` HDR panoramas into `.jpg` previews; dragging pans smoothly across 360° with live compass angle |
| **Tab 2: Scenarios & VR** | **7 Clinical VR Cards (`Stream` / `Preview` / `Delete`)** | Manually override the VR headset scene or preview/remove custom scenes | Grouped by Tier 1/2/3; `POST /active-environment` or `DELETE /custom-panorama/{file}` | Clicking `▶ Stream to VR` updates `active_vr_state`, pushes via WebSocket, and syncs Unity; `custom_*` guard protects built-in scenes |
| **Tab 3: Personalized Therapy** (`PersonalizedTab.jsx`) | **Upload Custom 360° Photo (Top Card)** | Bring familiar places (patient's garden, veranda) into VR | Vertical stacked `.personalized-stack` form (`POST /upload-panorama`) | Saves image to `backend/static/uploads/`, mirrors to Unity `Assets/Panoramas/`, records in `custom_media`, and streams immediately |
| **Tab 3: Personalized Therapy** | **Memory Audio Therapy + Waveform Player (Bottom Card)** | Upload family voice notes, prayers, or music and preview in browser before headset playback | Stacked below photo uploader (`POST /upload-memory-audio`, `/memory-audio/toggle`, `DELETE`) + `<audio>` waveform bars | Plays uploaded track persistently across all VR scenes until muted, deleted, or Emergency Fade is pressed |
| **Tab 4: Session Audit Log** (`AuditLogTab.jsx`) | **Audit History Table + PDF & CSV Export** | Review full patient session history (including Tab 5 AI worlds) and export hospital handover reports | Auto-refreshing table (`/session-log`) + `GET /reports/{code}/pdf` & `/csv` (`reports.py`) | Logs both biometric predictions (`Pool`/`Beach`/`Home`) and Tab 5 `AI Environment: <Place>` (`AI / MAP 360°`); exports hospital PDF/CSV reports |
| **Tab 5: AI Map & 360° World** (`WorldExplorerTab.jsx`) | **Voice-to-VR & Real-World Location Explorer** | Let the patient speak or type any real-world location (e.g., *"Anna Centenary Library, Chennai"*) and travel there in VR | Browser 4s PCM WAV recorder (`/voice-transcribe`), `OpenStreetMap Nominatim`, `Wikipedia`/`Wikimedia GPS`/`Panoramax`/`KartaView`, crisp `2048×1024` wrap + AI fallback (`world_gen.py`) | Geocodes the place onto an OpenStreetMap iframe, loads a crisp 360° photo/AI panorama, logs `AI Environment: <Place>`, and streams to Unity **silently** (plays Memory Audio only if active in Tab 3) |

---

#### Tab 1: Telemetry & AI — Patient Biofeedback + 3-Track Trends + SHAP
![VitaVerse Tab 1 — Telemetry & AI Blueprint](resources/docs/images/VitaVerse_Tab1_Telemetry_AI.png)

---

#### Tab 2: Scenarios & VR — Simulation Profiles, Effectiveness & 360° Preview
![VitaVerse Tab 2 — Scenarios & VR Blueprint](resources/docs/images/VitaVerse_Tab2_Scenarios_VR.png)

---

#### Tab 3: Personalized Therapy — Stacked Custom 360° Upload + Memory Audio Below
![VitaVerse Tab 3 — Personalized Therapy Blueprint](resources/docs/images/VitaVerse_Tab3_Personalized_Therapy.png)

---

#### Tab 4: Session Audit Log — PostgreSQL Audit Trail + PDF/CSV Export
![VitaVerse Tab 4 — Session Audit Log Blueprint](resources/docs/images/VitaVerse_Tab4_Session_Audit_Log.png)

---

#### Tab 5: AI Map & 360° World Explorer — Voice-to-VR Real Location Mapping
![VitaVerse Tab 5 — AI Map & 360° World Explorer Blueprint](resources/docs/images/VitaVerse_Tab5_World_Explorer.png)

---

## 4. How It Works (Clinical Logic & Data Flow)

VitaVerse provides evidence-based distraction and psychological comfort for palliative care patients through a closed-loop biofeedback cycle:

1. **Telemetry Ingestion & Adaptive Baseline Calibration:** Spot or continuous vitals (`SpO₂`, `HR`, `HRV`) are validated by Pydantic bounds (`SpO₂: 70–100%`, `HR: 30–220 bpm`, `HRV: 1–250 ms`). Using `ml/calibration.py`, the backend adjusts readings against the active patient's stored resting baseline (from PostgreSQL `patients`) and computes temporal trend features (`delta_hr`, `delta_hrv`, rolling 30s averages, and sudden spike detection).
2. **Machine Learning Inference:** A pre-trained `RandomForestClassifier` assigns one of three clinical comfort tiers:
   * **`CALM`** (Tier 1: Parasympathetic stabilization)
   * **`ADJUST`** (Tier 2: Sensory recalibration for mild restlessness)
   * **`SUPPORT`** (Tier 3: Grounded refuge for distress or low SpO₂)
3. **Directional SHAP Waterfall:** `shap.TreeExplainer` computes exact feature attributions and `format_shap_waterfall()` translates them into plain-English directional narratives (`▲ Supports` / `▼ Counters`).
4. **Safety Advisory Guardrail & Clinical Toast:** If `SpO₂ < 92%` (or `HR > 120` / `< 45`), a clinical safety alert is logged, shown as a toast popup, and optionally triggers a soft Web Audio chime. Clinicians also have a 1-click **`⚠ Emergency Fade`** button at all times.
5. **PostgreSQL Persistence & Real-Time Sync:** Every reading is stored in `telemetry_logs`, the active patient's `active_vr_state` is updated, and `ws_manager.py` broadcasts the update in `<50ms` over `/ws/vr-sync`. Unity polls `/active-environment` every 1.2s to switch the 360° skybox, lighting, fog, and audio.
6. **Before vs. After VR Effectiveness & Reset:** Using logged sequences across scenes, `/patients/{code}/effectiveness` ranks environments by actual calming effect (`0–100` score), with a **`↺ Reset`** button (`DELETE /patients/{code}/effectiveness`) to clear history for a fresh session, and Tab 4 exports complete PDF/CSV shift reports.

### Tab 5: AI Map & 360° World Explorer — How It's Done & How It Works

Tab 5 lets a palliative patient or clinician speak or type any real-world destination (for example, *"I want to go to Anna Centenary Library, Chennai"*) and travel there inside the VR headset using **100% free, zero-API-key services**:

#### How It's Done (Implementation)
* **Frontend (`frontend/src/components/WorldExplorerTab.jsx`):** Uses the browser's `AudioContext` + `ScriptProcessorNode` to record a `4s` `16kHz` mono PCM `.wav` clip (`🎙️ Speak Place`), provides a clean text input + mode selector (`Auto (Real 360° + AI)`, `AI 360° Custom View`, `Real 360° Only`), embeds an interactive **OpenStreetMap** `<iframe>` pin, and renders a drag-to-pan 360° browser preview.
* **Backend (`backend/world_gen.py` & `backend/main.py`):**
  * `POST /voice-transcribe` normalizes audio and transcribes speech via `SpeechRecognition` (`en-IN`).
  * `POST /generate-vr-world` runs `build_vr_world()`, saves the final `2048×1024` equirectangular `.jpg` to `backend/static/uploads/` and `unity/VitaVerseVR/Assets/Panoramas/`, records `media_type = "ai_world"` in `custom_media`, logs `AI Environment: <Place>` (`shap_top = "ai_world"`) into `telemetry_logs`, updates `active_vr_state`, and broadcasts over `/ws/vr-sync`.
* **Unity VR (`SceneEnvironmentManager.cs` & `EnvironmentAudioManager.cs`):** Downloads or loads the `custom_gen_*` texture onto the panoramic skybox and enforces a **strict silent policy** (all built-in nature/pool sounds stop immediately; only **Memory Audio Therapy** plays if explicitly enabled in Tab 3).

#### How It Works (Step-by-Step Pipeline)
1. **Intent Extraction & Geocoding:** `extract_location_query()` strips conversational prefixes (*"I want to go to..."*) and `geocode_location()` queries **OpenStreetMap Nominatim** (`extratags=1`) for exact `(lat, lon)`, `wikipedia`, `website`, and `wikidata` tags, pinning the spot on the live map.
2. **Real-World 360° & Exterior-First Photo Resolution (`Auto` / `Real 360° Only`):**
   * **Tier 1 (True 360° Street View):** Checks **Panoramax** and **KartaView** within ~500–600m of `(lat, lon)`.
   * **Tier 2 (Exact Wikimedia 360°):** Searches Wikimedia Commons `360° panoramas` requiring matching location tokens.
   * **Tier 3 (Real Location Photo):** Checks **Wikimedia Commons GPS Geosearch** (`600m`, rejecting indoor/cinema/PVR/logo photos unless requested and prioritizing exterior/building tags) and **Wikipedia** lead photos.
   * **Tier 4 (Openverse CC):** Queries **Openverse** (`api.openverse.org`) for Creative Commons exterior photos (skipping logos/icons).
   * **Tier 5 (Official Website `og:image`):** Reads the public preview photo (`og:image`) from the place's OpenStreetMap `website` or Wikidata `P856` URL.
   * **Tier 6 (AI Fallback, `Auto` only):** If no open-licensed real photo exists, `generate_pollinations_360()` synthesizes an exterior street-level landscape via **Pollinations Flux** (`Poly Haven` CC0 is used only for non-geocoded generic nature prompts).
3. **Crisp Seam-Free 360° Skybox Wrapping:** `wrap_photo_to_equirectangular_360()` mirrors the scene horizontally (`[Photo | Mirrored Photo]`) across the full `2048×1024` eye-level horizon band with zero horizontal blur wall and smooth `56px` vertical sky/ground cosine feathering.

---

## 5. Classification of Classes & Data

### Data Origin & Synthetic Physiological Modeling
Because real-time patient physiological data from palliative wards is subject to strict privacy (HIPAA) constraints, VitaVerse employs a synthetic dataset generated via `ml/generate_demo_data.py` (2,400 records; 800 balanced records per class). Parameters are derived from clinical literature on autonomic nervous system indicators in palliative care:

$$\text{SpO}_2 \sim \mathcal{N}(\mu, \sigma^2), \quad \text{HR} \sim \mathcal{N}(\mu, \sigma^2), \quad \text{HRV} \sim \mathcal{N}(\mu, \sigma^2)$$

### Physiological Parameter Distributions by Tier

| Comfort Class | Clinical Intent | SpO₂ Range | Heart Rate (bpm) | HRV (ms) | Autonomic State |
|---|---|:---:|:---:|:---:|---|
| **CALM** (Tier 1) | Deep relaxation & anxiety relief | 96.0 – 100.0% | 60 – 78 | 55 – 120 | Parasympathetic dominance (vagal tone) |
| **ADJUST** (Tier 2) | Sensory recalibration for restlessness | 93.0 – 96.5% | 76 – 96 | 32 – 55 | Mild sympathetic activation / fluctuation |
| **SUPPORT** (Tier 3) | Grounded sanctuary for elevated stress | 70.0 – 93.0% | 95 – 135 (or <50) | 5 – 30 | High sympathetic distress / desaturation |

### Model Architecture & Calibration Modules
* **Classifier:** `sklearn.ensemble.RandomForestClassifier` (100 decision trees, stratified 80/20 split, **97.29%** validation accuracy, **0.9729** Macro F1-Score).
* **Personalization & Temporal Trends (`ml/calibration.py`):** Per-patient baseline offset calibration + rolling trend deltas + spike detection + directional SHAP waterfall formatting.

---

## 6. Audio Engine, Panoramas & Mapping Matrix

### 360° Panorama Environments

| Scene Key | Comfort Class | Panorama File | Browser Preview | Therapeutic Visual Intent | Lighting & Atmosphere |
|---|:---:|---|---|---|---|
| **`Pool`** | `calm` | `pool_360.jpg` | Direct JPG | Tranquil azure waters, soft reflections | Warm sunlight (1.15), soft cyan ambient |
| **`BlueLagoon`** | `calm` | `blue_lagoon_4k.exr` | Tone-mapped `.jpg` | Serene tropical lagoon with crystal water | Gentle tropical sun (1.10), low fog |
| **`Beach`** | `adjust` | `beach_360.jpg` | Direct JPG | Golden sunrise over expansive ocean coastline | Golden hour sun (1.25), warm sand ambient |
| **`NightSky`** | `adjust` | `rogland_clear_night_4k.exr` | Tone-mapped `.jpg` | Vast starfield over open Norwegian terrain | Dim cool starlight (0.40), deep indigo ambient |
| **`SunsetFire`** | `adjust` | `the_sky_is_on_fire_4k.exr` | Tone-mapped `.jpg` | Fiery twilight horizon with vibrant clouds | Vivid orange sunset (1.30), amber fog |
| **`Home`** | `support` | `home_360.jpg` | Direct JPG | Warm Kerala teakwood courtyard architecture | Intimate sheltered lighting (0.65), low stimulation |
| **`MistyPines`** | `support` | `misty_pines_4k.exr` | Tone-mapped `.jpg` | Quiet mist-covered evergreen pine forest | Soft diffuse forest light (0.70), grounding fog |
| **`custom_*` / `custom_gen_*`** | Any | Dynamic (`custom_*.jpg`) | Direct upload / Tab 5 map | Patient's personal memories or real-world AI/Map 360° locations | Balanced daylight (1.10); **Silent** unless Memory Audio is active |

### Ambient Audio & Memory Audio Mapping Logic

![VitaVerse Audio Priority & Environment Mapping Engine](resources/docs/images/VitaVerse_Audio_Logic.png)

* **Storage Location:** Production ambient audio files reside in `resources/audio/` and are mirrored to `unity/VitaVerseVR/Assets/Resources/Audio/EnvironmentSounds/`.
* **Memory Audio Therapy & Tab 5 Silence Policy:** Uploaded tracks are saved under `backend/static/uploads/`, mirrored to `unity/VitaVerseVR/Assets/Resources/Audio/MemoryAudio/`, and previewable directly via the browser waveform player in Tab 3. **Custom uploads and Tab 5 AI Map / 360° World scenes remain strictly silent unless Memory Audio Therapy is explicitly enabled.**

---

## 7. Project Folder Structure & File Details

```
VitaVerse/                               ← Repository Root
├── .env.example                         ← PostgreSQL DATABASE_URL configuration template
├── .env                                 ← Local PostgreSQL credentials (gitignored)
├── .gitignore                           ← Exclusions (caches, .env, user uploads, logs)
├── README.md                            ← Master Documentation (This file)
├── requirements.txt                     ← Python root dependencies
├── run.bat                              ← Unified launcher: run.bat [server|test|train|build|all]
│
├── backend/                             ← FastAPI Application Microservice
│   ├── __init__.py
│   ├── database.py                      ← SQLAlchemy engine & PostgreSQL session setup
│   ├── models.py                        ← ORM tables: patients, telemetry_logs, active_vr_state, custom_media
│   ├── db_service.py                    ← Schema initialization, default seeding & serializers
│   ├── reports.py                       ← Shift PDF (fpdf2) & CSV generator + scene effectiveness scoring
│   ├── world_gen.py                     ← Free OSM map + real 360°/Wikipedia GPS photo + Pollinations AI + voice STT
│   ├── ws_manager.py                    ← WebSocket ConnectionManager (/ws/vr-sync)
│   ├── main.py                          ← Complete FastAPI server (REST, WS, SHAP, Tab 5 world gen, static mounts)
│   ├── requirements.txt                 ← Backend dependency specs
│   └── static/
│       ├── previews/                    ← OpenCV tone-mapped .jpg browser previews for .exr scenes
│       └── uploads/                     ← Uploaded custom 360° photos, Tab 5 AI worlds & memory audio tracks
│
├── frontend/                            ← React 18 Clinician Console (Vite + Dual-Theme CSS)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js                   ← Vite proxy config (/predict, /ws, /reports, /generate-vr-world, /static, /panoramas)
│   ├── dist/                            ← Compiled production bundle served by FastAPI
│   └── src/
│       ├── App.jsx                      ← Console root state, WebSocket sync, theme toggle, patient modal
│       ├── index.css                    ← Daylight Medical Light & Calm Sage Dark styles + charts
│       ├── main.jsx
│       └── components/
│           ├── Header.jsx               ← Patient selector, +Patient, Dark/Light toggle, Chime, Emergency Fade
│           ├── Sidebar.jsx              ← 5-tab navigation menu & WS live latency indicator
│           ├── TelemetryTab.jsx         ← Sliders, 3-track Vitals Trend chart, SHAP breakdown, baseline & notes
│           ├── ScenariosTab.jsx         ← Simulation presets, Effectiveness bar gauges, 360° preview, VR grid
│           ├── PersonalizedTab.jsx      ← Stacked Custom 360° uploader + Memory Audio waveform player
│           ├── AuditLogTab.jsx          ← PostgreSQL audit log table (incl. AI Environments) + PDF/CSV export
│           ├── WorldExplorerTab.jsx     ← Tab 5: Voice/Text input, OpenStreetMap pin & crisp 360° VR preview
│           ├── ToastAlert.jsx           ← Clinical safety alert banner + Web Audio chime synthesizer
│           └── MedicalIcons.jsx         ← Animated heart, O2 orbital, ECG/PPG/HRV traces & nav icons
│
├── ml/                                  ← Machine Learning & Explainable AI
│   ├── data/synthetic_demo_data.csv     ← 2,400 balanced synthetic physiological records
│   ├── calibration.py                   ← Adaptive baseline offsets, temporal trends & SHAP waterfall
│   ├── generate_demo_data.py            ← Synthetic clinical dataset generator
│   ├── train_model.py                   ← RandomForestClassifier training & evaluation
│   ├── comfort_model.joblib             ← Trained serialized model
│   └── model_metadata.json              ← Training accuracy, bounds, and evaluation metrics
│
├── resources/                           ← Assets, Docs, Postman & Automated Tests
│   ├── audio/                           ← Master ambient MP3 soundscapes
│   ├── docs/images/                     ← High-res Architecture, PostgreSQL ERD, Audio & Tabs 1–5 blueprints
│   ├── postman/
│   │   └── VitaVerse.postman_collection.json ← Complete Postman v2.1 collection (33 requests + 59 tests)
│   └── tests/                           ← Automated pytest suite (27 tests)
│       ├── conftest.py                  ← Isolated SQLite test DB fixture (keeps PostgreSQL clean)
│       ├── test_api.py                  ← 24 API, DB, WebSocket, report, upload, audio & Tab 5 world gen tests
│       └── test_model.py                ← 3 ML dataset & inference unit tests
│
└── unity/
    └── VitaVerseVR/                     ← Unity 6 / Unity 2022.3 LTS Project
        ├── Packages/manifest.json
        ├── ProjectSettings/
        └── Assets/
            ├── Panoramas/               ← 7 built-in 360° HDR/EXR/JPG panoramas + custom uploads
            ├── Resources/Audio/         ← EnvironmentSounds/ & MemoryAudio/
            └── Scripts/                 ← SceneEnvironmentManager, EnvironmentAudioManager, VRCameraController, etc.
```

---

## 8. How to Install, Configure Database, Test with Postman & Run

### Prerequisites
* **Operating System:** Windows 10 / 11 (64-bit)
* **Python & Node.js:** Python 3.10–3.12 (`PATH`), Node.js 18+
* **PostgreSQL:** PostgreSQL 16+ / 18 + pgAdmin 4
* **Unity:** Unity Hub + Unity 6 (`6000.6.6f1`) or Unity 2022.3 LTS

---

### Step 1: Configure PostgreSQL Database (`.env`)
1. Open **pgAdmin 4** and create a database named **`vitaverse`**.
2. Copy `.env.example` to `.env` in `VitaVerse/` and set your PostgreSQL password:
   ```env
   DATABASE_URL=postgresql+psycopg://postgres:YOUR_PASSWORD@localhost:5432/vitaverse
   ```
3. On first startup, `backend/db_service.py` automatically creates all 4 tables (`patients`, `telemetry_logs`, `active_vr_state`, `custom_media`) and seeds default Patient `#VV-4029`.
4. To inspect live Tab 5 audit & media records inside **pgAdmin 4 Query Tool**:
   ```sql
   SELECT id, scene_name, comfort_class, shap_top, created_at FROM telemetry_logs ORDER BY id DESC LIMIT 10;
   SELECT id, media_type, file_key, display_name FROM custom_media ORDER BY id DESC LIMIT 10;
   SELECT patient_id, scene_name, display_name, memory_audio_active FROM active_vr_state;
   ```

---

### Step 2: Install Dependencies & Train ML Model
```powershell
cd "C:\Users\esusa\Downloads\FINAL YEAR PROJECT\VitaVerse"
pip install -r requirements.txt
.\run.bat train
```

---

### Step 3: Verify the System with Automated Tests
Run all **27 automated pytest tests** (automatically isolated to a temporary SQLite test file via `resources/tests/conftest.py` so your PostgreSQL `vitaverse` data stays untouched):
```powershell
.\run.bat test
```
Expected result: `27 passed`.

---

### Step 4: Launch the VitaVerse System (Single Command)
```powershell
.\run.bat
```
Accessible endpoints:
* **Clinician Web Console (React):** `http://127.0.0.1:8000/demo` (or `/` or `/console`)
* **Interactive OpenAPI / Swagger Docs:** `http://127.0.0.1:8000/docs`
* **WebSocket Live Sync:** `ws://127.0.0.1:8000/ws/vr-sync`

---

### Step 5: Test All Endpoints & Run Automated Assertions in Postman
A complete **Postman v2.1 Test Collection** is included at:
`resources/postman/VitaVerse.postman_collection.json` (**33 requests** and **59 automated `pm.test()` assertions** across 6 folders).

1. Open **Postman** → Click **Import** → Select `VitaVerse/resources/postman/VitaVerse.postman_collection.json`.
2. Ensure FastAPI is running (`.\run.bat`).
3. Built-in collection variables:
   * `baseUrl`: `http://127.0.0.1:8000`
   * `patientCode`: `VV-4029` (automatically normalized to `#VV-4029` by FastAPI)
   * `testPatientCode`: dynamically generated via a Pre-request script when running `Create New Patient Profile` so Collection Runner can re-run repeatedly without duplicate-ID errors, then `Switch Active Patient` restores `#VV-4029`.
   * `customFilename` & `genFilename`: automatically populated when uploading a panorama in Folder 5 or generating a Tab 5 AI world in Folder 6.
4. Included Endpoint & Test Folders:
   * **1. System & Health (5 requests):** `GET /`, `GET /health`, `GET /metadata`, `GET /scenarios`, `GET /environments` (checks status, model readiness, `>90%` accuracy, and 7 built-in scenes).
   * **2. ML Inference, SHAP & Validation (4 requests):** `POST /predict` for `CALM`, `ADJUST`, `SUPPORT` (`SpO₂ < 92%` safety alert + SHAP waterfall length `3`) plus an out-of-bounds `SpO₂ = 150` validation check (`422`).
   * **3. Patient Roster & Adaptive Baseline (6 requests):** `GET /patients`, `POST /patients` (dynamic patient), `POST /patients/{{patientCode}}/activate`, `PATCH /patients/{{patientCode}}`, `GET /patients/{{patientCode}}/effectiveness`, `DELETE /patients/{{testPatientCode}}/effectiveness` (verifies Before vs. After VR effectiveness reset).
   * **4. VR Sync, Emergency & Clinical Reports (6 requests):** `GET/POST /active-environment`, `POST /emergency-exit` (verifies reset to `Home` & muted audio), `GET /session-log`, `GET /reports/{{patientCode}}/pdf` (verifies `%PDF` binary header), `GET /reports/{{patientCode}}/csv` (verifies clinical CSV column headers).
   * **5. Custom 360° Media & Memory Audio Therapy (7 requests):** `POST /upload-panorama`, `DELETE /custom-panorama/{{customFilename}}`, built-in asset delete protection check (`DELETE /custom-panorama/pool_360.jpg` → `400 Safety restriction`), `GET /memory-audio`, `POST /upload-memory-audio`, `POST /memory-audio/toggle`, `DELETE /memory-audio`.
   * **6. Tab 5 — AI Map, Voice & 360° World Explorer (5 requests):** `POST /generate-vr-world` (*Anna Centenary Library, Chennai*), `GET /session-log` (asserts `AI Environment:` & `shap_top = 'ai_world'`), `GET /active-environment`, `POST /voice-transcribe`, and `DELETE /custom-panorama/{{genFilename}}`.
5. **Run All Tests Automatically:** Right-click the collection in Postman → **Run collection** → **Run VitaVerse** to execute all assertions in sequence. *(Note: To test actual binary uploads in Folders 5.1, 5.5 & 6.4, select any local `.jpg`/`.mp3`/`.wav` file in the `file` form-data field first.)*

*(For live WebSocket testing in Postman, open a **New → WebSocket Request** and connect to `ws://127.0.0.1:8000/ws/vr-sync`.)*

---

### Step 6: Open & Run the Unity VR Client
1. Open **Unity Hub** → **Add project from disk** → `VitaVerse/unity/VitaVerseVR`.
2. Click **`VitaVerse`** → **`Auto-Setup Scene (One-Click)`** in the Unity menu bar, then press **▶ Play**.
3. Open **[http://127.0.0.1:8000/demo](http://127.0.0.1:8000/demo)** in your browser:
   * Switch between **Daylight Light** and **Calm Sage Dark** anytime via the header button.
   * Test **Tab 1** sliders, 3-track trend chart hover, SHAP breakdown, and patient baseline calibration.
   * Test **Tab 2** presets, Before/After VR effectiveness scores, and drag-to-pan 360° browser preview.
   * Test **Tab 3** custom 360° upload and Memory Audio Therapy (preview waveform in browser before streaming).
   * Test **Tab 4** audit log (`Pool`/`Beach`/`Home` and `AI Environment: ...`) and download PDF / CSV shift reports.
   * Test **Tab 5** Voice-to-VR (`Speak Place` or type *"Anna Centenary Library, Chennai"*), view the OpenStreetMap pin + crisp 360° preview, and confirm Unity stays silent unless Memory Audio Therapy is active.

---

## 9. Clinical Disclaimer & Research Context
> **Medical Disclaimer:** VitaVerse is an experimental AI and VR system designed for palliative care comfort, psychological distraction, and symptom relief. It is intended to augment, not replace, clinical judgment, standard medical monitoring, or licensed hospice interventions.
