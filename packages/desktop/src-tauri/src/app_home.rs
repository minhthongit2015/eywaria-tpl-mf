//! Where eywaria-tpl-mf keeps its files: `~/.eywaria/eywaria-tpl-mf/`.
//!
//! This is the Eywaria app-platform standard, implemented in Rust because this
//! side cannot import `@eywaria-libs/app-platform`. The contract is
//! `technical-docs/app-platform.md` at the container root, and this module
//! follows it rather than restating it:
//!
//! - every app of the ecosystem keeps its files in one folder per app, under one
//!   folder in the user profile, `~/.eywaria/<app-id>/`;
//! - the app id is the folder name, and must be lowercase words joined by `-`;
//! - `EYWARIA_HOME`, when set, relocates the whole of `~/.eywaria`, and must be
//!   an absolute path - resolved against whatever directory a process started
//!   in, a relative one would give each launch a different home.
//!
//! # Why not the Tauri app data directory
//!
//! `app_local_data_dir()` is `%LOCALAPPDATA%\com.eywaria.eywaria-tpl-mf`, a folder named
//! after a bundle identifier. A person looking for what this ecosystem has
//! written on their machine would have to know every app's identifier to find
//! any of it.
//!
//! # Why the home directory comes from the environment
//!
//! The same reason gamma-formula's `fsmeta::home_directory` and bbot's `app_home.rs` give:
//! `std::env::home_dir` was deprecated for most of this crate's MSRV range for
//! returning the wrong answer on Windows. `USERPROFILE` is the documented
//! source there, with `HOMEDRIVE`/`HOMEPATH` as the fallback a domain profile
//! without it still has; elsewhere it is `HOME`.

use std::ffi::OsString;
use std::io;
use std::path::{Path, PathBuf};

/// This app's id, and so the name of its folder.
pub const APP_ID: &str = "eywaria-tpl-mf";

/// The one folder in the user profile every Eywaria app lives under.
const HOME_DIRECTORY: &str = ".eywaria";

/// An absolute path that relocates [`HOME_DIRECTORY`] - for tests, and for a
/// machine that keeps the home elsewhere.
const HOME_ENV: &str = "EYWARIA_HOME";

/// Whether `id` is an app id: `^[a-z0-9]+(-[a-z0-9]+)*$`.
///
/// Anything else could give one app two folders on a case-insensitive disk
/// (`My-app`, `my-app`), or a folder named like a path (`..`, `a/b`, `c:`).
pub fn is_valid_app_id(id: &str) -> bool {
    !id.is_empty()
        && id.split('-').all(|word| {
            !word.is_empty()
                && word
                    .chars()
                    .all(|c| c.is_ascii_lowercase() || c.is_ascii_digit())
        })
}

/// `~/.eywaria/<app_id>`, honouring `EYWARIA_HOME`, from this process's
/// environment.
pub fn app_home(app_id: &str) -> io::Result<PathBuf> {
    let root = eywaria_home(std::env::var_os(HOME_ENV), user_home())?;
    app_home_in(&root, app_id)
}

/// `<root>/<app_id>`, after checking the id.
fn app_home_in(root: &Path, app_id: &str) -> io::Result<PathBuf> {
    if !is_valid_app_id(app_id) {
        return Err(io::Error::new(
            io::ErrorKind::InvalidInput,
            format!(
                "`{app_id}` is not an app id: lowercase letters and digits, words joined by `-`"
            ),
        ));
    }
    Ok(root.join(app_id))
}

/// `~/.eywaria`, or `EYWARIA_HOME` when it is set.
///
/// Both inputs are parameters so the rule can be tested without reading or
/// changing this process's environment. An empty `EYWARIA_HOME` counts as
/// unset, which is how a shell that exports `EYWARIA_HOME=` means it.
fn eywaria_home(moved: Option<OsString>, user_home: Option<PathBuf>) -> io::Result<PathBuf> {
    if let Some(moved) = moved.filter(|value| !value.is_empty()) {
        let moved = PathBuf::from(moved);
        if !moved.is_absolute() {
            return Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                format!(
                    "{HOME_ENV} must be an absolute path, not `{}`",
                    moved.display()
                ),
            ));
        }
        return Ok(moved);
    }

    let home = user_home.ok_or_else(|| {
        io::Error::new(
            io::ErrorKind::NotFound,
            "this machine reports no home directory, so there is nowhere to put ~/.eywaria",
        )
    })?;
    Ok(home.join(HOME_DIRECTORY))
}

