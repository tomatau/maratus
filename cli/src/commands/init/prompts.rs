use super::{InitError, Options};
use crate::clients::git;
use crate::config::{Config, Layout, Style};
use crate::domains::directories;
use crate::utils::files;
use crate::utils::process::Runner;
use crate::utils::terminal::prompt;
use std::fmt;
use std::path::Path;

/// Takes each option from its flag, else from a prompt when `ask`, else from
/// the default.
pub fn complete(
    runner: &Runner,
    config_file: &Path,
    options: Options,
    ask: bool,
) -> Result<Config, InitError> {
    // The config's directories are relative to its own folder.
    let root = match config_file.parent() {
        Some(folder) if !folder.as_os_str().is_empty() => folder,
        _ => Path::new("."),
    };
    let mut config = Config::default();

    if let Some(src_dir) = options.src_dir {
        config.src_dir = src_dir;
    } else if ask {
        let first = [config.src_dir.as_str(), "."];
        config.src_dir = directory(runner, "Source directory", root, &first)?;
    }
    let source = root.join(&config.src_dir);

    for (flag, title, value) in [
        (
            options.components_dir,
            "Components directory",
            &mut config.components_dir,
        ),
        (options.lib_dir, "Lib directory", &mut config.lib_dir),
        (options.theme_dir, "Theme directory", &mut config.theme_dir),
    ] {
        if let Some(flag) = flag {
            *value = flag;
        } else if ask {
            *value = directory(runner, title, &source, &[value.as_str()])?;
        }
    }

    if let Some(layout) = options.layout {
        config.layout.kind = layout;
    } else if ask {
        config.layout.kind = choose(
            "Components layout",
            vec![
                Choice(Layout::Nested, "nested: one directory per component"),
                Choice(Layout::Flat, "flat: files directly in components"),
            ],
        )?;
    }

    if let Some(style) = options.style {
        config.style = style;
    } else if ask {
        config.style = choose(
            "Style mode",
            vec![
                Choice(Style::CssFiles, "css-files: a .css file per component"),
                Choice(
                    Style::CssModules,
                    "css-modules: a .module.css file per component",
                ),
                Choice(Style::TailwindCss, "tailwind-css: a Tailwind-layered file"),
            ],
        )?;
    }

    Ok(config)
}

/// Asks for a directory inside `parent`. The first of `first` is the default.
fn directory(
    runner: &Runner,
    title: &'static str,
    parent: &Path,
    first: &[&str],
) -> Result<String, InitError> {
    let existing = files::folders(parent)?;
    let ignored = git::ignored(runner, parent, &existing);
    let offered = directories::offered(first, existing, &ignored);
    let answer = prompt::text(title, first[0], move |typed| {
        directories::matching(&offered, typed)
    })?;

    Ok(match answer.trim() {
        "" => first[0].to_owned(),
        name => name.to_owned(),
    })
}

struct Choice<T>(T, &'static str);

impl<T> fmt::Display for Choice<T> {
    fn fmt(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str(self.1)
    }
}

fn choose<T>(title: &'static str, choices: Vec<Choice<T>>) -> Result<T, InitError> {
    Ok(prompt::select(title, choices)?.0)
}
