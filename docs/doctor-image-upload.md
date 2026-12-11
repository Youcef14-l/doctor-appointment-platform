# MaSanté — Doctor Profile Image Upload Architecture

## Overview

Doctors can upload, preview, replace, and remove their profile picture from the Doctor Dashboard (`/medecin-espace/profil`).

---

## End-to-End Upload Sequence

```mermaid
sequenceDiagram
  autonumber
  participant Doc as Doctor (DoctorProfileImageManager)
  participant API as doctorsApi.uploadProfileImage
  participant Route as POST /api/doctors/me/profile-image
  participant Multer as uploadSingleImage("image")
  participant Svc as doctorsService.uploadProfileImage
  participant Val as validateProfileImageFile
  participant Storage as ImageStorageAdapter (Supabase / Local)
  participant DB as PostgreSQL (Doctor)

  Doc->>API: Select / drop JPEG, PNG, or WebP (<= 5 MB)
  API->>Route: multipart/form-data + Bearer JWT
  Route->>Route: authenticate & authorize("DOCTOR")
  Route->>Multer: Memory buffer (limit 5 MB)
  Multer->>Svc: req.file + req.user.id
  Svc->>Val: Check size, MIME, and magic bytes
  Svc->>Storage: upload("doctors/{doctorId}/profile/{uuid}.{ext}")
  Storage-->>Svc: { url, path }
  Svc->>DB: UPDATE Doctor SET profileImageUrl, profileImagePath
  alt DB update fails
    Svc->>Storage: remove(newPath) (rollback orphan)
  else DB update succeeds & old path existed
    Svc->>Storage: remove(oldPath) (safe cleanup)
  end
  Svc-->>Doc: 200 OK { profileImageUrl }
```

---

## Security Controls

1. **Authentication & Ownership**: Protected by `authenticate` and `authorize("DOCTOR")`. The target doctor ID is always taken from `req.user.id` (never from request body/params), so a doctor can never modify another doctor's image.
2. **File Validation (Frontend + Backend)**:
   - Allowed MIME types: `image/jpeg`, `image/png`, `image/webp`.
   - Maximum size: `5 MB` (`5 * 1024 * 1024` bytes), enforced by both Multer limits and `validateProfileImageFile`.
   - **Magic-byte verification**: `validateProfileImageFile` inspects the binary header (`FF D8 FF` for JPEG, `89 50 4E 47` for PNG, `RIFF....WEBP` for WebP) to reject disguised files.
3. **Path Traversal Prevention**: Storage keys are generated server-side as `doctors/{uuid}/profile/{uuid}.{ext}` and validated by `normalizeObjectPath`.
4. **Secret Isolation**: `SUPABASE_SERVICE_ROLE_KEY` is read only on the backend (`back-end/src/config/env.js`) and never exposed to the frontend.

---

## Supabase Storage Configuration

To enable Supabase Storage in production:

1. Create a storage bucket in your Supabase project named `doctor-profiles` (or match `SUPABASE_STORAGE_BUCKET`).
2. Set the bucket to **Public** for read access (so patients can view doctor avatars on public profiles and search results), while keeping writes restricted to the backend `service_role` key:
   - Public `SELECT` policy on `storage.objects` where `bucket_id = 'doctor-profiles'`.
   - No `anon` or `authenticated` `INSERT`/`UPDATE`/`DELETE` policies on `storage.objects` (all writes go through the Express API using `SUPABASE_SERVICE_ROLE_KEY`).
3. Configure `back-end/.env`:
   ```env
   SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
   SUPABASE_SERVICE_ROLE_KEY="YOUR_SERVICE_ROLE_KEY"
   SUPABASE_STORAGE_BUCKET="doctor-profiles"
   ```
4. If `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` are omitted (e.g., local development), `createImageStorageAdapter()` automatically uses `LocalImageStorageAdapter` and serves files via `/api/uploads/`.
