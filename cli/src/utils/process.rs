#![expect(
    clippy::disallowed_methods,
    reason = "this is where the CLI runs programs"
)]

use std::ffi::OsStr;
use std::io;
use std::path::{Path, PathBuf};
use std::process::{Command, Output};

pub struct Runner {
    debug: bool,
}

impl Runner {
    pub fn new(debug: bool) -> Self {
        Self { debug }
    }

    /// Runs a program in `folder`, and collects what it prints.
    pub fn output(&self, program: &Path, args: &[&OsStr], folder: &Path) -> io::Result<Output> {
        if self.debug {
            eprintln!(
                "debug: in {}: {} {args:?}",
                folder.display(),
                program.display()
            );
        }
        #[cfg(windows)]
        let program = windows_program(program);
        Command::new(program)
            .args(args)
            .current_dir(folder)
            .output()
    }
}

/// The file in `folder` that runs as `name`. Windows needs its extension.
pub fn program_in(folder: &Path, name: &str) -> Option<PathBuf> {
    let extensions: &[&str] = if cfg!(windows) {
        &[".exe", ".cmd"]
    } else {
        &[""]
    };
    extensions
        .iter()
        .map(|extension| folder.join(format!("{name}{extension}")))
        .find(|path| path.is_file())
}

#[cfg(windows)]
fn windows_program(program: &Path) -> PathBuf {
    if program.extension().is_some() {
        return program.into();
    }
    // Rust finds .exe on its own, but npm-family tools can come as .cmd shims.
    let extensions = ["exe", "cmd"];
    if program.components().count() > 1 {
        return extensions
            .iter()
            .map(|ext| program.with_extension(ext))
            .find(|path| path.is_file())
            .unwrap_or_else(|| program.into());
    }
    std::env::var_os("PATH")
        .into_iter()
        .flat_map(|paths| std::env::split_paths(&paths).collect::<Vec<_>>())
        .filter(|path| path.is_absolute())
        .flat_map(|dir| {
            extensions
                .iter()
                .map(move |ext| dir.join(program).with_extension(ext))
        })
        .find(|path| path.is_file())
        .unwrap_or_else(|| program.into())
}
