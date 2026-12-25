package project

import (
	"maratus/cli/internal/config"
	"os"
	"path/filepath"
	"testing"
)

func TestRewriteComponentRelativePathMatchExportRewritesRegistryStyleCSSNames(t *testing.T) {
	got := RewriteComponentRelativePath(
		"component-with-hook.css",
		"component-with-hook",
		config.FileNameKindMatchExport,
	)
	if got != "ComponentWithHook.css" {
		t.Fatalf("expected rewritten css path, got %q", got)
	}
}

func TestRewriteComponentRelativePathMatchExportRewritesRegistryStyleCSSModuleNames(t *testing.T) {
	got := RewriteComponentRelativePath(
		"component-with-hook.module.css",
		"component-with-hook",
		config.FileNameKindMatchExport,
	)
	if got != "ComponentWithHook.module.css" {
		t.Fatalf("expected rewritten css module path, got %q", got)
	}
}

func TestTransitivePackagesResolveWherePackageManagerInstallsThem(t *testing.T) {
	t.Parallel()

	tests := []struct {
		name           string
		packageManager PackageManager
		modulesDir     string
	}{
		{"npm", PackageManagerNpm, "node_modules"},
		{"pnpm", PackageManagerPnpm, "node_modules/.pnpm/node_modules"},
		{"pnpm with a direct dependency", PackageManagerPnpm, "node_modules"},
	}

	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			t.Parallel()

			proj := Project{RootDir: t.TempDir(), PackageManager: test.packageManager}
			modulesDir := filepath.Join(proj.RootDir, test.modulesDir)
			libRoot := filepath.Join(modulesDir, "@maratus-lib", "props")
			runnerPath := filepath.Join(modulesDir, ".bin", "runner")
			for _, path := range []string{filepath.Join(libRoot, "package.json"), runnerPath, runnerPath + ".cmd"} {
				if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
					t.Fatalf("create package dir: %v", err)
				}
				if err := os.WriteFile(path, nil, 0o644); err != nil {
					t.Fatalf("write package file: %v", err)
				}
			}

			if got := ResolveInstalledLibPackageRoot(proj, "props"); got != libRoot {
				t.Fatalf("lib root = %q, want %q", got, libRoot)
			}
			command, err := defaultResolveProjectPackageRunCommand(proj, "", "runner", nil)
			if err != nil {
				t.Fatalf("resolve runner: %v", err)
			}
			if got := filepath.Dir(command.Args[0]); got != filepath.Dir(runnerPath) {
				t.Fatalf("runner dir = %q, want %q", got, filepath.Dir(runnerPath))
			}
		})
	}
}
