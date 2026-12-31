//! Writes what `plan` settled, over nothing that has changed since.

use crate::clients::formatter;
use crate::commands::add::{AddError, plan::Plan};
use crate::domains::formatting;
use crate::utils::{
  files, interrupt, paths, process::Runner, snapshot::Snapshot,
  terminal::progress::Progress,
};
use std::path::{Path, PathBuf};

pub fn write(
  runner: &Runner,
  progress: Progress,
  project: &Path,
  format_command: &str,
  plan: Plan,
  snapshot: &mut Snapshot,
) -> Result<(), AddError> {
  let mut files = Files { project, snapshot };
  let mut written = Vec::new();
  let linked = false;
  let writing = progress.step("Writing files");
  for (path, contents, seen) in plan.change.writes() {
    interrupt::check()?;
    files.replace(path, seen, linked, contents)?;
    written.push(paths::relative(path, project));
  }
  if let Some(theme) = plan.theme {
    let seen = theme.seen.as_deref().map(str::as_bytes);
    files.replace(&theme.path, seen, theme.linked, theme.text.as_bytes())?;
    written.push(paths::relative(&theme.path, project));
  }
  drop(writing);
  format(runner, progress, project, format_command, &written);
  interrupt::check()?;
  // Last, so its hashes are of the files as formatting left them.
  let on_disk = plan
    .change
    .writes()
    .map(|(path, ..)| files::read_bytes(path))
    .collect::<Result<Vec<_>, _>>()?;
  let record = plan.change.into_record(on_disk).render();
  let seen = plan.record_seen.as_deref().map(str::as_bytes);
  files.replace(&plan.record_file, seen, linked, record.as_bytes())?;
  // The last chance, before the changes are kept.
  interrupt::check()?;
  Ok(())
}

struct Files<'a> {
  project: &'a Path,
  snapshot: &'a mut Snapshot,
}

impl Files<'_> {
  /// Fails unless `path` is still as `plan` saw it: it holds `seen`, and is a
  /// symlink only if it was one.
  fn replace(
    &mut self,
    path: &Path,
    seen: Option<&[u8]>,
    linked: bool,
    contents: &[u8],
  ) -> Result<(), AddError> {
    if files::is_link(path) != linked
      || files::read_bytes_if_present(path)?.as_deref() != seen
    {
      let shown = paths::relative(path, self.project);
      return Err(AddError::Changed(shown));
    }
    // Only now, so that undo never touches a file that was not written.
    self.snapshot.keep(path)?;
    files::write(path, contents)?;
    Ok(())
  }
}

/// The files are already written, so a failure only warns.
fn format(
  runner: &Runner,
  progress: Progress,
  project: &Path,
  format_command: &str,
  written: &[PathBuf],
) {
  let failure = match formatting::words(format_command) {
    Ok(words) => match words.split_first() {
      Some((program, args)) => {
        let _step = progress.step("Formatting");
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
