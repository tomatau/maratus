//! The block that each style's theme file holds.

use super::ThemeError;
use crate::config::Style;
use std::ops::Range;

pub struct Form {
  /// The preludes that lead to the block, outermost first.
  path: &'static [&'static str],
  empty: &'static str,
  pub indent: &'static str,
  description: &'static str,
}

type Open = Vec<(String, usize)>;

impl Form {
  pub fn of(style: Style) -> Self {
    match style {
      Style::TailwindCss => Self {
        path: &["@theme inline"],
        empty: "@theme inline {\n}\n",
        indent: "  ",
        description: "@theme inline block",
      },
      Style::CssFiles | Style::CssModules => Self {
        path: &["@layer theme", ":root"],
        empty: "@layer theme {\n  :root {\n  }\n}\n",
        indent: "    ",
        description: "@layer theme { :root { ... } } block",
      },
    }
  }

  pub fn new_file(&self) -> String {
    format!(
      "/*
Maratus theme tokens for installed components.

Import this file into your stylesheet entrypoint so the tokens are included in your build.

Constraints:
- Keep this file to a single {}.
- Replace initial values with theme values for your project.
- Tokens left as initial are excluded from the final CSS output.
*/
{}",
      self.description, self.empty
    )
  }

  /// The inside of the file's one theme block.
  pub fn block(&self, code: &str) -> Result<Range<usize>, ThemeError> {
    let count = |found| ThemeError::Count {
      wanted: self.description,
      found,
    };
    let mut found = self.blocks(code).ok_or(ThemeError::Unpaired)?;
    if let Some(blocks) = found.iter().find(|blocks| blocks.len() != 1) {
      return Err(count(blocks.len()));
    }
    found
      .pop()
      .and_then(|mut blocks| blocks.pop())
      .ok_or_else(|| count(0))
  }

  /// The blocks that each step of the path leads to, unless braces don't pair.
  fn blocks(&self, code: &str) -> Option<Vec<Vec<Range<usize>>>> {
    let mut open = Open::new();
    let mut found = vec![Vec::new(); self.path.len()];
    let mut statement = 0;
    for (at, c) in code.char_indices() {
      match c {
        '{' => {
          let prelude =
            code[statement..at].split_whitespace().collect::<Vec<_>>();
          open.push((prelude.join(" "), at + 1));
        }
        '}' => self.close(&mut open, at, &mut found)?,
        ';' => {}
        _ => continue,
      }
      statement = at + 1;
    }
    open.is_empty().then_some(found)
  }

  /// Ends the innermost block at `at`, and notes it if the path leads there.
  fn close(
    &self,
    open: &mut Open,
    at: usize,
    found: &mut [Vec<Range<usize>>],
  ) -> Option<()> {
    let depth = open.len();
    let leads_here = depth <= self.path.len()
      && open
        .iter()
        .map(|(prelude, _)| prelude)
        .eq(&self.path[..depth]);
    let (_, start) = open.pop()?;
    if leads_here {
      found[depth - 1].push(start..at);
    }
    Some(())
  }
}
