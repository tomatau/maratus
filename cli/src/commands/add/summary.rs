//! Lists what a run writes, to print once it is kept.

use super::{gather::Input, plan::Plan};
use crate::domains::{package::Kind, placement::Placement, theme};
use crate::utils::{paths, terminal::report};
use std::path::Path;

const COMPONENTS: &str = "Installed components";
const LIBS: &str = "Installed lib dependencies";
const PACKAGES: &str = "Installed packages";
const THEME_CREATED: &str = "Theme file created";
const THEME_UPDATED: &str = "Theme file updated";
const UP_TO_DATE: &str = "Everything is already up to date.";

pub fn summary(project: &Path, input: &Input, plan: &Plan) -> String {
  let sections: Vec<_> = [
    section(COMPONENTS, files(project, input, plan, Kind::Component)),
    section(LIBS, files(project, input, plan, Kind::Lib)),
    section(PACKAGES, npm_packages(input, plan)),
    theme_file(project, plan),
  ]
  .into_iter()
  .flatten()
  .collect();
  if sections.is_empty() {
    return UP_TO_DATE.to_owned();
  }
  sections.join("\n")
}

fn section(title: &str, lines: Vec<String>) -> Option<String> {
  let title = report::title(title);
  (!lines.is_empty()).then(|| format!("\n{title}\n{}", lines.join("\n")))
}

/// Each package of a `kind` that gets files, then those files.
fn files(
  project: &Path,
  input: &Input,
  plan: &Plan,
  kind: Kind,
) -> Vec<String> {
  let placement = Placement::new(&input.config, &input.config_folder);
  let packages = input.packages.iter().filter(|one| one.name.kind() == kind);
  let mut lines = Vec::new();
  for package in packages {
    let name = package.name.installed_as();
    let written = plan.change.files().filter(|(from, _)| *from == name);
    let mut details = written
      .map(|(_, path)| report::detail(&shown(path, project)))
      .peekable();
    if details.peek().is_some() {
      lines.push(report::item(&placement.label(&package.name)));
      lines.extend(details);
    }
  }
  lines
}

/// The repository's own workspaces need none installed.
fn npm_packages(input: &Input, plan: &Plan) -> Vec<String> {
  if input.source.manager().is_none() {
    return Vec::new();
  }
  plan
    .npm_packages
    .iter()
    .map(|spec| report::item(spec))
    .collect()
}

fn theme_file(project: &Path, plan: &Plan) -> Option<String> {
  let written = plan.theme.as_ref()?;
  let path = report::path_item(&shown(&written.path, project));
  if written.seen.is_some() {
    return section(THEME_UPDATED, vec![path]);
  }
  let reminder = format!(
    "\nAdd an @import for {} in your stylesheet entrypoint.",
    theme::FILE_NAME
  );
  section(THEME_CREATED, vec![path, reminder])
}

fn shown(path: &Path, project: &Path) -> String {
  paths::relative(path, project).display().to_string()
}
