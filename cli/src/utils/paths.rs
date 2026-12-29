use std::path::{Component, Path, PathBuf};

/// Resolves dots lexically, even when the path does not exist yet.
pub fn clean(path: &Path) -> PathBuf {
    let mut result = PathBuf::new();
    for part in path.components() {
        match part {
            Component::CurDir => {}
            Component::ParentDir
                if matches!(result.components().next_back(), Some(Component::Normal(_))) =>
            {
                result.pop();
            }
            Component::ParentDir if result.has_root() => {}
            _ => result.push(part),
        }
    }
    result
}

/// The way to `path` from the folder `base`, both already clean. Without a
/// shared root there is none, and `path` stands.
pub fn relative(path: &Path, base: &Path) -> PathBuf {
    let shared = path
        .components()
        .zip(base.components())
        .take_while(|(a, b)| a == b)
        .count();
    if shared == 0 {
        return path.to_owned();
    }
    let up = base.components().skip(shared).map(|_| Component::ParentDir);
    up.chain(path.components().skip(shared)).collect()
}

pub fn slash(path: &Path) -> Option<String> {
    path.to_str().map(|path| {
        if cfg!(windows) {
            path.replace('\\', "/")
        } else {
            path.to_owned()
        }
    })
}
