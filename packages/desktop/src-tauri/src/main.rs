// A release build is a GUI program on Windows: no console window behind the app. `--cli` attaches
// to the terminal it was started from instead (see node_cli.rs).
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::ffi::OsString;

/// One executable, three faces - app-platform's launch rule (`launch.rs`): no face flag opens the
/// window; `--cli ...` and `--web ...` run the Node program with the arguments, inheriting this
/// terminal, and exit with its code - no window is created.
fn main() {
    let argv: Vec<OsString> = std::env::args_os().skip(1).collect();
    match app_lib::resolve_launch(&argv).face {
        app_lib::Face::Desktop => app_lib::run(),
        app_lib::Face::Cli | app_lib::Face::Web => std::process::exit(app_lib::run_node_cli(&argv)),
    }
}
