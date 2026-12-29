use super::PackageManager;
use crate::utils::process::Runner;
use std::ffi::OsStr;
use std::io;
use std::path::Path;
use std::process::{ExitStatus, Output};

#[derive(Debug, thiserror::Error)]
pub enum InstallError {
  #[error("cannot run {program}: {error}")]
  Run {
    program: &'static str,
    error: io::Error,
  },
  #[error("{program} could not install {specs} ({status}): {message}")]
  Failed {
    program: &'static str,
    specs: String,
    status: ExitStatus,
    message: String,
  },
}

impl PackageManager {
  pub fn install(
    self,
    runner: &Runner,
    folder: &Path,
    first: &str,
    rest: &[String],
  ) -> Result<(), InstallError> {
    let (program, verb) = self.command();
    let specs: Vec<_> = std::iter::once(first)
      .chain(rest.iter().map(String::as_str))
      .collect();
    let args: Vec<_> = std::iter::once(verb.to_owned())
      .chain(specs.iter().map(|spec| self.argument(spec)))
      .collect();
    let args: Vec<_> = args.iter().map(OsStr::new).collect();
    let output = runner
      .output(Path::new(program), &args, folder)
      .map_err(|error| InstallError::Run { program, error })?;
    if output.status.success() {
      return Ok(());
    }
    Err(InstallError::Failed {
      program,
      specs: specs.join(" "),
      status: output.status,
      message: message(&output),
    })
  }

  /// The program, and its word for adding packages.
  fn command(self) -> (&'static str, &'static str) {
    match self {
      Self::Bun => ("bun", "add"),
      Self::Pnpm => ("pnpm", "add"),
      Self::Npm => ("npm", "install"),
      Self::Yarn => ("yarn", "add"),
      Self::Deno => ("deno", "add"),
    }
  }

  fn argument(self, spec: &str) -> String {
    if let Self::Deno = self {
      format!("npm:{spec}")
    } else {
      spec.to_owned()
    }
  }
}

/// What the program said went wrong.
fn message(output: &Output) -> String {
  let said = if output.stderr.is_empty() {
    &output.stdout
  } else {
    &output.stderr
  };
  String::from_utf8_lossy(said).trim().to_owned()
}
