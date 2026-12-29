use super::plan::Plan;
use crate::utils::files::{self, FilesError};

pub fn apply(plan: Plan) -> Result<(), FilesError> {
    let Plan {
        files: writes,
        missing_dependencies: _pending_dependencies,
    } = plan;
    for (path, contents) in writes {
        files::write(path.path(), contents)?;
    }
    Ok(())
}
