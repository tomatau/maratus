use std::collections::BTreeMap;
use std::path::{Path, PathBuf};

#[derive(Debug, thiserror::Error)]
#[error("multiple files would use {}", .0.display())]
pub struct Collision(PathBuf);

/// Each path must be one file's alone, and none may be another's folder. Case
/// is ignored on every platform, as macOS and Windows ignore it.
pub fn check_distinct<'a>(
  paths: impl IntoIterator<Item = &'a Path>,
) -> Result<(), Collision> {
  let mut seen = BTreeMap::new();
  for path in paths {
    if seen.insert(folded(path), path).is_some() {
      return Err(Collision(path.into()));
    }
  }
  let nested = seen
    .iter()
    .find(|(key, _)| key.ancestors().skip(1).any(|up| seen.contains_key(up)));
  match nested {
    Some((_, path)) => Err(Collision(path.to_path_buf())),
    None => Ok(()),
  }
}

fn folded(path: &Path) -> PathBuf {
  path.to_string_lossy().to_lowercase().into()
}
