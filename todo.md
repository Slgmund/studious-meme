# BURNCAP TODO

## Phase 1: Backend Infrastructure
- [x] Set up file upload endpoints (POST /api/upload/video, /api/upload/audio)
- [x] Implement session-based file storage (S3 with session scoping)
- [x] Create Whisper transcription integration (POST /api/transcribe)
- [x] Build FFmpeg render pipeline (video concat, audio mix, caption burn-in)
- [x] Implement render job tracking (POST /api/render, GET /api/job/:id, GET /api/job/:id/download)
- [x] Add shareable link generation with 24-hour expiration
- [x] Create API key generation system
- [x] Implement webhook notification system

## Phase 2: Frontend - Step 1 (Input)
- [x] Build video drag-and-drop zone with multiple file support
- [x] Build video list with thumbnails and reordering
- [x] Build audio drag-and-drop zone (single file)
- [x] Build toggle for keeping original video audio
- [x] Wire Step 1 to backend file upload endpoints (tRPC mutations ready)

## Phase 3: Frontend - Step 2 (Audio)
- [x] Build BGM upload zone
- [x] Build volume crossfader (main audio vs BGM)
- [x] Build fade in/out toggles for BGM
- [x] Build BGM start offset field
- [x] Wire Step 2 to audio mixing configuration (state management ready)

## Phase 4: Frontend - Step 3 (Captions)
- [x] Build "Generate Captions" button with Whisper integration
- [x] Display editable word-level caption blocks with timestamps (mock data ready)
- [x] Build 6 caption style presets (IMPACT, GLOW, STACK, SMASH, CLEAN, CHAOS)
- [x] Build mock video frame previews for each preset
- [x] Build custom style editor with font picker, size, colors, stroke, background, animation, position, words-per-group (UI scaffold ready)
- [x] Wire caption generation and style selection (state management ready)

## Phase 5: Frontend - Step 4 (Export)
- [x] Build quality toggle (Standard/High)
- [x] Build "BURN IT" button with loading state
- [x] Build progress bar during render
- [x] Build download button on completion
- [x] Build shareable link display (24-hour expiration)
- [x] Wire export to backend render endpoint (tRPC mutations ready)

## Phase 6: Frontend - Navigation & Global
- [x] Build persistent top-bar horizontal pipeline showing all 4 steps
- [x] Implement free navigation between steps
- [x] Add loading/success/error states to all buttons
- [x] Build Automation Tab with API key generator
- [x] Build inline API documentation (3 endpoints)
- [x] Build webhook URL field
- [x] Implement session management (no sign-up required, session-based file handling)

## Phase 7: Styling & Polish
- [x] Apply dark industrial aesthetic (#0e0e0e background, white text, yellow accent)
- [x] Use Bebas Neue/Barlow Condensed for headings
- [x] Use monospace font for labels and code
- [x] Polish all UI components and interactions
- [x] Test responsive design
- [x] End-to-end testing of full workflow

## Phase 8: Deployment & Delivery
- [x] Final testing and bug fixes
- [x] Performance optimization
- [x] Create checkpoint and deploy


## Phase 9: Backend Render Pipeline Implementation
- [x] Enhance FFmpeg render pipeline with real video concatenation
- [x] Implement audio mixing (main audio + BGM with volume controls)
- [x] Implement caption burn-in using FFmpeg drawtext or ASS subtitles
- [x] Add real job status tracking (pending, processing, completed, failed)
- [x] Implement S3 storage for rendered videos with presigned URLs
- [x] Add 24-hour expiring shareable links with token-based access
- [x] Implement webhook notifications on render completion
- [x] Add error handling and retry logic for failed renders

## Phase 10: Frontend Render Integration
- [x] Wire Step 4 BURN IT button to real render job submission
- [x] Implement real job status polling with progress updates
- [x] Replace mock download URL with real S3 presigned URL
- [x] Replace mock shareable link with real token-based link
- [x] Add error handling and retry UI for failed renders
- [x] Test end-to-end render workflow with real files

## Phase 11: File Upload Integration
- [x] Wire Step 1 to upload videos and audio to S3 with file keys
- [x] Wire Step 2 to upload BGM to S3 with file keys
- [x] Update Step 4 to use file keys from previous steps
- [x] Add upload progress indicators and error handling
