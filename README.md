# ADPC Customer Hub

Customer management software for a software / app developer (Windows EXE via Electron).

## Run (code stage)
```
npm install
npm start
```
## Install (for users)
1. Open the repo's **Releases** page and download `ADPC-Customer-Hub-Setup-x.y.z.exe`.
2. Run it. It installs per-user, no admin rights needed.
3. Optional: compare the file's SHA256 with the `.sha256` file on the release page.

## Publish a new version
```
# change "version" in package.json, then:
git tag v1.0.0
git push origin v1.0.0     # GitHub Actions builds the installer and attaches it to a Release
```
Code signing: add repository secrets `CSC_LINK` (base64 of your .pfx) and `CSC_KEY_PASSWORD`; the build then signs the installer automatically.

## Build the EXE (later)
```
npm run dist        # -> dist/ADPC Customer Hub Setup 1.0.0.exe + portable exe
```
Or push to GitHub – `.github/workflows/build.yml` builds the EXE on Windows (Actions → artifact).

## Test in a browser (no Electron)
```
cd src && python -m http.server 8080     # open http://localhost:8080
```
(Folder auto-backup and one-click invoice PDF need the EXE.)

## Where is data stored?
Inside the app's local database (IndexedDB) on that PC – including uploaded files. Use **Backup & Restore** regularly.
