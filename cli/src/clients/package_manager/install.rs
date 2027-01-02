use crate::config::PackageManager;
use crate::utils::process::{self, Runner};
use std::ffi::OsStr;
use std::io;
use std::path::Path;
use std::process::ExitStatus;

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

pub fn install(
  manager: PackageManager,
  runner: &Runner,
  folder: &Path,
  first: &str,
  rest: &[String],
) -> Result<(), InstallError> {
  let program = manager.name();
  let specs: Vec<_> = std::iter::once(first)
    .chain(rest.iter().map(String::as_str))
    .collect();
  let args: Vec<_> = std::iter::once(verb(manager).to_owned())
    .chain(specs.iter().map(|spec| argument(manager, spec)))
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
    message: process::said(&output),
  })
}

/// Its word for adding packages.
fn verb(manager: PackageManager) -> &'static str {
  match manager {
    PackageManager::Npm => "install",
    PackageManager::Bun
    | PackageManager::Pnpm
    | PackageManager::Yarn
    | PackageManager::Deno => "add",
  }
}

fn argument(manager: PackageManager, spec: &str) -> String {
  if let PackageManager::Deno = manager {
    format!("npm:{spec}")
  } else {
    spec.to_owned()
  }
}
