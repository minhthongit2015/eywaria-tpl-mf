//! `--cli ...` and `--web ...`: the Node program, run in this terminal.

use crate::node_program::locate_node_program;
use std::ffi::OsString;
use std::process::Command;

/// Runs the Node program with `argv` - the face flag included, since the program applies the same
/// launch rule to pick its face - inheriting this process's terminal, and returns its exit code.
pub fn run_node_cli(argv: &[OsString]) -> i32 {
    attach_parent_console();
    let program = match locate_node_program() {
        Ok(program) => program,
        Err(message) => {
            eprintln!("{message}");
            return 1;
        }
    };
    match Command::new(&program.node).arg(&program.script).args(argv).status() {
        // No code: ended by a signal. 128 + signal is what a shell would report; 1 is enough.
        Ok(status) => status.code().unwrap_or(1),
        Err(error) => {
            eprintln!("could not run {}: {error}", program.node.display());
            1
        }
    }
}

/// A release build on Windows has no console: borrow the one it was started from, so the CLI's
/// output reaches the terminal that asked for it. Nothing to do elsewhere.
#[cfg(windows)]
fn attach_parent_console() {
    use windows_sys::Win32::System::Console::{AttachConsole, ATTACH_PARENT_PROCESS};
    // SAFETY: AttachConsole has no preconditions; failing (no parent console) leaves us as we were.
    unsafe {
        AttachConsole(ATTACH_PARENT_PROCESS);
    }
}

#[cfg(not(windows))]
fn attach_parent_console() {}
