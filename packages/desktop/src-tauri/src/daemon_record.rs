//! The daemon's record, `~/.eywaria/<app-id>/daemon.json`, read from Rust.
//!
//! Written by the TypeScript daemon through `claimDaemon` (`libraries/app-platform/src/daemon/`,
//! `DaemonRecord.ts` is the shape): its pid, its control endpoint's URL and the token a face
//! presents. The file is readable by its owner only. A record is believed only when its endpoint
//! answers - a daemon that died leaves its file behind, and its pid may since belong to another
//! program, while a port that accepts a connection is a daemon that is there.

use serde::Deserialize;
use std::net::{TcpStream, ToSocketAddrs};
use std::path::Path;
use std::time::Duration;

/// The file a running daemon writes into its app's home (`DAEMON_FILE.ts`).
pub const DAEMON_FILE: &str = "daemon.json";

/// How long a live daemon on this machine may take to accept a connection.
const ANSWER_TIMEOUT: Duration = Duration::from_millis(500);

/// What the daemon announces, as far as the shell uses it; the rest of the file (`pid`,
/// `startedAt`, `version`) is not read - whether it answers is the liveness check.
#[derive(Debug, Clone, Deserialize)]
pub struct DaemonRecord {
    /// `ws://127.0.0.1:<port>/control`.
    pub url: String,
    pub token: String,
}

/// The record in `home`, when there is one that parses.
pub fn read_record(home: &Path) -> Option<DaemonRecord> {
    let text = std::fs::read_to_string(home.join(DAEMON_FILE)).ok()?;
    serde_json::from_str(&text).ok()
}

/// Whether the record's endpoint accepts a connection now.
pub fn answers(record: &DaemonRecord) -> bool {
    let Some(authority) = authority_of(&record.url) else {
        return false;
    };
    let Ok(addresses) = authority.to_socket_addrs() else {
        return false;
    };
    addresses
        .into_iter()
        .any(|address| TcpStream::connect_timeout(&address, ANSWER_TIMEOUT).is_ok())
}

/// `host:port` of a `ws://host:port/path` URL.
fn authority_of(url: &str) -> Option<&str> {
    let rest = url.strip_prefix("ws://").or_else(|| url.strip_prefix("wss://"))?;
    let authority = rest.split('/').next()?;
    (!authority.is_empty()).then_some(authority)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_the_authority_of_a_control_url() {
        assert_eq!(authority_of("ws://127.0.0.1:4460/control"), Some("127.0.0.1:4460"));
        assert_eq!(authority_of("http://127.0.0.1:4460/"), None);
    }

    #[test]
    fn parses_the_record_the_daemon_writes() {
        let record: DaemonRecord = serde_json::from_str(
            r#"{"pid":42,"url":"ws://127.0.0.1:4460/control","token":"t","startedAt":"2026-01-01T00:00:00.000Z","version":"1.0.0"}"#,
        )
        .expect("a record");
        assert_eq!(record.url, "ws://127.0.0.1:4460/control");
        assert_eq!(record.token, "t");
    }
}
