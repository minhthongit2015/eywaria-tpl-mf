//! The desktop shell. Everything is in the library half so `main.rs` stays the launch rule and
//! mobile targets could reuse the rest.

mod app_home;
mod daemon;
mod daemon_record;
mod launch;
mod node_cli;
mod node_program;

pub use launch::{resolve_launch, Face, Launch};
pub use node_cli::run_node_cli;

use serde::Serialize;

/// What the webview needs to reach the daemon: its control endpoint and the token it presents.
#[derive(Serialize)]
struct DaemonEndpoint {
    url: String,
    token: String,
}

/// Finds the daemon - starting it when none answers - and hands the webview its address and token.
/// Off the main thread: starting a daemon waits for it to announce itself.
#[tauri::command]
async fn daemon_connection() -> Result<DaemonEndpoint, String> {
    let record = tauri::async_runtime::spawn_blocking(daemon::ensure_daemon)
        .await
        .map_err(|error| error.to_string())??;
    Ok(DaemonEndpoint {
        url: record.url,
        token: record.token,
    })
}

/// Opens the window. The webview asks for the daemon through `daemon_connection`.
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![daemon_connection])
        .run(tauri::generate_context!())
        .expect("error while running the application");
}
