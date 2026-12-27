# File Tidy Desktop trust boundary

- Local-only file paths and rules are user data; nothing in the desktop workflow requires a network service or a cloud upload.
- Renderer has no Node integration. Main process checks the IPC sender and runs operations through the allowlisted preload and worker. File moves use a worker-owned preview ID and shared core snapshot, not renderer-supplied move lists.
- Review the entire plan before execution. Source and keeper identity, configuration, and canonical root checks detect stale snapshots; failures require a new preview.
- Undo uses the reviewed run manifest. Never overwrite occupied original paths or silently substitute a later run. File restoration, manifest finalization and empty directory cleanup have distinct results.
- Directory cleanup is limited to records of created empty directories inside the destination. It never removes files; symlink races are not fully excluded by pathname checks alone.
- Use disposable synthetic folders when validating file operations or capture screenshots. Do not use real customer folders or bypass platform security warnings. Ad-hoc macOS signature is only a bundle integrity check, not notarization.
- See PRODUCT.md, DESIGN.md and README.md for scope and verification commands. No scheduled production check is required.
