#![expect(
    clippy::disallowed_methods,
    reason = "this is where the CLI runs programs"
)]

use std::io;
use std::path::Path;
use std::process::{Command, Output};

/// Runs a program in `folder`, and collects what it prints.
pub fn output(program: &str, args: &[&str], folder: &Path) -> io::Result<Output> {
    Command::new(program)
        .args(args)
        .current_dir(folder)
        .output()
}
