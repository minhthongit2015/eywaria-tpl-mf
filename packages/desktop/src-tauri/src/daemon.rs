//! Finding the running daemon, or starting it.

use crate::app_home::{app_home, APP_ID};
use crate::daemon_record::{answers, read_record, DaemonRecord};
use crate::node_program::locate_node_program;
use std::process::Command;

/// The running daemon's record; when none answers, starts one and returns its record.
///
/// Starting is the CLI's `start --detach`, which spawns the daemon as a process of its own and
/// returns once it has announced itself in its record - so the daemon the window starts is exactly
/// the one a terminal starts, and outlives the window.
pub fn ensure_daemon() -> Result<DaemonRecord, String> {
    let home = app_home(APP_ID).map_err(|error| error.to_string())?;
    if let Some(record) = read_record(&home).filter(answers) {
        return Ok(record);
    }
    let program = locate_node_program()?;
    let mut command = Command::new(&program.node);
    command.arg(&program.script).args(["start", "--detach"]);
    hide_console(&mut command);
    let output = command
        .output()
        .map_err(|error| format!("could not start the daemon: {error}"))?;
    if !output.status.success() {
        return Err(format!(
            "the daemon did not start: {}",
            String::from_utf8_lossy(&output.stderr).trim()
        ));
    }
    read_record(&home)
        .filter(answers)
        .ok_or_else(|| "the daemon started but does not answer".to_string())
}

/// A GUI program on Windows that starts a console program opens a console window for it.
#[cfg(windows)]
fn hide_console(command: &mut Command) {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    command.creation_flags(CREATE_NO_WINDOW);
}

#[cfg(not(windows))]
fn hide_console(_command: &mut Command) {}
