use crate::utils::process::Runner;
use std::collections::HashSet;
use std::ffi::OsStr;
use std::path::Path;

/// Which of `names` in `folder` git ignores. None outside a repository, or
/// without git.
pub fn ignored(runner: &Runner, folder: &Path, names: &[String]) -> HashSet<String> {
    if names.is_empty() {
        return HashSet::new();
    }
    let mut args = vec!["-c", "core.quotePath=false", "check-ignore", "--"];
    args.extend(names.iter().map(String::as_str));
    let args: Vec<_> = args.into_iter().map(OsStr::new).collect();
    match runner.output(Path::new("git"), &args, folder) {
        Ok(output) if output.status.success() => String::from_utf8_lossy(&output.stdout)
            .lines()
            .map(str::to_owned)
            .collect(),
        _ => HashSet::new(),
    }
}