/// The user's home directory, from the environment.
#[cfg(windows)]
fn user_home() -> Option<PathBuf> {
    if let Some(profile) = std::env::var_os("USERPROFILE").filter(|value| !value.is_empty()) {
        return Some(PathBuf::from(profile));
    }
    let drive = std::env::var_os("HOMEDRIVE").filter(|value| !value.is_empty())?;
    let path = std::env::var_os("HOMEPATH").filter(|value| !value.is_empty())?;
    let mut joined = drive;
    joined.push(path);
    Some(PathBuf::from(joined))
}

/// The user's home directory, from the environment.
#[cfg(not(windows))]
fn user_home() -> Option<PathBuf> {
    std::env::var_os("HOME")
        .filter(|value| !value.is_empty())
        .map(PathBuf::from)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A path that is absolute on the platform the test runs on.
    fn absolute(tail: &str) -> PathBuf {
        std::env::temp_dir().join(tail)
    }

    #[test]
    fn this_app_has_a_valid_id() {
        assert!(is_valid_app_id(APP_ID));
    }

    #[test]
    fn accepts_the_ids_the_standard_names() {
        for id in ["eywaria-tpl-mf", "devhub", "gamma-formula", "app2", "a-1-b"] {
            assert!(is_valid_app_id(id), "refused {id:?}");
        }
    }

    #[test]
    fn refuses_ids_that_could_leave_the_folder_or_collide() {
        for id in [
            "", "..", ".", "a/b", "a\\b", "c:", ".eywaria-tpl-mf", "-eywaria-tpl-mf", "eywaria-tpl-mf-", "b--bot", "Bbot",
            "b bot", "b_bot",
        ] {
            assert!(!is_valid_app_id(id), "accepted {id:?}");
        }
    }

    #[test]
    fn defaults_to_dot_eywaria_in_the_user_home() {
        let home = absolute("eywaria-tpl-mf-home-test-user");
        let resolved = eywaria_home(None, Some(home.clone())).expect("a home");
        assert_eq!(resolved, home.join(".eywaria"));
    }

    #[test]
    fn eywaria_home_relocates_the_whole_home() {
        let moved = absolute("eywaria-tpl-mf-home-test-moved");
        let resolved = eywaria_home(
            Some(moved.clone().into_os_string()),
            Some(absolute("eywaria-tpl-mf-home-test-user")),
        )
        .expect("a home");
        // The folder itself, not a `.eywaria` inside it.
        assert_eq!(resolved, moved);
    }

    #[test]
    fn an_empty_eywaria_home_counts_as_unset() {
        let home = absolute("eywaria-tpl-mf-home-test-user");
        let resolved = eywaria_home(Some(OsString::new()), Some(home.clone())).expect("a home");
        assert_eq!(resolved, home.join(".eywaria"));
    }

    #[test]
    fn a_relative_eywaria_home_is_refused() {
        let error = eywaria_home(
            Some(OsString::from("relative/home")),
            Some(absolute("eywaria-tpl-mf-home-test-user")),
        )
        .expect_err("a relative home must be refused");
        assert_eq!(error.kind(), io::ErrorKind::InvalidInput);
    }

    #[test]
    fn no_user_home_is_an_error_not_a_guess() {
        let error = eywaria_home(None, None).expect_err("no home to resolve");
        assert_eq!(error.kind(), io::ErrorKind::NotFound);
    }

    #[test]
    fn the_app_folder_is_named_by_its_id() {
        let root = absolute("eywaria-tpl-mf-home-test-root");
        assert_eq!(app_home_in(&root, APP_ID).expect("eywaria-tpl-mf"), root.join("eywaria-tpl-mf"));
        assert!(app_home_in(&root, "..").is_err());
    }
}
