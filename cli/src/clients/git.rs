use crate::utils::process::{self, Runner};
use std::collections::HashSet;
use std::ffi::OsStr;
use std::path::Path;

/// Which of `names` in `folder` git ignores. None outside a repository, or
/// without git.
pub fn ignored(
  runner: &Runner,
  folder: &Path,
  names: &[String],
) -> HashSet<String> {
  if names.is_empty() {
    return HashSet::new();
  }
  let mut args = vec!["-c", "core.quotePath=false", "check-ignore", "--"];
  args.extend(names.iter().map(String::as_str));
  let args: Vec<_> = args.into_iter().map(OsStr::new).collect();
  let failure = match runner.output(Path::new("git"), &args, folder) {
    Ok(output) if output.status.success() => {
      return String::from_utf8_lossy(&output.stdout)
        .lines()
        .map(str::to_owned)
        .collect();
    }
    // Git's way to say that it ignores none of them.
    Ok(output) if output.status.code() == Some(1) => return HashSet::new(),
    Ok(output) => process::said(&output),
    Err(error) => error.to_string(),
  };
  runner.fallback(&format!(
    "offering every folder, because git cannot say which are ignored: {failure}"
  ));
  HashSet::new()
}
