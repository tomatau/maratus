use super::{AddError, plan::Plan};
use crate::clients::{
  formatter,
  package_manager::{self, PackageManager},
};
use crate::domains::formatting;
use crate::utils::{files, interrupt, paths, process::Runner, snapshot};
use std::path::{Path, PathBuf};

/// Undoes every change to the project if any step fails.
pub fn apply(
  runner: &Runner,
  project: &Path,
  manager: PackageManager,
  format_command: &str,
  plan: Plan,
) -> Result<(), AddError> {
  let paths = changed_paths(project, &plan)?;
  let installed = plan.npm_packages.join(", ");
  snapshot::restoring(paths, || {
    install(runner, project, manager, &plan.npm_packages)?;
    write(runner, project, format_command, plan)
  })
  .map_err(|undone| AddError::undone(undone, project))?;
  if !installed.is_empty() {
    println!("Installed {installed}");
  }
  Ok(())
}

fn changed_paths(
  project: &Path,
  plan: &Plan,
) -> Result<Vec<PathBuf>, AddError> {
  let mut paths = package_manager::editable_files(project)?;
  paths.extend(plan.change.writes().map(|(path, _)| path.to_owned()));
  paths.extend(plan.theme.iter().map(|(path, _)| path.clone()));
  paths.push(plan.record_file.clone());
  Ok(paths)
}

/// Runs before any file is written.
fn install(
  runner: &Runner,
  project: &Path,
  manager: PackageManager,
  packages: &[String],
) -> Result<(), AddError> {
  if let Some((first, rest)) = packages.split_first() {
    manager.install(runner, project, first, rest)?;
  }
  Ok(())
}

fn write(
  runner: &Runner,
  project: &Path,
  format_command: &str,
  plan: Plan,
) -> Result<(), AddError> {
  let mut written = Vec::new();
  for (path, contents) in plan.change.writes() {
    interrupt::check()?;
    files::write(path, contents)?;
    written.push(paths::relative(path, project));
  }
  if let Some((path, text)) = plan.theme {
    files::write(&path, text)?;
    written.push(paths::relative(&path, project));
  }
  format(runner, project, format_command, &written);
  interrupt::check()?;
  // Last, so its hashes are of the files as formatting left them.
  let record = plan.change.into_record(files::read_bytes)?;
  files::write(&plan.record_file, record.render())?;
  // The last chance, before the changes are kept.
  interrupt::check()?;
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
  // An interrupted formatter is no failure of its own.
  if let Err(failure) = failure
    && !interrupt::pending()
  {
    eprintln!("warning: formatCommand `{format_command}` failed: {failure}");
  }
}
