# GR86 downloads

The two largest research ZIPs are stored here as ordered binary parts. The
public site offers the intact archives, one download per study. Run
`node scripts/gr86-archives.mjs` from the repository root to assemble them.
The dev and production scripts do this automatically. The build stops if an
assembled file differs from its SHA-256 digest in `archives.json`.

To replace a download, split the reviewed ZIP into 3,600,000-byte chunks with
three-digit suffixes starting at 001. Remove any obsolete parts and update
the digest and part count. Keep the assembled files out of Git.

The GR86 study pages in `public/gr86` load their own solver data and local
libraries. The blog entry lives in `pages/gr86.mdx`. The study notes credit
the scan preview and explain its limits. The assets in `vendor` retain their
respective license notices. Third-party material remains with its owners.

The small figures, four web fonts and the PDF are bundled in
`figures-and-report.tar.gz`. The build verifies the digest and extracts
these assets using tar. To update them, first run the assembly script, edit
the files in public/gr86, then from that directory run
`tar -czf ../../data/gr86-downloads/figures-and-report.tar.gz fields/*.png fields/GR86-Ventus-Engineering.pdf vendor/*.woff`.
Refresh the hash in `figures-and-report.sha256` with the output of
`sha256sum figures-and-report.tar.gz` in this directory.
