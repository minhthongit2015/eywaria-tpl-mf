//! Which face the app starts with - app-platform's `launch` rule, in Rust.
//!
//! The rule is `libraries/app-platform/src/launch/resolveLaunch.ts` (with `LAUNCH_FACES.ts`), and
//! this module implements it rather than restating it: only the first argument is read; when it is
//! `--desktop`, `--cli` or `--web` that face starts with the rest of the arguments; otherwise the
//! default face - the desktop window - starts with all of them. So `app --cli run --web` is the CLI
//! given `run --web`, never the web face.

use std::ffi::OsString;

/// One face of the app.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Face {
    Desktop,
    Cli,
    Web,
}

/// Which face to start, and the arguments meant for it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Launch {
    pub face: Face,
    /// The arguments after the face flag, or all of them when none was given.
    pub args: Vec<OsString>,
    /// Whether the face was asked for, rather than the default taken.
    pub explicit: bool,
}

/// The face `argv` asks for (`argv` without the program itself).
pub fn resolve_launch(argv: &[OsString]) -> Launch {
    let asked = argv.first().and_then(|first| first.to_str()).and_then(|first| match first {
        "--desktop" => Some(Face::Desktop),
        "--cli" => Some(Face::Cli),
        "--web" => Some(Face::Web),
        _ => None,
    });
    match asked {
        Some(face) => Launch {
            face,
            args: argv[1..].to_vec(),
            explicit: true,
        },
        None => Launch {
            face: Face::Desktop,
            args: argv.to_vec(),
            explicit: false,
        },
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn args(values: &[&str]) -> Vec<OsString> {
        values.iter().map(OsString::from).collect()
    }

    #[test]
    fn no_flag_is_the_window_with_every_argument() {
        let launch = resolve_launch(&args(&["status"]));
        assert_eq!(launch.face, Face::Desktop);
        assert_eq!(launch.args, args(&["status"]));
        assert!(!launch.explicit);
    }

    #[test]
    fn a_face_flag_first_starts_that_face_with_the_rest() {
        let launch = resolve_launch(&args(&["--cli", "status", "--json"]));
        assert_eq!(launch.face, Face::Cli);
        assert_eq!(launch.args, args(&["status", "--json"]));
        assert_eq!(resolve_launch(&args(&["--web"])).face, Face::Web);
    }

    #[test]
    fn only_the_first_argument_is_read() {
        let launch = resolve_launch(&args(&["--cli", "run", "--web"]));
        assert_eq!(launch.face, Face::Cli);
        assert_eq!(launch.args, args(&["run", "--web"]));
    }
}
