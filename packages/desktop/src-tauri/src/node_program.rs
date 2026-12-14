//! The Node runtime and the bundled program it runs: the CLI and the daemon, one file.
//!
//! A release ships both: Node as a Tauri `externalBin` sidecar (fetched into
//! `binaries/node-<target-triple>` by `scripts/fetch-node-sidecar.mjs`, installed beside this
//! executable as `node`), and `cli.js` with the built web face as resources under `daemon/`
//! (`tauri.bundle.conf.json`). A debug build uses the `node` on PATH and the project's own
//! `packages/cli/dist/cli.js` - `pnpm build:cli` makes it.

use std::path::PathBuf;

/// Where Node is, and the program it runs.
#[derive(Debug, Clone)]
pub struct NodeProgram {
    pub node: PathBuf,
    pub script: PathBuf,
}

/// The Node program this build runs, or a sentence saying what is missing.
pub fn locate_node_program() -> Result<NodeProgram, String> {
    if cfg!(debug_assertions) {
        let script = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../../cli/dist/cli.js");
        return if script.is_file() {
            Ok(NodeProgram {
                node: PathBuf::from("node"),
                script,
            })
        } else {
            Err(format!(
                "{} does not exist - run `pnpm build:cli`, or start the daemon with `pnpm dev`",
                script.display()
            ))
        };
    }
    let executable = std::env::current_exe().map_err(|error| error.to_string())?;
    let folder = executable
        .parent()
        .ok_or("this executable has no folder")?
        .to_path_buf();
    let node = folder.join(if cfg!(windows) { "node.exe" } else { "node" });
    // Where each bundle format puts resources: beside the executable (Windows, AppImage), in
    // `Contents/Resources` (macOS), under `/usr/lib/<product>` (deb, rpm).
    let candidates = [
        folder.join("daemon/cli.js"),
        folder.join("../Resources/daemon/cli.js"),
        folder.join(concat!("../lib/", env!("CARGO_PKG_NAME"), "/daemon/cli.js")),
    ];
    let script = candidates
        .into_iter()
        .find(|candidate| candidate.is_file())
        .ok_or("this installation has no daemon/cli.js resource - it was bundled without `pnpm build`")?;
    if !node.is_file() {
        return Err(format!("{} is missing from this installation", node.display()));
    }
    Ok(NodeProgram { node, script })
}
