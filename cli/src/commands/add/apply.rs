use super::{AddError, plan::Plan};
use crate::clients::{formatter, package_manager::PackageManager};
use crate::domains::formatting;
use crate::utils::{files, paths, process::Runner};
use std::path::{Path, PathBuf};

/// Installs before it writes, so a failed install writes nothing.
pub fn apply(
  runner: &Runner,
  project: &Path,
  manager: PackageManager,
  format_command: &str,
  plan: Plan,
) -> Result<(), AddError> {
  if let Some((first, rest)) = plan.npm_packages.split_first() {
    manager.install(runner, project, first, rest)?;
    println!("Installed {}", plan.npm_packages.join(", "));
  }
  let mut written = Vec::new();
  for (path, contents) in plan.change.writes() {
    files::write(path, contents)?;
    written.push(paths::relative(path, project));
  }
  if let Some((path, text)) = plan.theme {
    files::write(&path, text)?;
    written.push(paths::relative(&path, project));
  }
  format(runner, project, format_command, &written);
  // Last, so its hashes are of the files as formatting left them.
  let record = plan.change.into_record(files::read_bytes)?;
  files::write(&plan.record_file, record.render())?;
  Ok(())
}

/// The files are already written, so a failure only warns.
fn format(
  runner: &Runner,
  project: &Path,
  format_command: &str,
  written: &[PathBuf],
) {
  let failure = match formatting::words(format_command) {
    Ok(words) => match words.split_first() {
      Some((program, args)) => {
        formatter::run(runner, project, program, args, written)
          .map_err(|error| error.to_string())
      }
      None => Ok(()),
    },
    Err(error) => Err(error.to_string()),
  };
  if let Err(failure) = failure {
    eprintln!("warning: formatCommand `{format_command}` failed: {failure}");
  }
}
