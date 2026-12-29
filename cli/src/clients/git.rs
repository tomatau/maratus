use crate::utils::process;
use std::collections::HashSet;
use std::path::Path;

/// Which of `names` in `folder` git ignores. None outside a repository, or
/// without git.
pub fn ignored(folder: &Path, names: &[String]) -> HashSet<String> {
    if names.is_empty() {
        return HashSet::new();
    }
    let mut args = vec!["-c", "core.quotePath=false", "check-ignore", "--"];
    args.extend(names.iter().map(String::as_str));
    match process::output("git", &args, folder) {
        Ok(output) if output.status.success() => String::from_utf8_lossy(&output.stdout)
            .lines()
            .map(str::to_owned)
            .collect(),
        _ => HashSet::new(),
    }
}
